/**
 * @file server/services/jobMatchingService.ts
 * Phase 4: Deterministic Job Matching Engine.
 * 
 * Accurately scores and ranks candidate profiles against job listings using multi-dimensional
 * criteria (required skill overlap, preferred skills, experience fit, seniority fit, project evidence).
 * Features 100% deterministic arithmetic, zero LLM variance, division-by-zero protection,
 * and stable multi-tier tie-breaking.
 */

import type { CandidateProfile, JobListing, JobMatchResult, JobMatchBreakdown } from '../../shared/types.ts';
import { normalizeSkill } from './skillDictionary.ts';
import { SAMPLE_BENCHMARK_JOBS } from '../../shared/sampleJobs.ts';
import { AppError } from '../utils/errorHandler.ts';

export class JobMatchingService {
  /**
   * Benchmark dataset of 52 realistic sample job listings
   */
  public readonly benchmarkJobs: JobListing[] = SAMPLE_BENCHMARK_JOBS;

  /**
   * Helper to collect and normalize all distinct skills from a candidate profile.
   * Includes skills from the profile.skills array as well as technologies cited in projects and experience.
   */
  public extractCandidateSkillsSet(profile: CandidateProfile): {
    normalizedSkills: string[];
    skillLookup: Map<string, string>; // lowercase -> canonical name
  } {
    const skillLookup = new Map<string, string>();

    // 1. Candidate explicit skills
    if (Array.isArray(profile?.skills)) {
      for (const skill of profile.skills) {
        if (!skill || !skill.name) continue;
        const norm = normalizeSkill(skill);
        const key = norm.name.toLowerCase();
        if (!skillLookup.has(key)) {
          skillLookup.set(key, norm.name);
        }
      }
    }

    // 2. Technologies referenced in projects
    if (Array.isArray(profile?.projects)) {
      for (const project of profile.projects) {
        if (Array.isArray(project.technologies)) {
          for (const tech of project.technologies) {
            if (!tech || typeof tech !== 'string') continue;
            const norm = normalizeSkill({ name: tech, category: 'technical' });
            const key = norm.name.toLowerCase();
            if (!skillLookup.has(key)) {
              skillLookup.set(key, norm.name);
            }
          }
        }
      }
    }

    // 3. Technologies referenced in work experience
    if (Array.isArray(profile?.experience)) {
      for (const exp of profile.experience) {
        if (Array.isArray(exp.skillsUsed)) {
          for (const s of exp.skillsUsed) {
            if (!s || typeof s !== 'string') continue;
            const norm = normalizeSkill({ name: s, category: 'technical' });
            const key = norm.name.toLowerCase();
            if (!skillLookup.has(key)) {
              skillLookup.set(key, norm.name);
            }
          }
        }
      }
    }

    return {
      normalizedSkills: Array.from(skillLookup.values()),
      skillLookup,
    };
  }

  /**
   * Normalizes and deduplicates a list of job skill requirements.
   */
  public normalizeJobSkills(skills: string[]): string[] {
    if (!Array.isArray(skills)) return [];
    const seen = new Set<string>();
    const normalized: string[] = [];

    for (const raw of skills) {
      if (!raw || typeof raw !== 'string' || raw.trim().length === 0) continue;
      const norm = normalizeSkill({ name: raw.trim(), category: 'technical' }).name;
      const key = norm.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        normalized.push(norm);
      }
    }

