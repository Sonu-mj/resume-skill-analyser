/**
 * @file src/components/dashboard/DashboardHeader.tsx
 * Contextual breadcrumb and workspace introduction.
 */

import React from 'react';
import { HealthCheckResponse } from '../../../shared/types.ts';

interface DashboardHeaderProps {
  health: HealthCheckResponse | null;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ health }) => {
  return (
    <div className="mb-8">
      {/* Contextual Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 mb-2">
        <span>Workspace</span>
        <span aria-hidden="true">/</span>
        <span>Career Intelligence</span>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium">Candidate Dashboard</span>
      </nav>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Candidate Career Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            AI-assisted resume parsing, structured skill extraction, 10-point transparent rubric scoring,
            deterministic job matching against 52 technical roles, and personalized improvement tips.
          </p>
        </div>

        {health && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-3">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Health Endpoint</span>
              <span className="font-mono text-slate-900 font-medium">/api/health</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-slate-200" />
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Uptime</span>
              <span className="font-mono tabular-nums text-slate-900 font-medium">{health.uptimeSeconds}s</span>
            </div>
            <div className="hidden sm:block w-px h-6 bg-slate-200" />
            <div>
              <span className="text-slate-400 block text-[10px] uppercase tracking-wider">Environment</span>
              <span className="font-mono text-slate-900 font-medium">{health.environment}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
