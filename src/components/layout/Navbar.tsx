/**
 * @file src/components/layout/Navbar.tsx
 * Top Navigation Bar adhering to the Top Bar Contract:
 * [Brand Wordmark] --- [Nav Links] --- [Primary Action]
 */

import React from 'react';
import { HealthCheckResponse } from '../../../shared/types.ts';

interface NavbarProps {
  health: HealthCheckResponse | null;
  healthLoading: boolean;
  onRefreshHealth: () => void;
  activeTab: string;
  onTabChange: (tabId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  health,
  healthLoading,
  onRefreshHealth,
  activeTab,
  onTabChange,
}) => {
  return (
    <header className="relative bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (Single text element) */}
        <div className="flex items-center gap-3 shrink-0 min-w-0">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onTabChange('dashboard');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate"
          >
            Resume Skill Extractor & Job Matcher
          </a>
        </div>

        {/* Zone 2: Single-line Text Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`whitespace-nowrap transition-colors ${
              activeTab === 'dashboard' ? 'text-slate-900 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => onTabChange('roadmap')}
            className={`whitespace-nowrap transition-colors ${
              activeTab === 'roadmap' ? 'text-slate-900 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Development Roadmap
          </button>
          <button
            onClick={() => onTabChange('contracts')}
            className={`whitespace-nowrap transition-colors ${
              activeTab === 'contracts' ? 'text-slate-900 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Data Contracts
          </button>
          <button
            onClick={() => onTabChange('rubric')}
            className={`whitespace-nowrap transition-colors ${
              activeTab === 'rubric' ? 'text-slate-900 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Scoring Rubric
          </button>
          <button
            onClick={() => onTabChange('privacy')}
            className={`whitespace-nowrap transition-colors ${
              activeTab === 'privacy' ? 'text-slate-900 font-semibold' : 'hover:text-slate-900'
            }`}
          >
            Privacy & Security
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action (Server Health Status & Refresh) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onRefreshHealth}
            disabled={healthLoading}
            title="Click to re-verify server health"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                health?.status === 'healthy' ? 'bg-emerald-600' : 'bg-amber-600'
              }`}
              aria-hidden="true"
            />
            <span>
              {healthLoading
                ? 'Checking...'
                : health?.status === 'healthy'
                ? 'Server Operational'
                : 'Server Initializing'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
