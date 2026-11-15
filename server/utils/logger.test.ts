/**
 * @file server/utils/logger.test.ts
 * Unit tests verifying that sensitive data and secrets are never logged.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeLogData } from './logger.ts';

test('logger sanitizes API keys and tokens in objects', () => {
  const sensitivePayload = {
    user: 'test_candidate',
    apiKey: 'sk-secret-gemini-key-12345',
    authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    safeField: 'clean_data',
    nested: {
      password: 'superSecretPassword',
      gemini_token: 'secret-token-xyz',
      normalCount: 42,
    },
  };

  const sanitized = sanitizeLogData(sensitivePayload) as Record<string, unknown>;

  assert.equal(sanitized.apiKey, '[REDACTED]');
  assert.equal(sanitized.authorization, '[REDACTED]');
  assert.equal(sanitized.safeField, 'clean_data');

  const nested = sanitized.nested as Record<string, unknown>;
  assert.equal(nested.password, '[REDACTED]');
  assert.equal(nested.gemini_token, '[REDACTED]');
  assert.equal(nested.normalCount, 42);
});

test('logger sanitizes bearer token strings directly', () => {
  const rawAuthHeader = 'Bearer some-long-secret-jwt-token-string';
  const sanitized = sanitizeLogData(rawAuthHeader);
  assert.equal(sanitized, '[REDACTED_TOKEN]');
});
