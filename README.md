# Daily Log（デイリーログ）

日々の出来事や作業内容を記録し、あとから一覧で確認できる記録管理アプリです。

使用技術：Node.js (Express) / Pug / Bootstrap / PostgreSQL / Prisma / Render / GitHub

## ローカルでの起動
1. `.env.example` を `.env` にコピーし、`DATABASE_URL` を自分のPostgreSQLに合わせる
2. `npm install`
3. `npx prisma db push`
4. `npm start` → http://localhost:3000

## Render での公開
1. Render で PostgreSQL を作成し、Internal Database URL をコピー
2. Web Service を作成（GitHubのリポジトリを接続）
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Environment: `DATABASE_URL` に上記のURLを設定
