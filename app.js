require("dotenv").config();
const path = require("path");
const express = require("express");
const cookieSession = require("cookie-session");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error("環境変数 SESSION_SECRET が設定されていません。");
  process.exit(1);
}

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// Render などのプロキシの内側で動いていても https を正しく判定する
app.set("trust proxy", 1);
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: false }));

// ログイン状態は署名付きCookieに保存（サーバー再起動でも維持される）
app.use(
  cookieSession({
    name: "session",
    keys: [SESSION_SECRET],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: "lax",
  })
);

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

// ログイン中のユーザーを全画面で使えるようにする
app.use(async (req, res, next) => {
  res.locals.user = null;
  try {
    if (req.session.userId) {
      const user = await prisma.user.findUnique({
        where: { id: req.session.userId },
      });
      if (user) {
        res.locals.user = { id: user.id, username: user.username };
      } else {
        req.session = null;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});

function requireAuth(req, res, next) {
  if (!res.locals.user) return res.redirect("/login");
  next();
}

// ユーザーが存在しない場合も同じ時間がかかるようにするためのダミー
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);

// ---------- 認証 ----------
app.get("/register", (req, res) => {
  if (res.locals.user) return res.redirect("/");
  res.render("auth", { mode: "register", error: null, username: "" });
});

app.post("/register", async (req, res, next) => {
  try {
    const username = (req.body.username || "").trim();
    const password = req.body.password || "";
    const fail = (error) =>
      res.status(400).render("auth", { mode: "register", error, username });

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      return fail("ユーザー名は半角英数字とアンダースコアで3〜20文字にしてください。");
    }
    if (password.length < 8 || password.length > 72) {
      return fail("パスワードは8〜72文字にしてください。");
    }
    if (await prisma.user.findUnique({ where: { username } })) {
      return fail("そのユーザー名は既に使われています。");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    try {
      const user = await prisma.user.create({ data: { username, passwordHash } });
      req.session.userId = user.id;
      res.redirect("/");
    } catch (e) {
      if (e.code === "P2002") return fail("そのユーザー名は既に使われています。");
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

app.get("/login", (req, res) => {
  if (res.locals.user) return res.redirect("/");
  res.render("auth", { mode: "login", error: null, username: "" });
});

app.post("/login", async (req, res, next) => {
  try {
    const username = (req.body.username || "").trim();
    const password = req.body.password || "";
    const user = await prisma.user.findUnique({ where: { username } });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      return res.status(401).render("auth", {
        mode: "login",
        error: "ユーザー名またはパスワードが違います。",
        username,
      });
    }
    req.session.userId = user.id;
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

app.post("/logout", (req, res) => {
  req.session = null;
  res.redirect("/login");
});

// ---------- 記録（ログイン必須・自分の記録のみ） ----------
app.get("/", requireAuth, async (req, res, next) => {
  try {
    const logs = await prisma.log.findMany({
      where: { userId: res.locals.user.id },
      orderBy: { createdAt: "desc" },
    });
    res.render("index", { logs, error: req.query.error });
  } catch (err) {
    next(err);
  }
});

app.post("/logs", requireAuth, async (req, res, next) => {
  try {
    const title = (req.body.title || "").trim();
    const content = (req.body.content || "").trim();
    if (!title || !content) {
      return res.redirect("/?error=1");
    }
    await prisma.log.create({
      data: { title, content, userId: res.locals.user.id },
    });
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

app.post("/logs/:id/delete", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (Number.isInteger(id)) {
      // userId も条件に含めて、他人の記録は削除できないようにする
      await prisma.log.deleteMany({ where: { id, userId: res.locals.user.id } });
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
