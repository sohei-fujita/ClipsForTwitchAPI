import { Router } from "express";
import { fetchClips } from "../services/twitchClips.ts";

// /clips関連のルーティングをまとめるRouter
// index.tsのapp本体から独立させることで、URL対応表と処理内容をこのファイルに集約する
const router = Router();

// Step2: 素通しプロキシ。broadcaster_id以外のパラメータはそのままTwitchへ横流しする
router.get("/clips", async (req, res) => {
  const { broadcaster_id, first, started_at, after } = req.query;

  if (typeof broadcaster_id !== "string") {
    res.status(400).json({ error: "broadcaster_idは必須です" });
    return;
  }

  try {
    const clips = await fetchClips({
      broadcaster_id,
      first: typeof first === "string" ? first : undefined,
      started_at: typeof started_at === "string" ? started_at : undefined,
      after: typeof after === "string" ? after : undefined,
    });
    res.json(clips);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Twitch Clips APIの取得に失敗しました" });
  }
});

export default router;
