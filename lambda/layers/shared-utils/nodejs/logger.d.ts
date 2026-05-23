/**
 * Structured logging utility for Lambda functions
 * Logs are automatically sent to CloudWatch via console.log
 *
 * This is part of a Lambda Layer for optimal cold start performance
 *
 * Validates: Requirements 11.5, 9.6
 */
export declare enum LogLevel {
    DEBUG = "DEBUG",
    INFO = "INFO",
    WARN = "WARN",
    ERROR = "ERROR"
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
export declare class Logger {
    private context;
    constructor(context?: LogContext);
    /**
     * Add additional context to all subsequent logs
     */
    addContext(additionalContext: LogContext): void;
    /**
     * Log informational message
     */
    info(message: string, metadata?: Record<string, any>): void;
    /**
     * Log warning message
     */
    warn(message: string, metadata?: Record<string, any>): void;
    /**
     * Log error with full context
     * Requirement 11.5: Log error details to CloudWatch
     */
    error(message: string, error?: Error, metadata?: Record<string, any>): void;
    /**
     * Log debug information (only in development)
     */
    debug(message: string, metadata?: Record<string, any>): void;
    /**
     * Log reasoning steps for cultural analysis
     * Requirement 9.6: Log agent reasoning steps for debugging and improvement
     */
    logReasoningSteps(steps: any[]): void;
    /**
     * Log request start
     */
    logRequestStart(method: string, path: string, body?: any): void;
    /**
     * Log request completion
     */
    logRequestComplete(statusCode: number, duration: number): void;
    /**
     * Log Lambda cold start
     */
    logColdStart(): void;
    /**
     * Core logging method
     */
    private log;
}
/**
 * Create a logger instance with request context
 */
export declare function createLogger(event: any): Logger;
//# sourceMappingURL=logger.d.ts.map