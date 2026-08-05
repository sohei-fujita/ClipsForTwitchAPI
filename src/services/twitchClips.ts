import { config } from "../config.ts";
import { getAppAccessToken } from "./twitchAuth.ts";

// iOSアプリ側のデコード処理と互換にするため、Twitch側のフィールド名（snake_case）をそのまま使う
type Clip = {
  id: string;
  url: string;
  embed_url: string;
  broadcaster_id: string;
  broadcaster_name: string;
  creator_id: string;
  creator_name: string;
  video_id: string;
  game_id: string;
  language: string;
  title: string;
  view_count: number;
  created_at: string;
  thumbnail_url: string;
  duration: number;
};

export type ClipsResponse = {
  data: Clip[];
  pagination: { cursor?: string };
};

// /clipsのクエリパラメータをそのままTwitch Helix APIへ横流しする（素通しプロキシ）
type FetchClipsParams = {
  broadcaster_id: string;
  first?: string;
  started_at?: string;
  after?: string;
};

export async function fetchClips(params: FetchClipsParams): Promise<ClipsResponse> {
  const token = await getAppAccessToken();

  const url = new URL("https://api.twitch.tv/helix/clips");
  url.searchParams.set("broadcaster_id", params.broadcaster_id);
  if (params.first !== undefined) {
    url.searchParams.set("first", params.first);
  }
  if (params.started_at !== undefined) {
    url.searchParams.set("started_at", params.started_at);
  }
  if (params.after !== undefined) {
    url.searchParams.set("after", params.after);
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Client-Id": config.twitchClientId,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Twitch Clips APIの呼び出しに失敗しました: ${response.status} ${body}`);
  }

  return (await response.json()) as ClipsResponse;
}
