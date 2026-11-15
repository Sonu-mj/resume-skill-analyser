/**
 * @file src/components/dashboard/CandidateSummaryPlaceholder.tsx
 * Phase 3 Milestone: Candidate Profile Summary & Skill Normalization (Scheduled).
 * Displays readiness status when a resume has been ingested via Phase 2.
 */

import React from 'react';
import { ParsedResumeDocument } from '../../../shared/types.ts';

interface CandidateSummaryProps {
  parsedDocument?: ParsedResumeDocument | null;
}

export const CandidateSummaryPlaceholder: React.FC<CandidateSummaryProps> = ({ parsedDocument }) => {
  return (
    <section aria-labelledby="profile-summary-heading" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Phase 3 Milestone · Scheduled
          </span>
          <h2 id="profile-summary-heading" className="text-lg font-bold text-slate-900">
            Candidate Profile Summary & Extracted Skills
          </h2>
        </div>
        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
          Gemini 2.5 Structured Output
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Contact & Bio Contract Outline */}
        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
          <div className="text-xs font-semibold text-slate-700 mb-2">Profile Header Contract</div>
          <div className="space-y-1.5 text-xs text-slate-500 font-mono">
            <div>fullName: string (Pending Phase 3)</div>
            <div>email: string (Pending Phase 3)</div>
            <div>phone: string (Pending Phase 3)</div>
            <div>location: string (Pending Phase 3)</div>
            <div>summary: string (Pending Phase 3)</div>
          </div>
        </div>

        {/* Skill Taxonomy Contract Outline */}
        <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
          <div className="text-xs font-semibold text-slate-700 mb-2">Normalized Skill Categories</div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded">Technical Skills</span>
            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded">Soft Competencies</span>
            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded">Domain Knowledge</span>
            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded">Tools & Platforms</span>
            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded">Spoken Languages</span>
          </div>
        </div>
      </div>

      {parsedDocument ? (
        <div className="mt-6 border border-emerald-200 rounded-lg p-5 bg-emerald-50/30 text-left">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
            <svg
              className="w-4 h-4 text-emerald-600 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Document Ingested: {parsedDocument.fileName}</span>
          </div>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            {parsedDocument.wordCount} words extracted from {parsedDocument.detectedFormat.toUpperCase()}. 
            Text stream is queued and ready for Phase 3 Gemini skill extraction, taxonomy normalization, and chronological experience alignment.
          </p>
        </div>
      ) : (
        <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 text-center bg-slate-50/30">
          <div className="text-sm font-medium text-slate-700">No Resume Ingested Yet</div>
          <p className="mt-1 text-xs text-slate-500 max-w-lg mx-auto">
            Upload a PDF or Word document in the ingestion panel. Once parsed, Phase 3 structured Gemini prompt pipelines will extract candidate competencies, verify them against original text evidence snippets, and normalize proficiency tiers without hallucinated values.
          </p>
        </div>
      )}
    </section>
  );
};
