import express from "express";
import clipsRouter from "./routes/clips.ts";
import { config } from "./config.ts";

const app = express();
const port = config.port;

// /clipsのルーティング定義をrouterごと登録する
// ルーティングの中身（URL対応表・処理）はroutes/clips.tsに集約している
app.use(clipsRouter);

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
