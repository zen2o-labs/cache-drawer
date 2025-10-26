import type { CacheConfig, CachedPayload, CacheState } from "./types";

export class CacheManager<TData> {
  private config: CacheConfig<TData>;
  private state: CacheState = "idle";
  private cache: TData | null = null;
  private loadPromise: Promise<TData> | null = null;

  constructor(config: CacheConfig<TData>) {
    this.config = config;
  }

  // Main API: Get data with automatic loading
  async get(): Promise<TData> {
    if (this.state === "ready" && this.cache) {
      return this.cache;
    }

    if (this.state === "loading" && this.loadPromise) {
      return this.loadPromise;
    }

    return this.load();
  }

  // Load from storage or generate fresh
  private async load(): Promise<TData> {
    this.state = "loading";
    this.loadPromise = this._performLoad();

    try {
      const data = await this.loadPromise;
      this.cache = data;
      this.state = "ready";
      return data;
    } catch (error) {
      this.state = "error";
      throw error;
    } finally {
      this.loadPromise = null;
    }
  }

  private async _performLoad(): Promise<TData> {
    const key = this.config.keyGenerator();
    const cached = await this.config.storageAdapter.load(key);

    // Check if cache is valid
    if (cached && this.isCacheValid(cached)) {
      return cached.data;
    }

    // Cache miss or invalid - must be provided by subclass/callback
    throw new Error("Cache miss - generator needed");
  }

  private isCacheValid(payload: CachedPayload<TData>): boolean {
    if (!this.config.ttl) return true;

    const age = Date.now() - payload.timestamp;
    return age < this.config.ttl;
  }

  // Update cache with new data
  async set(data: TData, version: string): Promise<void> {
    const key = this.config.keyGenerator();
    const payload: CachedPayload<TData> = {
      timestamp: Date.now(),
      version,
      data,
    };

    await this.config.storageAdapter.save(key, payload);
    this.cache = data;
    this.state = "ready";
  }

  getState(): CacheState {
    return this.state;
  }

  isReady(): boolean {
    return this.state === "ready";
  }

  invalidate(): void {
    this.cache = null;
    this.state = "idle";
  }
}
