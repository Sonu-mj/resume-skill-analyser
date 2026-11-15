/**
 * @file server/utils/logger.ts
 * Safe, structured logging utility.
 * Sanitizes sensitive fields (tokens, passwords, API keys, auth headers) to prevent data leaks.
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const SENSITIVE_KEY_PATTERNS = [
  /api[-_]?key/i,
  /authorization/i,
  /bearer/i,
  /password/i,
  /secret/i,
  /token/i,
  /cookie/i,
  /credential/i,
  /gemini/i,
  /resume[-_]?text/i,
  /raw[-_]?text/i,
  /extracted[-_]?text/i,
  /fileBuffer/i,
  /buffer/i,
  /email/i,
  /phone/i,
  /fullName/i,
  /candidate[-_]?name/i,
  /ssn/i,
  /dateOfBirth/i,
  /street[-_]?address/i,
];

/**
 * Recursively deep-redacts sensitive keys from log payloads.
 */
export function sanitizeLogData(data: unknown): unknown {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === 'string') {
    // Redact raw authorization header format or standalone bearer token
    if (data.toLowerCase().startsWith('bearer ') || (data.length > 50 && /^[a-zA-Z0-9_\-.]+$/.test(data))) {
      return '[REDACTED_TOKEN]';
    }
    // Redact standalone email strings in log payloads
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data)) {
      return '[REDACTED_EMAIL]';
    }
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(sanitizeLogData);
  }

  if (typeof data === 'object') {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      const isSensitiveKey = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
      if (isSensitiveKey) {
        sanitizedObj[key] = '[REDACTED]';
      } else {
        sanitizedObj[key] = sanitizeLogData(value);
      }
    }
    return sanitizedObj;
  }

  return data;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

class Logger {
  private formatLog(level: LogLevel, message: string, context?: Record<string, unknown>, err?: Error): StructuredLogEntry {
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
    };

    if (context && Object.keys(context).length > 0) {
      entry.context = sanitizeLogData(context) as Record<string, unknown>;
    }

    if (err) {
      entry.error = {
        name: err.name,
        message: err.message,
        // In development/test, keep stack sanitized; do not expose internals unnecessarily
        stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
      };
    }

    return entry;
  }

  info(message: string, context?: Record<string, unknown>): void {
    const entry = this.formatLog('info', message, context);
    console.log(JSON.stringify(entry));
  }

  warn(message: string, context?: Record<string, unknown>): void {
    const entry = this.formatLog('warn', message, context);
    console.warn(JSON.stringify(entry));
  }

  error(message: string, err?: Error | unknown, context?: Record<string, unknown>): void {
    const errorObj = err instanceof Error ? err : err ? new Error(String(err)) : undefined;
    const entry = this.formatLog('error', message, context, errorObj);
    console.error(JSON.stringify(entry));
  }

  debug(message: string, context?: Record<string, unknown>): void {
    if (process.env.NODE_ENV !== 'production') {
      const entry = this.formatLog('debug', message, context);
      console.debug(JSON.stringify(entry));
    }
  }
}

export const logger = new Logger();
