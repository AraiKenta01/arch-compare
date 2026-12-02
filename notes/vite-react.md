# vite-react

- 実装日: 2026-12-02
- 構成とバージョン: SPA。Node.js 22.23.2 / Vite 8.4.1 / @vitejs/plugin-react 6.3.1 / React 19.3.1 / React Router 8.5.3(Data モード)/ TanStack Query 5.108.4 / react-markdown 10.1.0 / TypeScript 7.0.2 / oxlint 1.96.0。API は ① spring(ブランチ `AraiKenta01/spring` の `f6bbf67`)で確認
- かかった時間(目安): AI の作業で約15分(仕様の確認から実装、ブラウザでの確認まで。管理役の回答待ちは除く)
- API への往復回数(本番ビルド、未ログインで直接開いた場合): 記事一覧は2回(記事、タグ)、記事詳細は1回。ログイン中は `GET /api/user` が1回増える。お気に入りは1回(応答でキャッシュを更新し、再取得しない)
- 詰まった箇所: ログアウト時、`navigate('/')` を待っても画面の切り替えより先にトークンの削除が描画され、編集画面からだと `/login` に移った(`flushSync: true` で解決)。`#root` の div で包むと、conduit.css の body 直下前提の flex 配置が崩れた(`createRoot(document.body)` で解決)

## 3行メモ

- 良かった:
- ハマった:
- AIの迷い方:

## スクリーンショット

![記事一覧](./img/vite-react-list.png)

## 計測(12/12に記入)

| 項目 | 記事一覧 | 記事詳細 |
|---|---|---|
| JS転送量(gzip) | | |
| Lighthouse Performance | | - |
| LCP / TBT | | - |
| コード量(cloc) | | |
