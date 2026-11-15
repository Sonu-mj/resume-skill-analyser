/**
 * @file server/security.test.ts
 * Phase 8 Security, Privacy, and Regression Test Suite.
 * Comprehensive testing covering upload security, parser limits, temporary file cleanup,
 * concurrency limits, rate limiting, security headers, PII redaction, error boundaries,
 * and the complete upload-to-results regression workflow.
 */

process.env.NODE_ENV = 'test';

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';
import http from 'http';
import { resumeProcessingService } from './services/resumeProcessingService.ts';
import { skillExtractionService } from './services/skillExtractionService.ts';
import { profileRatingService } from './services/profileRatingService.ts';
import { jobMatchingService } from './services/jobMatchingService.ts';
import { improvementTipService } from './services/improvementTipService.ts';
import { sanitizeLogData } from './utils/logger.ts';
import { errorHandler, AppError } from './utils/errorHandler.ts';
import { createRateLimiter, resetRateLimits } from './middleware/rateLimit.ts';
import { createExpressApp } from '../server.ts';
import { CandidateProfile, ParsedResumeDocument } from '../shared/types.ts';

// -----------------------------------------------------------------------
// 1. UPLOAD SECURITY & PARSER RESOURCE LIMITS
// -----------------------------------------------------------------------

test('upload security: rejects executable binary spoofed as PDF', () => {
  const exeBuffer = Buffer.from('MZ\x90\x00\x03\x00\x00\x00ExecutableContent');
  assert.throws(
    () => resumeProcessingService.detectDocumentFormat(exeBuffer, 'resume.pdf'),
    (err: Error) => {
      return (err as { code?: string }).code === 'INVALID_PDF_SIGNATURE';
    }
  );
});

test('upload security: rejects macro-enabled document (.docm)', () => {
  const dummyZip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00]);
  assert.throws(
    () => resumeProcessingService.inspectDocxArchiveSafety(dummyZip, 'resume.docm'),
    (err: Error) => {
      return (err as { code?: string }).code === 'MACRO_DOCUMENT_PROHIBITED';
    }
  );
});

test('upload security: rejects archive with path traversal entries', () => {
  // Construct ZIP local header with "../" traversal entry
  const entryName = '../../evil.sh';
  const nameLen = Buffer.byteLength(entryName);
  const header = Buffer.alloc(30 + nameLen);
  header[0] = 0x50;
  header[1] = 0x4b;
  header[2] = 0x03;
  header[3] = 0x04;
  header.writeUInt16LE(nameLen, 26); // file name length
  header.writeUInt16LE(0, 28);       // extra field length
  header.write(entryName, 30, 'utf8');

  assert.throws(
    () => resumeProcessingService.inspectDocxArchiveSafety(header, 'resume.docx'),
    (err: Error) => {
      return (err as { code?: string }).code === 'MALICIOUS_ARCHIVE_ENTRY';
    }
  );
});

test('upload security: temporary file is guaranteed unlinked after successful operation', async () => {
  let createdPath = '';
  const testBuffer = Buffer.from('Temporary file test payload');

  await resumeProcessingService.withTemporaryFile(testBuffer, 'txt', async (filePath) => {
    createdPath = filePath;
    assert.ok(fs.existsSync(filePath), 'File must exist during operation');
  });

  assert.ok(createdPath.length > 0);
  assert.ok(!fs.existsSync(createdPath), 'File must be purged after operation returns');
});

test('upload security: temporary file is guaranteed unlinked when operation throws error', async () => {
  let createdPath = '';
  const testBuffer = Buffer.from('Temporary file error test');

  await assert.rejects(
    async () => {
      await resumeProcessingService.withTemporaryFile(testBuffer, 'txt', async (filePath) => {
        createdPath = filePath;
        assert.ok(fs.existsSync(filePath));
        throw new Error('Forced operation failure');
      });
    },
    /Forced operation failure/
  );

  assert.ok(createdPath.length > 0);
  assert.ok(!fs.existsSync(createdPath), 'File must be cleaned up even when operation throws');
});

