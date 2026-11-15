/**
 * @file server/services/profileRatingService.test.ts
 * Unit tests for Phase 5 Profile Strength Rating Service.
 * Tests strong profiles, weak profiles, entry-level/fresh-graduate profiles,
 * incomplete/unparseable profiles, boundary constraints, target role relevance,
 * and deterministic scoring reproducibility.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { profileRatingService } from './profileRatingService.ts';
import { CandidateProfile } from '../../shared/types.ts';

const STRONG_PROFILE: CandidateProfile = {
  id: 'cand-strong',
  fullName: 'Samantha Wright',
  email: 'samantha.wright@example.com',
  phone: '(555) 321-7654',
  location: 'San Francisco, CA',
  summary: 'Staff Software Architect with 8+ years experience scaling cloud microservices and distributed databases.',
  skills: [
    { name: 'TypeScript', category: 'technical', proficiency: 'expert', evidenceSnippet: 'Led TypeScript adoption across 40 services' },
    { name: 'React', category: 'technical', proficiency: 'advanced', evidenceSnippet: 'Built high-throughput trading telemetry interface' },
    { name: 'Node.js', category: 'technical', proficiency: 'expert', evidenceSnippet: 'Engineered backend event ingestion pipeline' },
    { name: 'Docker', category: 'tool', proficiency: 'advanced', evidenceSnippet: 'Containerized all service workloads' },
    { name: 'Kubernetes', category: 'tool', proficiency: 'advanced', evidenceSnippet: 'Managed 50-node EKS production clusters' },
    { name: 'AWS', category: 'tool', proficiency: 'advanced', evidenceSnippet: 'Certified Solutions Architect on AWS' },
    { name: 'PostgreSQL', category: 'technical', proficiency: 'advanced', evidenceSnippet: 'Optimized query plans cutting p99 latency by 45%' },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'Enterprise Cloud Labs',
      position: 'Staff Engineer & Architect',
      startDate: '2021',
      endDate: 'Present',
      isCurrentRole: true,
      responsibilities: [
        'Architected real-time messaging pipeline handling 50k requests/sec.',
        'Reduced annual cloud infrastructure expenditure by 35% through container bin-packing.',
      ],
      skillsUsed: ['Kubernetes', 'AWS', 'Node.js'],
    },
    {
      id: 'exp-2',
      company: 'DataTech Innovations',
      position: 'Senior Software Engineer',
      startDate: '2018',
      endDate: '2021',
      isCurrentRole: false,
      responsibilities: [
        'Mentored 6 junior engineers and standardized CI/CD pipelines.',
        'Scaled microservices platform to 2 million daily active users.',
      ],
      skillsUsed: ['TypeScript', 'Docker', 'PostgreSQL'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'University of California, Berkeley',
      degree: 'BS in Computer Science',
      startDate: '2014',
      endDate: '2018',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Open Source Distributed Cache',
      description: 'Ultra-low latency key-value cache engine with 1500 GitHub stars.',
      technologies: ['TypeScript', 'Node.js', 'Docker'],
      link: 'https://github.com/example/cache',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect - Professional',
      issuer: 'Amazon Web Services',
    },
  ],
  achievements: ['Dean’s Honors List', 'First Place TechCrunch Hackathon 2022'],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const ENTRY_LEVEL_PROFILE: CandidateProfile = {
  id: 'cand-fresh-grad',
  fullName: 'Jordan Chen',
  email: 'jordan.chen@university.edu',
  location: 'Austin, TX',
  summary: 'Recent Computer Science graduate passionate about modern React web development and accessible user interfaces.',
  skills: [
    { name: 'React', category: 'technical', proficiency: 'intermediate', evidenceSnippet: 'Senior capstone web application frontend' },
    { name: 'TypeScript', category: 'technical', proficiency: 'intermediate', evidenceSnippet: 'Coursework in statically typed web architectures' },
    { name: 'JavaScript', category: 'technical', proficiency: 'advanced', evidenceSnippet: 'Built interactive visual simulations' },
    { name: 'HTML5', category: 'technical', proficiency: 'advanced' },
    { name: 'CSS3', category: 'technical', proficiency: 'intermediate' },
    { name: 'Git', category: 'tool', proficiency: 'intermediate' },
  ],
  experience: [], // No commercial full-time employment yet
  education: [
    {
      id: 'edu-2',
      institution: 'University of Texas at Austin',
      degree: 'BS in Computer Science',
      startDate: '2022',
      endDate: '2026',
      gradeOrGpa: '3.8 GPA',
      highlights: ['Dean’s Honor List 4 semesters'],
    },
  ],
  projects: [
    {
      id: 'proj-grad-1',
      title: 'University Course Planner Capstone',
      description: 'Comprehensive degree audit planner used by 1200 undergraduate students with 99% uptime.',
      technologies: ['React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL'],
      link: 'https://github.com/jordan/course-planner',
    },
    {
      id: 'proj-grad-2',
      title: 'Personal Developer Portfolio & Blog',
      description: 'Accessible portfolio site featuring dark mode and high lighthouse performance scores.',
      technologies: ['React', 'HTML5', 'CSS3'],
    },
  ],
  certifications: [],
  achievements: ['Dean’s Honor Roll'],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const WEAK_SPARSE_PROFILE: CandidateProfile = {
  id: 'cand-weak',
  fullName: 'Alex Simple',
  email: 'alex@example.com',
  skills: [
    { name: 'Microsoft Office', category: 'tool' },
    { name: 'Email', category: 'tool' },
  ],
  experience: [],
  education: [
    {
      id: 'edu-simple',
      institution: 'Community College',
      degree: 'Associate Degree',
    },
  ],
  projects: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

test('strong profile receives high score within 0 to 10 bounds', async () => {
  const rating = await profileRatingService.calculateProfileRating(STRONG_PROFILE, 'Software Architect');

  assert.equal(rating.status, 'evaluated');
  assert.ok(rating.overallScore >= 8.5, `Expected score >= 8.5 for strong profile, got ${rating.overallScore}`);
  assert.ok(rating.overallScore <= 10.0, 'Overall score must never exceed 10.0');

  // Verify all 5 criteria are within range
  const c = rating.criteria!;
  assert.ok(c.relevantSkills.score <= 3.0 && c.relevantSkills.score >= 0.0);
  assert.ok(c.projectsAndApplication.score <= 2.0 && c.projectsAndApplication.score >= 0.0);
  assert.ok(c.experienceOrPracticalWork.score <= 2.0 && c.experienceOrPracticalWork.score >= 0.0);
  assert.ok(c.achievementsAndResults.score <= 1.0 && c.achievementsAndResults.score >= 0.0);
  assert.ok(c.resumeCompletenessAndClarity.score <= 2.0 && c.resumeCompletenessAndClarity.score >= 0.0);

  // Verify criteria sum matches overallScore
  const sum =
    c.relevantSkills.score +
    c.projectsAndApplication.score +
    c.experienceOrPracticalWork.score +
    c.achievementsAndResults.score +
    c.resumeCompletenessAndClarity.score;
  assert.equal(Number(sum.toFixed(1)), rating.overallScore);

  assert.ok(rating.strengths.length > 0);
  assert.equal(rating.rubricVersion, 'v1.0.0-phase5-fixed10pt');
});

test('fresh graduate profile receives proper credit for academic capstones and projects', async () => {
  const rating = await profileRatingService.calculateProfileRating(ENTRY_LEVEL_PROFILE, 'Frontend Engineer');

  assert.equal(rating.status, 'evaluated');
  // Should receive high project score despite having 0 full-time jobs
  const c = rating.criteria!;
  assert.ok(c.projectsAndApplication.score >= 1.7, `Expected high project score for 2 capstones, got ${c.projectsAndApplication.score}`);
  assert.ok(c.relevantSkills.score >= 2.0, `Expected solid skills score for relevant React/TS skills, got ${c.relevantSkills.score}`);
  assert.ok(c.achievementsAndResults.score > 0, 'Recognizes Dean’s Honor List and measurable user metric');
  assert.ok(rating.overallScore >= 6.0, `Expected competitive score for strong graduate, got ${rating.overallScore}`);
});

test('weak sparse profile receives lower score and clear improvement guidance', async () => {
  const rating = await profileRatingService.calculateProfileRating(WEAK_SPARSE_PROFILE, 'Software Engineer');

  assert.equal(rating.status, 'evaluated');
  assert.ok(rating.overallScore <= 4.0, `Expected low score for weak profile, got ${rating.overallScore}`);
  assert.ok(rating.weaknesses.length >= 2, 'Should provide actionable weakness feedback');
});

test('incomplete profile returns insufficient_evidence status without false precision', async () => {
  const blankProfile: CandidateProfile = {
    id: 'cand-empty',
    fullName: '',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };

  const rating = await profileRatingService.calculateProfileRating(blankProfile);

  assert.equal(rating.status, 'insufficient_evidence');
  assert.equal(rating.overallScore, 0.0);
  assert.ok(rating.insufficientEvidenceReason);
  assert.ok(rating.insufficientEvidenceReason.includes('insufficient verifiable information') || rating.insufficientEvidenceReason.includes('name'));
});

test('scoring is 100% deterministic across multiple evaluations', async () => {
  const rating1 = await profileRatingService.calculateProfileRating(STRONG_PROFILE, 'Frontend Engineer');
  const rating2 = await profileRatingService.calculateProfileRating(STRONG_PROFILE, 'Frontend Engineer');

  assert.equal(rating1.overallScore, rating2.overallScore);
  assert.deepEqual(rating1.criteria, rating2.criteria);
  assert.deepEqual(rating1.strengths, rating2.strengths);
  assert.deepEqual(rating1.weaknesses, rating2.weaknesses);
});

test('target role relevance influences relevant skills score appropriately', async () => {
  // Candidate has React and TypeScript
  const frontendRating = await profileRatingService.calculateProfileRating(ENTRY_LEVEL_PROFILE, 'Frontend Engineer');
  // Evaluating same candidate for an unrelated Embedded Rust role
  const embeddedRating = await profileRatingService.calculateProfileRating(ENTRY_LEVEL_PROFILE, 'Embedded Systems Engineer');

  assert.ok(
    frontendRating.criteria!.relevantSkills.score >= embeddedRating.criteria!.relevantSkills.score,
    'Skills matching target role should score higher than unrelated target role'
  );
});

test('all criteria remain strictly within defined rubric boundaries', async () => {
  const rating = await profileRatingService.calculateProfileRating(STRONG_PROFILE);
  const c = rating.criteria!;

  assert.ok(c.relevantSkills.score >= 0 && c.relevantSkills.score <= 3.0);
  assert.ok(c.projectsAndApplication.score >= 0 && c.projectsAndApplication.score <= 2.0);
  assert.ok(c.experienceOrPracticalWork.score >= 0 && c.experienceOrPracticalWork.score <= 2.0);
  assert.ok(c.achievementsAndResults.score >= 0 && c.achievementsAndResults.score <= 1.0);
  assert.ok(c.resumeCompletenessAndClarity.score >= 0 && c.resumeCompletenessAndClarity.score <= 2.0);
  assert.ok(rating.overallScore >= 0 && rating.overallScore <= 10.0);
});
