import type { ClipsResponse } from "./twitchClips.ts";

// 全ユーザーで共有するインメモリキャッシュ。キーはbroadcaster_idのみ
// （first/started_atの違いは区別しない。afterを伴うページネーションはキャッシュ対象外）
const cache = new Map<string, { data: ClipsResponse; expiresAt: number }>();

const TTL_MS = 30 * 60 * 1000;

export function getCachedClips(broadcasterId: string): ClipsResponse | undefined {
  const entry = cache.get(broadcasterId);
  if (!entry) {
    return undefined;
  }

  if (Date.now() >= entry.expiresAt) {
    cache.delete(broadcasterId);
    return undefined;
  }

  return entry.data;
}

export function setCachedClips(broadcasterId: string, data: ClipsResponse): void {
  cache.set(broadcasterId, { data, expiresAt: Date.now() + TTL_MS });
}