test('upload security: temporary file is guaranteed unlinked when operation times out', async () => {
  let createdPath = '';
  const testBuffer = Buffer.from('Timeout test buffer');

  await assert.rejects(
    async () => {
      await resumeProcessingService.withTemporaryFile(
        testBuffer,
        'txt',
        async (filePath) => {
          createdPath = filePath;
          // Simulate hanging operation longer than 50ms timeout
          await new Promise((r) => setTimeout(r, 100));
          return 'done';
        },
        50 // 50ms test timeout
      );
    },
    (err: Error) => {
      return (err as { code?: string }).code === 'PARSER_TIMEOUT';
    }
  );

  assert.ok(createdPath.length > 0);
  assert.ok(!fs.existsSync(createdPath), 'File must be cleaned up on timeout');
});

test('upload security: enforces concurrency limit for simultaneous parsing operations', async () => {
  const service = resumeProcessingService;
  const originalLimit = service.MAX_CONCURRENT_PARSES;

  // Verify that activeParses is tracked and returns CONCURRENCY_LIMIT_EXCEEDED when saturated
  const dummyBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  
  // Create 5 long-running parses to saturate the limit
  const promises: Promise<unknown>[] = [];
  try {
    for (let i = 0; i < originalLimit; i++) {
      // Simulate saturated parsing
      (service as unknown as { activeParses: number }).activeParses++;
    }

    // 6th parse must immediately reject with 429
    await assert.rejects(
      async () => {
        await service.parseResumeFile(dummyBuffer, 'test.pdf', 'application/pdf');
      },
      (err: Error) => {
        return (err as { code?: string }).code === 'CONCURRENCY_LIMIT_EXCEEDED';
      }
    );
  } finally {
    // Reset active parses
    (service as unknown as { activeParses: number }).activeParses = 0;
  }
});

// -----------------------------------------------------------------------
// 2. API SECURITY, RATE LIMITING & SECURITY HEADERS
// -----------------------------------------------------------------------

test('api security: in-memory sliding-window rate limiter blocks requests exceeding quota', () => {
  resetRateLimits();
  const limiter = createRateLimiter(
    {
      windowMs: 10_000,
      max: 3,
      message: 'Rate limit test exceeded',
    },
    'test-limiter'
  );

  const mockReq = {
    ip: '192.168.1.100',
    headers: { 'x-test-rate-limit': 'true' },
    socket: {},
  } as unknown as Parameters<typeof limiter>[0];

  const headersSet: Record<string, unknown> = {};
  const mockRes = {
    setHeader: (name: string, val: unknown) => {
      headersSet[name] = val;
    },
  } as unknown as Parameters<typeof limiter>[1];

  let nextCalls = 0;
  let lastError: Error | null = null;
  const mockNext = (err?: unknown) => {
    if (err) lastError = err as Error;
    else nextCalls++;
  };

  // Request 1: Allowed
  limiter(mockReq, mockRes, mockNext);
  assert.equal(nextCalls, 1);
  assert.equal(headersSet['RateLimit-Limit'], 3);

  // Request 2: Allowed
  limiter(mockReq, mockRes, mockNext);
  assert.equal(nextCalls, 2);

  // Request 3: Allowed
  limiter(mockReq, mockRes, mockNext);
  assert.equal(nextCalls, 3);

  // Request 4: Exceeded -> Must call next with 429 AppError
  limiter(mockReq, mockRes, mockNext);
  assert.ok(lastError);
  assert.equal((lastError as { statusCode?: number }).statusCode, 429);
  assert.ok(headersSet['Retry-After'] !== undefined);
});

