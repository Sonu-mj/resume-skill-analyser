/**
 * @file server/services/profileRatingService.ts
 * Phase 5: Profile Strength Rating Service.
 * 
 * Implements a transparent, explainable 10-point scoring rubric:
 * 1. Relevant skills: 0–3 points
 * 2. Projects and practical application: 0–2 points
 * 3. Relevant experience or equivalent practical work: 0–2 points
 * 4. Achievements and evidence of results: 0–1 point
 * 5. Resume completeness, clarity and organization: 0–2 points
 * 
 * 100% server-side deterministic scoring rules. Zero demographic bias.
 * Fresh-graduate friendly: recognises academic capstones, hackathons, and internships.
 * Returns insufficient_evidence status for unparseable or sparse profiles.
 */

import type {
  CandidateProfile,
  ProfileRating,
  CriterionEvaluation,
  RubricEvaluationBreakdown,
  RubricBreakdown,
} from '../../shared/types.ts';
import { normalizeSkill } from './skillDictionary.ts';

export class ProfileRatingService {
  /**
   * Version of the scoring rubric for auditability and tracking
   */
  public readonly RUBRIC_VERSION = 'v1.0.0-phase5-fixed10pt';

  /**
   * Domain-specific keyword heuristics for evaluating target role relevance
   */
  private getTargetRoleKeywords(targetRole?: string): string[] {
    if (!targetRole || typeof targetRole !== 'string') {
      return ['javascript', 'typescript', 'python', 'react', 'node', 'sql', 'git', 'docker', 'api'];
    }

    const lower = targetRole.toLowerCase();
    if (lower.includes('front') || lower.includes('ui') || lower.includes('react') || lower.includes('web')) {
      return ['react', 'typescript', 'javascript', 'html', 'css', 'tailwind', 'next', 'vue', 'angular', 'redux', 'frontend'];
    }
    if (lower.includes('back') || lower.includes('api') || lower.includes('server')) {
      return ['node', 'python', 'go', 'java', 'postgresql', 'sql', 'express', 'fastapi', 'docker', 'rest', 'backend', 'mongodb', 'redis'];
    }
    if (lower.includes('data') || lower.includes('analyst') || lower.includes('bi')) {
      return ['sql', 'python', 'postgresql', 'tableau', 'excel', 'pandas', 'analytics', 'data', 'power bi', 'statistics'];
    }
    if (lower.includes('machine learning') || lower.includes('ai') || lower.includes('ml')) {
      return ['python', 'machine learning', 'artificial intelligence', 'pytorch', 'tensorflow', 'scikit', 'deep learning', 'nlp', 'docker'];
    }
    if (lower.includes('cloud') || lower.includes('devops') || lower.includes('sre') || lower.includes('infra')) {
      return ['aws', 'docker', 'kubernetes', 'linux', 'ci/cd', 'terraform', 'git', 'cloud', 'gcp', 'azure'];
    }
    if (lower.includes('qa') || lower.includes('test') || lower.includes('quality') || lower.includes('sdet')) {
      return ['test', 'automation', 'playwright', 'jest', 'cypress', 'javascript', 'typescript', 'python', 'ci/cd', 'qa'];
    }

    return ['javascript', 'typescript', 'python', 'react', 'node', 'sql', 'git', 'docker', 'api'];
  }

  /**
   * Checks whether a profile contains sufficient verifiable structure to evaluate.
   */
  public hasSufficientEvidence(profile: CandidateProfile): { sufficient: boolean; reason?: string } {
    if (!profile) {
      return { sufficient: false, reason: 'Profile object is null or undefined.' };
    }

    const hasName = typeof profile.fullName === 'string' && profile.fullName.trim().length > 0;
    const skillCount = Array.isArray(profile.skills) ? profile.skills.length : 0;
    const expCount = Array.isArray(profile.experience) ? profile.experience.length : 0;
    const projCount = Array.isArray(profile.projects) ? profile.projects.length : 0;
    const eduCount = Array.isArray(profile.education) ? profile.education.length : 0;

    if (!hasName) {
      return { sufficient: false, reason: 'Candidate name is missing.' };
    }

    const totalSectionsWithContent = (skillCount > 0 ? 1 : 0) + (expCount > 0 ? 1 : 0) + (projCount > 0 ? 1 : 0) + (eduCount > 0 ? 1 : 0);

    // Require at least 2 distinct sections with verifiable content, or at least 3 skills
    if (totalSectionsWithContent < 2 && skillCount < 3) {
      return {
        sufficient: false,
        reason: 'Profile contains insufficient verifiable information (requires at least 2 structured resume sections or 3 verified skills).',
      };
    }

    return { sufficient: true };
  }

