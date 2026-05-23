/**
 * Unit tests for API Client Service
 * Tests core functionality including translation, history, deletion, and error handling
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  ApiClientService,
  NetworkError,
  ValidationError,
  RateLimitError,
  AuthenticationError,
  type TranslationRequest,
  type TranslationResponse,
  type HistoryResponse,
} from './api-client.service';

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch as any;

describe('ApiClientService', () => {
  let apiClient: ApiClientService;
  const baseUrl = 'https://api.example.com';

  beforeEach(() => {
    apiClient = new ApiClientService({
      baseUrl,
      timeout: 5000,
      maxRetries: 2,
      retryDelay: 100,
    });
    mockFetch.mockClear();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('translateText', () => {
    it('should successfully translate text', async () => {
      const request: TranslationRequest = {
        text: 'Hello world',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      const mockResponse: TranslationResponse = {
        translation: {
          id: '123',
          originalText: 'Hello world',
          translatedText: 'Hola mundo',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now(),
          confidence: 0.95,
        },
        culturalCards: [],
        sensitivityAlerts: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.translateText(request);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        `${baseUrl}/translations`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(request),
        })
      );
    });

    it('should throw ValidationError for empty text', async () => {
      const request: TranslationRequest = {
        text: '',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await expect(apiClient.translateText(request)).rejects.toThrow(ValidationError);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should throw ValidationError for text exceeding max length', async () => {
      const request: TranslationRequest = {
        text: 'a'.repeat(5001),
        sourceLanguage: 'en',
        targetLanguage: 'es',
      };

      await expect(apiClient.translateText(request)).rejects.toThrow(ValidationError);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should throw ValidationError for missing source language', async () => {
      const request: TranslationRequest = {
        text: 'Hello',
        sourceLanguage: '',
        targetLanguage: 'es',
      };

      await expect(apiClient.translateText(request)).rejects.toThrow(ValidationError);
    });
  });

  describe('getTranslationHistory', () => {
    it('should retrieve translation history', async () => {
      const mockResponse: HistoryResponse = {
        translations: [
          {
            id: '123',
            originalText: 'Hello',
            translatedText: 'Hola',
            sourceLanguage: 'en',
            targetLanguage: 'es',
            timestamp: Date.now(),
            confidence: 0.95,
          },
        ],
        count: 1,
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.getTranslationHistory({ limit: 10 });

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        `${baseUrl}/history?limit=10`,
        expect.objectContaining({
          method: 'GET',
        })
      );
    });

    it('should build query parameters correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ translations: [], count: 0 }),
      });

      await apiClient.getTranslationHistory({
        limit: 20,
        searchQuery: 'hello',
        languageFilter: { source: 'en', target: 'es' },
      });

      expect(mockFetch).toHaveBeenCalledWith(
        `${baseUrl}/history?limit=20&searchQuery=hello&sourceLanguage=en&targetLanguage=es`,
        expect.any(Object)
      );
    });
  });

  describe('deleteTranslation', () => {
    it('should delete a translation', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      await apiClient.deleteTranslation('123');

      expect(mockFetch).toHaveBeenCalledWith(
        `${baseUrl}/translations/123`,
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });

    it('should throw ValidationError for missing translation ID', async () => {
      await expect(apiClient.deleteTranslation('')).rejects.toThrow(ValidationError);
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should throw ValidationError for 400 status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Invalid request' }),
      });

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(ValidationError);
    });

    it('should throw AuthenticationError for 401 status', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Unauthorized' }),
      });

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(AuthenticationError);
    });

    it('should throw RateLimitError for 429 status', async () => {
      // Mock all retry attempts to return 429
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({ error: 'Too many requests' }),
      });

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(RateLimitError);
    });

    it('should throw NetworkError for 500 status', async () => {
      // Mock all retry attempts to return 500
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      });

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(NetworkError);
    });
  });

  describe('Retry Logic', () => {
    it('should retry on network errors', async () => {
      // First two calls fail, third succeeds
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            translation: {
              id: '123',
              originalText: 'test',
              translatedText: 'prueba',
              sourceLanguage: 'en',
              targetLanguage: 'es',
              timestamp: Date.now(),
              confidence: 0.95,
            },
            culturalCards: [],
            sensitivityAlerts: [],
          }),
        });

      const result = await apiClient.translateText({
        text: 'test',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      expect(result.translation.translatedText).toBe('prueba');
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should not retry on validation errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Invalid request' }),
      });

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(ValidationError);

      // Should only be called once (no retries)
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should stop retrying after max retries', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(
        apiClient.translateText({
          text: 'test',
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow(NetworkError);

      // Initial attempt + 2 retries = 3 total calls
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });

  describe('Auth Token Interceptor', () => {
    it('should add auth token to requests', async () => {
      const getAuthToken = vi.fn().mockResolvedValue('test-token');
      const clientWithAuth = new ApiClientService({
        baseUrl,
        getAuthToken,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          translation: {
            id: '123',
            originalText: 'test',
            translatedText: 'prueba',
            sourceLanguage: 'en',
            targetLanguage: 'es',
            timestamp: Date.now(),
            confidence: 0.95,
          },
          culturalCards: [],
          sensitivityAlerts: [],
        }),
      });

      await clientWithAuth.translateText({
        text: 'test',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      expect(getAuthToken).toHaveBeenCalled();
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-token',
          }),
        })
      );
    });

    it('should handle auth token retrieval failure gracefully', async () => {
      const getAuthToken = vi.fn().mockRejectedValue(new Error('Token error'));
      const clientWithAuth = new ApiClientService({
        baseUrl,
        getAuthToken,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          translation: {
            id: '123',
            originalText: 'test',
            translatedText: 'prueba',
            sourceLanguage: 'en',
            targetLanguage: 'es',
            timestamp: Date.now(),
            confidence: 0.95,
          },
          culturalCards: [],
          sensitivityAlerts: [],
        }),
      });

      // Should not throw, just proceed without token
      await clientWithAuth.translateText({
        text: 'test',
        sourceLanguage: 'en',
        targetLanguage: 'es',
      });

      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('healthCheck', () => {
    it('should return true when service is healthy', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
      });

      const result = await apiClient.healthCheck();

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        `${baseUrl}/health`,
        expect.objectContaining({
          method: 'GET',
        })
      );
    });

    it('should return false when service is unhealthy', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await apiClient.healthCheck();

      expect(result).toBe(false);
    });
  });
});
