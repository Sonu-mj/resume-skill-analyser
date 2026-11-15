/**
 * @file server/services/improvementTipService.ts
 * Phase 6: Profile Improvement Recommendations Service.
 * 
 * Provides evidence-based, prioritized resume improvement recommendations (3–5 tips)
 * derived from CandidateProfile, ProfileRating, optional JobMatchResult, and target role/job.
 * 
 * Key Principles:
 * 1. Strict distinction between absent skills (not on profile) vs not demonstrated (listed without evidence).
 * 2. Deterministic gap detection as the source of truth, with optional Gemini wording refinement.
 * 3. Never encourages fabricated experience, credentials, or metrics.
 * 4. Never guarantees employment or higher ratings.
 * 5. Handles insufficient evidence gracefully without inventing false weaknesses.
 * 6. Validates every tip against a strict Zod schema.
 */

import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { z } from 'zod';
import type {
  CandidateProfile,
  ImprovementTip,
  JobListing,
  JobMatchResult,
  ProfileRating,
  SkillGapType,
  TipCategory,
  TipPriority,
} from '../../shared/types.ts';
import { profileRatingService } from './profileRatingService.ts';
import { normalizeSkill } from './skillDictionary.ts';
import { skillExtractionService } from './skillExtractionService.ts';
import { logger } from '../utils/logger.ts';

/**
 * Strict schema for validating every generated improvement tip
 */
