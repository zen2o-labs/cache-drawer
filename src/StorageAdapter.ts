import { CachedPayload, StorageAdapter } from "./types";
import vscode from 'vscode';

export class VSCodeWorkspaceStorage<TData> implements StorageAdapter<TData> {
  constructor(
    private context: vscode.ExtensionContext,
    private serialize: (data: TData) => any,
    private deserialize: (raw: any) => TData
  ) {}

  async load(key: string): Promise<CachedPayload<TData> | null> {
    try {
      const raw = this.context.workspaceState.get<any>(key);
      if (!raw) return null;

      return {
        timestamp: raw.timestamp,
        version: raw.version,
        data: this.deserialize(raw.data)
      };
    } catch (error) {
      console.error('Failed to load from workspace storage:', error);
      return null;
    }
  }

  async save(key: string, payload: CachedPayload<TData>): Promise<void> {
    const raw = {
      timestamp: payload.timestamp,
      version: payload.version,
      data: this.serialize(payload.data)
    };

    await this.context.workspaceState.update(key, raw);
  }
}
