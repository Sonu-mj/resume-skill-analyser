/**
 * @file server/middleware/correlationId.ts
 * Request correlation ID middleware.
 * Attaches a unique correlation ID to every incoming request and response header.
 */

import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      correlationId: string;
    }
  }
}

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const existingId = req.headers['x-correlation-id'] || req.headers['x-request-id'];
  const correlationId =
    typeof existingId === 'string' && existingId.trim().length > 0 && existingId.length <= 64
      ? existingId.trim()
      : crypto.randomUUID();

  req.correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
}
