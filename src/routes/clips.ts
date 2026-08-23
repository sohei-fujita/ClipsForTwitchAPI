import { Router } from "express";
import { fetchClips } from "../services/twitchClips.ts";
import { getCachedClips, setCachedClips, floorStartedAt } from "../services/clipsCache.ts";

// /clips関連のルーティングをまとめるRouter
// index.tsのapp本体から独立させることで、URL対応表と処理内容をこのファイルに集約する
const router = Router();

// Step3: broadcaster_id + started_atをキーにした共有キャッシュ（TTL 30分）。
// afterを伴うページネーションリクエストはキャッシュ対象外で常に素通しする
router.get("/clips", async (req, res) => {
  const { broadcaster_id, first, started_at, after } = req.query;

  if (typeof broadcaster_id !== "string") {
    res.status(400).json({ error: "broadcaster_idは必須です" });
    return;
  }

  const afterParam = typeof after === "string" ? after : undefined;

  // started_atは30分単位に丸めた値をキャッシュキー・Twitchへのリクエスト双方で使う
  // （丸めない場合、秒までズレる値が毎回届いてキャッシュが効かなくなる）
  const startedAtParam = typeof started_at === "string" ? floorStartedAt(started_at) : undefined;

  const logSuffix = `broadcaster_id=${broadcaster_id} started_at=${startedAtParam ?? "-"}`;

  if (afterParam === undefined) {
    const cached = getCachedClips(broadcaster_id, startedAtParam);
    if (cached) {
      console.log(`[clips] HIT  ${logSuffix}`);
      res.json(cached);
      return;
    }
  }

  // ここに来た時点でTwitchへ問い合わせる。afterあり（ページネーション）は常にこちらを通る
  console.log(`[clips] MISS ${logSuffix}${afterParam === undefined ? "" : " (paginated)"}`);

  try {
    const clips = await fetchClips({
      broadcaster_id,
      first: typeof first === "string" ? first : undefined,
      started_at: startedAtParam,
      after: afterParam,
    });

    if (afterParam === undefined) {
      setCachedClips(broadcaster_id, startedAtParam, clips);
    }

    res.json(clips);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Twitch Clips APIの取得に失敗しました" });
  }
});

export default router;
