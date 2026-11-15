/**
 * @file src/components/dashboard/DataContractsViewer.tsx
 * Interactive inspection tool for shared TypeScript data contracts.
 */

import React, { useState } from 'react';

const CONTRACT_DEFINITIONS: Record<string, { description: string; code: string }> = {
  CandidateProfile: {
    description: 'Unified schema representing candidate demographics, normalized skills, experience, education, and projects.',
    code: `export interface CandidateProfile {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills: ExtractedSkill[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  createdAt: string;
  updatedAt: string;
}`
  },
  ParsedResumeDocument: {
    description: 'Document ingestion result representing extracted raw/sanitized text streams, file format, and layout statistics.',
    code: `export interface ParsedResumeDocument {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  detectedFormat: 'pdf' | 'docx';
  rawText: string;
  sanitizedText: string;
  wordCount: number;
  characterCount: number;
  pageCount?: number;
  extractedAt: string;
}`
  },
  ExtractedSkill: {
    description: 'Normalized competency extracted by Gemini with domain taxonomy and textual evidence citation.',
    code: `export interface ExtractedSkill {
  name: string;
  category: 'technical' | 'soft' | 'domain' | 'tool' | 'language';
  proficiency?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
  evidenceSnippet?: string;
}`
  },
  ProfileRating: {
    description: '10-point transparent scoring rubric breakdown evaluating profile strength across 5 objective factors.',
    code: `export interface ProfileRating {
  overallScore: number;             // 0.0 - 10.0 scale
  rubricBreakdown: {
    skillClarity: number;             // max 2.0
    impactAndMetrics: number;         // max 2.5
    experienceDepth: number;          // max 2.5
    educationAndCredentials: number;  // max 1.5
    presentationAndFormatting: number;// max 1.5
  };
  strengths: string[];
  weaknesses: string[];
  summary: string;
}`
  },
  JobMatchResult: {
    description: 'Match result evaluating candidate profile against specific target job descriptions.',
    code: `export interface JobMatchResult {
  jobId: string;
  job: JobListing;
  matchScore: number;         // 0 - 100 overall composite score
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: {
    skillOverlap: number;       // 0 - 100
    experienceFit: number;      // 0 - 100
    seniorityFit: number;       // 0 - 100
  };
  analysisSummary: string;
}`
  },
  ImprovementTip: {
    description: 'Personalized, evidence-based recommendation for resume section revisions.',
    code: `export interface ImprovementTip {
  id: string;
  category: 'skills' | 'projects' | 'experience' | 'resume_presentation';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  observedWeakness: string;
  whyItMatters: string;
  actionableStep: string;
  actionableSteps: string[];
  supportingEvidence: string;
  evidenceBasis: string;
  skillGapType?: 'absent' | 'not_demonstrated' | 'not_applicable';
}`
  },
  ApiErrorResponse: {
    description: 'Standardized API error envelope returned by centralized server error handler with correlationId.',
    code: `export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    correlationId?: string;
    timestamp: string;
  };
}`
  },
  VersionedV1Contracts: {
    description: 'Versioned /api/v1/* request and response definitions providing backwards-compatible incremental endpoints.',
    code: `// Versioned Endpoint Contracts
export type V1ResumeUploadResponse = ApiSuccessResponse<ParsedResumeDocument>;

export interface V1SkillExtractionRequest {
  resumeText: string;
}

export interface V1ProfileRatingRequest {
  profile: CandidateProfile;
}

export interface V1JobMatchRequest {
  profile: CandidateProfile;
  jobs: JobListing[];
}

export interface V1ImprovementTipRequest {
  profile: CandidateProfile;
  targetJob?: JobListing;
}`
  }
};

export const DataContractsViewer: React.FC = () => {
  const [selectedContract, setSelectedContract] = useState<string>('CandidateProfile');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Shared Data Contracts</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Single source of truth TypeScript definitions maintained in <code className="font-mono text-slate-700">shared/types.ts</code>.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation list */}
        <div className="flex flex-col gap-1.5 md:col-span-1">
          {Object.keys(CONTRACT_DEFINITIONS).map((contractKey) => (
            <button
              key={contractKey}
              onClick={() => setSelectedContract(contractKey)}
              className={`text-left px-3 py-2 text-xs font-mono rounded-lg transition-colors ${
                selectedContract === contractKey
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {contractKey}
            </button>
          ))}
        </div>

        {/* Contract Code Preview */}
        <div className="md:col-span-3 bg-slate-900 text-slate-100 rounded-xl p-5 font-mono text-xs overflow-x-auto">
          <div className="text-slate-400 text-[11px] mb-3 pb-2 border-b border-slate-800">
            // {CONTRACT_DEFINITIONS[selectedContract].description}
          </div>
          <pre className="leading-relaxed">
            <code>{CONTRACT_DEFINITIONS[selectedContract].code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
