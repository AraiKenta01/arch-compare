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
- DB は全実装で共有する。書き込みを伴う手動確認のあとは `docker compose down -v && docker compose up -d db` で初期状態に戻してよい。