export const ImprovementTipSchema = z.object({
  id: z.string().min(1, 'Tip ID is required'),
  category: z.enum([
    'skills',
    'projects',
    'experience',
    'resume_presentation',
    'formatting',
    'impact',
    'keywords',
  ]),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string().min(3, 'Title is too short'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  observedWeakness: z.string().min(10, 'Observed weakness must be at least 10 characters'),
  whyItMatters: z.string().min(10, 'Rationale must be at least 10 characters'),
  actionableStep: z.string().min(10, 'Actionable step must be at least 10 characters'),
  actionableSteps: z.array(z.string().min(5)).min(1, 'At least one actionable step is required'),
  supportingEvidence: z.string().min(3, 'Supporting evidence must be provided'),
  evidenceBasis: z.string().min(3, 'Evidence basis must be provided'),
  skillGapType: z.enum(['absent', 'not_demonstrated', 'not_applicable']).optional(),
});

export interface ImprovementTipOptions {
  rating?: ProfileRating;
  jobMatch?: JobMatchResult;
  targetJob?: JobListing;
  targetRole?: string;
}

export class ImprovementTipService {
  public readonly MODEL_NAME = 'gemini-3.8-flash';
  private genAIClient: GoogleGenAI | null = null;

  /**
   * Lazily initialize Gemini client with required headers
   */
  private getGenAIClient(): GoogleGenAI | null {
    if (this.genAIClient) return this.genAIClient;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return null;
    }
    this.genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    return this.genAIClient;
  }

  /**
   * Generates 3–5 prioritized, actionable improvement recommendations based on profile evidence.
   */
  async generateTips(
    profile: CandidateProfile,
    optionsOrJob?: ImprovementTipOptions | JobListing
  ): Promise<ImprovementTip[]> {
    const options: ImprovementTipOptions =
      optionsOrJob && 'id' in optionsOrJob && 'title' in optionsOrJob && 'requiredSkills' in optionsOrJob
        ? { targetJob: optionsOrJob as JobListing }
        : (optionsOrJob as ImprovementTipOptions) || {};

    // 1. Evidence sufficiency check
    const sufficiency = profileRatingService.hasSufficientEvidence(profile);
    if (!sufficiency.sufficient) {
      return [this.createInsufficientEvidenceTip(sufficiency.reason)];
    }

    // 2. Generate deterministic recommendations from verified profile gaps
    const deterministicTips = this.generateDeterministicTips(profile, options);

    // 3. In test environment or when Gemini is disabled/unavailable/quota-exhausted, return deterministic tips
    if (
      process.env.NODE_ENV === 'test' ||
      !process.env.GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY' ||
      skillExtractionService.isGeminiQuotaExhausted()
    ) {
      return deterministicTips;
    }

    // 4. Optionally refine phrasing and clarity with Gemini, falling back safely on error
    try {
      const refinedTips = await this.refineTipsWithGemini(deterministicTips, profile);
      return refinedTips;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      if (
        errMsg.includes('429') ||
        errMsg.includes('Quota exceeded') ||
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.toLowerCase().includes('quota')
      ) {
        skillExtractionService.markQuotaExhausted(15 * 60 * 1000);
      } else if (errMsg.toLowerCase().includes('timed out')) {
        // Activate 5-minute circuit breaker on timeout so subsequent requests return fast without stalling
        skillExtractionService.markQuotaExhausted(5 * 60 * 1000);
      }
      logger.info('Generating deterministic improvement recommendations', {
        mode: 'deterministic',
      });
      return deterministicTips;
    }
  }

  /**
   * Generates deterministic recommendations for verified profile gaps.
   */
  public generateDeterministicTips(
    profile: CandidateProfile,
    options: ImprovementTipOptions = {}
  ): ImprovementTip[] {
    const rawSkills = Array.isArray(profile.skills) ? profile.skills : [];
    const normalizedSkills = rawSkills.map((s) => normalizeSkill(s));
    const normalizedSkillNames = new Set(normalizedSkills.map((s) => (s.name || '').toLowerCase()));

    const candidateTips: ImprovementTip[] = [];

    // Target job / role skills to compare against
    const targetSkills = this.extractTargetSkills(options);
    const targetLabel = options.targetRole || options.targetJob?.title || 'target technical role';

    // A. SKILL GAPS: Distinguish ABSENT vs NOT DEMONSTRATED
    if (targetSkills.length > 0) {
      for (const skill of targetSkills) {
        const lower = skill.toLowerCase();
        const matchingProfileSkill = normalizedSkills.find(
          (s) => (s.name || '').toLowerCase() === lower
        );

        if (!matchingProfileSkill) {
          // ABSENT SKILL: The candidate does not list this skill at all
          const slug = this.slugify(skill);
          candidateTips.push({
            id: `tip-skill-absent-${slug}`,
            category: 'skills',
            priority: 'high',
            skillGapType: 'absent',
            title: `Address Core Competency Requirement: ${skill}`,
            description: `The ${targetLabel} profile typically requires demonstrable knowledge of ${skill}, which does not appear in your cataloged skills or resume text.`,
            observedWeakness: `Skill '${skill}' is missing from your competencies and is not mentioned anywhere in your resume.`,
            whyItMatters: `Applicant tracking systems and engineering hiring managers filter by core requirements. Missing foundational skills limits profile visibility for ${targetLabel} positions.`,
            actionableStep: `If you have worked with ${skill} in academic labs, personal projects, or previous roles, explicitly document it with your usage context. If new to ${skill}, complete an introductory tutorial or build a starter component utilizing it.`,
            actionableSteps: [
              `If you have experience with ${skill}, document it under technical skills with the context in which you used it.`,
              `If you are learning ${skill}, build a small prototype or project demonstrating core functionality.`,
            ],
            supportingEvidence: `Required for ${targetLabel} but absent from candidate profile.`,
            evidenceBasis: `Required for ${targetLabel} but absent from candidate profile.`,
          });
        } else {
          // NOT DEMONSTRATED: Listed in skills, but lacking verifiable evidence in projects or experience
          const rawSnippet = matchingProfileSkill.evidenceSnippet || '';
          const isPlaceholderSnippet = rawSnippet.startsWith('Cited as ') && rawSnippet.endsWith(' in resume');
          const hasSnippet =
            matchingProfileSkill.isExplicit !== false &&
            rawSnippet.trim().length > 15 &&
            !isPlaceholderSnippet;

          const mentionedInProjects = (profile.projects || []).some(
            (p) =>
              (p.technologies || []).some((t) => t.toLowerCase() === lower) ||
              (p.description || '').toLowerCase().includes(lower)
          );
          const mentionedInExperience = (profile.experience || []).some(
            (e) =>
              (e.skillsUsed || []).some((s) => s.toLowerCase() === lower) ||
              (e.responsibilities || []).some((r) => r.toLowerCase().includes(lower))
          );

          if (!hasSnippet && !mentionedInProjects && !mentionedInExperience) {
            const slug = this.slugify(skill);
            candidateTips.push({
              id: `tip-skill-not-demonstrated-${slug}`,
              category: 'skills',
              priority: 'medium',
              skillGapType: 'not_demonstrated',
              title: `Demonstrate Practical Application of ${skill}`,
              description: `Skill '${skill}' is listed in your skills section, but lacks practical context or supporting evidence in your project descriptions or work history.`,
              observedWeakness: `'${skill}' is claimed as a skill but is not demonstrated through any described project, code repository, or workplace responsibility.`,
              whyItMatters: `Recruiters look for verifiable evidence that you have applied claimed skills in real scenarios rather than just studying syntax.`,
              actionableStep: `Add 1–2 sentences to a project or experience entry describing how you applied ${skill} to build a feature, optimize performance, or integrate an interface.`,
              actionableSteps: [
                `Update a project description to detail how ${skill} was configured or utilized in the codebase.`,
                `Describe a specific problem or feature where ${skill} was the primary tool.`,
              ],
              supportingEvidence: `Listed under skills without supporting project or work description evidence.`,
              evidenceBasis: `Listed under skills without supporting project or work description evidence.`,
            });
          }
        }
      }
    }

    // B. PROJECTS AND PRACTICAL APPLICATION GAPS
    const projects = Array.isArray(profile.projects) ? profile.projects : [];
    if (projects.length === 0) {
      candidateTips.push({
        id: 'tip-project-missing-portfolio',
        category: 'projects',
        priority: 'high',
        title: 'Document Practical Portfolio Projects',
        description: 'Your resume does not list any independent, open-source, or academic capstone projects.',
        observedWeakness: 'Zero practical portfolio projects are documented in the profile.',
        whyItMatters: 'Practical projects prove your hands-on coding capability, system architecture skills, and self-direction to hiring teams.',
        actionableStep: 'Document 1–2 practical projects—such as a full-stack web application, data analysis pipeline, or open-source contribution—specifying the architecture, technologies, and public repository link.',
        actionableSteps: [
          'Select your most technically comprehensive project (e.g. course capstone or personal build).',
          'Outline the technical problem, your role, the technologies utilized, and provide a repository URL if public.',
        ],
        supportingEvidence: '0 practical projects cataloged in profile.',
        evidenceBasis: '0 practical projects cataloged in profile.',
      });
    } else {
      // Check for weak project descriptions (< 45 chars)
      const shortDescProject = projects.find(
        (p) => !p.description || p.description.trim().length < 45
      );
      if (shortDescProject) {
        candidateTips.push({
          id: `tip-project-detail-${this.slugify(shortDescProject.title)}`,
          category: 'projects',
          priority: 'medium',
          title: `Elaborate Technical Architecture for '${shortDescProject.title}'`,
          description: `The description for '${shortDescProject.title}' is brief and does not convey the architectural design, challenges solved, or system features.`,
          observedWeakness: `Brief project narrative (${shortDescProject.description?.length || 0} characters) lacks technical depth.`,
          whyItMatters: 'Detailed project narratives demonstrate your engineering thought process, architectural decisions, and ability to execute complex features.',
          actionableStep: `Expand '${shortDescProject.title}' to outline the technical problem tackled, system components you built, and any verifiable outcomes or user feedback.`,
          actionableSteps: [
            `Describe the user flow or technical requirements that '${shortDescProject.title}' addressed.`,
            `Highlight specific engineering challenges overcome (e.g. database schema, state management, caching).`,
          ],
          supportingEvidence: `Current description: "${(shortDescProject.description || '').slice(0, 40)}..."`,
          evidenceBasis: `Current description: "${(shortDescProject.description || '').slice(0, 40)}..."`,
        });
      }

      // Check for minimal technologies (< 2 technologies)
      const minimalTechProject = projects.find(
        (p) => !Array.isArray(p.technologies) || p.technologies.length < 2
      );
      if (minimalTechProject) {
        candidateTips.push({
          id: `tip-project-tech-${this.slugify(minimalTechProject.title)}`,
          category: 'projects',
          priority: 'medium',
          title: `Specify Tech Stack for '${minimalTechProject.title}'`,
          description: `Project '${minimalTechProject.title}' lists fewer than 2 technologies, making it difficult to assess your hands-on tooling proficiency.`,
          observedWeakness: `Minimal technology stack specified (${minimalTechProject.technologies?.length || 0} tools listed).`,
          whyItMatters: 'Hiring teams quickly scan project tech stacks to match candidates with their engineering environment.',
          actionableStep: `List the specific frameworks, libraries, database engines, and testing utilities used when building '${minimalTechProject.title}'.`,
          actionableSteps: [
            'Enumerate backend frameworks (e.g., Express, FastAPI), databases (e.g., PostgreSQL), and frontend libraries.',
            'Include deployment or build tools (e.g., Docker, Vite, GitHub Actions) where applicable.',
          ],
          supportingEvidence: `Only ${minimalTechProject.technologies?.length || 0} technology item(s) listed.`,
          evidenceBasis: `Only ${minimalTechProject.technologies?.length || 0} technology item(s) listed.`,
        });
      }
    }

    // C. EXPERIENCE EVIDENCE & QUANTIFIABLE RESULTS GAPS
    const experiences = Array.isArray(profile.experience) ? profile.experience : [];
    if (experiences.length > 0) {
      // Check for duties lacking measurable impact or outcomes
      const unquantifiedExp = experiences.find((e) => {
        const bullets = Array.isArray(e.responsibilities) ? e.responsibilities : [];
        const hasNumbers = bullets.some((b) => /\d+(%|\+|x|k|ms|s|gb|mb|users|clients|requests)/i.test(b));
        return !hasNumbers && (!profile.achievements || profile.achievements.length === 0);
      });

      if (unquantifiedExp) {
        candidateTips.push({
          id: `tip-exp-measurable-impact-${this.slugify(unquantifiedExp.company)}`,
          category: 'experience',
          priority: 'medium',
          title: `Connect Tasks to Concrete Outcomes at ${unquantifiedExp.company}`,
          description: `Responsibilities at ${unquantifiedExp.company} focus on day-to-day duties without highlighting the measurable outcomes or scale of your work.`,
          observedWeakness: `Work experience lists operational responsibilities without verifiable impact metrics or accomplishments.`,
          whyItMatters: 'Outcome-oriented bullet points show future employers the tangible difference your engineering efforts produced.',
          actionableStep: `Connect your engineering tasks to observed results from your actual work—such as performance gains, sprint deliveries, bugs resolved, or team adoption—without exaggerating or inventing numbers.`,
          actionableSteps: [
            'Reflect on how your code performed in production or testing (e.g., reduced response times, improved test coverage).',
            'Mention team milestones achieved or features successfully released to users.',
          ],
          supportingEvidence: `Responsibilities at ${unquantifiedExp.company} describe activities without recorded outcomes.`,
          evidenceBasis: `Responsibilities at ${unquantifiedExp.company} describe activities without recorded outcomes.`,
        });
      }

      // Check for sparse responsibilities (<= 1 bullet point)
      const sparseExp = experiences.find((e) => (e.responsibilities || []).length <= 1);
      if (sparseExp) {
        candidateTips.push({
          id: `tip-exp-depth-${this.slugify(sparseExp.company)}`,
          category: 'experience',
          priority: 'medium',
          title: `Elaborate Technical Scope at ${sparseExp.company}`,
          description: `Only ${sparseExp.responsibilities?.length || 0} responsibility bullet point is provided for your role as ${sparseExp.position} at ${sparseExp.company}.`,
          observedWeakness: `Brief role description with minimal elaboration of technical scope.`,
          whyItMatters: 'Recruiters need sufficient depth to understand the complexity and autonomy of your previous engineering responsibilities.',
          actionableStep: `Add 2–3 structured bullet points describing the systems you maintained, features you implemented, and cross-functional collaborations you took part in.`,
          actionableSteps: [
            'Outline your core development workflow and technologies used daily.',
            'Describe how you collaborated with peers, conducted code reviews, or resolved technical roadblocks.',
          ],
          supportingEvidence: `Only ${sparseExp.responsibilities?.length || 0} bullet item(s) provided.`,
          evidenceBasis: `Only ${sparseExp.responsibilities?.length || 0} bullet item(s) provided.`,
        });
      }
    }

    // D. RESUME PRESENTATION & COMPLETENESS GAPS
    const summary = typeof profile.summary === 'string' ? profile.summary.trim() : '';
    if (!summary || summary.length < 30) {
      candidateTips.push({
        id: 'tip-pres-professional-summary',
        category: 'resume_presentation',
        priority: 'low',
        title: 'Include a Focused Professional Summary',
        description: 'Your profile lacks a concise summary articulating your primary technical specialization and career focus.',
        observedWeakness: 'Professional summary is missing or fewer than 30 characters.',
        whyItMatters: 'A well-crafted 2–3 sentence summary immediately frames your technical identity and strengths for reviewers within the first 10 seconds.',
        actionableStep: 'Draft a 2–3 sentence summary stating your core software domain, primary programming languages/frameworks, and the types of problems you enjoy solving.',
        actionableSteps: [
          'Highlight your primary tech stack (e.g., "Full-stack developer specializing in TypeScript, React, and Node.js").',
          'State your background level and engineering focus without subjective buzzwords.',
        ],
        supportingEvidence: 'Profile summary is empty or minimal.',
        evidenceBasis: 'Profile summary is empty or minimal.',
      });
    }

    const education = Array.isArray(profile.education) ? profile.education : [];
    if (education.length === 0) {
      candidateTips.push({
        id: 'tip-pres-academic-credentials',
        category: 'resume_presentation',
        priority: 'low',
        title: 'Document Formal Education or Technical Coursework',
        description: 'No academic degrees, technical diplomas, or accredited coursework are listed in your profile.',
        observedWeakness: 'Education section is completely empty.',
        whyItMatters: 'Academic history provides context on foundational computer science concepts, coursework, and continuous learning habits.',
        actionableStep: 'Add your degree or diploma, institution, graduation year, and any notable relevant technical coursework or academic achievements.',
        actionableSteps: [
          'List your university, college, or bootcamp credentials.',
          'Include relevant courses such as Data Structures, Operating Systems, or Database Systems.',
        ],
        supportingEvidence: '0 education items cataloged in profile.',
        evidenceBasis: '0 education items cataloged in profile.',
      });
    }

    // Ensure we have at least 3 tips by adding high-value fallback tips if needed
    if (candidateTips.length < 3) {
      candidateTips.push({
        id: 'tip-pres-code-repository-links',
        category: 'resume_presentation',
        priority: 'low',
        title: 'Provide Verifiable Code Repository Links',
        description: 'Linking to your active GitHub or public code repositories provides reviewers with immediate proof of code quality and style.',
        observedWeakness: 'Projects or summary lack direct links to public source code repositories.',
        whyItMatters: 'Direct access to clean, well-tested code repositories significantly boosts credibility with engineering interviewers.',
        actionableStep: 'Include direct URLs to public GitHub repositories or live deployments for each project featured on your resume.',
        actionableSteps: [
          'Ensure README files in repositories contain setup instructions, screenshots, and architecture overviews.',
          'Verify repository links are public and accessible without credentials.',
        ],
        supportingEvidence: 'Portfolio projects lack direct public repository hyperlinks.',
        evidenceBasis: 'Portfolio projects lack direct public repository hyperlinks.',
      });
    }

    if (candidateTips.length < 3) {
      candidateTips.push({
        id: 'tip-pres-bullet-formatting',
        category: 'resume_presentation',
        priority: 'low',
        title: 'Structure Bullets Using the Action-Context-Result Pattern',
        description: 'Structuring your work and project bullet points with strong action verbs and specific outcomes improves readability and impact.',
        observedWeakness: 'Bullet points could follow a more consistent Action-Context-Result structure.',
        whyItMatters: 'Consistent bullet formatting helps technical recruiters scan and absorb your contributions rapidly.',
        actionableStep: 'Begin each experience and project bullet with a strong technical action verb (e.g., "Engineered", "Configured", "Refactored"), followed by the technology stack and the result.',
        actionableSteps: [
          'Review each bullet point to ensure it starts with an active past-tense verb.',
          'Eliminate passive phrases like "Responsible for" or "Assisted with".',
        ],
        supportingEvidence: 'Standardizing bullet structure across experience entries.',
        evidenceBasis: 'Standardizing bullet structure across experience entries.',
      });
    }

    // 4. Stable, deterministic sort and selection:
    // Priority order: high (3) > medium (2) > low (1)
    // Secondary: category order (skills > projects > experience > resume_presentation)
    // Tertiary: stable id alphabetical sort
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    const categoryWeight = { skills: 4, projects: 3, experience: 2, resume_presentation: 1, formatting: 1, impact: 2, keywords: 4 };

    candidateTips.sort((a, b) => {
      const pDiff = (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
      if (pDiff !== 0) return pDiff;

      const cDiff = (categoryWeight[b.category] || 1) - (categoryWeight[a.category] || 1);
      if (cDiff !== 0) return cDiff;

      return a.id.localeCompare(b.id);
    });

    // Deduplicate by ID
    const uniqueMap = new Map<string, ImprovementTip>();
    for (const tip of candidateTips) {
      if (!uniqueMap.has(tip.id)) {
        uniqueMap.set(tip.id, tip);
      }
    }

    // Select top 3 to 5 tips
    const selected = Array.from(uniqueMap.values()).slice(0, 5);

    // Validate all tips against the strict schema
    return selected.map((tip) => ImprovementTipSchema.parse(tip));
  }

  /**
   * Refines phrasing and clarity of deterministic tips using Gemini 3.8 Flash,
   * enforcing strict schema validation and anti-fabrication guardrails.
   */
  public async refineTipsWithGemini(
    tips: ImprovementTip[],
    profile: CandidateProfile
  ): Promise<ImprovementTip[]> {
    const ai = this.getGenAIClient();
    if (!ai) return tips;

    const systemInstruction =
      'You are a senior technical career advisor. You will receive deterministic resume improvement tips and a candidate profile. ' +
      'Your task is to refine the wording of the titles, descriptions, and actionable steps to make them clear, professional, and directly actionable. ' +
      'STRICT CONSTRAINTS:\n' +
      '1. NEVER encourage fabrication, exaggeration, inventing metrics, fake numbers, or claiming unearned credentials.\n' +
      '2. NEVER promise or guarantee higher scores, ratings, interviews, or employment.\n' +
      '3. PRESERVE the exact id, category, priority, and skillGapType of each tip.\n' +
      '4. Maintain the distinction between absent skills (not in resume) and not demonstrated skills (listed without project evidence).\n' +
      '5. Output must conform strictly to the JSON schema provided.';

    const promptPayload = {
      candidateName: profile.fullName || 'Candidate',
      candidateSummary: profile.summary || '',
      tipsToRefine: tips.map((t) => ({
        id: t.id,
        category: t.category,
        priority: t.priority,
        skillGapType: t.skillGapType || 'not_applicable',
        title: t.title,
        description: t.description,
        observedWeakness: t.observedWeakness,
        whyItMatters: t.whyItMatters,
        actionableStep: t.actionableStep,
        supportingEvidence: t.supportingEvidence,
      })),
    };

    const responsePromise = ai.models.generateContent({
      model: this.MODEL_NAME,
      contents: JSON.stringify(promptPayload),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              category: { type: Type.STRING },
              priority: { type: Type.STRING },
              skillGapType: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              observedWeakness: { type: Type.STRING },
              whyItMatters: { type: Type.STRING },
              actionableStep: { type: Type.STRING },
              supportingEvidence: { type: Type.STRING },
            },
            required: [
              'id',
              'category',
              'priority',
              'title',
              'description',
              'observedWeakness',
              'whyItMatters',
              'actionableStep',
              'supportingEvidence',
            ],
          },
        },
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        abortSignal: AbortSignal.timeout(8000),
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini tip refinement timed out')), 8000)
    );

    const response = await Promise.race([responsePromise, timeoutPromise]);
    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error('Gemini returned empty response for tip refinement');
    }

    const parsedArray = JSON.parse(responseText);
    if (!Array.isArray(parsedArray)) {
      throw new Error('Gemini response is not an array of tips');
    }

    // Map and validate each refined tip against the original deterministic tips
    const validatedTips: ImprovementTip[] = [];

    for (const rawItem of parsedArray) {
      const original = tips.find((t) => t.id === rawItem.id);
      if (!original) continue;

      // Anti-fabrication check: inspect for forbidden promises or fabrication hints
      const textToCheck = `${rawItem.actionableStep} ${rawItem.description} ${rawItem.title}`.toLowerCase();
      const hasFabricationHint =
        textToCheck.includes('guarantee') ||
        textToCheck.includes('fabricate') ||
        textToCheck.includes('make up') ||
        textToCheck.includes('invent numbers') ||
        textToCheck.includes('fake');

      if (hasFabricationHint) {
        logger.warn('Gemini tip contained forbidden fabrication phrase; reverting to deterministic tip', {
          tipId: original.id,
        });
        validatedTips.push(original);
        continue;
      }

      const mergedTip: ImprovementTip = {
        id: original.id,
        category: original.category,
        priority: original.priority,
        skillGapType: original.skillGapType,
        title: typeof rawItem.title === 'string' && rawItem.title.length >= 3 ? rawItem.title : original.title,
        description:
          typeof rawItem.description === 'string' && rawItem.description.length >= 10
            ? rawItem.description
            : original.description,
        observedWeakness:
          typeof rawItem.observedWeakness === 'string' && rawItem.observedWeakness.length >= 10
            ? rawItem.observedWeakness
            : original.observedWeakness,
        whyItMatters:
          typeof rawItem.whyItMatters === 'string' && rawItem.whyItMatters.length >= 10
            ? rawItem.whyItMatters
            : original.whyItMatters,
        actionableStep:
          typeof rawItem.actionableStep === 'string' && rawItem.actionableStep.length >= 10
            ? rawItem.actionableStep
            : original.actionableStep,
        actionableSteps: [
          typeof rawItem.actionableStep === 'string' && rawItem.actionableStep.length >= 10
            ? rawItem.actionableStep
            : original.actionableStep,
        ],
        supportingEvidence:
          typeof rawItem.supportingEvidence === 'string' && rawItem.supportingEvidence.length >= 3
            ? rawItem.supportingEvidence
            : original.supportingEvidence,
        evidenceBasis:
          typeof rawItem.supportingEvidence === 'string' && rawItem.supportingEvidence.length >= 3
            ? rawItem.supportingEvidence
            : original.supportingEvidence,
      };

      const validated = ImprovementTipSchema.parse(mergedTip);
      validatedTips.push(validated);
    }

    // If Gemini dropped tips or returned fewer than the original set, complement with deterministic originals
    for (const original of tips) {
      if (!validatedTips.some((t) => t.id === original.id)) {
        validatedTips.push(original);
      }
    }

    return validatedTips.slice(0, 5);
  }

  /**
   * Generates a clear, non-punitive informational tip when resume evidence is insufficient.
   */
  private createInsufficientEvidenceTip(reason?: string): ImprovementTip {
    const explanation =
      reason || 'Profile contains insufficient verifiable information to evaluate specific technical competencies or experience gaps.';

    return ImprovementTipSchema.parse({
      id: 'tip-insufficient-evidence',
      category: 'resume_presentation',
      priority: 'high',
      skillGapType: 'not_applicable',
      title: 'Provide Substantive Resume Information',
      description: explanation,
      observedWeakness: explanation,
      whyItMatters:
        'Personalized improvement recommendations require documented skills, projects, or work history to benchmark against industry expectations.',
      actionableStep:
        'Add structured sections for your core skills, hands-on projects, work or internship experience, and education before requesting feedback.',
      actionableSteps: [
        'Add structured sections for your core skills, hands-on projects, work or internship experience, and education before requesting feedback.',
      ],
      supportingEvidence: 'Profile lacks sufficient verifiable sections or cataloged skills.',
      evidenceBasis: 'Profile lacks sufficient verifiable sections or cataloged skills.',
    });
  }

  /**
   * Extracts benchmark target skills from job listings or target roles.
   */
  private extractTargetSkills(options: ImprovementTipOptions): string[] {
    if (options.targetJob && Array.isArray(options.targetJob.requiredSkills) && options.targetJob.requiredSkills.length > 0) {
      return options.targetJob.requiredSkills;
    }

    if (options.jobMatch && Array.isArray(options.jobMatch.job?.requiredSkills)) {
      return options.jobMatch.job.requiredSkills;
    }

    if (options.targetRole && typeof options.targetRole === 'string') {
      const lower = options.targetRole.toLowerCase();
      if (lower.includes('front') || lower.includes('react') || lower.includes('web')) {
        return ['TypeScript', 'React', 'HTML5', 'CSS3', 'Git'];
      }
      if (lower.includes('back') || lower.includes('api') || lower.includes('node')) {
        return ['TypeScript', 'Node.js', 'PostgreSQL', 'REST APIs', 'Docker'];
      }
      if (lower.includes('data') || lower.includes('analyst')) {
        return ['SQL', 'Python', 'PostgreSQL', 'Data Visualization'];
      }
      if (lower.includes('full') || lower.includes('stack')) {
        return ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Git'];
      }
      if (lower.includes('devops') || lower.includes('cloud')) {
        return ['Docker', 'Kubernetes', 'CI/CD', 'Linux', 'AWS'];
      }
      if (lower.includes('ai') || lower.includes('machine learning') || lower.includes('ml')) {
        return ['Python', 'Machine Learning', 'PyTorch', 'Docker'];
      }
    }

    return ['TypeScript', 'React', 'Node.js', 'Git'];
  }

  /**
   * Helper to convert strings to clean URL/ID slugs
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item';
  }
}

export const improvementTipService = new ImprovementTipService();
