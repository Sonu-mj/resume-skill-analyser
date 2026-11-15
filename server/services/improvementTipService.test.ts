/**
 * @file server/services/improvementTipService.test.ts
 * Unit tests for Phase 6 Profile Improvement Recommendations Service.
 * Tests:
 * 1. Missing skills: clear distinction between absent skills and not demonstrated skills.
 * 2. Weak project descriptions: short narratives, minimal tech stacks.
 * 3. Incomplete resumes: graceful handling of insufficient evidence without inventing false weaknesses.
 * 4. Absent experience evidence: duties lacking measurable impact, sparse responsibilities.
 * 5. Invalid model output: safe fallback and resistance to fabrication/promises.
 * 6. Bounded counts (3–5 tips) and priority sorting.
 * 7. Determinism across repeated runs.
 */

process.env.NODE_ENV = 'test';

import test from 'node:test';
import assert from 'node:assert/strict';
import { improvementTipService, ImprovementTipSchema } from './improvementTipService.ts';
import { CandidateProfile, JobListing } from '../../shared/types.ts';

const SAMPLE_JOB: JobListing = {
  id: 'job-dev-1',
  title: 'Full Stack Engineer',
  company: 'CloudScale Technologies',
  location: 'Remote',
  employmentType: 'full-time',
  experienceLevel: 'mid',
  description: 'Looking for a Full Stack Engineer experienced with TypeScript, React, Node.js, and Docker.',
  requiredSkills: ['TypeScript', 'React', 'Node.js', 'Docker', 'PostgreSQL'],
  isSample: true,
};

