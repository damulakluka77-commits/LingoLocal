import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Suppress expected console errors in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  console.error = (...args: any[]) => {
    // Suppress React act() warnings - these are expected in async tests
    if (typeof args[0] === 'string' && args[0].includes('act(')) {
      return;
    }
    // Suppress expected error logs from error handling tests
    if (typeof args[0] === 'string' && (
      args[0].includes('Error clearing') ||
      args[0].includes('Failed to') ||
      args[0].includes('Error during logout')
    )) {
      return;
    }
    originalConsoleError(...args);
  };

  console.warn = (...args: any[]) => {
    // Suppress API base URL warnings in tests
    if (typeof args[0] === 'string' && args[0].includes('API base URL')) {
      return;
    }
    originalConsoleWarn(...args);
  };
});

afterAll(() => {
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn((key: string) => null),
  setItem: vi.fn((key: string, value: string) => {}),
  removeItem: vi.fn((key: string) => {}),
  clear: vi.fn(() => {}),
  length: 0,
  key: vi.fn((index: number) => null),
};

global.localStorage = localStorageMock as any;

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock IndexedDB for tests with a more complete implementation
class IDBRequestMock {
  result: any = null;
  error: any = null;
  onsuccess: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
}

class IDBIndexMock {
  private store: IDBObjectStoreMock;
  private indexName: string;

  constructor(store: IDBObjectStoreMock, indexName: string) {
    this.store = store;
    this.indexName = indexName;
  }

  openCursor(range?: any, direction?: string) {
    const request = new IDBRequestMock();
    setTimeout(() => {
      const data = Array.from(this.store['data'].values());
      
      // Sort by the index field (e.g., 'lastAccessed' or 'timestamp')
      const sortedData = data.sort((a, b) => {
        const aVal = a[this.indexName] || 0;
        const bVal = b[this.indexName] || 0;
        return direction === 'prev' ? bVal - aVal : aVal - bVal;
      });

      let currentIndex = 0;
      const cursor = sortedData.length > 0 ? {
        value: sortedData[currentIndex],
        key: sortedData[currentIndex].id,
        continue: () => {
          currentIndex++;
          if (currentIndex < sortedData.length) {
            cursor.value = sortedData[currentIndex];
            cursor.key = sortedData[currentIndex].id;
            if (request.onsuccess) {
              request.onsuccess({ target: { result: cursor } });
            }
          } else {
            if (request.onsuccess) {
              request.onsuccess({ target: { result: null } });
            }
          }
        },
        delete: () => {
          const deleteRequest = new IDBRequestMock();
          setTimeout(() => {
            this.store['data'].delete(cursor.key);
            if (deleteRequest.onsuccess) {
              deleteRequest.onsuccess({ target: deleteRequest });
            }
          }, 0);
          return deleteRequest;
        },
      } : null;

      request.result = cursor;
      if (request.onsuccess) {
        request.onsuccess({ target: { result: cursor } });
      }
    }, 0);
    return request;
  }
}

class IDBObjectStoreMock {
  private data: Map<string, any> = new Map();
  private indexes: Map<string, IDBIndexMock> = new Map();

  get(key: string) {
    const request = new IDBRequestMock();
    setTimeout(() => {
      request.result = this.data.get(key);
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  put(value: any, key?: string) {
    const request = new IDBRequestMock();
    setTimeout(() => {
      const storeKey = key || value.id || Math.random().toString();
      this.data.set(storeKey, value);
      request.result = storeKey;
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  delete(key: string) {
    const request = new IDBRequestMock();
    setTimeout(() => {
      this.data.delete(key);
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  getAll() {
    const request = new IDBRequestMock();
    setTimeout(() => {
      request.result = Array.from(this.data.values());
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  clear() {
    const request = new IDBRequestMock();
    setTimeout(() => {
      this.data.clear();
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  count() {
    const request = new IDBRequestMock();
    setTimeout(() => {
      request.result = this.data.size;
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  }

  index(name: string) {
    if (!this.indexes.has(name)) {
      this.indexes.set(name, new IDBIndexMock(this, name));
    }
    return this.indexes.get(name)!;
  }

  createIndex(name: string, keyPath: string | string[], options?: any) {
    const index = new IDBIndexMock(this, name);
    this.indexes.set(name, index);
    return index;
  }
}

class IDBTransactionMock {
  private stores: Map<string, IDBObjectStoreMock> = new Map();

  objectStore(name: string) {
    if (!this.stores.has(name)) {
      this.stores.set(name, new IDBObjectStoreMock());
    }
    return this.stores.get(name)!;
  }
}

class IDBDatabaseMock {
  name: string;
  version: number;
  private _objectStoreNames: string[] = [];
  private stores: Map<string, IDBObjectStoreMock> = new Map();

  constructor(name: string, version: number) {
    this.name = name;
    this.version = version;
  }

  get objectStoreNames() {
    return {
      contains: (name: string) => this._objectStoreNames.includes(name),
      length: this._objectStoreNames.length,
      item: (index: number) => this._objectStoreNames[index],
    };
  }

  transaction(storeNames: string | string[], mode?: string) {
    const transaction = new IDBTransactionMock();
    // Share the same store instances across transactions
    const names = Array.isArray(storeNames) ? storeNames : [storeNames];
    names.forEach(name => {
      if (!this.stores.has(name)) {
        this.stores.set(name, new IDBObjectStoreMock());
      }
      transaction['stores'].set(name, this.stores.get(name)!);
    });
    return transaction;
  }

  createObjectStore(name: string, options?: any) {
    this._objectStoreNames.push(name);
    const store = new IDBObjectStoreMock();
    this.stores.set(name, store);
    return store;
  }

  close() {}
}

class IDBOpenDBRequestMock extends IDBRequestMock {
  onupgradeneeded: ((event: any) => void) | null = null;
}

const databaseInstances = new Map<string, IDBDatabaseMock>();

const indexedDB = {
  open: (name: string, version?: number) => {
    const request = new IDBOpenDBRequestMock();
    setTimeout(() => {
      // Reuse existing database instance or create new one
      let db = databaseInstances.get(name);
      if (!db) {
        db = new IDBDatabaseMock(name, version || 1);
        databaseInstances.set(name, db);
      }
      request.result = db;
      
      // Trigger upgrade if needed
      if (request.onupgradeneeded) {
        request.onupgradeneeded({ target: request });
      }
      
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  },
  deleteDatabase: (name: string) => {
    const request = new IDBRequestMock();
    setTimeout(() => {
      databaseInstances.delete(name);
      if (request.onsuccess) {
        request.onsuccess({ target: request });
      }
    }, 0);
    return request;
  },
};

global.indexedDB = indexedDB as any;

