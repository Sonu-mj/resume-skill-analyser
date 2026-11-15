/**
 * @file server/routes/health.test.ts
 * Unit tests for the health check response format and configuration logic.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadServerConfig } from '../config/env.ts';
import { HealthCheckResponse } from '../../shared/types.ts';

test('loadServerConfig handles defaults safely without crashing', () => {
  const config = loadServerConfig();
  assert.ok(typeof config.port === 'number');
  assert.ok(config.port > 0);
  assert.ok(typeof config.hasGeminiKey === 'boolean');
  assert.ok(config.nodeEnv === 'development' || config.nodeEnv === 'production' || config.nodeEnv === 'test');
  assert.ok(config.version.startsWith('1.0.0'));
  assert.equal(typeof config.maxUploadSizeBytes, 'number');
  assert.ok(config.maxUploadSizeBytes > 0);
});

test('health check payload structure adheres to HealthCheckResponse contract', () => {
  const mockHealthPayload: HealthCheckResponse = {
    status: 'healthy',
    version: '1.0.0-phase1',
    environment: 'development',
    uptimeSeconds: 120,
    timestamp: new Date().toISOString(),
    services: {
      server: 'ok',
      geminiApiConfigured: false,
    },
  };

  assert.equal(mockHealthPayload.status, 'healthy');
  assert.equal(mockHealthPayload.services.server, 'ok');
  assert.ok(mockHealthPayload.uptimeSeconds >= 0);
  assert.ok(new Date(mockHealthPayload.timestamp).getTime() > 0);
});
