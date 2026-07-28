import { Router } from "express";

// /clips関連のルーティングをまとめるRouter
// index.tsのapp本体から独立させることで、URL対応表と処理内容をこのファイルに集約する
const router = Router();

// Step1: 疎通確認のみ。Twitch APIへの中継はStep2以降で実装する
router.get("/clips", (_req, res) => {
  res.send("OK");
});

export default router;
