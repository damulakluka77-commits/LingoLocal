/**
 * Session Context Manager Service
 * Manages conversation history and context for multi-turn translation sessions
 * Enables the Cultural_Analyzer to access previous requests for contextual analysis
 * 
 * Requirements: 9.4 - Maintain conversation context across multiple translation requests
 * Property 40: Session Context Maintenance
 */

export interface TranslationContext {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
  culturalCards?: any[];
  sensitivityAlerts?: any[];
  confidence?: number;
}

export interface SessionContext {
  sessionId: string;
  startTime: number;
  lastActivity: number;
  translationHistory: TranslationContext[];
}

const SESSION_STORAGE_KEY = 'lingolocal_session_context';
const MAX_CONTEXT_ITEMS = 20; // Keep last 20 translations in session context
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes of inactivity

class SessionContextService {
  private sessionContext: SessionContext | null = null;

  /**
   * Initialize or restore session context
   */
  init(): SessionContext {
    if (this.sessionContext) {
      return this.sessionContext;
    }

    // Try to restore from sessionStorage
    const stored = this.loadFromStorage();
    
    if (stored && this.isSessionValid(stored)) {
      this.sessionContext = stored;
      this.updateLastActivity();
    } else {
      // Create new session
      this.sessionContext = this.createNewSession();
    }

    this.saveToStorage();
    return this.sessionContext;
  }

  /**
   * Get current session context
   */
  getContext(): SessionContext {
    if (!this.sessionContext) {
      return this.init();
    }

    // Check if session has expired
    if (!this.isSessionValid(this.sessionContext)) {
      this.sessionContext = this.createNewSession();
      this.saveToStorage();
    }

    return this.sessionContext;
  }

  /**
   * Add a translation to the session context
   */
  addTranslation(translation: TranslationContext): void {
    const context = this.getContext();
    
    // Add to history
    context.translationHistory.push(translation);
    
    // Maintain max context size (LRU - remove oldest)
    if (context.translationHistory.length > MAX_CONTEXT_ITEMS) {
      context.translationHistory = context.translationHistory.slice(-MAX_CONTEXT_ITEMS);
    }
    
    this.updateLastActivity();
    this.saveToStorage();
  }

  /**
   * Get translation history for the current session
   */
  getTranslationHistory(): TranslationContext[] {
    const context = this.getContext();
    return [...context.translationHistory]; // Return copy to prevent mutation
  }

  /**
   * Get recent translations (last N items)
   */
  getRecentTranslations(count: number = 5): TranslationContext[] {
    const history = this.getTranslationHistory();
    return history.slice(-count);
  }

  /**
   * Get translations by language pair
   */
  getTranslationsByLanguagePair(
    sourceLanguage: string,
    targetLanguage: string
  ): TranslationContext[] {
    const history = this.getTranslationHistory();
    return history.filter(
      (t) => t.sourceLanguage === sourceLanguage && t.targetLanguage === targetLanguage
    );
  }

  /**
   * Get context summary for Cultural_Analyzer
   * Returns a formatted string with recent conversation context
   */
  getContextSummary(maxItems: number = 5): string {
    const recent = this.getRecentTranslations(maxItems);
    
    if (recent.length === 0) {
      return 'No previous context in this session.';
    }

    const summary = recent.map((t, index) => {
      const culturalInfo = t.culturalCards && t.culturalCards.length > 0
        ? ` (Cultural elements: ${t.culturalCards.map((c: any) => c.phrase).join(', ')})`
        : '';
      
      return `${index + 1}. [${t.sourceLanguage} → ${t.targetLanguage}] "${t.originalText}" → "${t.translatedText}"${culturalInfo}`;
    }).join('\n');

    return `Previous translations in this session:\n${summary}`;
  }

  /**
   * Get cultural elements from session history
   * Useful for identifying recurring cultural themes
   */
  getCulturalElementsFromHistory(): Array<{ phrase: string; type: string; count: number }> {
    const history = this.getTranslationHistory();
    const elementMap = new Map<string, { phrase: string; type: string; count: number }>();

    history.forEach((translation) => {
      if (translation.culturalCards) {
        translation.culturalCards.forEach((card: any) => {
          const key = `${card.phrase}_${card.type}`;
          const existing = elementMap.get(key);
          
          if (existing) {
            existing.count += 1;
          } else {
            elementMap.set(key, {
              phrase: card.phrase,
              type: card.type,
              count: 1,
            });
          }
        });
      }
    });

    return Array.from(elementMap.values()).sort((a, b) => b.count - a.count);
  }

  /**
   * Clear session context
   */
  clearSession(): void {
    this.sessionContext = this.createNewSession();
    this.saveToStorage();
  }

  /**
   * Get session ID
   */
  getSessionId(): string {
    const context = this.getContext();
    return context.sessionId;
  }

  /**
   * Get session duration in milliseconds
   */
  getSessionDuration(): number {
    const context = this.getContext();
    return Date.now() - context.startTime;
  }

  /**
   * Check if session has any translations
   */
  hasTranslations(): boolean {
    const context = this.getContext();
    return context.translationHistory.length > 0;
  }

  /**
   * Private: Create a new session
   */
  private createNewSession(): SessionContext {
    return {
      sessionId: this.generateSessionId(),
      startTime: Date.now(),
      lastActivity: Date.now(),
      translationHistory: [],
    };
  }

  /**
   * Private: Generate unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Private: Check if session is still valid (not expired)
   */
  private isSessionValid(context: SessionContext): boolean {
    const now = Date.now();
    const timeSinceLastActivity = now - context.lastActivity;
    return timeSinceLastActivity < SESSION_TIMEOUT_MS;
  }

  /**
   * Private: Update last activity timestamp
   */
  private updateLastActivity(): void {
    if (this.sessionContext) {
      this.sessionContext.lastActivity = Date.now();
    }
  }

  /**
   * Private: Save context to sessionStorage
   */
  private saveToStorage(): void {
    if (!this.sessionContext || typeof window === 'undefined') {
      return;
    }

    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(this.sessionContext));
    } catch (error) {
      console.warn('Failed to save session context to storage:', error);
    }
  }

  /**
   * Private: Load context from sessionStorage
   */
  private loadFromStorage(): SessionContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as SessionContext;
      }
    } catch (error) {
      console.warn('Failed to load session context from storage:', error);
    }

    return null;
  }
}

// Export singleton instance
export const sessionContextService = new SessionContextService();
