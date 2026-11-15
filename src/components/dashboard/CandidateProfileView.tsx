/**
 * @file src/components/dashboard/CandidateProfileView.tsx
 * Displays extracted CandidateProfile with categorized skills, explicit evidence snippets,
 * work history, education, and portfolio projects.
 */

import React, { useState } from 'react';
import { CandidateProfile, ExtractedSkill, SkillCategory } from '../../../shared/types.ts';

interface CandidateProfileViewProps {
  profile: CandidateProfile | null;
  isLoading?: boolean;
}

export const CandidateProfileView: React.FC<CandidateProfileViewProps> = ({ profile, isLoading }) => {
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | 'all'>('all');
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  if (isLoading) {
    return (
      <section
        aria-labelledby="profile-view-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Profile Extraction
            </span>
            <h2 id="profile-view-heading" className="text-lg font-bold text-slate-900">
              Candidate Profile & Skills
            </h2>
          </div>
          <span className="text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md font-medium">
            Extracting via Gemini...
          </span>
        </div>

        {/* Skeleton UI */}
        <div className="mt-6 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-4 bg-slate-100 rounded w-2/3" />
          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="h-20 bg-slate-100 rounded" />
            <div className="h-20 bg-slate-100 rounded" />
          </div>
          <div className="h-32 bg-slate-100 rounded mt-4" />
        </div>
      </section>
    );
  }

  if (!profile) {
    return (
      <section
        aria-labelledby="profile-view-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Structured Extraction
            </span>
            <h2 id="profile-view-heading" className="text-lg font-bold text-slate-900">
              Candidate Profile & Skills
            </h2>
          </div>
          <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            Awaiting Ingestion
          </span>
        </div>

        <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-8 text-center bg-slate-50/40">
          <svg
            className="w-10 h-10 text-slate-300 mx-auto mb-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
          <div className="text-sm font-semibold text-slate-800">No Candidate Profile Extracted</div>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Upload a PDF or Word document in the ingestion panel or click "Load Sample Resume" to extract candidate competencies, verify evidence quotes, and inspect categorized skills.
          </p>
        </div>
      </section>
    );
  }

  const rawSkills = Array.isArray(profile.skills) ? profile.skills : [];
  const categories: Array<{ id: SkillCategory | 'all'; label: string; count: number }> = [
    { id: 'all', label: 'All Skills', count: rawSkills.length },
    { id: 'technical', label: 'Technical', count: rawSkills.filter((s) => s.category === 'technical').length },
    { id: 'tool', label: 'Tools & Platforms', count: rawSkills.filter((s) => s.category === 'tool').length },
    { id: 'domain', label: 'Domain', count: rawSkills.filter((s) => s.category === 'domain').length },
    { id: 'soft', label: 'Soft Skills', count: rawSkills.filter((s) => s.category === 'soft').length },
    { id: 'language', label: 'Languages', count: rawSkills.filter((s) => s.category === 'language').length },
  ];

  const filteredSkills =
    selectedCategory === 'all'
      ? rawSkills
      : rawSkills.filter((s) => s.category === selectedCategory);

  return (
    <section
      aria-labelledby="profile-view-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
            Verified Profile
          </span>
          <h2 id="profile-view-heading" className="text-lg font-bold text-slate-900 mt-0.5">
            {profile.fullName || 'Candidate Profile'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {profile.location && <span>{profile.location}</span>}
          {profile.location && profile.email && <span aria-hidden="true">·</span>}
          {profile.email && <span>{profile.email}</span>}
          {profile.phone && <span aria-hidden="true">·</span>}
          {profile.phone && <span>{profile.phone}</span>}
        </div>
      </div>

      {/* Summary */}
      {profile.summary && (
        <div className="mt-4 p-3.5 bg-slate-50 border border-slate-100 rounded-lg">
          <span className="text-xs font-semibold text-slate-700 block mb-1">Professional Summary</span>
          <p className="text-xs text-slate-600 leading-relaxed">{profile.summary}</p>
        </div>
      )}

      {/* Extracted Skills Section */}
      <div className="mt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Extracted Skills ({rawSkills.length})
            </h3>
            <span className="text-[11px] text-slate-500">
              · Click skill for verbatim evidence snippet
            </span>
          </div>

          {/* Category Filter Controls */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1">
            {categories
              .filter((c) => c.count > 0 || c.id === 'all')
              .map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label} ({cat.count})
                </button>
              ))}
          </div>
        </div>

        {/* Skills Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
          {filteredSkills.map((skill) => {
            const isExpanded = expandedSkill === skill.name;
            const hasSnippet = skill.evidenceSnippet && skill.evidenceSnippet.trim().length > 5;
            const isExplicit = skill.isExplicit !== false;

            return (
              <div
                key={skill.name}
                onClick={() => setExpandedSkill(isExpanded ? null : skill.name)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedSkill(isExpanded ? null : skill.name);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-expanded={isExpanded}
                className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                  isExpanded
                    ? 'border-blue-300 bg-blue-50/40 ring-1 ring-blue-300'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {skill.name}
                    </span>
                    {skill.proficiency && (
                      <span className="text-[10px] text-slate-500 capitalize">
                        ({skill.proficiency})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isExplicit ? (
                      <span
                        className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded"
                        title="Direct textual evidence from resume"
                      >
                        Explicit
                      </span>
                    ) : (
                      <span
                        className="text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded"
                        title="Inferred from project context"
                      >
                        Inferred
                      </span>
                    )}
                  </div>
                </div>

                {/* Evidence snippet detail */}
                {isExpanded && (
                  <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700 block mb-0.5">Resume Evidence Quote:</span>
                    <blockquote className="italic bg-white p-2 rounded border border-slate-100 text-slate-700">
                      "{hasSnippet ? skill.evidenceSnippet : 'Cited in resume competencies list'}"
                    </blockquote>
                    {skill.yearsOfExperience && (
                      <span className="block mt-1 text-slate-500">
                        Tenure: ~{skill.yearsOfExperience} year(s)
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Experience & Projects Summary strip */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs">
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
          <span className="text-slate-500 block text-[11px]">Work Experience</span>
          <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
            {profile.experience?.length || 0} position(s)
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block truncate">
            {profile.experience?.[0]?.company ? `Latest: ${profile.experience[0].company}` : 'None listed'}
          </span>
        </div>

        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
          <span className="text-slate-500 block text-[11px]">Practical Projects</span>
          <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
            {profile.projects?.length || 0} project(s)
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block truncate">
            {profile.projects?.[0]?.title ? `Top: ${profile.projects[0].title}` : 'None listed'}
          </span>
        </div>

        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
          <span className="text-slate-500 block text-[11px]">Education</span>
          <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
            {profile.education?.length || 0} credential(s)
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block truncate">
            {profile.education?.[0]?.degree || 'None listed'}
          </span>
        </div>
      </div>
    </section>
  );
};
