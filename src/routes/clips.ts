import { Router } from "express";
import { fetchClips } from "../services/twitchClips.ts";
import { getCachedClips, setCachedClips } from "../services/clipsCache.ts";

// /clips関連のルーティングをまとめるRouter
// index.tsのapp本体から独立させることで、URL対応表と処理内容をこのファイルに集約する
const router = Router();

// Step3: broadcaster_idをキーにした共有キャッシュ（TTL 30分）を追加。
// afterを伴うページネーションリクエストはキャッシュ対象外で常に素通しする
router.get("/clips", async (req, res) => {
  const { broadcaster_id, first, started_at, after } = req.query;

  if (typeof broadcaster_id !== "string") {
    res.status(400).json({ error: "broadcaster_idは必須です" });
    return;
  }

  const afterParam = typeof after === "string" ? after : undefined;

  if (afterParam === undefined) {
    const cached = getCachedClips(broadcaster_id);
    if (cached) {
      res.json(cached);
      return;
    }
  }

  try {
    const clips = await fetchClips({
      broadcaster_id,
      first: typeof first === "string" ? first : undefined,
      started_at: typeof started_at === "string" ? started_at : undefined,
      after: afterParam,
    });

    if (afterParam === undefined) {
      setCachedClips(broadcaster_id, clips);
    }

    res.json(clips);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Twitch Clips APIの取得に失敗しました" });
  }
});

export default router;
