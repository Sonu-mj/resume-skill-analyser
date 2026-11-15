# Resume Skill Extractor & Job Matcher

A secure, maintainable career-analysis web application built on Node.js, Express, React, and TypeScript.

---

## 1. Architecture Overview

The application separates presentation from server-side business logic using unified data contracts and standard Node.js full-stack patterns:

- **Frontend Client (`src/`)**: React 19 + TypeScript SPA styled with Tailwind CSS v4. Modular component layout adheres to the three-zone Top Bar Contract, zero-pill metadata typography, and tabular figures for metrics.
- **Backend Server (`server/`, `server.ts`)**: Express server providing health checks (`/api/health`), structured logging (`server/utils/logger.ts`), centralized error handling (`server/utils/errorHandler.ts`), and development Vite middleware.
- **Shared Data Contracts (`shared/`)**: Single-source-of-truth TypeScript definitions (`shared/types.ts`) used across both server and client without duplication.
- **Test Suite (`*.test.ts`)**: Native `node:test` runner verifying shared data contracts, rubric math, configuration loader, and log redaction.

---

## 2. Directory Structure

```text
├── shared/
│   ├── types.ts                     # Unified data contracts (CandidateProfile, Rubric, Matching, etc.)
│   ├── types.test.ts                # Unit tests for shared types & 10.0 rubric sum
│   └── roadmap.ts                   # 7-phase development lifecycle definitions
├── server/
│   ├── config/
│   │   └── env.ts                   # Environment variable validation & loader
│   ├── routes/
│   │   ├── api.ts                   # Main API router & phase boundaries
│   │   ├── health.ts                # Server health probe (/api/health)
│   │   └── health.test.ts           # Unit tests for health responses
│   ├── services/
│   │   ├── resumeProcessingService.ts   # Boundary for Phase 2 PDF/DOCX ingestion
│   │   ├── skillExtractionService.ts    # Boundary for Phase 3 Gemini extraction
│   │   ├── profileRatingService.ts      # Boundary for Phase 4 10-point rubric
│   │   ├── jobMatchingService.ts        # Boundary for Phase 5 job matching
│   │   └── improvementTipService.ts     # Boundary for Phase 6 recommendations
│   └── utils/
│       ├── errorHandler.ts          # Centralized Express error handler
│       ├── logger.ts                # Safe structured logger with secret redaction
│       └── logger.test.ts           # Unit tests verifying secret redaction
├── src/
│   ├── api/
│   │   └── client.ts                # Typed frontend API client
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx           # 3-zone top navigation bar
│   │   │   └── Footer.tsx           # Clean, unbloated footer
│   │   └── dashboard/
│   │       ├── DashboardHeader.tsx            # Breadcrumbs & system telemetry
│   │       ├── ResumeUploadPlaceholder.tsx    # Phase 2 upload boundary
│   │       ├── CandidateSummaryPlaceholder.tsx# Phase 3 profile summary
│   │       ├── ProfileRatingPlaceholder.tsx   # Phase 4 10-point rubric preview
│   │       ├── JobMatchingPlaceholder.tsx     # Phase 5 matching preview
│   │       ├── ImprovementTipsPlaceholder.tsx # Phase 6 tips preview
│   │       ├── PhaseRoadmapNotice.tsx         # Interactive lifecycle tracker
│   │       ├── DataContractsViewer.tsx        # Interactive schema inspector
│   │       └── ScoringRubricViewer.tsx        # 10.0 scoring criteria breakdown
│   ├── App.tsx                      # Dashboard root shell
│   ├── index.css                    # Tailwind CSS v4 theme & typography
│   └── main.tsx                     # React DOM entry point
├── server.ts                        # Server entry point with Express + Vite middleware
├── metadata.json                    # Application metadata & capabilities
├── package.json                     # Scripts and dependencies
└── tsconfig.json                    # TypeScript compiler configuration
```

---

## 3. Planned Development Phases

1. **Phase 1: Application Foundation & Shared Contracts (Completed)**
   - Express + Vite hybrid development setup
   - Unified data contracts in `shared/types.ts`
   - Safe structured logging with token/secret redaction
   - Health check endpoint at `/api/health`
   - Responsive dashboard shell with modular placeholder areas
   - Baseline unit test suite via `node:test`

2. **Phase 2: Resume Document Ingestion (Completed)**
   - In-memory multipart upload handling with 5MB file limit
   - Client-side drag-and-drop validation and sample resume loader
   - PDF text and layout extraction pipeline via `pdf-parse` (PDFParse)
   - DOCX structured XML paragraph extraction via `mammoth`
   - Magic bytes verification and macro/VBA execution sanitization

3. **Phase 3: Gemini Skill Extraction & Normalization (Scheduled)**
   - Structured JSON output generation via `@google/genai` TypeScript SDK
   - Multi-category skill taxonomy (technical, soft, domain, tooling, languages)
   - Timeline and work history extraction
   - Zero-hallucination validation citing verbatim resume source quotes

4. **Phase 4: Transparent 10-Point Profile Strength Rubric (Scheduled)**
   - Objective 5-factor scoring engine:
     - Action Verbs & Quantified Metrics: max 2.5 pts
     - Experience Depth & Progression: max 2.5 pts
     - Skill Clarity & Relevance: max 2.0 pts
     - Education & Credentials: max 1.5 pts
     - Presentation & Hygiene: max 1.5 pts
     - **Total Maximum Score: 10.0 pts**

5. **Phase 5: Job Description Matching Engine (Scheduled)**
   - Job catalog ingestion schema
   - Semantic and keyword overlap algorithms
   - Required vs. preferred skill weighting
   - Concrete qualification gap analysis

6. **Phase 6: Evidence-Based Resume Improvement Recommendations (Scheduled)**
   - Prioritized actionable advice (High, Medium, Low)
   - Specific resume section and bullet point citations
   - Metric quantification and phrasing rewrites

7. **Phase 7: Production Hardening & Release (Scheduled)**
   - Security headers, rate limiting, and input sanitization
   - End-to-end integration test suite
   - Production bundle optimization and caching headers

---

## 4. Setup & Commands

### Development Server
```bash
npm run dev
```
Starts the full-stack server on `http://localhost:3000` with Express backend routes mounted alongside Vite's development middleware.

### Unit Tests
```bash
npm test
```
Executes the native `node:test` suite verifying contracts, logger redactions, and health response validation.

### Type Check (Lint)
```bash
npm run lint
```
Runs the TypeScript compiler (`tsc --noEmit`) to verify strict type correctness across both client and server files.

### Production Build
```bash
npm run build
```
Generates production assets in `/dist`.

### Production Start
```bash
npm start
```
Starts the Node.js production server.
