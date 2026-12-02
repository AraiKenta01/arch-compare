# ポートと接続先の割り当て

5実装を同時に起動するので、ポートを固定する。変更しない。

| 実装 | URL | 備考 |
|---|---|---|
| DB(PostgreSQL) | `localhost:5432` | `postgres://conduit:conduit@localhost:5432/conduit` |
| ① spring | http://localhost:8080 | 画面は `/`、REST API は `/api/...` |
| ② vite-react | http://localhost:5173 | 本番ビルドの確認は `vite preview --port 5173` |
| ③ next | http://localhost:3000 | |
| ④ astro | http://localhost:4321 | |
| ⑤ blazor | http://localhost:5000 | HTTPのみ(HTTPSリダイレクトは無効にする) |

## 実装間の接続

- ② vite-react は ① の API を `http://localhost:8080/api` で呼ぶ。開発時は Vite の proxy(`/api` → `http://localhost:8080`)を使い、CORS設定に頼らない。
- ① spring は、②の本番ビルド確認用に `http://localhost:5173` からのCORSを許可する。
- DB は全実装で共有する(各アプリの接続先の既定値は上の表のとおり)。

## 並列作業中の確認方法

- 共有DB(5432)には書き込まない。`docker compose down -v` もしない(他の作業役が使っている)。
- 書き込みを伴う確認や初期状態へのリセットは、自分専用の使い捨てPostgresコンテナに `spec/schema.sql` と `spec/seed.sql` を入れて行い、接続先は環境変数で一時的に差し替える。コンテナ名は `<name>-verify-db`、ポートは spring 55432 / vite-react 55433 / next 55434 / astro 55435 / blazor 55436。
- 他の作業役のプロセスやコンテナを止めない。8080 は spring の作業役が使う。
- vite-react が開発中に ① の API を必要とする場合は、ブランチ `AraiKenta01/spring`(`f6bbf67` 以降)を `apps/` の外の一時ディレクトリに展開し、ポート 18080、自分の検証用DBで起動してよい(起動するだけで、コードは参照・流用しない)。proxy 先の差し替えは一時的なもので、既定値は 8080 のままにする。
