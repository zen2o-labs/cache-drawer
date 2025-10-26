export interface CacheConfig<TData> {
  storageAdapter: StorageAdapter<TData>;
  keyGenerator: () => string;
  ttl?: number;
  maxRetries?: number;
}

export interface StorageAdapter<TData> {
  load(key: string): Promise<CachedPayload<TData> | null>;
  save(key: string, payload: CachedPayload<TData>): Promise<void>;
}

export interface CachedPayload<TData> {
  timestamp: number;
  version: string;
  data: TData;
}

export type CacheState = 'idle' | 'loading' | 'ready' | 'error';