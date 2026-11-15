/**
 * @file server/routes/health.ts
 * Health check endpoint for system monitoring and container health probes.
 */

import { Router } from 'express';
import type { Request, Response } from 'express';
import type { HealthCheckResponse } from '../../shared/types.ts';
import { serverConfig } from '../config/env.ts';

export const healthRouter = Router();

healthRouter.get('/health', (req: Request, res: Response) => {
  if (res.headersSent) return;

  const healthData: HealthCheckResponse = {
    status: 'healthy',
    version: serverConfig.version,
    environment: serverConfig.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    correlationId: req.correlationId,
    timestamp: new Date().toISOString(),
    services: {
      server: 'ok',
      geminiApiConfigured: serverConfig.hasGeminiKey,
    },
  };

  res.status(200).json(healthData);
});
