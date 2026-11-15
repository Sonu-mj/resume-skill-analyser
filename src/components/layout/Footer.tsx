/**
 * @file src/components/layout/Footer.tsx
 * Clean, quiet footer adhering to anti-slop guidelines (no fake engine tickers).
 */

import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-700">Resume Skill Extractor & Job Matcher</span>
          <span aria-hidden="true">·</span>
          <span>Phase 1 Initial Foundation</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Node.js & React Full-Stack Architecture</span>
          <span aria-hidden="true">·</span>
          <span>Zero Mock Data Claims</span>
        </div>
      </div>
    </footer>
  );
};
