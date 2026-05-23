/**
 * API Client Service for LingoLocal
 * 
 * Provides methods for interacting with the backend API including:
 * - Translation requests
 * - Translation history retrieval
 * - Translation deletion
 * - Request/response interceptors for auth tokens
 * - Error handling and retry logic with exponential backoff
 * 
 * Requirements: 2.1, 8.3, 8.7, 11.7
 */

// Type definitions
export interface TranslationRequest {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  userId?: string;
  piiConsent?: boolean; // User consent for storing PII
}

export interface Translation {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
  confidence: number;
}

export interface CulturalContextCard {
  id: string;
  phrase: string;
  literalTranslation: string;
  culturalMeaning: string;
  usageContext: string;
  type: 'PROVERB' | 'IDIOM' | 'CUSTOM';
  position: { start: number; end: number };
  taboos?: string[];
  regionalContext?: string;
  respectProtocol?: string;
}

export interface SensitivityAlert {
  id: string;
  topic: string;
  reason: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  alternatives: string[];
  position: { start: number; end: number };
  // Nigerian cultural metadata (Requirement 16.6)
  language?: 'ha' | 'yo' | 'ig' | string; // Hausa, Yoruba, Igbo
  culturalContext?: {
    respectProtocol?: string; // e.g., 'yoruba_elder_honorific', 'hausa_work_greeting'
    regionalContext?: string; // e.g., 'rural_nigeria', 'urban_lagos'
    alertType?: string; // e.g., 'greeting_protocol', 'honorific', 'taboo'
  };
}

export interface TranslationResponse {
  translation: Translation;
  culturalCards: CulturalContextCard[];
  sensitivityAlerts: SensitivityAlert[];
  piiDetected?: boolean; // Indicates if PII was detected
  piiMatches?: Array<{
    type: string;
    confidence: number;
  }>; // Summary of PII matches
}

export interface HistoryRequest {
  userId?: string;
  limit?: number;
  lastEvaluatedKey?: string;
  searchQuery?: string;
  languageFilter?: {
    source?: string;
    target?: string;
  };
}

export interface HistoryResponse {
  translations: Translation[];
  lastEvaluatedKey?: string;
  count: number;
}

// Acknowledgment log entry (Requirement 16.6)
export interface AlertAcknowledgmentLog {
  alertId: string;
  topic: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  timestamp: number;
  userId?: string;
  // Nigerian cultural metadata
  language?: 'ha' | 'yo' | 'ig' | string;
  culturalContext?: {
    respectProtocol?: string;
    regionalContext?: string;
    alertType?: string;
  };
}

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  retryable?: boolean;
}

// Custom error classes
export class NetworkError extends Error implements ApiError {
  statusCode?: number;
  code = 'NETWORK_ERROR';
  retryable = true;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'NetworkError';
    this.statusCode = statusCode;
  }
}

