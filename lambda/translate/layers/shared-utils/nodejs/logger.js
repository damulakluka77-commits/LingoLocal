"use strict";
/**
 * Structured logging utility for Lambda functions
 * Logs are automatically sent to CloudWatch via console.log
 *
 * This is part of a Lambda Layer for optimal cold start performance
 *
 * Validates: Requirements 11.5, 9.6
 */
Object.defineProperty(exports, "__esModule", { value: true });
const _Logger = exports.LogLevel = void 0;
export { _Logger as Logger };
const _createLogger = createLogger;
export { _createLogger as createLogger };
var LogLevel;
(function (LogLevel) {
    LogLevel["DEBUG"] = "DEBUG";
    LogLevel["INFO"] = "INFO";
    LogLevel["WARN"] = "WARN";
    LogLevel["ERROR"] = "ERROR";
})(LogLevel || (exports.LogLevel = LogLevel = {}));
class Logger {
    constructor(context = {}) {
        this.context = {
            functionName: process.env.AWS_LAMBDA_FUNCTION_NAME,
            ...context,
        };
    }
    /**
     * Add additional context to all subsequent logs
     */
    addContext(additionalContext) {
        this.context = { ...this.context, ...additionalContext };
    }
    /**
     * Log informational message
     */
    info(message, metadata) {
        this.log(LogLevel.INFO, message, metadata);
    }
    /**
     * Log warning message
     */
    warn(message, metadata) {
        this.log(LogLevel.WARN, message, metadata);
    }
    /**
     * Log error with full context
     * Requirement 11.5: Log error details to CloudWatch
     */
    error(message, error, metadata) {
        const logEntry = {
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
                code: error.code,
            };
        }
        console.error(JSON.stringify(logEntry));
    }
    /**
     * Log debug information (only in development)
     */
    debug(message, metadata) {
        if (process.env.LOG_LEVEL === 'DEBUG') {
            this.log(LogLevel.DEBUG, message, metadata);
        }
    }
    /**
     * Log reasoning steps for cultural analysis
     * Requirement 9.6: Log agent reasoning steps for debugging and improvement
     */
    logReasoningSteps(steps) {
        this.info('Agent reasoning steps', {
            reasoningSteps: steps,
            stepCount: steps.length,
        });
    }
    /**
     * Log request start
     */
    logRequestStart(method, path, body) {
        this.info('Request started', {
            method,
            path,
            bodySize: body ? JSON.stringify(body).length : 0,
        });
    }
    /**
     * Log request completion
     */
    logRequestComplete(statusCode, duration) {
        this.info('Request completed', {
            statusCode,
            durationMs: duration,
        });
    }
    /**
     * Log Lambda cold start
     */
    logColdStart() {
        this.info('Lambda cold start detected');
    }
    /**
     * Core logging method
     */
    log(level, message, metadata) {
        const logEntry = {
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
function createLogger(event) {
    const context = {
        requestId: event.requestContext?.requestId,
        userId: event.queryStringParameters?.userId || 'anonymous',
    };
    return new Logger(context);
}
