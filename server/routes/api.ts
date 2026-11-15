/**
 * @file server/routes/api.ts
 * Main API Router aggregating versioned endpoints.
 * Mounts both unversioned (/api/*) and versioned (/api/v1/*) contracts for backwards compatibility.
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { healthRouter } from './health.ts';
import { PROJECT_PHASES } from '../../shared/roadmap.ts';
import type { ApiSuccessResponse, ParsedResumeDocument } from '../../shared/types.ts';
import { resumeProcessingService } from '../services/resumeProcessingService.ts';
import { skillExtractionService } from '../services/skillExtractionService.ts';
import { profileRatingService } from '../services/profileRatingService.ts';
import { jobMatchingService } from '../services/jobMatchingService.ts';
import { improvementTipService } from '../services/improvementTipService.ts';
import { AppError } from '../utils/errorHandler.ts';
import {
  validateBody,
  SkillExtractionBodySchema,
  ProfileRatingBodySchema,
  JobMatchBodySchema,
  ImprovementTipBodySchema,
} from '../middleware/validate.ts';
import { uploadRateLimiter } from '../middleware/rateLimit.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase();
    if (lower.endsWith('.pdf') || lower.endsWith('.docx')) {
      cb(null, true);
    } else {
      cb(new AppError('Only .pdf and .docx files are accepted.', 400, 'UNSUPPORTED_FILE_TYPE'));
    }
  },
});

export const v1Router = Router();

// Health endpoint
v1Router.use('/', healthRouter);

// Development Roadmap endpoint
v1Router.get('/roadmap', (req: Request, res: Response) => {
  if (res.headersSent) return;
  const response: ApiSuccessResponse<typeof PROJECT_PHASES> = {
    success: true,
    data: PROJECT_PHASES,
    correlationId: req.correlationId,
    timestamp: new Date().toISOString(),
  };
  res.status(200).json(response);
});

// Resume Upload & Text Extraction
v1Router.post(
  '/resume/upload',
  uploadRateLimiter,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(
              new AppError(
                'Uploaded file exceeds the maximum 5MB size limit.',
                413,
                'FILE_TOO_LARGE'
              )
            );
          }
          return next(new AppError(`File upload error: ${err.message}`, 400, 'UPLOAD_ERROR'));
        }
        return next(err);
      }
      next();
    });
  },
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let fileBuffer: Buffer | null = null;
      let fileName = '';
      let mimeType = '';

      if (req.file) {
        fileBuffer = req.file.buffer;
        fileName = req.file.originalname;
        mimeType = req.file.mimetype;
      } else if (req.body?.fileBase64 && req.body?.fileName) {
        if (typeof req.body.fileBase64 !== 'string' || typeof req.body.fileName !== 'string') {
          throw new AppError(
            'Invalid payload: fileName and fileBase64 must be non-empty strings.',
            400,
            'INVALID_PAYLOAD'
          );
        }
        const cleanBase64 = req.body.fileBase64.replace(/^data:[^;]+;base64,/, '');
        fileBuffer = Buffer.from(cleanBase64, 'base64');
        fileName = req.body.fileName;
        mimeType = req.body.mimeType || 'application/octet-stream';
      } else {
        throw new AppError(
          'No resume file was attached in the upload request. Please select a .pdf or .docx file.',
          400,
          'MISSING_FILE'
        );
      }

      const parsedDocument = await resumeProcessingService.parseResumeFile(fileBuffer, fileName, mimeType);

      if (res.headersSent) return;

      const response: ApiSuccessResponse<ParsedResumeDocument> = {
        success: true,
        data: parsedDocument,
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      };

      res.status(200).json(response);
    } catch (err) {
      if (res.headersSent) return;
      next(err);
    }
  }
);

// Skill & Profile Extraction (Phase 3)
v1Router.post(
  '/skills/extract',
  uploadRateLimiter,
  validateBody(SkillExtractionBodySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await skillExtractionService.extractProfile(req.body.resumeText);

      if (res.headersSent) return;

      const response: ApiSuccessResponse<{ profile: typeof profile; skills: typeof profile.skills }> = {
        success: true,
        data: {
          profile,
          skills: profile.skills,
        },
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (err) {
      if (res.headersSent) return;
      next(err);
    }
  }
);

// Profile Rating (Phase 4 Boundary with Validation)
v1Router.post(
  '/profile/rate',
  validateBody(ProfileRatingBodySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rating = await profileRatingService.calculateProfileRating(req.body.profile, req.body.targetRole);

      if (res.headersSent) return;

      const response: ApiSuccessResponse<typeof rating> = {
        success: true,
        data: rating,
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (err) {
      if (res.headersSent) return;
      next(err);
    }
  }
);

// Job Opportunity Matching (Phase 5 Boundary with Validation)
v1Router.post(
  '/jobs/match',
  validateBody(JobMatchBodySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const matches = await jobMatchingService.matchJobs(req.body.profile, req.body.jobs);

      if (res.headersSent) return;

      const response: ApiSuccessResponse<typeof matches> = {
        success: true,
        data: matches,
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      };
      res.status(200).json(response);
    } catch (err) {
      if (res.headersSent) return;
      next(err);
    }
  }
);

// Benchmark Sample Jobs Catalog (52 Realistic Sample Roles)
v1Router.get('/jobs/benchmark', (req: Request, res: Response) => {
  if (res.headersSent) return;

  const response: ApiSuccessResponse<typeof jobMatchingService.benchmarkJobs> = {
    success: true,
    data: jobMatchingService.benchmarkJobs,
    correlationId: req.correlationId,
    timestamp: new Date().toISOString(),
  };
  res.status(200).json(response);
});

// Resume Improvement Recommendations (Phase 6 Implementation with Full Options)
const handleGenerateTips = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tips = await improvementTipService.generateTips(req.body.profile, {
      rating: req.body.rating,
      jobMatch: req.body.jobMatch,
      targetJob: req.body.targetJob,
      targetRole: req.body.targetRole,
    });

    if (res.headersSent) return;

    const response: ApiSuccessResponse<typeof tips> = {
      success: true,
      data: tips,
      correlationId: req.correlationId,
      timestamp: new Date().toISOString(),
    };
    res.status(200).json(response);
  } catch (err) {
    if (res.headersSent) return;
    next(err);
  }
};

v1Router.post('/tips/generate', validateBody(ImprovementTipBodySchema), handleGenerateTips);
v1Router.post('/recommendations', validateBody(ImprovementTipBodySchema), handleGenerateTips);
v1Router.post('/recommendations/generate', validateBody(ImprovementTipBodySchema), handleGenerateTips);

export const apiRouter = Router();

// Mount versioned API routes at /v1 and mirror at / for full backwards compatibility
apiRouter.use('/v1', v1Router);
apiRouter.use('/', v1Router);
