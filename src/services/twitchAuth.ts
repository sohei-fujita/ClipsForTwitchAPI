import { config } from "../config.ts";

type TwitchAppTokenResponse = {
  access_token: string;
  expires_in: number;
  token_type: string;
};

// プロセス内でトークンをキャッシュする（サーバーが起動している間はメモリに保持される）
let cachedToken: string | null = null;
let cachedTokenExpiresAt: number | null = null;

// 有効期限ギリギリでの失効を避けるためのバッファ（秒）
const EXPIRY_BUFFER_SECONDS = 60;

async function fetchAppAccessToken(): Promise<TwitchAppTokenResponse> {
  const url = new URL("https://id.twitch.tv/oauth2/token");
  url.searchParams.set("client_id", config.twitchClientId);
  url.searchParams.set("client_secret", config.twitchClientSecret);
  url.searchParams.set("grant_type", "client_credentials");

  const response = await fetch(url, { method: "POST" });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Twitchトークン取得に失敗しました: ${response.status} ${body}`);
  }

  return (await response.json()) as TwitchAppTokenResponse;
}

// 有効なApp Access Tokenを返す。キャッシュが有効期限内ならそれを返し、
// 期限切れ・未取得の場合のみTwitchへ取得しに行く
export async function getAppAccessToken(): Promise<string> {
  const now = Date.now();

  if (cachedToken && cachedTokenExpiresAt !== null && now < cachedTokenExpiresAt) {
    return cachedToken;
  }

  const tokenResponse = await fetchAppAccessToken();

  cachedToken = tokenResponse.access_token;
  cachedTokenExpiresAt = now + (tokenResponse.expires_in - EXPIRY_BUFFER_SECONDS) * 1000;

  return cachedToken;
}
