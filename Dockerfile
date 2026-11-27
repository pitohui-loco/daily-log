FROM node:20-slim

# Prisma が必要とする OpenSSL
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
RUN npm install
RUN npx prisma generate

COPY . .

EXPOSE 3000

# 起動時にテーブルを作成（なければ）してからアプリを起動
CMD ["sh", "-c", "npx prisma db push && node app.js"]