  /**
   * Criterion 1: Relevant Skills (0–3 points)
   */
  private evaluateRelevantSkills(
    profile: CandidateProfile,
    roleKeywords: string[]
  ): CriterionEvaluation {
    const rawSkills = Array.isArray(profile.skills) ? profile.skills : [];
    const normalized = rawSkills.map((s) => normalizeSkill(s));
    const evidence: string[] = [];

    let score = 0.0;

    // 1. Foundational skill volume (up to 1.0 pt)
    if (normalized.length >= 6) {
      score += 1.0;
      evidence.push(`Broad skill breadth: ${normalized.length} competencies cataloged`);
    } else if (normalized.length >= 3) {
      score += 0.5;
      evidence.push(`Foundational technical breadth: ${normalized.length} competencies cataloged`);
    } else if (normalized.length > 0) {
      score += 0.2;
      evidence.push(`Basic skill presence: ${normalized.length} skill listed`);
    }

    // 2. Explicit evidence & depth (up to 1.0 pt)
    const skillsWithSnippets = normalized.filter((s) => s.evidenceSnippet && s.evidenceSnippet.trim().length > 5);
    const advancedSkills = normalized.filter((s) => s.proficiency === 'advanced' || s.proficiency === 'expert');

    if (skillsWithSnippets.length >= 3 || advancedSkills.length >= 2) {
      score += 1.0;
      evidence.push(`Demonstrated depth: ${skillsWithSnippets.length} skill(s) supported by direct resume evidence snippets`);
    } else if (skillsWithSnippets.length >= 1 || advancedSkills.length >= 1) {
      score += 0.5;
      evidence.push(`Partial depth: Evidence documented for ${skillsWithSnippets.length} skill(s)`);
    }

    // 3. Relevance to target role (up to 1.0 pt)
    const matchingRoleSkills = normalized.filter((s) =>
      roleKeywords.some((kw) => s.name.toLowerCase().includes(kw) || kw.includes(s.name.toLowerCase()))
    );

    if (matchingRoleSkills.length >= 3) {
      score += 1.0;
      evidence.push(`High target-role alignment: ${matchingRoleSkills.length} skills directly match target domain (${matchingRoleSkills.slice(0, 3).map((s) => s.name).join(', ')})`);
    } else if (matchingRoleSkills.length >= 1) {
      score += 0.5;
      evidence.push(`Moderate target-role alignment: ${matchingRoleSkills.length} skill matches target domain (${matchingRoleSkills.map((s) => s.name).join(', ')})`);
    } else {
      evidence.push('Limited direct alignment between extracted skills and target role domain');
    }

    const finalScore = Math.min(3.0, Math.max(0.0, Number(score.toFixed(1))));
    const rationale = `Evaluated ${normalized.length} verified skill(s) against target domain requirements.`;

    return {
      name: 'Relevant Skills',
      score: finalScore,
      maxScore: 3.0,
      rationale,
      supportingEvidence: evidence,
    };
  }

  /**
   * Criterion 2: Projects and Practical Application (0–2 points)
   * Recognizes academic capstones, hackathons, open source, and personal projects.
   */
  private evaluateProjectsAndApplication(profile: CandidateProfile): CriterionEvaluation {
    const projects = Array.isArray(profile.projects) ? profile.projects : [];
    const evidence: string[] = [];
    let score = 0.0;

    if (projects.length >= 1) {
      score += 1.0;
      const p1 = projects[0];
      const techCount = Array.isArray(p1.technologies) ? p1.technologies.length : 0;
      evidence.push(`Practical portfolio project '${p1.title}' with ${techCount} integrated technologies`);

      // 2. Additional project or depth (up to 1.0 pt)
      if (projects.length >= 2) {
        score += 0.7;
        evidence.push(`Demonstrated hands-on breadth with ${projects.length} distinct technical projects`);
      }

      const hasLinksOrRichDescription = projects.some(
        (p) => (p.link && p.link.trim().length > 0) || (p.description && p.description.length > 50)
      );
      if (hasLinksOrRichDescription) {
        score += 0.3;
        evidence.push('Includes detailed functional descriptions or verifiable project links');
      }
    } else {
      evidence.push('No independent, academic, or portfolio projects cataloged in profile');
    }

    const finalScore = Math.min(2.0, Math.max(0.0, Number(score.toFixed(1))));
    const rationale = projects.length > 0
      ? `Assessed ${projects.length} practical project(s) demonstrating applied competency.`
      : 'No dedicated project portfolio items detected.';

    return {
      name: 'Projects and Practical Application',
      score: finalScore,
      maxScore: 2.0,
      rationale,
      supportingEvidence: evidence,
    };
  }

