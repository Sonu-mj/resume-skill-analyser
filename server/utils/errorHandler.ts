/**
 * @file server/utils/errorHandler.ts
 * Centralized Express error handler and custom application errors.
 * Formats errors into the shared ApiErrorResponse data contract.
 */

import type { Request, Response, NextFunction } from 'express';
import type { ApiErrorResponse } from '../../shared/types.ts';
import { logger } from './logger.ts';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * 404 Not Found Middleware
 */
export function notFoundHandler(req: Request, res: Response, next: NextFunction): void {
  const error = new AppError(`Endpoint not found: ${req.method} ${req.path}`, 404, 'NOT_FOUND');
  next(error);
}

/**
 * Global Error Handling Middleware
 */
export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // If response headers have already been sent (e.g. timeout middleware or client abort),
  // delegate to Express default handler to prevent ERR_HTTP_HEADERS_SENT
  if (res.headersSent) {
    logger.warn(`Error occurred after response headers were already sent: ${err.message}`, {
      method: req.method,
      path: req.path,
      correlationId: req.correlationId,
      errorName: err.name,
    });
    return next(err);
  }

  let statusCode = err instanceof AppError ? err.statusCode : 500;
  let errorCode = err instanceof AppError ? err.code : 'UNEXPECTED_SERVER_ERROR';
  let errorMessage = err.message || 'An unexpected internal server error occurred.';

  // Handle malformed JSON body from express.json()
  if (err instanceof SyntaxError && 'body' in (err as unknown as Record<string, unknown>)) {
    statusCode = 400;
    errorCode = 'INVALID_JSON_PAYLOAD';
    errorMessage = 'The request payload is malformed JSON and could not be parsed.';
  }

  // Handle Multer upload limits
  if (err.name === 'MulterError') {
    if ((err as { code?: string }).code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      errorCode = 'FILE_TOO_LARGE';
      errorMessage = 'Uploaded file exceeds the maximum 5MB size limit.';
    } else {
      statusCode = 400;
      errorCode = 'UPLOAD_ERROR';
      errorMessage = err.message;
    }
  }

  // Prevent internal stack traces and server-side paths from leaking to client on 500 errors
  if (statusCode === 500 && !(err instanceof AppError)) {
    errorMessage = 'An internal server error occurred. Please try again later.';
  }

  // Sanitize any accidental sensitive leaks in errorMessage
  const lowerMsg = errorMessage.toLowerCase();
  if (lowerMsg.includes('process.env') || lowerMsg.includes('gemini_api_key') || lowerMsg.includes('authorization')) {
    errorMessage = 'An unexpected server error occurred.';
  }

  // Log error safely without leaking sensitive payload info
  logger.error(`Error processing request: ${req.method} ${req.path}`, err, {
    method: req.method,
    path: req.path,
    statusCode,
    code: errorCode,
    correlationId: req.correlationId,
  });

  const responseBody: ApiErrorResponse = {
    success: false,
    error: {
      code: errorCode,
      message: errorMessage,
      details: err instanceof AppError ? err.details : undefined,
      correlationId: req.correlationId,
      timestamp: new Date().toISOString(),
    },
  };

  if (!res.headersSent) {
    res.status(statusCode).json(responseBody);
  }
}
