/**
 * @file server/routes/api.test.ts
 * Integration unit tests verifying versioned API endpoints, validation, and correlation IDs.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createExpressApp } from '../../server.ts';

test('health endpoint responds on both /api/health and /api/v1/health with correlationId', async () => {
  const app = await createExpressApp();

  // Test /api/health
  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'GET',
      url: '/api/health',
      headers: { 'x-correlation-id': 'test-corr-id-101' },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { status: string; correlationId?: string }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.status, 'healthy');
          assert.equal(data.correlationId, 'test-corr-id-101');
          assert.equal(res.headers['x-correlation-id'], 'test-corr-id-101');
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });

  // Test /api/v1/health
  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'GET',
      url: '/api/v1/health',
      headers: {},
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { status: string; correlationId?: string }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.status, 'healthy');
          assert.ok(data.correlationId);
          assert.equal(res.headers['x-correlation-id'], data.correlationId);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/v1/skills/extract rejects invalid payload with 400 VALIDATION_ERROR', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/v1/skills/extract',
      headers: {
        'content-type': 'application/json',
      },
      body: { resumeText: 'short' }, // Invalid: < 10 characters
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { success: boolean; error: { code: string; correlationId?: string } }) {
        try {
          assert.equal(res.statusCode, 400);
          assert.equal(data.success, false);
          assert.equal(data.error.code, 'VALIDATION_ERROR');
          assert.ok(data.error.correlationId);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/v1/skills/extract returns 200 with CandidateProfile and normalized skills', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/v1/skills/extract',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        resumeText:
          'Alex Vance - Lead Systems Engineer with 8 years of React, TypeScript, and Docker experience.',
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: {
        success: boolean;
        data: {
          profile: { fullName: string; skills: Array<{ name: string; category: string }> };
          skills: Array<{ name: string; category: string }>;
        };
        correlationId?: string;
      }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.ok(data.data.profile);
          assert.ok(Array.isArray(data.data.skills));
          assert.ok(data.data.skills.some((s) => s.name === 'React' || s.name === 'TypeScript'));
          assert.ok(data.correlationId);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('GET /api/v1/jobs/benchmark returns 200 with at least 50 sample jobs', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'GET',
      url: '/api/v1/jobs/benchmark',
      headers: {},
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { success: boolean; data: Array<{ id: string; title: string; isSample?: boolean }> }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.ok(Array.isArray(data.data));
          assert.ok(data.data.length >= 50);
          assert.equal(data.data[0].isSample, true);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/v1/jobs/match returns 200 with ranked JobMatchResults', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/v1/jobs/match',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        profile: {
          id: 'p-match-test',
          fullName: 'Jordan Taylor',
          skills: [
            { name: 'React', category: 'technical' },
            { name: 'TypeScript', category: 'technical' },
          ],
          experience: [],
          education: [],
          projects: [],
        },
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: {
        success: boolean;
        data: Array<{
          jobId: string;
          matchScore: number;
          matchedSkills: string[];
          scoreBreakdown: { skillOverlap: number };
        }>;
      }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.ok(Array.isArray(data.data));
          assert.ok(data.data.length >= 50);
          assert.ok(typeof data.data[0].matchScore === 'number');
          assert.ok(typeof data.data[0].scoreBreakdown.skillOverlap === 'number');
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/v1/profile/rate returns 200 with 10-point ProfileRating evaluation', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/v1/profile/rate',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        profile: {
          id: 'p-rate-test',
          fullName: 'Avery Morgan',
          email: 'avery@example.com',
          summary: 'Frontend Engineer with 3 years building React applications.',
          skills: [
            { name: 'React', category: 'technical', evidenceSnippet: 'Built SPA dashboards' },
            { name: 'TypeScript', category: 'technical', evidenceSnippet: 'Typed web apps' },
            { name: 'Docker', category: 'tool' },
          ],
          experience: [
            {
              id: 'exp-1',
              company: 'WebWorks',
              position: 'Frontend Developer',
              startDate: '2022',
              responsibilities: ['Developed React components', 'Boosted performance by 25%'],
            },
          ],
          education: [
            {
              id: 'edu-1',
              institution: 'Tech University',
              degree: 'BS in Computer Science',
            },
          ],
          projects: [
            {
              id: 'proj-1',
              title: 'Telemetry UI',
              description: 'Dashboard with 10k users',
              technologies: ['React', 'TypeScript'],
            },
          ],
        },
        targetRole: 'Frontend Developer',
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: {
        success: boolean;
        data: {
          overallScore: number;
          rubricVersion: string;
          status: string;
          criteria: {
            relevantSkills: { score: number; maxScore: number };
            projectsAndApplication: { score: number; maxScore: number };
          };
        };
        correlationId?: string;
      }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.ok(data.data.overallScore >= 0 && data.data.overallScore <= 10.0);
          assert.equal(data.data.status, 'evaluated');
          assert.ok(data.data.rubricVersion);
          assert.ok(data.data.criteria.relevantSkills.score <= 3.0);
          assert.ok(data.data.criteria.projectsAndApplication.score <= 2.0);
          assert.ok(data.correlationId);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/v1/recommendations returns 200 with 3-5 prioritized recommendations', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/v1/recommendations',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        profile: {
          id: 'cand-rec-test',
          fullName: 'Taylor Morgan',
          summary: 'Software engineer building web apps with React and TypeScript.',
          skills: [
            { name: 'TypeScript', category: 'technical', isExplicit: true, evidenceSnippet: 'Built internal tools' },
            { name: 'React', category: 'technical', isExplicit: true, evidenceSnippet: 'Developed web dashboards' },
            { name: 'Node.js', category: 'technical', isExplicit: true, evidenceSnippet: 'Built REST APIs' },
            { name: 'Docker', category: 'tool', isExplicit: false }, // undemonstrated
          ],
          experience: [
            {
              id: 'exp-1',
              company: 'Cloud Innovators',
              position: 'Software Developer',
              startDate: '2023',
              endDate: 'Present',
              responsibilities: ['Maintained web services and fixed bugs'],
            },
          ],
          education: [
            {
              id: 'edu-1',
              institution: 'Tech University',
              degree: 'BS in Computer Science',
            },
          ],
          projects: [
            {
              id: 'proj-1',
              title: 'Telemetry UI',
              description: 'Dashboard with 10k users',
              technologies: ['React', 'TypeScript'],
            },
          ],
        },
        targetRole: 'Full Stack Engineer',
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: {
        success: boolean;
        data: Array<{
          id: string;
          category: string;
          priority: string;
          title: string;
          observedWeakness: string;
          whyItMatters: string;
          actionableStep: string;
          actionableSteps: string[];
          supportingEvidence: string;
          evidenceBasis: string;
          skillGapType?: string;
        }>;
        correlationId?: string;
      }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.ok(Array.isArray(data.data));
          assert.ok(data.data.length >= 3 && data.data.length <= 5);
          const first = data.data[0];
          assert.ok(first.id);
          assert.ok(first.priority);
          assert.ok(first.category);
          assert.ok(first.title);
          assert.ok(first.observedWeakness);
          assert.ok(first.whyItMatters);
          assert.ok(first.actionableStep);
          assert.ok(data.correlationId);
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/resume/upload parses valid PDF document via base64 fallback', async () => {
  const app = await createExpressApp();
  const validPdfBase64 = Buffer.from(
    `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n4 0 obj << /Length 120 >> stream\nBT /F1 12 Tf 72 720 Td (Morgan Reed - Senior Infrastructure Engineer) Tj ET\nendstream endobj\n5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000244 00000 n \n0000000415 00000 n \ntrailer << /Size 6 /Root 1 0 R >>\nstartxref\n482\n%%EOF`
  ).toString('base64');

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/resume/upload',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        fileName: 'morgan_reed_resume.pdf',
        mimeType: 'application/pdf',
        fileBase64: validPdfBase64,
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { success: boolean; data: { fileName: string; detectedFormat: string; sanitizedText: string } }) {
        try {
          assert.equal(res.statusCode, 200);
          assert.equal(data.success, true);
          assert.equal(data.data.fileName, 'morgan_reed_resume.pdf');
          assert.equal(data.data.detectedFormat, 'pdf');
          assert.ok(data.data.sanitizedText.includes('Morgan Reed'));
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/resume/upload rejects missing file payload with 400 MISSING_FILE', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/resume/upload',
      headers: {
        'content-type': 'application/json',
      },
      body: {},
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { success: boolean; error: { code: string; message: string } }) {
        try {
          assert.equal(res.statusCode, 400);
          assert.equal(data.success, false);
          assert.equal(data.error.code, 'MISSING_FILE');
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

test('POST /api/resume/upload rejects unsupported extension with 400 UNSUPPORTED_EXTENSION', async () => {
  const app = await createExpressApp();

  await new Promise<void>((resolve, reject) => {
    const req = {
      method: 'POST',
      url: '/api/resume/upload',
      headers: {
        'content-type': 'application/json',
      },
      body: {
        fileName: 'resume.png',
        mimeType: 'image/png',
        fileBase64: Buffer.from('fake-png-bytes').toString('base64'),
      },
    };
    const res = {
      statusCode: 200,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) {
        this.headers[k.toLowerCase()] = v;
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(data: { success: boolean; error: { code: string } }) {
        try {
          assert.equal(res.statusCode, 400);
          assert.equal(data.success, false);
          assert.equal(data.error.code, 'UNSUPPORTED_EXTENSION');
          resolve();
        } catch (err) {
          reject(err);
        }
      },
    };
    // @ts-expect-error simulated request
    app.handle(req, res);
  });
});

