// .envファイルをprocess.envへ読み込む
// Railway等の本番環境では.envファイルが存在せず、ダッシュボード側で
// 環境変数が直接設定される想定のため、ファイルが無い場合はエラーにせず読み飛ばす
try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
    throw error;
  }
}

// 必須の環境変数を取得する。未設定なら起動時に落として気付けるようにする
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`環境変数 ${key} が設定されていません`);
  }
  return value;
}

// アプリ全体で使う設定値をここに集約する
export const config = {
  twitchClientId: requireEnv("TWITCH_CLIENT_ID"),
  twitchClientSecret: requireEnv("TWITCH_CLIENT_SECRET"),
  port: Number(process.env.PORT ?? 8080),
};
