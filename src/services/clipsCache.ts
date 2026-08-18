import type { ClipsResponse } from "./twitchClips.ts";

// 全ユーザーで共有するインメモリキャッシュ
// キーは broadcaster_id + started_at（期間指定なしは "all"）。
// firstは区別しない（iOSアプリは常にfirst=100固定のため）。afterを伴うページネーションはキャッシュ対象外
const cache = new Map<string, { data: ClipsResponse; expiresAt: number }>();

const TTL_MS = 30 * 60 * 1000;

// started_atを丸める粒度。TTLと同じ30分にすることで、
// キャッシュの生存期間と「いつを起点に取得したか」の基準がズレないようにする
const GRANULARITY_MS = 30 * 60 * 1000;

/**
 * started_atを30分単位に切り捨てる。
 *
 * iOSアプリは「現在時刻の7日前」を秒精度で送ってくる（例: 2026-08-11T09:23:45Z）ため、
 * 生の値をキャッシュキーに使うとリクエストごとに別キーとなり、キャッシュが一切効かない。
 * 丸めた値はTwitchへ送るstarted_atにもそのまま使い、キャッシュの中身と取得条件を一致させる。
 *
 * 副作用として取得範囲が最大30分広がる（7日前→7日半前）が、
 * アプリ側は取得後に新着順へ並べ替えて表示するため実害はない。
 */
export function floorStartedAt(startedAt: string): string {
  const ms = Date.parse(startedAt);
  if (Number.isNaN(ms)) {
    // パースできない値はそのまま通す（Twitch側で400となり、ルータが502に変換する）
    return startedAt;
  }

  const floored = Math.floor(ms / GRANULARITY_MS) * GRANULARITY_MS;
  // toISOString()はミリ秒付き（...:00.000Z）を返すので、秒精度のRFC3339へ整える
  return new Date(floored).toISOString().replace(/\.\d{3}Z$/, "Z");
}

// broadcaster_idは数値文字列なので、"|"区切りでキーが衝突することはない
function cacheKey(broadcasterId: string, startedAt: string | undefined): string {
  return `${broadcasterId}|${startedAt ?? "all"}`;
}

export function getCachedClips(
  broadcasterId: string,
  startedAt: string | undefined,
): ClipsResponse | undefined {
  const key = cacheKey(broadcasterId, startedAt);
  const entry = cache.get(key);
  if (!entry) {
    return undefined;
  }

  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }

  return entry.data;
}

export function setCachedClips(
  broadcasterId: string,
  startedAt: string | undefined,
  data: ClipsResponse,
): void {
  cache.set(cacheKey(broadcasterId, startedAt), { data, expiresAt: Date.now() + TTL_MS });
}
