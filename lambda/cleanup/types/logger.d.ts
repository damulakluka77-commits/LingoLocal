/**
 * Type declarations for Lambda Layer logger
 * The actual implementation is in the Lambda Layer at /opt/nodejs/logger
 */

declare module '/opt/nodejs/logger' {
  export interface Logger {
    info(message: string, metadata?: Record<string, any>): void;
    warn(message: string, metadata?: Record<string, any>): void;
    error(message: string, error: Error, metadata?: Record<string, any>): void;
    logRequestStart(method: string, path: string, body?: any): void;
    logRequestComplete(statusCode: number, duration: number): void;
    logReasoningSteps(steps: string[]): void;
  }

  export class Logger {
    constructor(context: any);
    info(message: string, metadata?: Record<string, any>): void;
    warn(message: string, metadata?: Record<string, any>): void;
    error(message: string, error: Error, metadata?: Record<string, any>): void;
  }

  export function createLogger(event: any): Logger;
}
