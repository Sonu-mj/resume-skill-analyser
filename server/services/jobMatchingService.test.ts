/**
 * @file server/services/jobMatchingService.test.ts
 * Unit tests for Phase 4 Deterministic Job Matching Engine.
 * Tests exact matches, partial matches, no matches, skill aliases, duplicate skills,
 * empty requirements, missing profile data, equal scores, and stable tie-breaking sort order.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { jobMatchingService } from './jobMatchingService.ts';
import { CandidateProfile, JobListing } from '../../shared/types.ts';

const BASE_CANDIDATE: CandidateProfile = {
  id: 'cand-001',
  fullName: 'Morgan Lee',
  email: 'morgan.lee@example.com',
  summary: 'Junior Frontend Engineer with strong React and TypeScript foundation.',
  skills: [
    { name: 'React', category: 'technical', isExplicit: true, yearsOfExperience: 2 },
    { name: 'TypeScript', category: 'technical', isExplicit: true, yearsOfExperience: 2 },
    { name: 'JavaScript', category: 'technical', isExplicit: true, yearsOfExperience: 3 },
    { name: 'HTML5', category: 'technical', isExplicit: true },
    { name: 'CSS3', category: 'technical', isExplicit: true },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'TechStart Inc',
      position: 'Junior Frontend Developer',
      startDate: '2023-01',
      endDate: '2025-01',
      isCurrentRole: false,
      responsibilities: ['Developed accessible React components'],
      skillsUsed: ['React', 'TypeScript'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'State University',
      degree: 'BS Computer Science',
      startDate: '2019',
      endDate: '2023',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Interactive Dashboard',
      description: 'Responsive telemetry dashboard in React and Tailwind',
      technologies: ['React', 'TypeScript', 'Tailwind CSS'],
    },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

test('benchmarkJobs catalog contains at least 50 realistic and clearly labeled sample roles', () => {
  const catalog = jobMatchingService.benchmarkJobs;
  assert.ok(catalog.length >= 50, `Expected at least 50 sample jobs, got ${catalog.length}`);
  for (const job of catalog) {
    assert.ok(job.id);
    assert.ok(job.title);
    assert.ok(job.company.includes('Sample') || job.company.includes('Benchmark'));
    assert.equal(job.isSample, true);
    assert.ok(Array.isArray(job.requiredSkills));
    assert.ok(job.requiredSkills.length > 0);
  }
});

test('exact match: candidate matching 100% of required skills scores high with zero missing skills', async () => {
  const perfectJob: JobListing = {
    id: 'test-exact-01',
    isSample: true,
    title: 'Junior React Specialist',
    company: 'Sample Labs',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'React UI position',
    requiredSkills: ['React', 'TypeScript', 'HTML5', 'CSS3'],
    preferredSkills: ['Tailwind CSS'],
  };

  const results = await jobMatchingService.matchJobs(BASE_CANDIDATE, [perfectJob]);
  assert.equal(results.length, 1);

  const match = results[0];
  assert.equal(match.jobId, 'test-exact-01');
  assert.equal(match.missingSkills.length, 0);
  assert.equal(match.scoreBreakdown.skillOverlap, 100);
  assert.ok(match.matchScore >= 95, `Expected score >= 95 for exact match, got ${match.matchScore}`);
  assert.ok(match.analysisSummary.includes('4 of 4 required skills matched'));
});

test('partial match: accurately calculates baseline percentage and identifies missing skills', async () => {
  const partialJob: JobListing = {
    id: 'test-partial-01',
    isSample: true,
    title: 'Full Stack Engineer',
    company: 'Sample Cloud',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Full stack role',
    requiredSkills: ['React', 'TypeScript', 'Docker', 'PostgreSQL'], // Candidate lacks Docker and PostgreSQL
  };

  const results = await jobMatchingService.matchJobs(BASE_CANDIDATE, [partialJob]);
  const match = results[0];

  assert.equal(match.jobId, 'test-partial-01');
  assert.deepEqual(match.matchedSkills, ['React', 'TypeScript']);
  assert.deepEqual(match.missingSkills, ['Docker', 'PostgreSQL']);
  assert.equal(match.scoreBreakdown.skillOverlap, 50); // 2 of 4 = 50%
  assert.ok(match.analysisSummary.includes('2 of 4 required skills matched'));
  assert.ok(match.analysisSummary.includes('Missing competencies: Docker, PostgreSQL'));
});

test('no match: candidate with orthogonal skills gets 0% skill overlap', async () => {
  const mobileJob: JobListing = {
    id: 'test-nomatch-01',
    isSample: true,
    title: 'iOS Developer',
    company: 'Sample Mobile',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'senior',
    description: 'Swift iOS role',
    requiredSkills: ['Swift', 'Kotlin', 'Rust'],
  };

  const results = await jobMatchingService.matchJobs(BASE_CANDIDATE, [mobileJob]);
  const match = results[0];

  assert.equal(match.matchedSkills.length, 0);
  assert.equal(match.scoreBreakdown.skillOverlap, 0);
  assert.deepEqual(match.missingSkills, ['Swift', 'Kotlin', 'Rust']);
  assert.ok(match.matchScore <= 40);
});

test('skill aliases: matches equivalent skill variants through dictionary normalization', async () => {
  const candidateWithAliases: CandidateProfile = {
    ...BASE_CANDIDATE,
    skills: [
      { name: 'react.js', category: 'technical' },
      { name: 'ts', category: 'technical' },
      { name: 'k8s', category: 'tool' },
      { name: 'postgres', category: 'technical' },
    ],
  };

  const jobWithCanonicalSkills: JobListing = {
    id: 'test-aliases-01',
    isSample: true,
    title: 'Modern Cloud Engineer',
    company: 'Sample Cloud',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Cloud role',
    requiredSkills: ['React', 'TypeScript', 'Kubernetes', 'PostgreSQL'],
  };

  const results = await jobMatchingService.matchJobs(candidateWithAliases, [jobWithCanonicalSkills]);
  const match = results[0];

  assert.equal(match.missingSkills.length, 0);
  assert.equal(match.scoreBreakdown.skillOverlap, 100);
});

test('duplicate skills: deduplicates equivalent skills in job listing and candidate profile', async () => {
  const candidateWithDups: CandidateProfile = {
    ...BASE_CANDIDATE,
    skills: [
      { name: 'React', category: 'technical' },
      { name: 'react', category: 'technical' },
      { name: 'React.js', category: 'technical' },
    ],
  };

  const jobWithDups: JobListing = {
    id: 'test-dups-01',
    isSample: true,
    title: 'React Dev',
    company: 'Sample Dev',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'React dev role',
    requiredSkills: ['React', 'react.js', 'ReactJS'], // All 3 normalize to 'React'
  };

  const results = await jobMatchingService.matchJobs(candidateWithDups, [jobWithDups]);
  const match = results[0];

  assert.equal(match.matchedSkills.length, 1);
  assert.equal(match.missingSkills.length, 0);
  assert.equal(match.scoreBreakdown.skillOverlap, 100);
});

test('empty requirements: handles empty requiredSkills list without division by zero', async () => {
  const jobWithoutRequirements: JobListing = {
    id: 'test-empty-reqs',
    isSample: true,
    title: 'General Apprentice',
    company: 'Sample Apprentice',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Open apprentice role',
    requiredSkills: [],
  };

  const results = await jobMatchingService.matchJobs(BASE_CANDIDATE, [jobWithoutRequirements]);
  const match = results[0];

  assert.equal(match.scoreBreakdown.skillOverlap, 100);
  assert.equal(match.missingSkills.length, 0);
  assert.ok(!isNaN(match.matchScore));
});

test('missing profile data: handles empty candidate profile collections gracefully', async () => {
  const emptyProfile: CandidateProfile = {
    id: 'cand-empty',
    fullName: 'New Graduate',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const job: JobListing = {
    id: 'test-standard-job',
    isSample: true,
    title: 'Associate Engineer',
    company: 'Sample Corp',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Entry role',
    requiredSkills: ['Python', 'SQL'],
  };

  const results = await jobMatchingService.matchJobs(emptyProfile, [job]);
  assert.equal(results.length, 1);
  const match = results[0];

  assert.equal(match.matchedSkills.length, 0);
  assert.deepEqual(match.missingSkills, ['Python', 'SQL']);
  assert.ok(!isNaN(match.matchScore));
});

test('sorting & tie-breaking: produces strictly deterministic ranking with stable tie-break order', async () => {
  const jobA: JobListing = {
    id: 'job-aaa',
    isSample: true,
    title: 'Frontend Engineer A',
    company: 'Sample A',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Job A',
    requiredSkills: ['React', 'TypeScript'],
  };

  const jobB: JobListing = {
    id: 'job-bbb',
    isSample: true,
    title: 'Frontend Engineer B',
    company: 'Sample B',
    location: 'Remote',
    employmentType: 'full-time',
    experienceLevel: 'entry',
    description: 'Job B',
    requiredSkills: ['React', 'TypeScript'],
  };

  // Run matching multiple times to verify exact determinism
  const run1 = await jobMatchingService.matchJobs(BASE_CANDIDATE, [jobB, jobA]);
  const run2 = await jobMatchingService.matchJobs(BASE_CANDIDATE, [jobA, jobB]);

  assert.deepEqual(
    run1.map((r) => r.jobId),
    run2.map((r) => r.jobId),
    'Order must be 100% deterministic regardless of input array ordering'
  );

  // Since both have equal match scores, tie-breaker sorts by title 'Frontend Engineer A' before 'Frontend Engineer B'
  assert.equal(run1[0].jobId, 'job-aaa');
  assert.equal(run1[1].jobId, 'job-bbb');
});

test('returns valid JobMatchResult conforming to data contract', async () => {
  const catalog = jobMatchingService.benchmarkJobs.slice(0, 5);
  const results = await jobMatchingService.matchJobs(BASE_CANDIDATE, catalog);

  for (const res of results) {
    assert.ok(typeof res.jobId === 'string');
    assert.ok(typeof res.matchScore === 'number');
    assert.ok(res.matchScore >= 0 && res.matchScore <= 100);
    assert.ok(Array.isArray(res.matchedSkills));
    assert.ok(Array.isArray(res.missingSkills));
    assert.ok(typeof res.scoreBreakdown.skillOverlap === 'number');
    assert.ok(typeof res.scoreBreakdown.experienceFit === 'number');
    assert.ok(typeof res.scoreBreakdown.seniorityFit === 'number');
    assert.ok(typeof res.analysisSummary === 'string' && res.analysisSummary.length > 0);
  }
});
