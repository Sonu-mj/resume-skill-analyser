/**
 * @file src/components/dashboard/PrivacyPolicyViewer.tsx
 * Phase 8: Privacy & Data Lifecycle Documentation.
 * Provides transparent, verifiable disclosure of data minimization,
 * temporary file lifecycle, third-party AI processing, and deletion boundaries.
 */

import React from 'react';
import { ShieldCheck, Lock, Trash2, EyeOff, Server, AlertCircle } from 'lucide-react';

export const PrivacyPolicyViewer: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Top Overview Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-lg shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Privacy, Security & Data Lifecycle Notice</h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              This application adheres to strict data minimization principles. Candidate resumes and extracted profiles
              are processed ephemerally in-memory and are never permanently stored in databases or server disks.
            </p>
          </div>
        </div>
      </div>

      {/* Core Privacy & Security Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Pillar 1: In-Memory & Ephemeral Lifecycle */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3 text-slate-900 font-semibold text-base">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <Server className="w-5 h-5" />
            </div>
            <h3>1. In-Memory Ephemeral Lifecycle</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-3">
            Uploaded resumes and candidate profile data exist exclusively in temporary server memory during active analysis.
          </p>
          <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
            <li>No relational databases, NoSQL stores, or disk volumes are attached.</li>
            <li>No session profiles are retained across page refreshes or server restarts.</li>
            <li>Zero persistent tracking cookies or third-party marketing beacons.</li>
          </ul>
        </div>

        {/* Pillar 2: Immediate File Destruction */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3 text-slate-900 font-semibold text-base">
            <div className="p-2 bg-rose-50 text-rose-700 rounded-lg">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3>2. Immediate File Destruction</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-3">
            Binary documents (.pdf, .docx) required for parsing are isolated within temporary OS sandbox files with guaranteed cleanup.
          </p>
          <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
            <li>Randomized UUID file names in <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">os.tmpdir()</code>.</li>
            <li>Unlinked immediately in a guaranteed <code className="font-mono bg-slate-100 px-1 py-0.5 rounded">finally</code> block upon success or error.</li>
            <li>Bounded 15-second parser timeout triggers immediate cleanup if parsing stalls.</li>
          </ul>
        </div>

        {/* Pillar 3: Third-Party AI Processing */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3 text-slate-900 font-semibold text-base">
            <div className="p-2 bg-purple-50 text-purple-700 rounded-lg">
              <Lock className="w-5 h-5" />
            </div>
            <h3>3. Third-Party AI Processing (Gemini)</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-3">
            When configured with a server-side Gemini API key, structured skill extraction and wording refinement are assisted by Google Gemini.
          </p>
          <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
            <li>Only sanitized text (not raw binaries or PDFs) is transmitted over TLS.</li>
            <li>All API keys remain strictly server-side and are never exposed to browser clients.</li>
            <li>If unconfigured or offline, 100% deterministic local algorithms handle extraction.</li>
          </ul>
        </div>

        {/* Pillar 4: Zero PII Logging */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3 text-slate-900 font-semibold text-base">
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <EyeOff className="w-5 h-5" />
            </div>
            <h3>4. PII Redaction in Server Logs</h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-3">
            Server logging uses deep-redaction sanitizers that prevent candidate personal information and credentials from reaching console logs.
          </p>
          <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
            <li>Automatic redaction of emails, phone numbers, full names, and addresses.</li>
            <li>Bearer tokens, API keys, and authorization headers are scrubbed.</li>
            <li>Raw resume text excerpts and buffers are excluded from request logs.</li>
          </ul>
        </div>
      </div>

      {/* Honest Limitations & Verification Notice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-slate-500 mt-0.5 shrink-0" />
          <div className="text-xs text-slate-600 leading-relaxed space-y-2">
            <h4 className="font-semibold text-slate-800 text-sm">Honest Disclosure of System Boundaries</h4>
            <p>
              We do not claim cryptographic zero-trace guarantees beyond what our architecture can technically verify. 
              Specifically:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>Browser Client State:</strong> Candidate data loaded into the current browser tab stays in the React component memory until you refresh or close the tab.
              </li>
              <li>
                <strong>External AI Services:</strong> Requests sent to Google Gemini are governed by Google Cloud&apos;s data governance and privacy policies for the respective project credentials.
              </li>
              <li>
                <strong>Network Transmission:</strong> All communication between browser and server uses standard HTTPS encryption provided by the deployment host.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
