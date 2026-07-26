import express from "express";

const app = express();
const port = process.env.PORT ?? 8080;

// Step1: 疎通確認のみ。Twitch APIへの中継はStep2以降で実装する
app.get("/clips", (_req, res) => {
  res.send("OK");
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
