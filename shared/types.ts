/**
 * @file shared/types.ts
 * Unified Data Contracts for Resume Skill Extractor & Job Matcher
 * Shared between Express server runtime and React client application.
 */

export type SkillCategory = 'technical' | 'soft' | 'domain' | 'tool' | 'language';
export type SkillProficiency = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface ExtractedSkill {
  name: string;
  category: SkillCategory;
  proficiency?: SkillProficiency;
  yearsOfExperience?: number;
  evidenceSnippet?: string;
  isExplicit?: boolean; // distinguishes explicit textual evidence from inference
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer?: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startDate?: string;
  endDate?: string;
  gradeOrGpa?: string;
  highlights?: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  role?: string;
  link?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate?: string;
  isCurrentRole?: boolean;
  location?: string;
  responsibilities: string[];
  skillsUsed?: string[];
}

export interface CandidateProfile {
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
  certifications?: CertificationItem[];
  achievements?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ParsedResumeDocument {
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
}

export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'remote' | 'hybrid';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead' | 'executive';

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  description: string;
  requiredSkills: string[];
  preferredSkills?: string[];
  salaryRange?: {
    min: number;
    max: number;
    currency: string;
  };
  postedDate?: string;
  isSample?: boolean;
}

export interface JobMatchBreakdown {
  skillOverlap: number;       // 0 - 100
  experienceFit: number;      // 0 - 100
  seniorityFit: number;       // 0 - 100
}

export interface JobMatchResult {
  jobId: string;
  job: JobListing;
  matchScore: number;         // 0 - 100 overall composite score
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: JobMatchBreakdown;
  analysisSummary: string;
}

export interface CriterionEvaluation {
  name: string;
  score: number;
  maxScore: number;
  rationale: string;
  supportingEvidence: string[];
}

export interface RubricEvaluationBreakdown {
  relevantSkills: CriterionEvaluation;
  projectsAndApplication: CriterionEvaluation;
  experienceOrPracticalWork: CriterionEvaluation;
  achievementsAndResults: CriterionEvaluation;
  resumeCompletenessAndClarity: CriterionEvaluation;
}

export interface RubricBreakdown {
  relevantSkills: number;              // out of 3.0
  projectsAndApplication: number;      // out of 2.0
  experienceOrPracticalWork: number;   // out of 2.0
  achievementsAndResults: number;      // out of 1.0
  resumeCompletenessAndClarity: number;// out of 2.0
  // Backwards compatibility aliases
  skillClarity?: number;
  impactAndMetrics?: number;
  experienceDepth?: number;
  educationAndCredentials?: number;
  presentationAndFormatting?: number;
}

export interface ProfileRating {
  overallScore: number;             // 0.0 - 10.0 scale
  rubricVersion: string;            // e.g. "rubric-v2.0"
  status: 'evaluated' | 'insufficient_evidence';
  insufficientEvidenceReason?: string;
  criteria?: RubricEvaluationBreakdown;
  rubricBreakdown: RubricBreakdown;
  strengths: string[];
  weaknesses: string[];
  summary: string;
  targetRole?: string;
  evaluatedAt: string;
}

export type TipCategory = 
  | 'skills' 
  | 'projects' 
  | 'experience' 
  | 'resume_presentation' 
  | 'formatting' 
  | 'impact' 
  | 'keywords';

export type TipPriority = 'high' | 'medium' | 'low';
export type SkillGapType = 'absent' | 'not_demonstrated' | 'not_applicable';

export interface ImprovementTip {
  id: string;
  category: TipCategory;
  priority: TipPriority;
  title: string;
  description: string;
  observedWeakness: string;
  whyItMatters: string;
  actionableStep: string;
  actionableSteps: string[];
  supportingEvidence: string;
  evidenceBasis: string;
  skillGapType?: SkillGapType;
}

/**
 * Standard API Error Detail
 */
export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
  correlationId?: string;
  timestamp: string;
}

/**
 * Standard API Error Response
 */
export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

/**
 * Standard API Success Response
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  correlationId?: string;
  timestamp: string;
}

/**
 * Standard API Response Envelope
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Server Health Check Response
 */
export interface HealthCheckResponse {
  status: 'healthy' | 'degraded';
  version: string;
  environment: string;
  uptimeSeconds: number;
  correlationId?: string;
  timestamp: string;
  services: {
    server: 'ok';
    geminiApiConfigured: boolean;
  };
}

/**
 * Versioned V1 API Contracts
 */
export interface V1ResumeUploadRequest {
  fileName?: string;
  mimeType?: string;
  fileBase64?: string;
}

export type V1ResumeUploadResponse = ApiSuccessResponse<ParsedResumeDocument>;

export interface V1SkillExtractionRequest {
  resumeText: string;
}

export type V1SkillExtractionResponse = ApiSuccessResponse<{
  profile: CandidateProfile;
  skills: ExtractedSkill[];
}>;

export interface V1ProfileRatingRequest {
  profile: CandidateProfile;
  targetRole?: string;
}

export type V1ProfileRatingResponse = ApiSuccessResponse<ProfileRating>;

export interface V1JobMatchRequest {
  profile: CandidateProfile;
  jobs: JobListing[];
}

export type V1JobMatchResponse = ApiSuccessResponse<JobMatchResult[]>;

export interface V1ImprovementTipRequest {
  profile: CandidateProfile;
  rating?: ProfileRating;
  jobMatch?: JobMatchResult;
  targetJob?: JobListing;
  targetRole?: string;
}

export type V1ImprovementTipResponse = ApiSuccessResponse<ImprovementTip[]>;

/**
 * Phase Roadmap Status Contract
 */
export type ProjectPhaseId = 
  | 'phase-1-foundation'
  | 'phase-2-document-parsing'
  | 'phase-3-gemini-skill-extraction'
  | 'phase-4-rubric-rating'
  | 'phase-5-job-matching'
  | 'phase-6-improvement-tips'
  | 'phase-7-production-release';

export interface ProjectPhase {
  id: ProjectPhaseId;
  phaseNumber: number;
  title: string;
  description: string;
  status: 'completed' | 'in_progress' | 'planned';
  deliverables: string[];
}
