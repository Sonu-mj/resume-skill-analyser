/**
 * @file src/api/client.ts
 * Frontend API client communicating with backend endpoints.
 */

import {
  HealthCheckResponse,
  ProjectPhase,
  ApiResponse,
  ParsedResumeDocument,
  ApiErrorResponse,
  CandidateProfile,
  JobListing,
  JobMatchResult,
  ProfileRating,
  ImprovementTip,
} from '../../shared/types.ts';

export class ApiClientError extends Error {
  public code: string;
  public details?: unknown;
  public correlationId?: string;

  constructor(message: string, code = 'API_ERROR', details?: unknown, correlationId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.details = details;
    this.correlationId = correlationId;
  }
}

/**
 * Safely parses API responses, guaranteeing typed ApiClientError instances
 * and preventing unhandled browser DOMException (e.g. WebKit DOM Exception 12:
 * "The string did not match the expected pattern.") when non-JSON or error bodies are returned.
 */
async function safeParseApiResponse<T>(
  response: Response,
  defaultErrorMessage: string,
  defaultErrorCode: string
): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  let payload: ApiResponse<T> | null = null;

  if (contentType.toLowerCase().includes('application/json')) {
    try {
      payload = await response.json();
    } catch (parseError) {
      throw new ApiClientError(
        `Failed to parse response payload as JSON: ${(parseError as Error).message}`,
        'INVALID_RESPONSE_FORMAT'
      );
    }
  } else {
    // Non-JSON response body (e.g., HTML 502/504 error, text 413 Payload Too Large, or connection resets)
    const rawText = await response.text().catch(() => '');
    if (!response.ok) {
      if (response.status === 413) {
        throw new ApiClientError(
          'The uploaded file exceeds the maximum 5MB size limit.',
          'FILE_TOO_LARGE'
        );
      }
      if (response.status === 429) {
        throw new ApiClientError(
          'Too many requests. Please slow down and try again shortly.',
          'RATE_LIMIT_EXCEEDED'
        );
      }
      if (response.status === 408 || response.status === 504) {
        throw new ApiClientError(
          'The upload request timed out. Please try again.',
          'REQUEST_TIMEOUT'
        );
      }
      throw new ApiClientError(
        rawText && rawText.length < 200 ? rawText : `${defaultErrorMessage} (HTTP ${response.status})`,
        defaultErrorCode
      );
    }

    throw new ApiClientError(
      `Unexpected content-type received from server: ${contentType || 'empty'}`,
      'INVALID_RESPONSE_FORMAT'
    );
  }

  if (!response.ok || !payload || !payload.success) {
    const errorDetail = (payload as ApiErrorResponse)?.error;
    throw new ApiClientError(
      errorDetail?.message || defaultErrorMessage,
      errorDetail?.code || defaultErrorCode,
      errorDetail?.details,
      errorDetail?.correlationId
    );
  }

  return payload.data;
}

/**
 * Fetch server health status
 */
export async function fetchHealth(): Promise<HealthCheckResponse> {
  const response = await fetch('/api/health');
  if (!response.ok) {
    throw new ApiClientError(`Health check failed with status ${response.status}`, 'HEALTH_CHECK_FAILED');
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  throw new ApiClientError('Invalid response received from health check', 'HEALTH_CHECK_FAILED');
}

/**
 * Fetch development phases roadmap
 */
export async function fetchRoadmap(): Promise<ProjectPhase[]> {
  const response = await fetch('/api/roadmap');
  return safeParseApiResponse<ProjectPhase[]>(
    response,
    'Failed to fetch development roadmap',
    'ROADMAP_FETCH_FAILED'
  );
}

/**
 * Upload a resume file (PDF or DOCX) to parse and extract text.
 */
export async function uploadResume(file: File): Promise<ParsedResumeDocument> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/resume/upload', {
    method: 'POST',
    body: formData,
  });

  return safeParseApiResponse<ParsedResumeDocument>(
    response,
    'Failed to upload and parse resume document',
    'UPLOAD_FAILED'
  );
}

/**
 * Extract structured CandidateProfile and normalized skills from resume text.
 */
export async function extractCandidateProfile(resumeText: string): Promise<CandidateProfile> {
  const response = await fetch('/api/skills/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText }),
  });

  const data = await safeParseApiResponse<{ profile: CandidateProfile }>(
    response,
    'Failed to extract candidate profile',
    'EXTRACTION_FAILED'
  );

  return data.profile;
}

/**
 * Fetch benchmark sample jobs catalog (52 realistic sample listings).
 */
export async function fetchBenchmarkJobs(): Promise<JobListing[]> {
  const response = await fetch('/api/jobs/benchmark');
  return safeParseApiResponse<JobListing[]>(
    response,
    'Failed to fetch benchmark job catalog',
    'BENCHMARK_FETCH_FAILED'
  );
}

/**
 * Match a candidate profile against jobs using the deterministic matching engine.
 */
export async function matchCandidateJobs(
  profile: CandidateProfile,
  jobs?: JobListing[]
): Promise<JobMatchResult[]> {
  const response = await fetch('/api/jobs/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profile, jobs }),
  });

  return safeParseApiResponse<JobMatchResult[]>(
    response,
    'Failed to match candidate profile against jobs',
    'MATCHING_FAILED'
  );
}

/**
 * Calculate transparent 10-point profile strength score based on fixed 5-criterion rubric.
 */
export async function rateCandidateProfile(
  profile: CandidateProfile,
  targetRole?: string
): Promise<ProfileRating> {
  const response = await fetch('/api/profile/rate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profile, targetRole }),
  });

  return safeParseApiResponse<ProfileRating>(
    response,
    'Failed to rate candidate profile',
    'RATING_FAILED'
  );
}

/**
 * Fetch evidence-based, prioritized resume improvement recommendations.
 */
export async function getImprovementRecommendations(
  profile: CandidateProfile,
  options?: {
    rating?: ProfileRating;
    targetJob?: JobListing;
    jobMatch?: JobMatchResult;
    targetRole?: string;
  }
): Promise<ImprovementTip[]> {
  const response = await fetch('/api/recommendations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profile,
      rating: options?.rating,
      targetJob: options?.targetJob,
      jobMatch: options?.jobMatch,
      targetRole: options?.targetRole,
    }),
  });

  return safeParseApiResponse<ImprovementTip[]>(
    response,
    'Failed to generate improvement recommendations',
    'RECOMMENDATIONS_FAILED'
  );
}

/**
 * Invokes the phase 2 placeholder upload endpoint to demonstrate error boundary handling
 */
export async function triggerPhase2Upload(fileName: string, mimeType: string): Promise<unknown> {
  const response = await fetch('/api/resume/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, mimeType }),
  });

  return safeParseApiResponse<unknown>(
    response,
    'Upload endpoint rejected payload',
    'UPLOAD_REJECTED'
  );
}
