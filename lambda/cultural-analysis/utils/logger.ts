/**
 * Structured logging utility for Lambda functions
 * Logs are automatically sent to CloudWatch via console.log
 * 
 * Validates: Requirements 11.5, 9.6
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export interface LogContext {
  requestId?: string;
  userId?: string;
  functionName?: string;
  [key: string]: any;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  error?: {
    message: string;
    stack?: string;
    code?: string;
  };
  metadata?: Record<string, any>;
}

export class Logger {
  private context: LogContext;

  constructor(context: LogContext = {}) {
    this.context = {
      functionName: process.env.AWS_LAMBDA_FUNCTION_NAME,
      ...context,
    };
  }

  addContext(additionalContext: LogContext): void {
    this.context = { ...this.context, ...additionalContext };
  }

  info(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, metadata);
  }

  warn(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, metadata);
  }

  error(message: string, error?: Error, metadata?: Record<string, any>): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LogLevel.ERROR,
      message,
      context: this.context,
      metadata,
    };

    if (error) {
      logEntry.error = {
        message: error.message,
        stack: error.stack,
        code: (error as any).code,
      };
    }

    console.error(JSON.stringify(logEntry));
  }

  debug(message: string, metadata?: Record<string, any>): void {
    if (process.env.LOG_LEVEL === 'DEBUG') {
      this.log(LogLevel.DEBUG, message, metadata);
    }
  }

  logReasoningSteps(steps: any[]): void {
    this.info('Agent reasoning steps', {
      reasoningSteps: steps,
      stepCount: steps.length,
    });
  }

  logRequestStart(method: string, path: string, body?: any): void {
    this.info('Request started', {
      method,
      path,
      bodySize: body ? JSON.stringify(body).length : 0,
    });
  }

  logRequestComplete(statusCode: number, duration: number): void {
    this.info('Request completed', {
      statusCode,
      durationMs: duration,
    });
  }

  private log(level: LogLevel, message: string, metadata?: Record<string, any>): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: this.context,
      metadata,
    };

    switch (level) {
      case LogLevel.ERROR:
        console.error(JSON.stringify(logEntry));
        break;
      case LogLevel.WARN:
        console.warn(JSON.stringify(logEntry));
        break;
      default:
        console.log(JSON.stringify(logEntry));
        break;
    }
  }
}

export function createLogger(event: any): Logger {
  const context: LogContext = {
    requestId: event.requestContext?.requestId,
    userId: event.queryStringParameters?.userId || 'anonymous',
  };

  return new Logger(context);
}
