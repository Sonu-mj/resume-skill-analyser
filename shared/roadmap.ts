/**
 * @file shared/roadmap.ts
 * Project Development Lifecycle & Roadmap definitions.
 * Provides transparent tracking of implementation phases.
 */

import type { ProjectPhase } from './types.ts';

export const PROJECT_PHASES: ProjectPhase[] = [
  {
    id: 'phase-1-foundation',
    phaseNumber: 1,
    title: 'Application Foundation & Shared Contracts',
    description: 'Entry points, Express + Vite development setup, shared TypeScript types, health monitoring, error boundaries, and dashboard shell.',
    status: 'completed',
    deliverables: [
      'Express + Vite hybrid server with development middleware',
      'Unified data contracts for Candidate, Skills, Matching, and Rubric',
      'Centralized error handling and safe structured logging',
      'Server health check endpoint (/api/health)',
      'Responsive, accessible dashboard UI shell with modular component layout',
      'Comprehensive unit tests and architecture documentation'
    ]
  },
  {
    id: 'phase-2-document-parsing',
    phaseNumber: 2,
    title: 'Resume Document Ingestion',
    description: 'Client-side file dropzone and server-side binary stream parsing for PDF and DOCX document formats.',
    status: 'completed',
    deliverables: [
      'Client-side drag-and-drop validation (file size, MIME types)',
      'Secure multipart upload endpoint with size limits',
      'PDF text & layout extraction pipeline',
      'DOCX structured XML / paragraph text extraction',
      'Sanitization against malicious macro / format vulnerabilities'
    ]
  },
  {
    id: 'phase-3-gemini-skill-extraction',
    phaseNumber: 3,
    title: 'Skill Extraction & Normalization via Gemini',
    description: 'Server-side structured Gemini AI prompt engineering to detect, categorize, and normalize candidate competencies.',
    status: 'completed',
    deliverables: [
      'Schema-constrained JSON generation using Gemini 2.5/Flash',
      'Taxonomy normalization (technical, soft, domain, tooling)',
      'Experience timeline extraction (tenure, roles, accomplishments)',
      'Zero-hallucination validation with source resume quotes'
    ]
  },
  {
    id: 'phase-4-rubric-rating',
    phaseNumber: 4,
    title: 'Transparent Profile Strength Rubric (Out of 10)',
    description: 'Deterministic 5-factor scoring rubric providing objective, explainable career rating with granular sub-scores.',
    status: 'completed',
    deliverables: [
      '1. Relevant skills factor (0–3 pts)',
      '2. Projects and practical application factor (0–2 pts)',
      '3. Relevant experience or practical work factor (0–2 pts)',
      '4. Achievements and evidence of results factor (0–1 pt)',
      '5. Resume completeness, clarity and organization factor (0–2 pts)'
    ]
  },
  {
    id: 'phase-5-job-matching',
    phaseNumber: 5,
    title: 'Job Description Matching Engine',
    description: 'Semantic and keyword overlap matching algorithm evaluating candidate profile against targeted job listings.',
    status: 'planned',
    deliverables: [
      'Job listing schema and catalog ingestion',
      'Cosine similarity & keyword overlap scoring algorithm',
      'Required skills vs preferred skills differentiation',
      'Gap analysis highlighting missing critical credentials'
    ]
  },
  {
    id: 'phase-6-improvement-tips',
    phaseNumber: 6,
    title: 'Evidence-Based Resume Improvement Recommendations',
    description: 'Personalized recommendations highlighting specific lines or sections with high-impact revisions.',
    status: 'completed',
    deliverables: [
      'Prioritized actionable advice (3–5 tips with stable identifiers)',
      'Granular categories: skills, projects, experience, resume presentation',
      'Distinction between absent skills vs unevidenced/undemonstrated skills',
      'Strict deterministic gap analysis with optional Gemini wording refinement',
      'Safe non-hallucinatory guidance protecting against fabricated achievements'
    ]
  },
  {
    id: 'phase-7-production-release',
    phaseNumber: 7,
    title: 'Security, Privacy & Regression Hardening (Phase 8)',
    description: 'Security headers, restrictive CORS, rate limiting, temporary file lifecycle guarantees, concurrency controls, and comprehensive regression test suite.',
    status: 'completed',
    deliverables: [
      'Content Security Policy with AI Studio frame-ancestors and security headers',
      'In-memory sliding-window rate limiting (120 req/min API, 20 req/min uploads)',
      'Guaranteed temporary file sandbox cleanup on success, error, and timeout',
      'Parser resource bounds (15s timeout, 5 concurrent parsing operations max)',
      'Candidate PII redaction and zero-retention privacy documentation',
      'Comprehensive security and regression integration test suite'
    ]
  }
];