    return normalized;
  }

  /**
   * Estimate total years of professional experience from profile experience items and skills.
   */
  public estimateCandidateExperienceYears(profile: CandidateProfile): number {
    let maxSkillYears = 0;
    if (Array.isArray(profile?.skills)) {
      for (const s of profile.skills) {
        if (typeof s.yearsOfExperience === 'number' && s.yearsOfExperience > maxSkillYears) {
          maxSkillYears = s.yearsOfExperience;
        }
      }
    }

    // Count distinct experience roles
    const roleCount = Array.isArray(profile?.experience) ? profile.experience.length : 0;
    // Conservative baseline: each role represents approximately 1.5 - 2 years if no explicit years given
    const derivedRoleYears = roleCount * 1.5;

    return Math.max(maxSkillYears, Math.round(derivedRoleYears));
  }

  /**
   * Calculate experience level alignment score (0 - 100).
   */
  public calculateExperienceFit(
    candidateYears: number,
    jobLevel: JobListing['experienceLevel']
  ): number {
    switch (jobLevel) {
      case 'entry':
        // Expects 0 - 2 years
        if (candidateYears <= 2) return 100;
        if (candidateYears <= 4) return 95;
        if (candidateYears <= 6) return 85;
        return 75; // Overqualified, but capable

      case 'mid':
        // Expects 2 - 5 years
        if (candidateYears >= 2 && candidateYears <= 5) return 100;
        if (candidateYears === 1) return 80;
        if (candidateYears === 0) return 60;
        if (candidateYears <= 7) return 95;
        return 85;

      case 'senior':
        // Expects 5 - 8 years
        if (candidateYears >= 5 && candidateYears <= 8) return 100;
        if (candidateYears >= 3 && candidateYears < 5) return 75;
        if (candidateYears < 3) return 40;
        return 95;

      case 'lead':
        // Expects 7+ years
        if (candidateYears >= 7) return 100;
        if (candidateYears >= 5) return 80;
        if (candidateYears >= 3) return 55;
        return 30;

      case 'executive':
        // Expects 10+ years
        if (candidateYears >= 10) return 100;
        if (candidateYears >= 7) return 75;
        if (candidateYears >= 5) return 50;
        return 20;

      default:
        return 80;
    }
  }

  /**
   * Calculate seniority level match based on candidate role history.
   */
  public calculateSeniorityFit(
    profile: CandidateProfile,
    jobLevel: JobListing['experienceLevel']
  ): number {
    const pastTitles = Array.isArray(profile?.experience)
      ? profile.experience.map((e) => (e.position || '').toLowerCase())
      : [];

    const isSeniorTitle = pastTitles.some((t) => t.includes('senior') || t.includes('sr') || t.includes('principal'));
    const isLeadTitle = pastTitles.some((t) => t.includes('lead') || t.includes('manager') || t.includes('director') || t.includes('head'));

    if (jobLevel === 'entry') {
      return isLeadTitle ? 70 : isSeniorTitle ? 85 : 100;
    }
    if (jobLevel === 'mid') {
      return isSeniorTitle || isLeadTitle ? 95 : 90;
    }
    if (jobLevel === 'senior') {
      return isSeniorTitle ? 100 : isLeadTitle ? 95 : 60;
    }
    if (jobLevel === 'lead') {
      return isLeadTitle ? 100 : isSeniorTitle ? 80 : 50;
    }
    if (jobLevel === 'executive') {
      return isLeadTitle ? 90 : 40;
    }
    return 80;
  }

  /**
   * Match a single job against candidate profile.
   */
  public matchSingleJob(profile: CandidateProfile, job: JobListing): JobMatchResult {
    const { skillLookup } = this.extractCandidateSkillsSet(profile);

    // 1. Normalize and deduplicate job requirements
    const distinctRequired = this.normalizeJobSkills(job.requiredSkills || []);
    const distinctPreferred = this.normalizeJobSkills(job.preferredSkills || []);

    // 2. Identify matches and gaps
    const matchedRequired: string[] = [];
    const missingRequired: string[] = [];

    for (const reqSkill of distinctRequired) {
      const key = reqSkill.toLowerCase();
      if (skillLookup.has(key)) {
        matchedRequired.push(reqSkill);
      } else {
        missingRequired.push(reqSkill);
      }
    }

    const matchedPreferred: string[] = [];
    for (const prefSkill of distinctPreferred) {
      const key = prefSkill.toLowerCase();
      if (skillLookup.has(key)) {
        matchedPreferred.push(prefSkill);
      }
    }

    // 3. Calculate baseline skill match (avoiding division by zero)
    let baselineSkillMatch = 100;
    if (distinctRequired.length > 0) {
      baselineSkillMatch = Math.round((matchedRequired.length / distinctRequired.length) * 100);
    }

    // 4. Calculate skill overlap including preferred skills dimension
    let skillOverlap = baselineSkillMatch;
    if (distinctPreferred.length > 0) {
      const preferredRatio = (matchedPreferred.length / distinctPreferred.length) * 100;
      // 85% required skills weight, 15% preferred skills bonus
      skillOverlap = Math.round(baselineSkillMatch * 0.85 + preferredRatio * 0.15);
    }
    skillOverlap = Math.min(100, Math.max(0, skillOverlap));

    // 5. Calculate experience and seniority dimensions
    const candidateYears = this.estimateCandidateExperienceYears(profile);
    const experienceFit = this.calculateExperienceFit(candidateYears, job.experienceLevel);
    const seniorityFit = this.calculateSeniorityFit(profile, job.experienceLevel);

    // 6. Check project evidence relevance
    const relevantProjects: string[] = [];
    if (Array.isArray(profile?.projects)) {
      for (const project of profile.projects) {
        if (!project || !project.title) continue;
        const projectTechs = Array.isArray(project.technologies) ? project.technologies.map((t) => t.toLowerCase()) : [];
        const hasOverlap = distinctRequired.some((req) => projectTechs.includes(req.toLowerCase()));
        if (hasOverlap) {
          relevantProjects.push(project.title);
        }
      }
    }

    // Project evidence provides up to a +5 bonus to overall score (clamped to 100)
    const projectBonus = relevantProjects.length > 0 ? Math.min(5, relevantProjects.length * 2) : 0;

    // 7. Calculate composite match score:
    // 70% skill overlap + 20% experience fit + 10% seniority fit + project evidence bonus
    const compositeScore = Math.min(
      100,
      Math.max(0, Math.round(skillOverlap * 0.70 + experienceFit * 0.20 + seniorityFit * 0.10 + projectBonus))
    );

    const breakdown: JobMatchBreakdown = {
      skillOverlap,
      experienceFit,
      seniorityFit,
    };

    // 8. Generate clear evidence-based explanation
    const matchCountStr = `${matchedRequired.length} of ${distinctRequired.length} required skills matched`;
    const matchedListStr = matchedRequired.length > 0 ? ` (${matchedRequired.slice(0, 5).join(', ')})` : '';
    const missingStr =
      missingRequired.length > 0
        ? `Missing competencies: ${missingRequired.slice(0, 4).join(', ')}.`
        : 'Meets 100% of required technical proficiencies.';
    const projEvidenceStr =
      relevantProjects.length > 0
        ? ` Verified in ${relevantProjects.length} candidate portfolio project(s) (${relevantProjects.slice(0, 2).join(', ')}).`
        : '';
    const expStr = `Experience level fit: ${experienceFit}% for ${job.experienceLevel} tier.`;

    const analysisSummary = `${matchCountStr}${matchedListStr}. ${missingStr} ${expStr}${projEvidenceStr}`.trim();

    const allMatchedSkills = Array.from(new Set([...matchedRequired, ...matchedPreferred]));

    return {
      jobId: job.id,
      job,
      matchScore: compositeScore,
      matchedSkills: allMatchedSkills,
      missingSkills: missingRequired,
      scoreBreakdown: breakdown,
      analysisSummary,
    };
  }

  /**
   * Match and rank a candidate profile against a catalog of job listings.
   * If no jobs are provided, defaults to the 52-role benchmark dataset.
   * Employs stable multi-level tie-breaking for 100% deterministic ordering.
   */
  async matchJobs(
    profile: CandidateProfile,
    customCatalog?: JobListing[]
  ): Promise<JobMatchResult[]> {
    if (!profile) {
      throw new AppError('Candidate profile is required for job matching.', 400, 'MISSING_CANDIDATE_PROFILE');
    }

    const catalogToMatch =
      Array.isArray(customCatalog) && customCatalog.length > 0
        ? customCatalog
        : this.benchmarkJobs;

    const results = catalogToMatch.map((job) => this.matchSingleJob(profile, job));

    // Stable, deterministic multi-tier tie-breaking:
    // 1. Overall match score (descending)
    // 2. Number of matched skills (descending)
    // 3. Fewer missing skills (ascending)
    // 4. Experience fit (descending)
    // 5. Job title alphabetical (ascending)
    // 6. Job ID alphabetical (ascending)
    results.sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      if (b.matchedSkills.length !== a.matchedSkills.length) {
        return b.matchedSkills.length - a.matchedSkills.length;
      }
      if (a.missingSkills.length !== b.missingSkills.length) {
        return a.missingSkills.length - b.missingSkills.length;
      }
      if (b.scoreBreakdown.experienceFit !== a.scoreBreakdown.experienceFit) {
        return b.scoreBreakdown.experienceFit - a.scoreBreakdown.experienceFit;
      }
      const titleCompare = a.job.title.localeCompare(b.job.title);
      if (titleCompare !== 0) {
        return titleCompare;
      }
      return a.job.id.localeCompare(b.job.id);
    });

    return results;
  }
}

export const jobMatchingService = new JobMatchingService();
