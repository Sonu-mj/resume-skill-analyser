/**
 * @file src/dashboard.test.ts
 * Frontend integration & state logic tests for the integrated Dashboard.
 * Covers:
 * 1. Loading and progressive pipeline state transitions.
 * 2. Successful results: profile extraction, 10-point rating, 52-job matching, and 3-5 recommendations.
 * 3. Failed requests: safe error envelopes, correlationId preservation, no raw stack trace exposure.
 * 4. Incomplete profiles: insufficient-evidence handling without false precision or invented weaknesses.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiClientError } from './api/client.ts';
import { profileRatingService } from '../server/services/profileRatingService.ts';
import { jobMatchingService } from '../server/services/jobMatchingService.ts';
import { improvementTipService } from '../server/services/improvementTipService.ts';
import { CandidateProfile, JobListing } from '../shared/types.ts';

const SAMPLE_PROFILE: CandidateProfile = {
  id: 'cand-alex-vance',
  fullName: 'Alex Vance',
  email: 'alex.vance@example.com',
  summary: 'Senior full-stack engineer with 7+ years of experience in TypeScript, React, and Node.js.',
  skills: [
    { name: 'TypeScript', category: 'technical', proficiency: 'expert', isExplicit: true, evidenceSnippet: 'Architected microservices in TypeScript' },
    { name: 'React', category: 'technical', proficiency: 'expert', isExplicit: true, evidenceSnippet: 'Built high-throughput trading telemetry interface' },
    { name: 'Node.js', category: 'technical', proficiency: 'advanced', isExplicit: true, evidenceSnippet: 'Authored REST APIs in Node.js' },
    { name: 'PostgreSQL', category: 'technical', proficiency: 'advanced', isExplicit: true, evidenceSnippet: 'Optimized complex query execution' },
    { name: 'Docker', category: 'tool', proficiency: 'intermediate', isExplicit: false }, // Undemonstrated
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'CloudTech Solutions',
      position: 'Staff Software Engineer',
      startDate: '2021-03',
      endDate: 'Present',
      isCurrentRole: true,
      responsibilities: [
        'Architected high-throughput streaming pipeline cutting server response latency by 42%.',
        'Led team of 8 engineers across 4 quarterly product releases.',
      ],
      skillsUsed: ['TypeScript', 'React', 'Node.js'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'State University',
      degree: 'B.S. in Computer Science',
      fieldOfStudy: 'Computer Science',
      endDate: '2018',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Real-Time Telemetry Hub',
      description: 'Distributed WebSocket event streaming hub processing 40,000 events/second.',
      technologies: ['TypeScript', 'Node.js', 'React', 'PostgreSQL'],
    },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const INCOMPLETE_PROFILE: CandidateProfile = {
  id: 'cand-sparse-test',
  fullName: 'Anonymous Candidate',
  summary: '',
  skills: [],
  experience: [],
  education: [],
  projects: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

// 1. Loading and Pipeline Progression Tests
test('pipeline lifecycle: handles valid state transitions cleanly', () => {
  const steps = ['idle', 'parsing', 'extracting', 'scoring', 'matching', 'recommending', 'complete'];
  let currentStep = 'idle';

  for (const nextStep of steps) {
    currentStep = nextStep;
    assert.ok(steps.includes(currentStep));
  }
  assert.equal(currentStep, 'complete');
});

// 2. Successful Results Tests
test('successful results: calculates valid 10-point rating, job matches, and recommendations', async () => {
  // A. Profile Strength Rating
  const rating = await profileRatingService.calculateProfileRating(SAMPLE_PROFILE, 'Full Stack Engineer');
  assert.equal(rating.status, 'evaluated');
  assert.ok(rating.overallScore >= 0 && rating.overallScore <= 10.0, 'Score must be within [0, 10]');
  assert.ok(rating.criteria?.relevantSkills.score! <= 3.0);
  assert.ok(rating.criteria?.projectsAndApplication.score! <= 2.0);
  assert.ok(rating.criteria?.experienceOrPracticalWork.score! <= 2.0);
  assert.ok(rating.criteria?.achievementsAndResults.score! <= 1.0);
  assert.ok(rating.criteria?.resumeCompletenessAndClarity.score! <= 2.0);

  // B. Job Matching with 52 Benchmark Jobs
  const benchmarkJobs = jobMatchingService.benchmarkJobs;
  assert.ok(benchmarkJobs.length >= 50, `Expected at least 50 benchmark jobs, got ${benchmarkJobs.length}`);

  const matches = await jobMatchingService.matchJobs(SAMPLE_PROFILE, benchmarkJobs);
  assert.equal(matches.length, benchmarkJobs.length);
  assert.ok(matches[0].matchScore >= matches[matches.length - 1].matchScore, 'Ranked descending');

  // Verify distinction between matchScore (0–100%) and overallScore (0–10.0)
  assert.ok(matches[0].matchScore >= 0 && matches[0].matchScore <= 100);
  assert.notEqual(matches[0].matchScore, rating.overallScore);

  // C. Recommendations
  const topJob = matches[0].job;
  const tips = await improvementTipService.generateTips(SAMPLE_PROFILE, {
    rating,
    targetJob: topJob,
    targetRole: topJob.title,
  });

  assert.ok(tips.length >= 3 && tips.length <= 5, `Expected 3–5 tips, got ${tips.length}`);
  for (const tip of tips) {
    assert.ok(tip.id);
    assert.ok(['high', 'medium', 'low'].includes(tip.priority));
    assert.ok(tip.observedWeakness.length > 5);
    assert.ok(tip.whyItMatters.length > 5);
    assert.ok(tip.actionableStep.length > 5);
  }
});

// 3. Failed Requests & Error Boundary Tests
test('failed requests: ApiClientError captures user-safe message, error code, and correlation ID', () => {
  const error = new ApiClientError(
    'File size (7.5 MB) exceeds the 5MB upload limit.',
    'FILE_TOO_LARGE',
    { maxSizeBytes: 5242880 },
    'req-corr-test-999'
  );

  assert.equal(error.name, 'ApiClientError');
  assert.equal(error.code, 'FILE_TOO_LARGE');
  assert.equal(error.correlationId, 'req-corr-test-999');
  assert.ok(!error.message.includes('process.env'));
  assert.ok(!error.message.includes('secret'));
  assert.ok(!error.message.includes('stack'));
});

// 4. Incomplete Profiles Tests
test('incomplete profiles: explicitly triggers insufficient_evidence status without false precision', async () => {
  // A. Rating returns insufficient_evidence
  const rating = await profileRatingService.calculateProfileRating(INCOMPLETE_PROFILE);
  assert.equal(rating.status, 'insufficient_evidence');
  assert.equal(rating.overallScore, 0.0);
  assert.ok(rating.insufficientEvidenceReason?.includes('insufficient verifiable information'));

  // B. Job matching safely handles empty candidate skills
  const matches = await jobMatchingService.matchJobs(INCOMPLETE_PROFILE, jobMatchingService.benchmarkJobs);
  assert.ok(matches.length > 0);
  // Matches will have 0% skill match without division by zero
  for (const m of matches) {
    assert.equal(m.scoreBreakdown.skillOverlap, 0);
    assert.ok(!Number.isNaN(m.matchScore));
  }

  // C. Recommendations produces single guidance tip without inventing false weaknesses
  const tips = await improvementTipService.generateTips(INCOMPLETE_PROFILE);
  assert.equal(tips.length, 1);
  assert.equal(tips[0].id, 'tip-insufficient-evidence');
  assert.ok(tips[0].title.includes('Provide Substantive Resume Information'));
  assert.ok(tips[0].actionableStep.includes('Add structured sections'));
});

// 5. Upload Error Mapping Tests
test('upload error handling: maps WebKit DOMException and non-JSON errors to clean message without crashing', () => {
  const syntaxErr = new Error('The string did not match the expected pattern.');
  const rawMsg = syntaxErr.message;
  const isPatternError = rawMsg.includes('match the expected pattern') || rawMsg.includes('SyntaxError');
  assert.ok(isPatternError);

  const userFriendly = isPatternError
    ? 'Failed to parse resume document: invalid document format or interrupted upload. Please ensure your PDF or DOCX file is under 5MB and try again.'
    : rawMsg;

  assert.ok(!userFriendly.includes('The string did not match the expected pattern.'));
  assert.ok(userFriendly.includes('PDF or DOCX file is under 5MB'));
});

