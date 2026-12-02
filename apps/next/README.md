# ③ next

Next.js(App Router)+ Server Components / Server Actions + Drizzle による実装です。仕様は [`spec/`](../../spec/README.md) を見てください。

## 前提ツールとバージョン

| ツール / ライブラリ | バージョン |
|---|---|
| Node.js | 22.23.2(npm 12.2.3) |
| Docker | 29.10.1(PostgreSQL 17) |
| Next.js | 16.4.6(Turbopack、Cache Components、Partial Prefetching) |
| React / React DOM | 19.3.1 |
| TypeScript | 7.0.2 |
| Drizzle ORM / pg | 0.45.4 / 8.23.1 |
| jose(セッションCookieの署名) | 6.2.19 |
| react-markdown / remark-gfm | 10.1.0 / 4.0.1 |
| server-only | 0.0.1 |
| @types/node / @types/react / @types/react-dom / @types/pg | 22.20.7 / 19.3.3 / 19.3.0 / 8.23.1 |

## 起動

```sh
# リポジトリ直下
docker compose up -d db

# apps/next
npm ci
npm run dev      # http://localhost:3000
```

## ビルド

```sh
npm run build
npm start        # http://localhost:3000
npm run typecheck
```

`npm run dev` と `npm run build` の前に、`spec/assets/conduit.css` を無編集のまま `public/` へ複製します(複製先はコミットしません)。

## 環境変数(どちらも省略可)

| 名前 | 既定値 |
|---|---|
| `DATABASE_URL` | `postgres://conduit:conduit@localhost:5432/conduit` |
| `SESSION_SECRET` | 起動のたびにランダムに生成(サーバーを再起動するとログアウトします) |

セッションCookieは、ローカルのHTTPで動かす前提のため `Secure` を付けていません。

## 構成

| 場所 | 内容 |
|---|---|
| `src/app/` | ページ。静的な外枠を事前レンダリングし、DBやCookieを読む部分は `<Suspense>` で後から流す |
| `src/actions/` | Server Actions(ログイン、記事の保存と削除、お気に入り) |
| `src/components/` | 画面の部品。`"use client"` の付くものだけがブラウザで動く |
| `src/lib/` | DB(Drizzle)、クエリ、セッション、入力チェック |
| `src/proxy.ts` | 存在しない slug にステータス404を返すための事前確認 |

お気に入りボタンは Client Component から Server Action を呼びます。`useOptimistic` で先に表示を切り替え、アクション内の `refresh()` でサーバー側の再描画結果を同じ応答で受け取ります。
