require("dotenv").config();
const path = require("path");
const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false }));

// 日時を「2026/11/26 13:41」の形式（日本時間）で表示するための関数
app.locals.formatDate = (date) =>
  new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

// 記録の一覧（新しい順）
app.get("/", async (req, res, next) => {
  try {
    const logs = await prisma.log.findMany({ orderBy: { createdAt: "desc" } });
    res.render("index", { logs, error: req.query.error });
  } catch (err) {
    next(err);
  }
});

// 記録の登録
app.post("/logs", async (req, res, next) => {
  try {
    const title = (req.body.title || "").trim();
    const content = (req.body.content || "").trim();
    if (!title || !content) {
      return res.redirect("/?error=1");
    }
    await prisma.log.create({ data: { title, content } });
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

// 記録の削除
app.post("/logs/:id/delete", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isInteger(id)) {
      await prisma.log.deleteMany({ where: { id } });
    }
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("サーバーエラーが発生しました。");
});

app.listen(PORT, () => {
  console.log(`Daily Log is running on port ${PORT}`);
});
