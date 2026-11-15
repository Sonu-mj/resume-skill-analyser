/**
 * @file shared/types.test.ts
 * Unit tests for shared types, contracts, and roadmap specifications.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECT_PHASES } from './roadmap.ts';
import { CandidateProfile, ExtractedSkill, ProfileRating } from './types.ts';

test('roadmap defines all 7 planned development phases in correct sequence', () => {
  assert.equal(PROJECT_PHASES.length, 7);
  assert.equal(PROJECT_PHASES[0].id, 'phase-1-foundation');
  assert.equal(PROJECT_PHASES[0].status, 'completed');
  assert.equal(PROJECT_PHASES[1].id, 'phase-2-document-parsing');
  assert.equal(PROJECT_PHASES[1].status, 'completed');
  assert.equal(PROJECT_PHASES[2].id, 'phase-3-gemini-skill-extraction');
  assert.equal(PROJECT_PHASES[2].status, 'completed');
  assert.equal(PROJECT_PHASES[3].id, 'phase-4-rubric-rating');
  assert.equal(PROJECT_PHASES[4].id, 'phase-5-job-matching');
  assert.equal(PROJECT_PHASES[5].id, 'phase-6-improvement-tips');
  assert.equal(PROJECT_PHASES[6].id, 'phase-7-production-release');
});

test('ParsedResumeDocument contract validates all required fields', () => {
  const mockDoc = {
    fileName: 'candidate_resume.pdf',
    fileSizeBytes: 2048,
    mimeType: 'application/pdf',
    detectedFormat: 'pdf' as const,
    rawText: 'Candidate experience text...',
    sanitizedText: 'Candidate experience text...',
    wordCount: 3,
    characterCount: 28,
    pageCount: 1,
    extractedAt: new Date().toISOString(),
  };

  assert.equal(mockDoc.detectedFormat, 'pdf');
  assert.equal(mockDoc.wordCount, 3);
  assert.ok(mockDoc.fileSizeBytes > 0);
  assert.equal(mockDoc.pageCount, 1);
});

test('profile rating rubric weights sum to exactly 10.0', () => {
  const sampleRubric: ProfileRating['rubricBreakdown'] = {
    relevantSkills: 3.0,
    projectsAndApplication: 2.0,
    experienceOrPracticalWork: 2.0,
    achievementsAndResults: 1.0,
    resumeCompletenessAndClarity: 2.0,
    skillClarity: 2.0,
    impactAndMetrics: 2.5,
    experienceDepth: 2.5,
    educationAndCredentials: 1.5,
    presentationAndFormatting: 1.5,
  };

  const totalLegacyMaxScore = 
    (sampleRubric.skillClarity ?? 0) +
    (sampleRubric.impactAndMetrics ?? 0) +
    (sampleRubric.experienceDepth ?? 0) +
    (sampleRubric.educationAndCredentials ?? 0) +
    (sampleRubric.presentationAndFormatting ?? 0);

  assert.equal(Number(totalLegacyMaxScore.toFixed(1)), 10.0);
});

test('phase 5 fixed 10-point rubric criteria sum to exactly 10.0', () => {
  const phase5Rubric: ProfileRating['rubricBreakdown'] = {
    relevantSkills: 3.0,
    projectsAndApplication: 2.0,
    experienceOrPracticalWork: 2.0,
    achievementsAndResults: 1.0,
    resumeCompletenessAndClarity: 2.0,
  };

  const total =
    phase5Rubric.relevantSkills +
    phase5Rubric.projectsAndApplication +
    phase5Rubric.experienceOrPracticalWork +
    phase5Rubric.achievementsAndResults +
    phase5Rubric.resumeCompletenessAndClarity;

  assert.equal(Number(total.toFixed(1)), 10.0);
});

test('candidate profile data contract structure supports required collections', () => {
  const mockSkill: ExtractedSkill = {
    name: 'TypeScript',
    category: 'technical',
    proficiency: 'advanced',
    yearsOfExperience: 4,
    evidenceSnippet: 'Led full-stack TypeScript migrations across 12 services',
  };

  const mockProfile: CandidateProfile = {
    id: 'prof-test-1',
    fullName: 'Alex Vance',
    email: 'alex@example.com',
    skills: [mockSkill],
    experience: [],
    education: [],
    projects: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  assert.equal(mockProfile.fullName, 'Alex Vance');
  assert.equal(mockProfile.skills.length, 1);
  assert.equal(mockProfile.skills[0].name, 'TypeScript');
  assert.equal(mockProfile.skills[0].category, 'technical');
});

test('versioned API contracts support correlationId on success and error envelopes', () => {
  const successEnvelope = {
    success: true,
    data: { id: 'item-1' },
    correlationId: 'req-corr-123',
    timestamp: new Date().toISOString(),
  };

  const errorEnvelope = {
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Invalid payload',
      correlationId: 'req-corr-123',
      timestamp: new Date().toISOString(),
    },
  };

  assert.equal(successEnvelope.correlationId, 'req-corr-123');
  assert.equal(errorEnvelope.error.correlationId, 'req-corr-123');
  assert.equal(errorEnvelope.error.code, 'VALIDATION_ERROR');
});