  /**
   * Criterion 3: Relevant Experience or Equivalent Practical Work (0–2 points)
   * Evaluates internships, co-ops, research assistantships, and professional employment.
   */
  private evaluateExperienceOrPracticalWork(profile: CandidateProfile): CriterionEvaluation {
    const experience = Array.isArray(profile.experience) ? profile.experience : [];
    const evidence: string[] = [];
    let score = 0.0;

    if (experience.length >= 1) {
      // Has at least one work role or internship
      score += 1.0;
      const role1 = experience[0];
      evidence.push(`Documented practical role: '${role1.position}' at ${role1.company}`);

      // Responsibilities and tenure depth (up to 1.0 pt)
      const hasDetailedResponsibilities = experience.some(
        (e) => Array.isArray(e.responsibilities) && e.responsibilities.length >= 2
      );
      if (hasDetailedResponsibilities) {
        score += 0.5;
        evidence.push('Detailed day-to-day responsibilities and technical execution documented');
      }

      if (experience.length >= 2 || experience.some((e) => e.isCurrentRole || (e.skillsUsed && e.skillsUsed.length > 0))) {
        score += 0.5;
        evidence.push('Sustained tenure or multiple practical engagements cataloged');
      }
    } else {
      // Check if candidate has academic internships or high project volume as substitute
      const projects = Array.isArray(profile.projects) ? profile.projects : [];
      if (projects.length >= 3) {
        score += 0.5;
        evidence.push('Substantial project volume serves as partial practical equivalent for entry-level candidate');
      } else {
        evidence.push('No formal employment, internships, or practical work history listed');
      }
    }

    const finalScore = Math.min(2.0, Math.max(0.0, Number(score.toFixed(1))));
    const rationale = experience.length > 0
      ? `Evaluated ${experience.length} practical work engagement(s) and role histories.`
      : 'Evaluated practical work history and project equivalencies.';

    return {
      name: 'Relevant Experience or Practical Work',
      score: finalScore,
      maxScore: 2.0,
      rationale,
      supportingEvidence: evidence,
    };
  }

  /**
   * Criterion 4: Achievements and Evidence of Results (0–1 point)
   * Recognizes quantifiable impact, metrics, awards, certifications, and academic honors.
   */
  private evaluateAchievementsAndResults(profile: CandidateProfile): CriterionEvaluation {
    const evidence: string[] = [];
    let score = 0.0;

    // 1. Search for quantifiable metrics in experience and project descriptions
    let metricsFound = 0;
    const metricRegex = /\b(\d+%\b|\$\d+|\b\d+\s?(k|m|million|billion|users|requests|services|queries|percent)\b)/i;

    if (Array.isArray(profile.experience)) {
      for (const exp of profile.experience) {
        if (Array.isArray(exp.responsibilities)) {
          for (const resp of exp.responsibilities) {
            if (metricRegex.test(resp)) {
              metricsFound++;
            }
          }
        }
      }
    }

    if (Array.isArray(profile.projects)) {
      for (const proj of profile.projects) {
        if (metricRegex.test(proj.description || '')) {
          metricsFound++;
        }
      }
    }

    if (metricsFound >= 2) {
      score += 0.6;
      evidence.push(`Found ${metricsFound} quantifiable outcomes and metric-driven statements`);
    } else if (metricsFound === 1) {
      score += 0.4;
      evidence.push('Contains at least one quantifiable outcome or impact metric');
    }

    // 2. Check certifications & awards
    const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
    const awards = Array.isArray(profile.achievements) ? profile.achievements : [];

    if (certs.length > 0 || awards.length > 0) {
      score += 0.4;
      const certNames = certs.map((c) => c.name).concat(awards).slice(0, 2).join(', ');
      evidence.push(`Documented credentials / achievements: ${certNames}`);
    }

    if (evidence.length === 0) {
      evidence.push('Lacks quantifiable metrics, certifications, or competitive honors');
    }

    const finalScore = Math.min(1.0, Math.max(0.0, Number(score.toFixed(1))));
    const rationale = metricsFound > 0 || certs.length > 0 || awards.length > 0
      ? 'Verified quantifiable accomplishments, measurable impacts, or industry credentials.'
      : 'Opportunity to strengthen profile by adding quantifiable business outcomes or metrics.';

    return {
      name: 'Achievements and Evidence of Results',
      score: finalScore,
      maxScore: 1.0,
      rationale,
      supportingEvidence: evidence,
    };
  }

