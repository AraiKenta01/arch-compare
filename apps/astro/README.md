# ④ astro(アイランド)

Astro の SSR モード(`output: 'server'`)+ Drizzle。ブラウザで動く JavaScript は、お気に入りボタンの React の島と、ナビの Sign out をフォーム送信する数行のスクリプトだけです。

## 前提ツールとバージョン

| ツール / パッケージ | バージョン |
|---|---|
| Node.js | 26.14.0(`.nvmrc`)。Astro 7.4.14 は 22.23.4 以上が必要 |
| npm | 11.21.3(Node.js 同梱) |
| astro | 7.4.14 |
| @astrojs/node | 11.1.15 |
| @astrojs/react | 7.1.9 |
| react / react-dom | 19.3.1 |
| nanostores / @nanostores/react | 1.5.5 / 2.0.1 |
| drizzle-orm | 0.45.4 |
| pg | 8.23.1 |
| marked | 18.4.0 |
| sanitize-html | 2.18.2 |
| typescript / @astrojs/check | 6.0.3 / 0.9.12(@astrojs/check が TypeScript 7 に未対応) |
| PostgreSQL | 17(リポジトリ直下の `compose.yaml`) |

## 起動

```sh
docker compose up -d db   # リポジトリ直下で
cd apps/astro
npm ci
npm run dev               # http://localhost:4321
```

## ビルドと本番起動

```sh
npm run check             # 型チェック
npm run build
npm start                 # node ./dist/server/entry.mjs(localhost:4321)
```

接続先は既定で `postgres://conduit:conduit@localhost:5432/conduit` です。環境変数 `DATABASE_URL` で差し替えられます。

## 構成

| 場所 | 内容 |
|---|---|
| `src/pages/` | 画面。すべてリクエストごとにサーバーで描画する |
| `src/actions/index.ts` | Astro Actions。ログイン、ログアウト、投稿、削除はフォーム送信(ログアウト以外は JS 不要)、お気に入りは島から呼ぶ |
| `src/components/FavoriteButton.tsx` | 唯一の React の島(`client:load`)。記事詳細の2つのボタンは nanostores で状態を共有する |
| `src/lib/`、`src/db/` | Drizzle のクエリとスキーマ定義(`spec/schema.sql` の写し。マイグレーションは使わない) |

ログイン状態は Astro のセッション(Cookie + サーバー側のファイル保存。Node アダプターの既定)で持ちます。本番ビルドのセッション Cookie には `Secure` が付くので、HTTP でログインできるのは `localhost` で開いた場合です。

`public/conduit.css` は `spec/assets/conduit.css` の無編集のコピーです。
