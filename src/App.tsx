/**
 * @file src/App.tsx
 * Main Application Shell for Resume Skill Extractor & Job Matcher.
 * Integrates end-to-end document parsing, Gemini profile extraction,
 * 10-point transparent rubric rating, deterministic job matching, and
 * personalized improvement recommendations.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  HealthCheckResponse,
  ProjectPhase,
  ParsedResumeDocument,
  CandidateProfile,
  ProfileRating,
  JobMatchResult,
  JobListing,
  ImprovementTip,
} from '../shared/types.ts';
import {
  fetchHealth,
  fetchRoadmap,
  extractCandidateProfile,
  fetchBenchmarkJobs,
  matchCandidateJobs,
  rateCandidateProfile,
  getImprovementRecommendations,
  ApiClientError,
} from './api/client.ts';
import { PROJECT_PHASES } from '../shared/roadmap.ts';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { DashboardHeader } from './components/dashboard/DashboardHeader.tsx';
import { ResumeUploadPlaceholder } from './components/dashboard/ResumeUploadPlaceholder.tsx';
import { CandidateProfileView } from './components/dashboard/CandidateProfileView.tsx';
import { ProfileRatingCard } from './components/dashboard/ProfileRatingCard.tsx';
import { JobMatchingCard } from './components/dashboard/JobMatchingCard.tsx';
import { ImprovementRecommendationsCard } from './components/dashboard/ImprovementRecommendationsCard.tsx';
import { PipelineStatusBanner, PipelineStep } from './components/dashboard/PipelineStatusBanner.tsx';
import { PhaseRoadmapNotice } from './components/dashboard/PhaseRoadmapNotice.tsx';
import { DataContractsViewer } from './components/dashboard/DataContractsViewer.tsx';
import { ScoringRubricViewer } from './components/dashboard/ScoringRubricViewer.tsx';
import { PrivacyPolicyViewer } from './components/dashboard/PrivacyPolicyViewer.tsx';

// Standardized built-in demo profile for instant testing without file upload
const SAMPLE_DEMO_PROFILE: CandidateProfile = {
  id: 'cand-alex-vance-sample',
  fullName: 'Alex Vance',
  email: 'alex.vance@example.com',
  phone: '(555) 234-5678',
  location: 'Seattle, WA',
  summary: 'Senior full-stack engineer with 7+ years of experience architecting distributed cloud systems, real-time data pipelines, and responsive frontend applications using TypeScript, React, and Node.js.',
  skills: [
    { name: 'TypeScript', category: 'technical', proficiency: 'expert', isExplicit: true, yearsOfExperience: 6, evidenceSnippet: 'Architected large-scale TypeScript microservices and strict client schemas' },
    { name: 'React', category: 'technical', proficiency: 'expert', isExplicit: true, yearsOfExperience: 7, evidenceSnippet: 'Engineered high-concurrency real-time dashboards in React' },
    { name: 'Node.js', category: 'technical', proficiency: 'advanced', isExplicit: true, yearsOfExperience: 6, evidenceSnippet: 'Authored high-throughput event processing services in Node.js' },
    { name: 'PostgreSQL', category: 'technical', proficiency: 'advanced', isExplicit: true, yearsOfExperience: 5, evidenceSnippet: 'Optimized complex SQL queries, partition schemes, and relational models' },
    { name: 'Docker', category: 'tool', proficiency: 'advanced', isExplicit: true, yearsOfExperience: 4, evidenceSnippet: 'Containerized all deployment workloads for Kubernetes clusters' },
    { name: 'Git', category: 'tool', proficiency: 'expert', isExplicit: true, yearsOfExperience: 7, evidenceSnippet: 'Managed Git trunk workflows and CI/CD automation' },
    { name: 'REST APIs', category: 'technical', proficiency: 'advanced', isExplicit: true, yearsOfExperience: 6, evidenceSnippet: 'Designed versioned RESTful APIs with OpenAPI specs' },
    { name: 'Problem Solving', category: 'soft', proficiency: 'advanced', isExplicit: true, evidenceSnippet: 'Resolved mission-critical production outages with zero data loss' },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'CloudTech Solutions',
      position: 'Staff Software Engineer',
      startDate: '2021-03',
      endDate: 'Present',
      isCurrentRole: true,
      location: 'Seattle, WA',
      responsibilities: [
        'Architected high-throughput streaming pipeline cutting server response latency by 42%.',
        'Led team of 8 engineers across 4 quarterly product releases with 99.98% uptime.',
        'Mentored junior and mid-level software engineers through structured pair programming.',
      ],
      skillsUsed: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'],
    },
    {
      id: 'exp-2',
      company: 'DataFlow Systems',
      position: 'Senior Software Engineer',
      startDate: '2018-06',
      endDate: '2021-02',
      isCurrentRole: false,
      location: 'San Francisco, CA',
      responsibilities: [
        'Developed customer portal web dashboard with interactive analytics.',
        'Refactored legacy database queries, reducing query execution times by 35%.',
      ],
      skillsUsed: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'State University of Technology',
      degree: 'B.S. in Computer Science',
      fieldOfStudy: 'Computer Science',
      endDate: '2018',
      highlights: ['Graduated with Magna Cum Laude honors', 'President of ACM Student Chapter'],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Real-Time Telemetry Hub',
      description: 'Distributed WebSocket event streaming hub processing 40,000 events/second with automated failover.',
      technologies: ['TypeScript', 'Node.js', 'React', 'PostgreSQL', 'Docker'],
      link: 'https://github.com/example/telemetry-hub',
    },
    {
      id: 'proj-2',
      title: 'DevOps Workflow Orchestrator',
      description: 'Internal developer tool simplifying containerized service deployments with visual pipeline logs.',
      technologies: ['React', 'TypeScript', 'Docker', 'REST APIs'],
      link: 'https://github.com/example/workflow-orchestrator',
    },
  ],
  achievements: [
    'Engineered core event pipeline handling 2M+ daily active sessions at 99.98% SLA.',
    'Authored company-wide TypeScript coding standards and code review checklist.',
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

// Incomplete profile for testing insufficient evidence state
const INCOMPLETE_DEMO_PROFILE: CandidateProfile = {
  id: 'cand-sparse-test',
  fullName: 'Anonymous Candidate',
  summary: '',
  skills: [],
  experience: [],
  education: [],
  projects: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'roadmap' | 'contracts' | 'rubric' | 'privacy'>('dashboard');
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [phases, setPhases] = useState<ProjectPhase[]>(PROJECT_PHASES);

  // Application Pipeline State
  const [parsedDocument, setParsedDocument] = useState<ParsedResumeDocument | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [profileRating, setProfileRating] = useState<ProfileRating | null>(null);
  const [benchmarkJobs, setBenchmarkJobs] = useState<JobListing[]>([]);
  const [jobMatches, setJobMatches] = useState<JobMatchResult[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [improvementTips, setImprovementTips] = useState<ImprovementTip[]>([]);

  // Pipeline Execution State
  const [pipelineStep, setPipelineStep] = useState<PipelineStep>('idle');
  const [pipelineError, setPipelineError] = useState<{ message: string; correlationId?: string } | null>(null);

  const checkHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch (err) {
      console.warn('Health check request error:', err);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    fetchRoadmap()
      .then((data) => {
        if (data && data.length > 0) {
          setPhases(data);
        }
      })
      .catch((err) => {
        console.warn('Roadmap endpoint fallback to bundled:', err);
      });
  }, [checkHealth]);

  /**
   * Runs the full analysis pipeline given extracted text:
   * 1. Profile extraction
   * 2. Rubric strength rating
   * 3. Deterministic job matching against benchmark dataset
   * 4. Personalized improvement recommendations
   */
  const executeAnalysisPipeline = async (profile: CandidateProfile, targetJob?: JobListing) => {
    setPipelineError(null);
    setCandidateProfile(profile);

    try {
      // Step 2: Rating
      setPipelineStep('scoring');
      const rating = await rateCandidateProfile(profile, targetJob?.title);
      setProfileRating(rating);

      // Step 3: Jobs
      setPipelineStep('matching');
      let jobs = benchmarkJobs;
      if (!jobs || jobs.length === 0) {
        jobs = await fetchBenchmarkJobs();
        setBenchmarkJobs(jobs);
      }
      const matches = await matchCandidateJobs(profile, jobs);
      setJobMatches(matches);

      // Step 4: Recommendations
      setPipelineStep('recommending');
      const activeJob = targetJob || (selectedJobId ? jobs.find((j) => j.id === selectedJobId) : undefined);
      const tips = await getImprovementRecommendations(profile, {
        rating,
        targetJob: activeJob,
        targetRole: activeJob?.title,
      });
      setImprovementTips(tips);

      setPipelineStep('complete');
    } catch (err) {
      setPipelineStep('error');
      if (err instanceof ApiClientError) {
        setPipelineError({
          message: err.message,
          correlationId: err.correlationId,
        });
      } else {
        setPipelineError({
          message: (err as Error).message || 'An error occurred during career intelligence analysis.',
        });
      }
    }
  };

  /**
   * Triggered when a document is uploaded and parsed in the dropzone
   */
  const handleDocumentParsed = async (doc: ParsedResumeDocument | null) => {
    setParsedDocument(doc);
    if (!doc) {
      setCandidateProfile(null);
      setProfileRating(null);
      setJobMatches([]);
      setSelectedJobId(null);
      setImprovementTips([]);
      setPipelineStep('idle');
      setPipelineError(null);
      return;
    }

    setPipelineError(null);
    setPipelineStep('extracting');

    try {
      const extractedProfile = await extractCandidateProfile(doc.sanitizedText);
      await executeAnalysisPipeline(extractedProfile);
    } catch (err) {
      setPipelineStep('error');
      if (err instanceof ApiClientError) {
        setPipelineError({
          message: err.message,
          correlationId: err.correlationId,
        });
      } else {
        setPipelineError({
          message: (err as Error).message || 'Extraction failed for the uploaded document.',
        });
      }
    }
  };

  /**
   * Handle selecting a job from the matched job cards
   */
  const handleSelectJob = async (jobId: string) => {
    const isDeselecting = selectedJobId === jobId;
    const newSelectedId = isDeselecting ? null : jobId;
    setSelectedJobId(newSelectedId);

    if (candidateProfile) {
      const targetJob = newSelectedId ? benchmarkJobs.find((j) => j.id === newSelectedId) : undefined;
      try {
        setPipelineStep('recommending');
        const tips = await getImprovementRecommendations(candidateProfile, {
          rating: profileRating || undefined,
          targetJob,
          targetRole: targetJob?.title,
        });
        setImprovementTips(tips);
        setPipelineStep('complete');
      } catch (err) {
        setPipelineStep('error');
        setPipelineError({
          message: 'Failed to update recommendations for selected role.',
        });
      }
    }
  };

  /**
   * Load rich sample candidate profile directly
   */
  const handleLoadSampleProfile = async () => {
    setPipelineStep('extracting');
    setParsedDocument({
      fileName: 'alex_vance_resume.pdf',
      fileSizeBytes: 2048,
      mimeType: 'application/pdf',
      detectedFormat: 'pdf',
      rawText: SAMPLE_DEMO_PROFILE.summary || '',
      sanitizedText: SAMPLE_DEMO_PROFILE.summary || '',
      wordCount: 185,
      characterCount: 1240,
      pageCount: 1,
      extractedAt: new Date().toISOString(),
    });

    await executeAnalysisPipeline(SAMPLE_DEMO_PROFILE);
  };

  /**
   * Load incomplete profile to test insufficient evidence state handling
   */
  const handleLoadIncompleteProfile = async () => {
    setPipelineStep('extracting');
    setParsedDocument(null);
    await executeAnalysisPipeline(INCOMPLETE_DEMO_PROFILE);
  };

  const selectedJob = selectedJobId ? benchmarkJobs.find((j) => j.id === selectedJobId) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Top Bar Contract */}
      <Navbar
        health={health}
        healthLoading={healthLoading}
        onRefreshHealth={checkHealth}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as typeof activeTab)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <DashboardHeader health={health} />

        {/* View Selection Segmented Tabs (Interactive Filter Controls) */}
        <div className="overflow-x-auto max-w-full pb-1 mb-8">
          <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg w-max">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dashboard Overview
            </button>
            <button
              onClick={() => setActiveTab('roadmap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'roadmap'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Development Roadmap
            </button>
            <button
              onClick={() => setActiveTab('contracts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'contracts'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Data Contracts
            </button>
            <button
              onClick={() => setActiveTab('rubric')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'rubric'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Scoring Rubric (10.0 Pts)
            </button>
            <button
              onClick={() => setActiveTab('privacy')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'privacy'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Privacy & Security
            </button>
          </div>
        </div>

        {/* Tab 1: Primary Integrated Dashboard Grid */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Pipeline Status Banner during loading, completion, or error states */}
            <PipelineStatusBanner
              currentStep={pipelineStep}
              errorMessage={pipelineError?.message}
              correlationId={pipelineError?.correlationId}
              onRetry={() => {
                if (candidateProfile) executeAnalysisPipeline(candidateProfile);
                else if (parsedDocument) handleDocumentParsed(parsedDocument);
              }}
              onDismissError={() => setPipelineError(null)}
            />

            {/* Upper Grid: Document Ingestion & Candidate Profile View */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              <ResumeUploadPlaceholder
                parsedDocument={parsedDocument}
                onDocumentParsed={handleDocumentParsed}
                onAnalyzeDocument={(doc) => handleDocumentParsed(doc)}
                onLoadSampleCandidate={handleLoadSampleProfile}
                onLoadIncompleteProfile={handleLoadIncompleteProfile}
                isAnalyzing={
                  pipelineStep === 'parsing' ||
                  pipelineStep === 'extracting' ||
                  pipelineStep === 'scoring' ||
                  pipelineStep === 'matching' ||
                  pipelineStep === 'recommending'
                }
              />

              <CandidateProfileView
                profile={candidateProfile}
                isLoading={pipelineStep === 'extracting'}
              />
            </div>

            {/* Middle Grid: Profile Strength Rating & Prioritized Improvement Recommendations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              <ProfileRatingCard
                rating={profileRating}
                isLoading={pipelineStep === 'scoring'}
              />

              <ImprovementRecommendationsCard
                tips={improvementTips}
                selectedJob={selectedJob}
                onClearSelectedJob={() => handleSelectJob(selectedJobId || '')}
                isLoading={pipelineStep === 'recommending'}
              />
            </div>

            {/* Bottom Grid: Deterministic Job Opportunities Engine */}
            <div>
              <JobMatchingCard
                matches={jobMatches}
                selectedJobId={selectedJobId}
                onSelectJob={handleSelectJob}
                isLoading={pipelineStep === 'matching'}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Development Roadmap */}
        {activeTab === 'roadmap' && <PhaseRoadmapNotice phases={phases} />}

        {/* Tab 3: Shared Data Contracts */}
        {activeTab === 'contracts' && <DataContractsViewer />}

        {/* Tab 4: 10-Point Scoring Rubric */}
        {activeTab === 'rubric' && <ScoringRubricViewer />}

        {/* Tab 5: Privacy & Data Lifecycle */}
        {activeTab === 'privacy' && <PrivacyPolicyViewer />}
      </main>

      <Footer />
    </div>
  );
}