  /**
   * Criterion 5: Resume Completeness, Clarity and Organization (0–2 points)
   * Evaluates structural hygiene, contact completeness, executive summary, and education.
   */
  private evaluateResumeCompletenessAndClarity(profile: CandidateProfile): CriterionEvaluation {
    const evidence: string[] = [];
    let score = 0.0;

    // Contact info completeness (up to 0.5 pt)
    const hasEmail = Boolean(profile.email && profile.email.includes('@'));
    const hasPhoneOrLocation = Boolean(profile.phone || profile.location);
    if (hasEmail && hasPhoneOrLocation) {
      score += 0.5;
      evidence.push('Complete contact information (email and phone/location)');
    } else if (hasEmail) {
      score += 0.3;
      evidence.push('Basic contact email provided');
    }

    // Professional summary / overview (up to 0.5 pt)
    if (profile.summary && profile.summary.trim().length >= 25) {
      score += 0.5;
      evidence.push('Well-articulated professional summary defining candidate value proposition');
    }

    // Education background (up to 0.5 pt)
    const education = Array.isArray(profile.education) ? profile.education : [];
    if (education.length > 0 && education[0].institution && education[0].degree) {
      score += 0.5;
      evidence.push(`Verified academic credential: ${education[0].degree} from ${education[0].institution}`);
    }

    // Multi-section completeness (up to 0.5 pt)
    const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;
    const hasWorkOrProjects =
      (Array.isArray(profile.experience) && profile.experience.length > 0) ||
      (Array.isArray(profile.projects) && profile.projects.length > 0);
    const hasEdu = education.length > 0;

    if (hasSkills && hasWorkOrProjects && hasEdu) {
      score += 0.5;
      evidence.push('Balanced structural layout across skills, practical work, and education');
    }

    const finalScore = Math.min(2.0, Math.max(0.0, Number(score.toFixed(1))));
    const rationale = 'Evaluated structural organization, section completeness, and presentation clarity.';

    return {
      name: 'Resume Completeness, Clarity and Organization',
      score: finalScore,
      maxScore: 2.0,
      rationale,
      supportingEvidence: evidence,
    };
  }

