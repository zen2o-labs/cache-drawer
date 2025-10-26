import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CacheManager } from '../src/CacheManager';
import type { StorageAdapter, CachedPayload } from '../src/types';

// Mock storage adapter
class MockStorage<T> implements StorageAdapter<T> {
  private store = new Map<string, CachedPayload<T>>();
  
  async load(key: string): Promise<CachedPayload<T> | null> {
    return this.store.get(key) || null;
  }
  
  async save(key: string, payload: CachedPayload<T>): Promise<void> {
    this.store.set(key, payload);
  }
}

describe('CacheManager', () => {
  let cache: CacheManager<string[]>;
  let storage: MockStorage<string[]>;

  beforeEach(() => {
    storage = new MockStorage();
    cache = new CacheManager({
      storageAdapter: storage,
      keyGenerator: () => 'test-key',
      ttl: 1000
    });
  });

  it('should initialize in idle state', () => {
    expect(cache.getState()).toBe('idle');
  });

  it('should set and get data', async () => {
    const data = ['file1.ts', 'file2.ts'];
    await cache.set(data, 'v1');
    
    const result = await cache.get();
    expect(result).toEqual(data);
  });

  it('should respect TTL', async () => {
    const oldPayload: CachedPayload<string[]> = {
      timestamp: Date.now() - 2000, // 2 seconds ago
      version: 'v1',
      data: ['old.ts']
    };
    
    await storage.save('test-key', oldPayload);
    
    // Should reject because cache is expired
    await expect(cache.get()).rejects.toThrow();
  });
});
