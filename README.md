# ClipsForTwitchAPI

Node.js/TypeScript（Express）によるTwitch Clips APIのキャッシュプロキシサーバー（BFF）。

iOSアプリ [ClipsForTwitch](https://github.com/sohei-fujita/ClipsForTwitch) とTwitch Helix APIの間に立ち、全ユーザーでキャッシュを共有することでレート制限を根本的に回避する。

---

## 背景・目的

現行のiOSアプリは端末ローカルの`NSCache`でキャッシュしているため、ユーザーが増えるほどTwitchの800 req/min（Client ID単位）のバケットを消費していく。本サーバーを挟むことで以下を解決する。

| 観点 | 現状（クライアントキャッシュ） | 本サーバー（共有キャッシュ） |
|---|---|---|
| キャッシュの共有範囲 | 端末ごとに孤立 | 全ユーザーで1枚を共有 |
| 同じ配信者を100人が見る | Twitchへ最大100リクエスト | Twitchへ30分に1回だけ |
| Client Secret | アプリバイナリに同梱 | サーバーに隔離（アプリから削除） |

---

## アーキテクチャ

```
iOSアプリ
  │  GET /clips?broadcaster_id=123&first=100
  ▼
Node.jsサーバー（BFF / キャッシュプロキシ）  ← 本リポジトリ
  │   ├─ 共有キャッシュを確認（キー: broadcaster_id + started_at, TTL 30分）
  │   │     ├ HIT  → キャッシュ内容を即返す
  │   │     └ MISS → Twitch Helix APIを叩く
  │   └─ クライアントへ返す
  ▼
Twitch Helix API
```

---

## API仕様

### `GET /clips`

| パラメータ | 必須 | 説明 |
|---|---|---|
| `broadcaster_id` | ○ | 配信者ID（キャッシュキーにもなる） |
| `first` | | 取得件数（既定20） |
| `started_at` | | この日時以降に絞る（RFC3339） |
| `after` | | ページネーションカーソル（キャッシュ対象外） |

レスポンスはTwitch Helix APIの`ClipsResponse`と互換形式（`data` + `pagination`）で返す。iOSアプリ側のデコード処理を変更せず、向き先URLの差し替えだけで接続できる設計。

---

## セットアップ

```bash
# 依存パッケージ取得
npm install

# 環境変数の設定（.env.exampleをコピーして編集）
cp .env.example .env
```

`.env` に以下を設定：

```
TWITCH_CLIENT_ID=your_client_id
TWITCH_CLIENT_SECRET=your_client_secret
PORT=8080
```

---

## 実行

```bash
npm run dev      # 開発時（ホットリロード）
npm run build    # TypeScriptビルド
npm start        # ビルド済みJSを実行
```

---

## テスト

```bash
npm test                                    # 全テスト
npm test -- --test-name-pattern="Xxx"       # 特定テスト
```

---

## v1 スコープ

**やること**
- `/clips` 1エンドポイントのキャッシュプロキシ化
- 全ユーザー共有のインメモリキャッシュ（TTL 30分）
- App Access TokenをサーバーでTwitch代理取得
- Macローカル起動 + シミュレータ/実機からlocalhost接続で動作確認

**やらないこと（v1では対象外・v2で対応予定）**
- 他エンドポイント（`/search/channels`、`/users`）の移設
- 本番デプロイ（Railway予定。詳細は [docs/requirements.md](docs/requirements.md) のv2参照）
- 永続キャッシュ（Redis）
- アプリ→サーバー間の認証

---

## 実装ステップ

1. **Step1** — Expressで最小サーバー起動、固定文字列を返す（疎通確認）
2. **Step2** — 素通しプロキシ：App Tokenを取得してTwitchを叩き結果をそのまま返す
3. **Step3** — TTL 30分の共有インメモリキャッシュを追加（本命）
4. **Step4** — iOSアプリの向き先を切り替えて動作確認
5. **Step5**（任意）— iOSからClient Secret削除、ATS例外整理
