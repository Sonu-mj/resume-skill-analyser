/**
 * @file server.ts
 * Main application entry point running Express with Vite middleware in development
 * and serving static assets in production.
 */

import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { serverConfig } from './server/config/env.ts';
import { logger } from './server/utils/logger.ts';
import { apiRouter } from './server/routes/api.ts';
import { errorHandler, notFoundHandler } from './server/utils/errorHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { correlationIdMiddleware } from './server/middleware/correlationId.ts';
import { securityHeadersMiddleware } from './server/middleware/securityHeaders.ts';
import { apiRateLimiter } from './server/middleware/rateLimit.ts';

export async function createExpressApp(existingHttpServer?: http.Server) {
  const app = express();

  // 1. Security Headers & Restrictive CORS
  app.use(securityHeadersMiddleware);

  // 2. Attach correlation ID to all incoming requests and outgoing headers
  app.use(correlationIdMiddleware);

  // 3. Parse JSON and url-encoded payloads with strictly enforced size boundaries
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // 4. API Request Timeout Middleware (30s)
  app.use('/api', (req, res, next) => {
    if (process.env.NODE_ENV === 'test' || typeof res.on !== 'function') {
      return next();
    }

    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          error: {
            code: 'REQUEST_TIMEOUT',
            message: 'The server timed out waiting for the request to complete.',
            correlationId: req.correlationId,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }, 30_000);

    res.on('finish', () => clearTimeout(timer));
    res.on('close', () => clearTimeout(timer));
    next();
  });

  // Safe request logging (excludes internal assets and vite dev chatter)
  app.use((req, res, next) => {
    if (typeof res.on !== 'function') {
      return next();
    }
    const start = Date.now();
    res.on('finish', () => {
      const isInternalAsset = 
        req.path.startsWith('/@') || 
        req.path.startsWith('/node_modules') || 
        req.path.startsWith('/src/') ||
        req.path.endsWith('.css') ||
        req.path.endsWith('.tsx') ||
        req.path.endsWith('.ts');

      if (!isInternalAsset) {
        logger.info(`HTTP ${req.method} ${req.path}`, {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
          correlationId: req.correlationId,
        });
      }
    });
    next();
  });

  // Apply standard API rate limiter
  app.use('/api', apiRateLimiter);

  // Mount API router
  app.use('/api', apiRouter);

  // 404 for unhandled API requests
  app.use('/api', notFoundHandler);

  // Centralized Error Handling for API routes (guarantees JSON envelopes)
  app.use('/api', errorHandler);

  // Vite development middleware or static production serving
  if (process.env.NODE_ENV === 'test') {
    // In test environment, skip mounting Vite middleware
  } else if (serverConfig.nodeEnv === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    // Load Vite lazily so production never depends on the dev server.
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : undefined,
        ws: isHmrDisabled
          ? false
          : existingHttpServer
          ? { server: existingHttpServer }
          : undefined,
      },
        appType: 'spa',
      })
    );

    let viteMiddlewares: ((req: express.Request, res: express.Response, next: express.NextFunction) => void) | null = null;
    vitePromise
      .then((vite) => {
        viteMiddlewares = vite.middlewares as unknown as (
          req: express.Request,
          res: express.Response,
          next: express.NextFunction
        ) => void;
      })
      .catch((err) => {
        logger.error('Fatal error initializing Vite dev middleware', err);
      });

    app.use((req, res, next) => {
      if (viteMiddlewares) {
        return viteMiddlewares(req, res, next);
      }
      vitePromise
        .then((vite) => {
          viteMiddlewares = vite.middlewares as unknown as (
            req: express.Request,
            res: express.Response,
            next: express.NextFunction
          ) => void;
          viteMiddlewares(req, res, next);
        })
        .catch(next);
    });
  }

  // Centralized Error Handling
  app.use(errorHandler);

  return app;
}

export async function startServer() {
  const httpServer = http.createServer();

  const configuredApp = await createExpressApp(httpServer);
  httpServer.on('request', configuredApp);
  httpServer.on('error', (err) => {
    logger.error('HTTP server error', err);
  });

  const server = httpServer.listen(serverConfig.port, '0.0.0.0', () => {
    logger.info('Application server listening', {
      port: serverConfig.port,
      environment: serverConfig.nodeEnv,
      appUrl: serverConfig.appUrl,
      healthEndpoint: `${serverConfig.appUrl}/api/health`,
    });
  });
  return server;
}

// Auto-start server when not running in test mode
const isTestMode = process.env.NODE_ENV === 'test';
if (!isTestMode) {
  startServer().catch((err) => {
    logger.error('Fatal error during server startup', err);
    process.exit(1);
  });
}
