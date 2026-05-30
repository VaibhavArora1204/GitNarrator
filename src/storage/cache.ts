import * as vscode from 'vscode';

const PREFIX = 'gitnarrator_cache_';
const MAX_AGE_MS = 1000 * 60 * 60; // 1 hour

interface CacheEntry {
  value: string;
  timestamp: number;
}

export class CacheManager {
  static async get(context: vscode.ExtensionContext, key: string): Promise<string | null> {
    const raw = context.globalState.get<CacheEntry>(`${PREFIX}${key}`);
    if (!raw) { return null; }
    if (Date.now() - raw.timestamp > MAX_AGE_MS) {
      await context.globalState.update(`${PREFIX}${key}`, undefined);
      return null;
    }
    return raw.value;
  }

  static async set(context: vscode.ExtensionContext, key: string, value: string): Promise<void> {
    await context.globalState.update(`${PREFIX}${key}`, { value, timestamp: Date.now() });
  }

  static async clear(context: vscode.ExtensionContext): Promise<void> {
    const keys = context.globalState.keys().filter(k => k.startsWith(PREFIX));
    for (const key of keys) {
      await context.globalState.update(key, undefined);
    }
  }
}
