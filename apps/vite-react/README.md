# apps/vite-react

RealWorld/Conduit 縮小版の SPA 実装。DB は触らず、`apps/spring` の REST API を呼ぶ。

## 前提ツール

| ツール | バージョン |
|---|---|
| Node.js | 22.22.0 以上(確認は 22.23.2) |
| npm | 12.2.3 で確認 |
| `apps/spring` | http://localhost:8080 で起動しておく(起動方法は `apps/spring/README.md`) |

| ライブラリ | バージョン |
|---|---|
| React / React DOM | 19.3.1 |
| React Router(Data モード) | 8.5.3 |
| TanStack Query | 5.108.4 |
| react-markdown | 10.1.0 |
| Vite / @vitejs/plugin-react | 8.4.1 / 6.3.1 |
| TypeScript | 7.0.2 |
| oxlint | 1.96.0 |

## 起動

リポジトリ直下で DB を起動し(`docker compose up -d db`)、① spring を起動してから:

```sh
cd apps/vite-react
npm ci
npm run dev        # http://localhost:5173
```

開発サーバーは `/api` を `http://localhost:8080` に proxy する。

## ビルド

```sh
npm run build      # 型チェック(tsc -b)と本番ビルド
npm run preview    # http://localhost:5173 で本番ビルドを確認
npm run lint
```

本番ビルドは `http://localhost:8080/api` を直接呼ぶ(① 側が `http://localhost:5173` からの CORS を許可する)。

## 接続先の一時的な差し替え

| 環境変数 | 対象 | 既定値 |
|---|---|---|
| `API_PROXY_TARGET` | 開発サーバーの proxy 先 | `http://localhost:8080` |
| `VITE_API_URL` | ブラウザが呼ぶ API の URL(ビルド時に埋め込む) | 開発は `/api`、本番ビルドは `http://localhost:8080/api` |

## 構成

| パス | 内容 |
|---|---|
| `src/router.tsx` | ルート定義。`/editor` は middleware でログインを確認 |
| `src/api.ts` | REST API クライアント |
| `src/auth.ts` | JWT を `localStorage` に保持 |
| `src/queries.ts` | TanStack Query のクエリ定義 |
| `src/pages/`、`src/components/` | 画面と部品 |

CSS は `spec/assets/conduit.css` を Vite の `publicDir` 経由でそのまま配信する(コピーも加工もしない)。

SPA なので、存在しない slug の画面は「404 Not Found」を表示するが、HTML ドキュメント自体の HTTP ステータスは 200 になる(404 を返すのは API)。
