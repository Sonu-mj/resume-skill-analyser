/**
 * @file server/config/env.ts
 * Environment variable validation and configuration loader.
 * Guarantees no sensitive secrets are printed in logs.
 */

import dotenv from 'dotenv';
dotenv.config();

export interface ServerConfig {
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
  appUrl: string;
  hasGeminiKey: boolean;
  version: string;
  maxUploadSizeBytes: number;
}

export function loadServerConfig(): ServerConfig {
  let port = 3000;

  // 1. Check CLI arguments: --port 3000 or --port=3000
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const parsed = parseInt(process.argv[portArgIndex + 1], 10);
    if (!isNaN(parsed) && parsed > 0) port = parsed;
  } else {
    const portEqArg = process.argv.find((a) => a.startsWith('--port='));
    if (portEqArg) {
      const parsed = parseInt(portEqArg.split('=')[1], 10);
      if (!isNaN(parsed) && parsed > 0) port = parsed;
    } else if (process.env.APP_PORT) {
      const parsed = parseInt(process.env.APP_PORT, 10);
      if (!isNaN(parsed) && parsed > 0) port = parsed;
    } else if (process.env.PORT && process.env.PORT !== '8080') {
      // Note: in Cloud Run containers, PORT=8080 is reserved by Nginx reverse proxy.
      // The Node app must bind to port 3000.
      const parsed = parseInt(process.env.PORT, 10);
      if (!isNaN(parsed) && parsed > 0) port = parsed;
    }
  }

  const nodeEnv = (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test';
  const appUrl = process.env.APP_URL || `http://localhost:${port}`;
  
  // Safe presence check without ever exposing secret content
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '' && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');

  const rawMaxSize = parseInt(process.env.MAX_UPLOAD_SIZE_BYTES || process.env.UPLOAD_MAX_FILE_SIZE || '5242880', 10);
  const maxUploadSizeBytes = isNaN(rawMaxSize) || rawMaxSize <= 0 ? 5 * 1024 * 1024 : rawMaxSize;

  return {
    port,
    nodeEnv,
    appUrl,
    hasGeminiKey,
    version: '1.0.0-phase2',
    maxUploadSizeBytes,
  };
}

export const serverConfig = loadServerConfig();
