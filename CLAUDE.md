# CLAUDE.md

同じアプリ(RealWorld/Conduit の縮小版)を5つのアーキテクチャで実装し、差を比べる実験用のmonorepo。結果はQiitaのアドベントカレンダー(12/16公開)に記事1本として書く。

## 必ず従うこと

- 仕様は `spec/README.md` がすべて。機能を足さない。迷ったら本家RealWorldの仕様に合わせる。
- DBスキーマは `spec/schema.sql` で固定。実装側でスキーマを変えたり、ORMのマイグレーションで作り直したりしない。
- 作業は指定された `apps/<name>/` の中だけで行う。他の実装のコードを参照・流用しない(②`vite-react` が①`spring` のREST APIを呼ぶことだけは例外)。
- 各フレームワークの**現在の推奨の書き方**で書く。古いAPIや非推奨の書き方(例: Next.jsのPages Router)を使わない。バージョンが不確かなら公式ドキュメントを確認する。
- バージョンは実装開始時点の最新安定版に固定し、lockfileをコミットする。
- 見た目は Conduit の公式テンプレートとCSSを使う。独自のスタイリングに時間を使わない。
- 秘密情報をコミットしない。接続情報はローカル用の固定値(`spec/README.md` 参照)だけ。

## 各実装の構成

| ディレクトリ | 構成 |
|---|---|
| `apps/spring` | Spring Boot + Thymeleaf + htmx。RealWorld互換のREST API(`/api/...`)も公開する |
| `apps/vite-react` | Vite + React + React Router + TanStack Query。DBは触らず `apps/spring` のAPIを呼ぶ |
| `apps/next` | Next.js App Router + Server Components / Server Actions + Drizzle |
| `apps/astro` | Astro SSRモード + Drizzle。お気に入りボタンだけReactの島 |
| `apps/blazor` | Blazor Web App。基本は静的SSR、お気に入りボタンだけ Interactive Server。EF Core |

## 起動

```sh
docker compose up -d db   # PostgreSQL(スキーマとシードは自動投入)
```

DBを初期状態に戻すときは `docker compose down -v` してから起動し直す。

## 実装を終えたら

`notes/_template.md` を `notes/<name>.md` にコピーして埋める欄を用意する。中身(所見)は人間が自分の言葉で書くので、AIは事実(バージョン、往復回数の目安、詰まった箇所)だけ下書きしてよい。
