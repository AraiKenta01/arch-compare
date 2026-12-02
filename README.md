# arch-compare

同じWebアプリ(RealWorld/Conduit の縮小版)を、5つのアーキテクチャで実装して比べる実験です。

| モデル | 構成 |
|---|---|
| MPA | Spring Boot + Thymeleaf + htmx |
| SPA | Vite + React(Spring Boot の REST API を利用) |
| SSR + ハイドレーション | Next.js(App Router) |
| アイランド | Astro |
| サーバーが画面の状態を持つ | Blazor Web App |

仕様は [`spec/README.md`](spec/README.md) を見てください。

## 起動

```sh
docker compose up -d db
```

実装は Claude Code を使って進めています。
