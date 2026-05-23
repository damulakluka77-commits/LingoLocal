import { describe, it, expect, beforeEach, vi } from 'vitest';
import { sessionContextService, TranslationContext } from './session-context.service';

describe('SessionContextService', () => {
  beforeEach(() => {
    // Clear sessionStorage before each test
    sessionStorage.clear();
    // Clear the service's internal state
    sessionContextService.clearSession();
  });

  describe('Session Initialization', () => {
    it('creates a new session on first init', () => {
      const context = sessionContextService.init();
      
      expect(context.sessionId).toBeDefined();
      expect(context.sessionId).toMatch(/^session_\d+_[a-z0-9]+$/);
      expect(context.startTime).toBeGreaterThan(0);
      expect(context.lastActivity).toBeGreaterThan(0);
      expect(context.translationHistory).toEqual([]);
    });

    it('restores session from sessionStorage', () => {
      // Create initial session
      const firstContext = sessionContextService.init();
      const firstSessionId = firstContext.sessionId;
      
      // Simulate page reload by creating new service instance
      // (In real scenario, the singleton would be recreated)
      const restoredContext = sessionContextService.getContext();
      
      expect(restoredContext.sessionId).toBe(firstSessionId);
    });

    it('creates new session if stored session is expired', () => {
      // Create a session
      const context = sessionContextService.init();
      const oldSessionId = context.sessionId;
      
      // Manually set lastActivity to 31 minutes ago (expired)
      const expiredContext = sessionContextService.getContext();
      expiredContext.lastActivity = Date.now() - (31 * 60 * 1000);
      sessionStorage.setItem('lingolocal_session_context', JSON.stringify(expiredContext));
      
      // Clear internal state to force reload
      sessionContextService.clearSession();
      
      // Get context should create new session
      const newContext = sessionContextService.getContext();
      expect(newContext.sessionId).not.toBe(oldSessionId);
    });
  });

  describe('Adding Translations', () => {
    it('adds translation to session context', () => {
      const translation: TranslationContext = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      };

      sessionContextService.addTranslation(translation);
      
      const history = sessionContextService.getTranslationHistory();
      expect(history).toHaveLength(1);
      expect(history[0]).toEqual(translation);
    });

    it('maintains max context size with LRU eviction', () => {
      // Add 25 translations (max is 20)
      for (let i = 0; i < 25; i++) {
        sessionContextService.addTranslation({
          id: `test-${i}`,
          originalText: `Text ${i}`,
          translatedText: `Texto ${i}`,
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now() + i,
        });
      }

      const history = sessionContextService.getTranslationHistory();
      expect(history).toHaveLength(20);
      
      // Should keep the most recent 20 (5-24)
      expect(history[0].id).toBe('test-5');
      expect(history[19].id).toBe('test-24');
    });

    it('persists translations to sessionStorage', () => {
      const translation: TranslationContext = {
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      };

      sessionContextService.addTranslation(translation);
      
      const stored = sessionStorage.getItem('lingolocal_session_context');
      expect(stored).toBeDefined();
      
      const parsed = JSON.parse(stored!);
      expect(parsed.translationHistory).toHaveLength(1);
      expect(parsed.translationHistory[0].id).toBe('test-1');
    });
  });

  describe('Retrieving Context', () => {
    beforeEach(() => {
      // Add some test translations
      for (let i = 0; i < 10; i++) {
        sessionContextService.addTranslation({
          id: `test-${i}`,
          originalText: `Text ${i}`,
          translatedText: `Texto ${i}`,
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now() + i,
        });
      }
    });

    it('gets all translation history', () => {
      const history = sessionContextService.getTranslationHistory();
      expect(history).toHaveLength(10);
    });

    it('returns copy of history to prevent mutation', () => {
      const history1 = sessionContextService.getTranslationHistory();
      const history2 = sessionContextService.getTranslationHistory();
      
      expect(history1).not.toBe(history2); // Different array instances
      expect(history1).toEqual(history2); // Same content
    });

    it('gets recent translations', () => {
      const recent = sessionContextService.getRecentTranslations(3);
      
      expect(recent).toHaveLength(3);
      expect(recent[0].id).toBe('test-7');
      expect(recent[1].id).toBe('test-8');
      expect(recent[2].id).toBe('test-9');
    });

    it('gets translations by language pair', () => {
      // Add some French translations
      sessionContextService.addTranslation({
        id: 'fr-1',
        originalText: 'Hello',
        translatedText: 'Bonjour',
        sourceLanguage: 'en',
        targetLanguage: 'fr',
        timestamp: Date.now(),
      });

      const spanishTranslations = sessionContextService.getTranslationsByLanguagePair('en', 'es');
      const frenchTranslations = sessionContextService.getTranslationsByLanguagePair('en', 'fr');
      
      expect(spanishTranslations).toHaveLength(10);
      expect(frenchTranslations).toHaveLength(1);
      expect(frenchTranslations[0].id).toBe('fr-1');
    });
  });

  describe('Context Summary', () => {
    it('returns empty message when no translations', () => {
      const summary = sessionContextService.getContextSummary();
      expect(summary).toBe('No previous context in this session.');
    });

    it('generates context summary with recent translations', () => {
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      });

      sessionContextService.addTranslation({
        id: 'test-2',
        originalText: 'Goodbye',
        translatedText: 'Adiós',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      });

      const summary = sessionContextService.getContextSummary();
      
      expect(summary).toContain('Previous translations in this session:');
      expect(summary).toContain('[en → es] "Hello" → "Hola"');
      expect(summary).toContain('[en → es] "Goodbye" → "Adiós"');
    });

    it('includes cultural elements in summary', () => {
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Break a leg',
        translatedText: 'Buena suerte',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
        culturalCards: [
          { phrase: 'break a leg', type: 'IDIOM' },
        ],
      });

      const summary = sessionContextService.getContextSummary();
      
      expect(summary).toContain('Cultural elements: break a leg');
    });

    it('limits summary to specified number of items', () => {
      // Add 10 translations
      for (let i = 0; i < 10; i++) {
        sessionContextService.addTranslation({
          id: `test-${i}`,
          originalText: `Text ${i}`,
          translatedText: `Texto ${i}`,
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now() + i,
        });
      }

      const summary = sessionContextService.getContextSummary(3);
      const lines = summary.split('\n');
      
      // Should have header + 3 translation lines
      expect(lines).toHaveLength(4);
    });
  });

  describe('Cultural Elements Tracking', () => {
    it('tracks cultural elements from history', () => {
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Break a leg',
        translatedText: 'Buena suerte',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
        culturalCards: [
          { phrase: 'break a leg', type: 'IDIOM' },
        ],
      });

      sessionContextService.addTranslation({
        id: 'test-2',
        originalText: 'Break a leg again',
        translatedText: 'Buena suerte otra vez',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
        culturalCards: [
          { phrase: 'break a leg', type: 'IDIOM' },
        ],
      });

      const elements = sessionContextService.getCulturalElementsFromHistory();
      
      expect(elements).toHaveLength(1);
      expect(elements[0]).toEqual({
        phrase: 'break a leg',
        type: 'IDIOM',
        count: 2,
      });
    });

    it('sorts cultural elements by frequency', () => {
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Text',
        translatedText: 'Texto',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
        culturalCards: [
          { phrase: 'phrase A', type: 'IDIOM' },
          { phrase: 'phrase B', type: 'PROVERB' },
        ],
      });

      sessionContextService.addTranslation({
        id: 'test-2',
        originalText: 'Text',
        translatedText: 'Texto',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
        culturalCards: [
          { phrase: 'phrase A', type: 'IDIOM' },
        ],
      });

      const elements = sessionContextService.getCulturalElementsFromHistory();
      
      expect(elements).toHaveLength(2);
      expect(elements[0].phrase).toBe('phrase A');
      expect(elements[0].count).toBe(2);
      expect(elements[1].phrase).toBe('phrase B');
      expect(elements[1].count).toBe(1);
    });
  });

  describe('Session Management', () => {
    it('gets session ID', () => {
      const sessionId = sessionContextService.getSessionId();
      expect(sessionId).toMatch(/^session_\d+_[a-z0-9]+$/);
    });

    it('calculates session duration', () => {
      sessionContextService.init();
      
      // Wait a bit
      const duration = sessionContextService.getSessionDuration();
      expect(duration).toBeGreaterThanOrEqual(0);
    });

    it('checks if session has translations', () => {
      expect(sessionContextService.hasTranslations()).toBe(false);
      
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      });
      
      expect(sessionContextService.hasTranslations()).toBe(true);
    });

    it('clears session', () => {
      sessionContextService.addTranslation({
        id: 'test-1',
        originalText: 'Hello',
        translatedText: 'Hola',
        sourceLanguage: 'en',
        targetLanguage: 'es',
        timestamp: Date.now(),
      });

      const oldSessionId = sessionContextService.getSessionId();
      
      sessionContextService.clearSession();
      
      const newSessionId = sessionContextService.getSessionId();
      expect(newSessionId).not.toBe(oldSessionId);
      expect(sessionContextService.hasTranslations()).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('handles sessionStorage errors gracefully', () => {
      // Mock sessionStorage to throw error
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = vi.fn(() => {
        throw new Error('Storage quota exceeded');
      });

      // Should not throw
      expect(() => {
        sessionContextService.addTranslation({
          id: 'test-1',
          originalText: 'Hello',
          translatedText: 'Hola',
          sourceLanguage: 'en',
          targetLanguage: 'es',
          timestamp: Date.now(),
        });
      }).not.toThrow();

      // Restore original
      Storage.prototype.setItem = originalSetItem;
    });

    it('handles corrupted sessionStorage data', () => {
      // Set invalid JSON in sessionStorage
      sessionStorage.setItem('lingolocal_session_context', 'invalid json{');
      
      // Should create new session instead of crashing
      const context = sessionContextService.getContext();
      expect(context.sessionId).toBeDefined();
      expect(context.translationHistory).toEqual([]);
    });
  });
});