  /**
   * Calculate profile strength score and 5-factor rubric breakdown out of 10.
   */
  async calculateProfileRating(
    profile: CandidateProfile,
    targetRole?: string
  ): Promise<ProfileRating> {
    const sufficiencyCheck = this.hasSufficientEvidence(profile);

    // If profile data is missing or unparseable, return an explicit insufficient_evidence state
    if (!sufficiencyCheck.sufficient) {
      const emptyBreakdown: RubricBreakdown = {
        relevantSkills: 0.0,
        projectsAndApplication: 0.0,
        experienceOrPracticalWork: 0.0,
        achievementsAndResults: 0.0,
        resumeCompletenessAndClarity: 0.0,
        skillClarity: 0.0,
        impactAndMetrics: 0.0,
        experienceDepth: 0.0,
        educationAndCredentials: 0.0,
        presentationAndFormatting: 0.0,
      };

      return {
        overallScore: 0.0,
        rubricVersion: this.RUBRIC_VERSION,
        status: 'insufficient_evidence',
        insufficientEvidenceReason: sufficiencyCheck.reason,
        rubricBreakdown: emptyBreakdown,
        strengths: [],
        weaknesses: ['Upload a comprehensive resume containing skills, work experience or projects, and education history.'],
        summary: sufficiencyCheck.reason || 'Insufficient data to evaluate profile strength.',
        targetRole,
        evaluatedAt: new Date().toISOString(),
      };
    }

    const roleKeywords = this.getTargetRoleKeywords(targetRole || profile.summary);

    // 1. Evaluate all 5 rubric criteria deterministically
    const relevantSkills = this.evaluateRelevantSkills(profile, roleKeywords);
    const projectsAndApplication = this.evaluateProjectsAndApplication(profile);
    const experienceOrPracticalWork = this.evaluateExperienceOrPracticalWork(profile);
    const achievementsAndResults = this.evaluateAchievementsAndResults(profile);
    const resumeCompletenessAndClarity = this.evaluateResumeCompletenessAndClarity(profile);

    const criteria: RubricEvaluationBreakdown = {
      relevantSkills,
      projectsAndApplication,
      experienceOrPracticalWork,
      achievementsAndResults,
      resumeCompletenessAndClarity,
    };

    // 2. Sum criteria scores with strict 0 - 10.0 clamping
    const unroundedTotal =
      relevantSkills.score +
      projectsAndApplication.score +
      experienceOrPracticalWork.score +
      achievementsAndResults.score +
      resumeCompletenessAndClarity.score;

    const overallScore = Math.min(10.0, Math.max(0.0, Number(unroundedTotal.toFixed(1))));

    // 3. Assemble numeric RubricBreakdown with backwards-compatible aliases
    const rubricBreakdown: RubricBreakdown = {
      relevantSkills: relevantSkills.score,
      projectsAndApplication: projectsAndApplication.score,
      experienceOrPracticalWork: experienceOrPracticalWork.score,
      achievementsAndResults: achievementsAndResults.score,
      resumeCompletenessAndClarity: resumeCompletenessAndClarity.score,
      // Backwards-compatible aliases
      skillClarity: relevantSkills.score * (2.0 / 3.0),
      impactAndMetrics: achievementsAndResults.score * 2.5,
      experienceDepth: experienceOrPracticalWork.score * 1.25,
      educationAndCredentials: resumeCompletenessAndClarity.score * (1.5 / 2.0),
      presentationAndFormatting: resumeCompletenessAndClarity.score * (1.5 / 2.0),
    };

    // 4. Synthesize strengths and improvement areas
    const strengths: string[] = [];
    const weaknesses: string[] = [];

    if (relevantSkills.score >= 2.0) {
      strengths.push(`Strong core skill foundation with ${profile.skills.length} cataloged competencies.`);
    } else {
      weaknesses.push('Expand technical skill inventory and target domain proficiencies.');
    }

    if (projectsAndApplication.score >= 1.5) {
      strengths.push('Demonstrated practical application with well-defined project portfolio.');
    } else if (projectsAndApplication.score === 0) {
      weaknesses.push('Include academic, personal, or open-source projects demonstrating technology application.');
    }

    if (experienceOrPracticalWork.score >= 1.5) {
      strengths.push('Documented practical work experience with detailed responsibilities.');
    } else if (experienceOrPracticalWork.score === 0) {
      weaknesses.push('Add internships, co-ops, research positions, or practical apprenticeships.');
    }

    if (achievementsAndResults.score >= 0.6) {
      strengths.push('Effective use of quantifiable metrics, certifications, or verifiable impacts.');
    } else {
      weaknesses.push('Quantify accomplishments with concrete numbers, percentages, or performance gains.');
    }

    if (resumeCompletenessAndClarity.score >= 1.5) {
      strengths.push('Clear resume structure with complete contact, summary, and academic sections.');
    }

    const summary = `Profile rated ${overallScore.toFixed(1)}/10.0 based on ${this.RUBRIC_VERSION}. ${strengths.slice(0, 2).join(' ')}`.trim();

    return {
      overallScore,
      rubricVersion: this.RUBRIC_VERSION,
      status: 'evaluated',
      criteria,
      rubricBreakdown,
      strengths,
      weaknesses,
      summary,
      targetRole,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const profileRatingService = new ProfileRatingService();