test('api security: Express app sets comprehensive security headers on API responses', async () => {
  const app = await createExpressApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };

  try {
    const res = await fetch(`http://127.0.0.1:${address.port}/api/health`);
    assert.equal(res.status, 200);

    // Verify critical security headers
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-xss-protection'), '1; mode=block');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(res.headers.get('permissions-policy')?.includes('camera=()'));

    // Verify CSP allows AI Studio frame ancestors while restricting arbitrary frames
    const csp = res.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("frame-ancestors 'self'"));
    assert.ok(csp.includes('google.com'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('api security: malformed JSON returns 400 INVALID_JSON_PAYLOAD without stack trace', async () => {
  const app = await createExpressApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };

  try {
    const res = await fetch(`http://127.0.0.1:${address.port}/api/skills/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"resumeText": "invalid JSON payload...', // Intentionally malformed
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'INVALID_JSON_PAYLOAD');
    assert.ok(!JSON.stringify(body).includes('SyntaxError: Unexpected'));
    assert.ok(!JSON.stringify(body).includes('.ts'));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

// -----------------------------------------------------------------------
// 3. PRIVACY & SECRETS PROTECTION
// -----------------------------------------------------------------------

test('privacy: logger sanitizes candidate PII, emails, phones, and bearer tokens', () => {
  const payloadWithPii = {
    fullName: 'Jane Candidate Doe',
    email: 'jane.candidate@example.org',
    phone: '+1 (555) 432-8765',
    streetAddress: '123 Main Street',
    apiKey: 'AIzaSyA_SecretKey123',
    authorization: 'Bearer secret_jwt_token_here',
    resumeText: 'Secret candidate resume text...',
    publicRole: 'Software Engineer',
  };

  const sanitized = sanitizeLogData(payloadWithPii) as Record<string, unknown>;

  assert.equal(sanitized.fullName, '[REDACTED]');
  assert.equal(sanitized.email, '[REDACTED]');
  assert.equal(sanitized.phone, '[REDACTED]');
  assert.equal(sanitized.streetAddress, '[REDACTED]');
  assert.equal(sanitized.apiKey, '[REDACTED]');
  assert.equal(sanitized.authorization, '[REDACTED]');
  assert.equal(sanitized.resumeText, '[REDACTED]');
  assert.equal(sanitized.publicRole, 'Software Engineer');
});

test('privacy: logger deep-redacts standalone email strings embedded in log data', () => {
  const directEmail = 'contact.me@testdomain.com';
  const redacted = sanitizeLogData(directEmail);
  assert.equal(redacted, '[REDACTED_EMAIL]');
});

test('resilience: errorHandler delegates without modifying response when res.headersSent is true', () => {
  let nextCalledWith: unknown = null;
  const mockReq = { method: 'POST', path: '/api/skills/extract', correlationId: 'test-corr-id' } as any;
  const mockRes = {
    headersSent: true,
    statusCode: 408,
    status() {
      throw new Error('Cannot set headers after they are sent to the client');
    },
    json() {
      throw new Error('Cannot set headers after they are sent to the client');
    },
  } as any;
  const nextFn = (err?: unknown) => {
    nextCalledWith = err;
  };

  const sampleError = new AppError('Timeout error after response ended', 504, 'TIMEOUT');
  assert.doesNotThrow(() => {
    errorHandler(sampleError, mockReq, mockRes, nextFn);
  });
  assert.equal(nextCalledWith, sampleError);
});

test('resilience: skillExtractionService timeout and retry constants are strictly bounded within request lifecycle', () => {
  assert.ok(skillExtractionService.TIMEOUT_MS <= 10_000, 'Per-attempt timeout must be <= 10s');
  assert.ok(skillExtractionService.MAX_RETRIES <= 1, 'Max retries must be bounded to <= 1');
  const worstCaseDuration = skillExtractionService.TIMEOUT_MS * (skillExtractionService.MAX_RETRIES + 1) + 2000;
  assert.ok(worstCaseDuration < 30_000, `Worst case duration (${worstCaseDuration}ms) must be under 30s`);
});

// -----------------------------------------------------------------------
// 4. FULL PIPELINE REGRESSION WORKFLOW (END-TO-END)
// -----------------------------------------------------------------------

test('regression: complete upload-to-results pipeline runs deterministically with safe contracts', async () => {
  // Step 1: Text extraction fallback / parsing simulation
  const resumeText = `
    Alex Vance
    alex.vance@example.com
    (555) 234-5678
    Seattle, WA

    PROFESSIONAL SUMMARY
    Senior full-stack engineer with 7+ years of experience architecting distributed cloud systems,
    real-time data pipelines, and responsive frontend applications using TypeScript, React, and Node.js.

    CORE SKILLS
    Languages & Frameworks: TypeScript, React, Node.js, PostgreSQL, Docker, Git, REST APIs.

    EXPERIENCE
    Senior Full-Stack Engineer | CloudTech Solutions | 2021-03 - Present
    - Architected real-time WebSocket telemetry pipeline processing 40,000 events/second.
    - Mentored 4 junior engineers on clean architecture, TypeScript typing, and test-driven development.
    - Reduced database query latency by 45% through query optimization and caching.

    Software Engineer | DataFlow Systems | 2018-06 - 2021-02
    - Developed customer portal web dashboard with interactive analytics using React and PostgreSQL.
    - Refactored legacy queries, improving query performance by 35%.

    EDUCATION
    B.S. in Computer Science | State University of Technology | 2018

    PROJECTS
    Real-Time Telemetry Hub: Distributed event streaming hub with automated failover using TypeScript, React, Docker.
  `;

  // Step 2: Skill & Profile Extraction
  const profile: CandidateProfile = await skillExtractionService.extractProfile(resumeText);
  assert.ok(profile.id);
  assert.ok(profile.skills.length >= 5, `Expected >= 5 extracted skills, got ${profile.skills.length}`);
  assert.ok(profile.skills.some((s) => s.name === 'TypeScript'));
  assert.ok(profile.skills.some((s) => s.name === 'React'));
  assert.ok(profile.skills.some((s) => s.name === 'Node.js'));

  // Step 3: Transparent 10-Point Profile Rating
  const rating = await profileRatingService.calculateProfileRating(profile, 'Full Stack Engineer');
  assert.equal(rating.status, 'evaluated');
  assert.ok(rating.overallScore >= 0 && rating.overallScore <= 10.0);
  assert.equal(rating.rubricVersion.toLowerCase(), 'v1.0.0-phase5-fixed10pt');
  assert.ok(rating.criteria?.relevantSkills.score! <= 3.0);
  assert.ok(rating.criteria?.projectsAndApplication.score! <= 2.0);
  assert.ok(rating.criteria?.experienceOrPracticalWork.score! <= 2.0);
  assert.ok(rating.criteria?.achievementsAndResults.score! <= 1.0);
  assert.ok(rating.criteria?.resumeCompletenessAndClarity.score! <= 2.0);

  // Step 4: Deterministic Job Matching against 52-role benchmark dataset
  const matches = await jobMatchingService.matchJobs(profile);
  assert.equal(matches.length, 52);
  assert.ok(matches[0].matchScore >= matches[1].matchScore, 'Ranked descending');
  assert.ok(matches[0].matchScore >= 70, 'Top match for full-stack engineer should be high');
  assert.ok(matches[0].job.isSample === true, 'Benchmark jobs must be marked isSample');

  // Step 5: Prioritized Personalized Recommendations
  const tips = await improvementTipService.generateTips(profile, {
    rating,
    targetJob: matches[0].job,
    targetRole: matches[0].job.title,
  });
  assert.ok(tips.length >= 3 && tips.length <= 5);
  for (const tip of tips) {
    assert.ok(tip.id);
    assert.ok(['high', 'medium', 'low'].includes(tip.priority));
    assert.ok(tip.observedWeakness.length > 5);
    assert.ok(tip.whyItMatters.length > 5);
    assert.ok(tip.actionableStep.length > 5);
    if (tip.skillGapType) {
      assert.ok(['absent', 'not_demonstrated', 'not_applicable'].includes(tip.skillGapType));
    }
  }
});