const BASE_PROFILE: CandidateProfile = {
  id: 'cand-base-1',
  fullName: 'Marcus Bell',
  email: 'marcus@example.com',
  summary: 'Software engineer passionate about building reliable cloud applications and web tools.',
  skills: [
    { name: 'TypeScript', category: 'technical', isExplicit: true, evidenceSnippet: 'Built internal microservices using TypeScript' },
    { name: 'React', category: 'technical', isExplicit: true, evidenceSnippet: 'Implemented dynamic dashboard components in React' },
    { name: 'Node.js', category: 'technical', isExplicit: true, evidenceSnippet: 'Authored REST APIs and middleware with Node.js' },
    // PostgreSQL is listed in skills but has NO evidenceSnippet and is not mentioned in projects/experience
    { name: 'PostgreSQL', category: 'technical', isExplicit: false },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'Apex Systems',
      position: 'Junior Software Engineer',
      startDate: '2023-01',
      endDate: 'Present',
      isCurrentRole: true,
      responsibilities: [
        'Maintained web services and resolved issue tickets.',
        'Participated in daily standups and sprint planning.',
      ],
      skillsUsed: ['TypeScript', 'Node.js'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'City University',
      degree: 'B.S. in Computer Science',
      fieldOfStudy: 'Computer Science',
      endDate: '2022',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'TaskFlow Application',
      description: 'Web application.', // Very short description (< 45 chars)
      technologies: ['React'], // Minimal tech stack (< 2 technologies)
    },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

test('missing skills: correctly distinguishes between absent skills and not demonstrated skills', async () => {
  // Docker is in SAMPLE_JOB.requiredSkills but NOT in BASE_PROFILE.skills -> ABSENT
  // PostgreSQL is in BASE_PROFILE.skills but has no evidence snippet and not in projects/experience -> NOT DEMONSTRATED
  const tips = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);

  assert.ok(tips.length >= 3 && tips.length <= 5, `Expected 3–5 tips, got ${tips.length}`);

  // 1. Verify absent skill tip for Docker
  const absentDockerTip = tips.find((t) => t.id.includes('absent-docker'));
  assert.ok(absentDockerTip, 'Expected absent skill tip for Docker');
  assert.equal(absentDockerTip?.skillGapType, 'absent');
  assert.equal(absentDockerTip?.category, 'skills');
  assert.equal(absentDockerTip?.priority, 'high');
  assert.ok(absentDockerTip?.observedWeakness.includes('missing from your competencies'));
  assert.ok(absentDockerTip?.actionableStep.includes('Docker'));
  assert.ok(!absentDockerTip?.actionableStep.toLowerCase().includes('guarantee'));

  // 2. Verify not demonstrated skill tip for PostgreSQL
  const notDemonstratedPgTip = tips.find((t) => t.id.includes('not-demonstrated-postgresql'));
  assert.ok(notDemonstratedPgTip, 'Expected not demonstrated skill tip for PostgreSQL');
  assert.equal(notDemonstratedPgTip?.skillGapType, 'not_demonstrated');
  assert.equal(notDemonstratedPgTip?.category, 'skills');
  assert.equal(notDemonstratedPgTip?.priority, 'medium');
  assert.ok(notDemonstratedPgTip?.observedWeakness.includes('claimed as a skill but is not demonstrated'));
});

test('weak project descriptions: flags brief narratives and minimal tech stacks', async () => {
  const tips = await improvementTipService.generateTips(BASE_PROFILE, {
    targetJob: SAMPLE_JOB,
  });

  // Check for project detail tip
  const detailTip = tips.find((t) => t.id.includes('tip-project-detail'));
  assert.ok(detailTip, 'Expected tip for brief project description');
  assert.equal(detailTip?.category, 'projects');
  assert.ok(detailTip?.observedWeakness.includes('Brief project narrative'));
  assert.ok(detailTip?.whyItMatters.length > 10);
  assert.ok(detailTip?.actionableStep.length > 10);

  // Check for project tech stack tip
  const techTip = tips.find((t) => t.id.includes('tip-project-tech'));
  assert.ok(techTip, 'Expected tip for minimal project tech stack');
  assert.equal(techTip?.category, 'projects');
  assert.ok(techTip?.observedWeakness.includes('Minimal technology stack'));
});

test('incomplete resumes: handles insufficient evidence gracefully without inventing false weaknesses', async () => {
  const incompleteProfile: CandidateProfile = {
    id: 'cand-empty',
    fullName: 'Unknown',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const tips = await improvementTipService.generateTips(incompleteProfile);

  // Insufficient evidence must return single clear guidance tip, NOT invented weaknesses
  assert.equal(tips.length, 1);
  assert.equal(tips[0].id, 'tip-insufficient-evidence');
  assert.equal(tips[0].priority, 'high');
  assert.equal(tips[0].skillGapType, 'not_applicable');
  assert.ok(tips[0].title.includes('Provide Substantive Resume Information'));
  assert.ok(tips[0].actionableStep.includes('Add structured sections'));
  assert.ok(tips[0].whyItMatters.includes('Personalized improvement recommendations require documented skills'));
});

test('absent experience evidence: detects duties lacking measurable impact or outcomes', async () => {
  const tips = await improvementTipService.generateTips(BASE_PROFILE, {
    targetRole: 'Full Stack Developer',
  });

  const impactTip = tips.find((t) => t.id.includes('tip-exp-measurable-impact'));
  assert.ok(impactTip, 'Expected tip advising on connecting duties to concrete outcomes');
  assert.equal(impactTip?.category, 'experience');
  assert.ok(impactTip?.observedWeakness.includes('without verifiable impact metrics'));
  
  // Anti-fabrication check: must not advise making up metrics or numbers
  const actionable = impactTip?.actionableStep.toLowerCase() || '';
  assert.ok(!actionable.includes('invent numbers'));
  assert.ok(!actionable.includes('make up'));
  assert.ok(!actionable.includes('fabricate'));
  assert.ok(actionable.includes('without exaggerating'));
});

test('invalid model output: handles malformed responses and rejects forbidden promises', async () => {
  // Test schema validation directly on an invalid tip object
  const invalidTip = {
    id: '', // Empty ID
    category: 'unknown_cat',
    priority: 'ultra',
    title: 'X',
  };

  assert.throws(() => {
    ImprovementTipSchema.parse(invalidTip);
  });

  // Verify that tips created by service always satisfy strict ImprovementTipSchema
  const tips = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);
  for (const tip of tips) {
    const validated = ImprovementTipSchema.parse(tip);
    assert.equal(validated.id, tip.id);
    assert.ok(validated.actionableSteps.length >= 1);
    assert.ok(validated.supportingEvidence.length >= 3);
  }
});

test('count bounds: always produces between 3 and 5 tips when sufficient evidence exists', async () => {
  const tips = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);
  assert.ok(tips.length >= 3, `Expected at least 3 tips, got ${tips.length}`);
  assert.ok(tips.length <= 5, `Expected at most 5 tips, got ${tips.length}`);

  // Verify priority ordering: high appears before or alongside medium/low
  const priorityScores = { high: 3, medium: 2, low: 1 };
  for (let i = 0; i < tips.length - 1; i++) {
    const currentScore = priorityScores[tips[i].priority];
    const nextScore = priorityScores[tips[i + 1].priority];
    assert.ok(currentScore >= nextScore, `Tip ${i} (${tips[i].priority}) should have >= priority than ${i + 1} (${tips[i + 1].priority})`);
  }
});

test('anti-fabrication & anti-guarantee guardrails across all recommendations', async () => {
  const tips = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);

  for (const tip of tips) {
    const allText = `${tip.title} ${tip.description} ${tip.actionableStep} ${tip.whyItMatters}`.toLowerCase();
    assert.ok(!allText.includes('guarantee higher score'), 'Must not promise higher score');
    assert.ok(!allText.includes('guaranteed employment'), 'Must not promise employment');
    assert.ok(!allText.includes('guarantee a job'), 'Must not guarantee a job');
    assert.ok(!allText.includes('fabricate'), 'Must not encourage fabrication');
    assert.ok(!allText.includes('fake credential'), 'Must not encourage fake credentials');
  }
});

test('deterministic consistency: repeated runs produce identical IDs, order, and content', async () => {
  const run1 = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);
  const run2 = await improvementTipService.generateTips(BASE_PROFILE, SAMPLE_JOB);

  assert.equal(run1.length, run2.length);
  for (let i = 0; i < run1.length; i++) {
    assert.equal(run1[i].id, run2[i].id);
    assert.equal(run1[i].priority, run2[i].priority);
    assert.equal(run1[i].category, run2[i].category);
    assert.equal(run1[i].skillGapType, run2[i].skillGapType);
    assert.equal(run1[i].title, run2[i].title);
    assert.equal(run1[i].actionableStep, run2[i].actionableStep);
  }
});
