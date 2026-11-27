# Daily Log（デイリーログ）

日々の出来事や作業内容を記録し、あとから一覧で確認できる記録管理アプリです。

使用技術：Node.js (Express) / Pug / Bootstrap / PostgreSQL / Prisma / Docker / Render / GitHub

## ローカルでの起動（Docker）
```
docker compose up --build
```
http://localhost:3000 を開く。止めるときは `Ctrl+C`、データも消すときは `docker compose down -v`。

## Render での公開
1. Render で PostgreSQL を作成し、Internal Database URL をコピー
2. Web Service を作成（GitHubのリポジトリを接続）
   - Language（Runtime）：`Docker`（Dockerfile が自動で使われる）
   - Environment：`DATABASE_URL` に上記のURLを設定
   - Environment：`SESSION_SECRET` に長いランダムな文字列を設定（例：`openssl rand -hex 32` の出力）
