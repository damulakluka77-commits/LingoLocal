/**
 * Structured logging utility for Lambda functions
 * Logs are automatically sent to CloudWatch via console.log
 * 
 * This is part of a Lambda Layer for optimal cold start performance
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

  /**
   * Add additional context to all subsequent logs
   */
  addContext(additionalContext: LogContext): void {
    this.context = { ...this.context, ...additionalContext };
  }

  /**
   * Log informational message
   */
  info(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, metadata);
  }

  /**
   * Log warning message
   */
  warn(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, metadata);
  }

  /**
   * Log error with full context
   * Requirement 11.5: Log error details to CloudWatch
   */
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

  /**
   * Log debug information (only in development)
   */
  debug(message: string, metadata?: Record<string, any>): void {
    if (process.env.LOG_LEVEL === 'DEBUG') {
      this.log(LogLevel.DEBUG, message, metadata);
    }
  }

  /**
   * Log reasoning steps for cultural analysis
   * Requirement 9.6: Log agent reasoning steps for debugging and improvement
   */
  logReasoningSteps(steps: any[]): void {
    this.info('Agent reasoning steps', {
      reasoningSteps: steps,
      stepCount: steps.length,
    });
  }

  /**
   * Log request start
   */
  logRequestStart(method: string, path: string, body?: any): void {
    this.info('Request started', {
      method,
      path,
      bodySize: body ? JSON.stringify(body).length : 0,
    });
  }

  /**
   * Log request completion
   */
  logRequestComplete(statusCode: number, duration: number): void {
    this.info('Request completed', {
      statusCode,
      durationMs: duration,
    });
  }

  /**
   * Log Lambda cold start
   */
  logColdStart(): void {
    this.info('Lambda cold start detected');
  }

  /**
   * Core logging method
   */
  private log(level: LogLevel, message: string, metadata?: Record<string, any>): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: this.context,
      metadata,
    };

    // Use appropriate console method based on level
    switch (level) {
      case LogLevel.ERROR:
        console.error(JSON.stringify(logEntry));
        break;
      case LogLevel.WARN:
        console.warn(JSON.stringify(logEntry));
        break;
      case LogLevel.DEBUG:
      case LogLevel.INFO:
      default:
        console.log(JSON.stringify(logEntry));
        break;
    }
  }
}

/**
 * Create a logger instance with request context
 */
export function createLogger(event: any): Logger {
  const context: LogContext = {
    requestId: event.requestContext?.requestId,
    userId: event.queryStringParameters?.userId || 'anonymous',
  };

  return new Logger(context);
}
