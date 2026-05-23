/**
 * Offline Cache Service
 * Manages IndexedDB cache for translations with LRU eviction
 * Implements 100-translation limit with automatic eviction of oldest entries
 */

import type { Translation, CulturalContextCard } from './api-client.service';

const DB_NAME = 'lingolocal-cache';
const DB_VERSION = 1;
const TRANSLATIONS_STORE = 'translations';
const CULTURAL_LEXICON_STORE = 'culturalLexicon';
const OFFLINE_QUEUE_STORE = 'offlineQueue';
const MAX_TRANSLATIONS = 100;

export interface QueuedRequest {
  id: string;
  request: any;
  timestamp: number;
  retryCount: number;
}

export interface CachedTranslation extends Translation {
  isFavorite?: boolean;
  lastAccessed: number;
}

class OfflineCacheService {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the IndexedDB database
   */
  private async init(): Promise<void> {
    if (this.db) {
      return;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error('Failed to open IndexedDB'));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create translations store
        if (!db.objectStoreNames.contains(TRANSLATIONS_STORE)) {
          const translationsStore = db.createObjectStore(TRANSLATIONS_STORE, { keyPath: 'id' });
          translationsStore.createIndex('timestamp', 'timestamp', { unique: false });
          translationsStore.createIndex('lastAccessed', 'lastAccessed', { unique: false });
          translationsStore.createIndex('languagePair', ['sourceLanguage', 'targetLanguage'], { unique: false });
        }

        // Create cultural lexicon store
        if (!db.objectStoreNames.contains(CULTURAL_LEXICON_STORE)) {
          const lexiconStore = db.createObjectStore(CULTURAL_LEXICON_STORE, { keyPath: 'id' });
          lexiconStore.createIndex('phrase', 'phrase', { unique: false });
          lexiconStore.createIndex('category', 'category', { unique: false });
        }

        // Create offline queue store
        if (!db.objectStoreNames.contains(OFFLINE_QUEUE_STORE)) {
          db.createObjectStore(OFFLINE_QUEUE_STORE, { keyPath: 'id' });
        }
      };
    });

    return this.initPromise;
  }

  /**
   * Ensure database is initialized
   */
  private async ensureDb(): Promise<IDBDatabase> {
    await this.init();
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }

  /**
   * Add a translation to the cache with LRU eviction
   */
  async addTranslation(translation: Translation): Promise<void> {
    const db = await this.ensureDb();

    const cachedTranslation: CachedTranslation = {
      ...translation,
      lastAccessed: Date.now(),
    };

    // Check current cache size and evict if necessary
    await this.evictIfNecessary();

    const transaction = db.transaction([TRANSLATIONS_STORE], 'readwrite');
    const store = transaction.objectStore(TRANSLATIONS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.put(cachedTranslation);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to add translation to cache'));
      };
    });
  }

  /**
   * Get a translation from the cache
   * Updates lastAccessed timestamp for LRU
   */
  async getTranslation(id: string): Promise<CachedTranslation | null> {
    const db = await this.ensureDb();
    const transaction = db.transaction([TRANSLATIONS_STORE], 'readwrite');
    const store = transaction.objectStore(TRANSLATIONS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.get(id);

      request.onsuccess = () => {
        const translation = request.result as CachedTranslation | undefined;
        
        if (translation) {
          // Update lastAccessed for LRU
          translation.lastAccessed = Date.now();
          store.put(translation);
          resolve(translation);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => {
        reject(new Error('Failed to get translation from cache'));
      };
    });
  }

  /**
   * Delete a translation from the cache
   */
  async deleteTranslation(id: string): Promise<void> {
    const db = await this.ensureDb();
    const transaction = db.transaction([TRANSLATIONS_STORE], 'readwrite');
    const store = transaction.objectStore(TRANSLATIONS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to delete translation from cache'));
      };
    });
  }

  /**
   * Get all translations from the cache
   */
  async getAllTranslations(): Promise<CachedTranslation[]> {
    const db = await this.ensureDb();
    const transaction = db.transaction([TRANSLATIONS_STORE], 'readonly');
    const store = transaction.objectStore(TRANSLATIONS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result as CachedTranslation[]);
      };

      request.onerror = () => {
        reject(new Error('Failed to get all translations from cache'));
      };
    });
  }

  /**
   * Get the count of translations in the cache
   */
  async getTranslationCount(): Promise<number> {
    const db = await this.ensureDb();
    const transaction = db.transaction([TRANSLATIONS_STORE], 'readonly');
    const store = transaction.objectStore(TRANSLATIONS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.count();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error('Failed to count translations in cache'));
      };
    });
  }

  /**
   * Evict oldest translations if cache exceeds MAX_TRANSLATIONS
   * Uses LRU (Least Recently Used) eviction strategy
   */
  private async evictIfNecessary(): Promise<void> {
    const db = await this.ensureDb();
    const transaction = db.transaction([TRANSLATIONS_STORE], 'readwrite');
    const store = transaction.objectStore(TRANSLATIONS_STORE);
    const index = store.index('lastAccessed');

    return new Promise((resolve, reject) => {
      const countRequest = store.count();

      countRequest.onsuccess = () => {
        const count = countRequest.result;

        if (count >= MAX_TRANSLATIONS) {
          // Get all translations sorted by lastAccessed (oldest first)
          const getAllRequest = index.openCursor();
          const toDelete: string[] = [];
          let processed = 0;

          getAllRequest.onsuccess = (event) => {
            const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;

            if (cursor) {
              processed++;
              // Delete oldest entries to make room for new one
              // We need to delete (count - MAX_TRANSLATIONS + 1) entries
              if (toDelete.length < count - MAX_TRANSLATIONS + 1) {
                toDelete.push(cursor.value.id);
              }
              cursor.continue();
            } else {
              // Delete the oldest entries
              toDelete.forEach(id => {
                store.delete(id);
              });
              resolve();
            }
          };

          getAllRequest.onerror = () => {
            reject(new Error('Failed to evict old translations'));
          };
        } else {
          resolve();
        }
      };

      countRequest.onerror = () => {
        reject(new Error('Failed to count translations for eviction'));
      };
    });
  }

  /**
   * Enqueue a request for offline processing
   */
  async enqueueRequest(request: any): Promise<string> {
    const db = await this.ensureDb();
    const id = crypto.randomUUID();

    const queuedRequest: QueuedRequest = {
      id,
      request,
      timestamp: Date.now(),
      retryCount: 0,
    };

    const transaction = db.transaction([OFFLINE_QUEUE_STORE], 'readwrite');
    const store = transaction.objectStore(OFFLINE_QUEUE_STORE);

    return new Promise((resolve, reject) => {
      const addRequest = store.add(queuedRequest);

      addRequest.onsuccess = () => {
        resolve(id);
      };

      addRequest.onerror = () => {
        reject(new Error('Failed to enqueue request'));
      };
    });
  }

  /**
   * Get all queued requests
   */
  async getQueuedRequests(): Promise<QueuedRequest[]> {
    const db = await this.ensureDb();
    const transaction = db.transaction([OFFLINE_QUEUE_STORE], 'readonly');
    const store = transaction.objectStore(OFFLINE_QUEUE_STORE);

    return new Promise((resolve, reject) => {
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result as QueuedRequest[]);
      };

      request.onerror = () => {
        reject(new Error('Failed to get queued requests'));
      };
    });
  }

  /**
   * Remove a request from the queue
   */
  async dequeueRequest(id: string): Promise<void> {
    const db = await this.ensureDb();
    const transaction = db.transaction([OFFLINE_QUEUE_STORE], 'readwrite');
    const store = transaction.objectStore(OFFLINE_QUEUE_STORE);

    return new Promise((resolve, reject) => {
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to dequeue request'));
      };
    });
  }

  /**
   * Increment retry count for a queued request
   */
  async incrementRetryCount(id: string): Promise<void> {
    const db = await this.ensureDb();
    const transaction = db.transaction([OFFLINE_QUEUE_STORE], 'readwrite');
    const store = transaction.objectStore(OFFLINE_QUEUE_STORE);

    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const queuedRequest = getRequest.result as QueuedRequest;
        if (queuedRequest) {
          queuedRequest.retryCount++;
          const putRequest = store.put(queuedRequest);

          putRequest.onsuccess = () => {
            resolve();
          };

          putRequest.onerror = () => {
            reject(new Error('Failed to update retry count'));
          };
        } else {
          reject(new Error('Queued request not found'));
        }
      };

      getRequest.onerror = () => {
        reject(new Error('Failed to get queued request'));
      };
    });
  }

  /**
   * Clear all data from the cache
   */
  async clearAll(): Promise<void> {
    const db = await this.ensureDb();
    const transaction = db.transaction(
      [TRANSLATIONS_STORE, CULTURAL_LEXICON_STORE, OFFLINE_QUEUE_STORE],
      'readwrite'
    );

    const promises = [
      this.clearStore(transaction, TRANSLATIONS_STORE),
      this.clearStore(transaction, CULTURAL_LEXICON_STORE),
      this.clearStore(transaction, OFFLINE_QUEUE_STORE),
    ];

    await Promise.all(promises);
  }

  /**
   * Clear a specific object store
   */
  private clearStore(transaction: IDBTransaction, storeName: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to clear ${storeName}`));
      };
    });
  }

  /**
   * Close the database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initPromise = null;
    }
  }
}

// Export singleton instance
export const offlineCacheService = new OfflineCacheService();