export class ValidationError extends Error implements ApiError {
  statusCode = 400;
  code = 'VALIDATION_ERROR';
  retryable = false;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends Error implements ApiError {
  statusCode = 429;
  code = 'RATE_LIMIT_ERROR';
  retryable = true;

  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class AuthenticationError extends Error implements ApiError {
  statusCode = 401;
  code = 'AUTHENTICATION_ERROR';
  retryable = false;

  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

// Configuration
interface ApiClientConfig {
  baseUrl: string;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
  getAuthToken?: () => Promise<string | null>;
}

/**
 * API Client Service
 * Handles all HTTP communication with the backend API
 */
export class ApiClientService {
  private baseUrl: string;
  private timeout: number;
  private maxRetries: number;
  private retryDelay: number;
  private getAuthToken?: () => Promise<string | null>;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl;
    this.timeout = config.timeout || 30000; // 30 seconds default
    this.maxRetries = config.maxRetries || 3;
    this.retryDelay = config.retryDelay || 1000; // 1 second base delay
    this.getAuthToken = config.getAuthToken;
  }

  /**
   * Request interceptor - adds auth token and common headers
   */
  private async addRequestInterceptors(headers: Record<string, string> = {}): Promise<Record<string, string>> {
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    // Add auth token if available
    if (this.getAuthToken) {
      try {
        const token = await this.getAuthToken();
        if (token) {
          requestHeaders['Authorization'] = `Bearer ${token}`;
        }
      } catch (error) {
        console.warn('Failed to retrieve auth token:', error);
      }
    }

    return requestHeaders;
  }

  /**
   * Response interceptor - handles common response processing
   */
  private async handleResponse<T>(response: Response): Promise<T> {
    // Handle non-OK responses
    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const errorMessage = errorBody.message || errorBody.error || 'Request failed';

      switch (response.status) {
        case 400:
          throw new ValidationError(errorMessage);
        case 401:
          throw new AuthenticationError(errorMessage);
        case 429:
          throw new RateLimitError(errorMessage);
        case 500:
        case 502:
        case 503:
        case 504:
          throw new NetworkError(errorMessage, response.status);
        default:
          throw new NetworkError(errorMessage, response.status);
      }
    }

    // Parse JSON response
    try {
      return await response.json();
    } catch (error) {
      throw new Error('Failed to parse response JSON');
    }
  }

  /**
   * Retry logic with exponential backoff
   * Requirement 11.7: Automatic retry for recoverable errors
   * Requirement 11.3: Rate limit handling with queuing
   */
  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    retryCount: number = 0,
    onRateLimit?: (error: RateLimitError) => void
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      const apiError = error as ApiError;

      // Handle rate limit errors specially
      if (apiError instanceof RateLimitError) {
        // Notify caller about rate limit
        if (onRateLimit) {
          onRateLimit(apiError);
        }
        throw error;
      }

      // Don't retry non-retryable errors
      if (!apiError.retryable || retryCount >= this.maxRetries) {
        throw error;
      }

      // Calculate delay with exponential backoff and jitter
      const delay = this.retryDelay * Math.pow(2, retryCount) + Math.random() * 1000;

      console.log(
        `Retry attempt ${retryCount + 1}/${this.maxRetries} after ${Math.round(delay)}ms`
      );

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay));

      // Retry the operation
      return this.retryWithBackoff(fn, retryCount + 1, onRateLimit);
    }
  }

  /**
   * Generic fetch wrapper with timeout support and external signal merging
   * Requirement 10.1: Request cancellation support
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    externalSignal?: AbortSignal
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    // If external signal is provided, listen for its abort event
    const abortHandler = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener('abort', abortHandler);
    }

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', abortHandler);
      }
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', abortHandler);
      }
      if (error instanceof Error && error.name === 'AbortError') {
        // Check if it was the external signal that aborted
        if (externalSignal?.aborted) {
          throw new NetworkError('Request cancelled');
        }
        throw new NetworkError('Request timeout');
      }
      throw new NetworkError('Network request failed');
    }
  }

  /**
   * Translate text between languages
   * Requirement 2.1: Translation request processing
   * Requirement 11.3: Rate limit handling
   * Requirement 10.1: Request cancellation support
   */
  async translateText(
    request: TranslationRequest,
    onRateLimit?: (error: RateLimitError) => void,
    signal?: AbortSignal
  ): Promise<TranslationResponse> {
    // Validate input
    if (!request.text || request.text.trim().length === 0) {
      throw new ValidationError('Text is required');
    }
    if (!request.sourceLanguage) {
      throw new ValidationError('Source language is required');
    }
    if (!request.targetLanguage) {
      throw new ValidationError('Target language is required');
    }
    if (request.text.length > 5000) {
      throw new ValidationError('Text exceeds maximum length of 5000 characters');
    }

    return this.retryWithBackoff(async () => {
      const headers = await this.addRequestInterceptors();
      const response = await this.fetchWithTimeout(`${this.baseUrl}/translations`, {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
      }, signal);

      return this.handleResponse<TranslationResponse>(response);
    }, 0, onRateLimit);
  }

  /**
   * Get translation history
   * Requirement 8.3: Translation history retrieval
   */
  async getTranslationHistory(request: HistoryRequest = {}): Promise<HistoryResponse> {
    return this.retryWithBackoff(async () => {
      // Build query parameters
      const params = new URLSearchParams();
      if (request.limit) params.append('limit', request.limit.toString());
      if (request.lastEvaluatedKey) params.append('lastEvaluatedKey', request.lastEvaluatedKey);
      if (request.searchQuery) params.append('searchQuery', request.searchQuery);
      if (request.languageFilter?.source) {
        params.append('sourceLanguage', request.languageFilter.source);
      }
      if (request.languageFilter?.target) {
        params.append('targetLanguage', request.languageFilter.target);
      }

      const queryString = params.toString();
      const url = `${this.baseUrl}/history${queryString ? `?${queryString}` : ''}`;

      const headers = await this.addRequestInterceptors();
      const response = await this.fetchWithTimeout(url, {
        method: 'GET',
        headers,
      });

      return this.handleResponse<HistoryResponse>(response);
    });
  }

  /**
   * Delete a translation from history
   * Requirement 8.7: Translation deletion
   */
  async deleteTranslation(translationId: string): Promise<void> {
    if (!translationId) {
      throw new ValidationError('Translation ID is required');
    }

    return this.retryWithBackoff(async () => {
      const headers = await this.addRequestInterceptors();
      const response = await this.fetchWithTimeout(
        `${this.baseUrl}/translations/${translationId}`,
        {
          method: 'DELETE',
          headers,
        }
      );

      await this.handleResponse<void>(response);
    });
  }

  /**
   * Check if the service is online
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.fetchWithTimeout(`${this.baseUrl}/health`, {
        method: 'GET',
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Log sensitivity alert acknowledgment with cultural metadata
   * Requirement 16.6: Log Nigerian cultural Sensitivity_Alert acknowledgments
   */
  async logAlertAcknowledgment(log: AlertAcknowledgmentLog): Promise<void> {
    if (!log.alertId) {
      throw new ValidationError('Alert ID is required');
    }

    return this.retryWithBackoff(async () => {
      const headers = await this.addRequestInterceptors();
      const response = await this.fetchWithTimeout(
        `${this.baseUrl}/acknowledgments`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(log),
        }
      );

      await this.handleResponse<void>(response);
    });
  }
}

/**
 * Create and export a default API client instance
 * The base URL should be configured via environment variables
 */
export const createApiClient = (config?: Partial<ApiClientConfig>): ApiClientService => {
  const baseUrl = config?.baseUrl || import.meta.env.VITE_API_BASE_URL || '';

  if (!baseUrl) {
    console.warn('API base URL not configured. Set VITE_API_BASE_URL environment variable.');
  }

  return new ApiClientService({
    baseUrl,
    timeout: config?.timeout,
    maxRetries: config?.maxRetries,
    retryDelay: config?.retryDelay,
    getAuthToken: config?.getAuthToken,
  });
};

// Export a default instance
export const apiClient = createApiClient();
