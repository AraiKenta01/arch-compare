# 共通仕様(RealWorld/Conduit 縮小版)

全実装(`apps/*`)はこの仕様に従う。迷ったら本家の仕様を参照する。

- 本家仕様: https://docs.realworld.show/
- 画面のテンプレート: https://docs.realworld.show/specifications/frontend/templates/
- CSS: `spec/assets/conduit.css`(公式リポジトリから取得して固定したもの。旧配布先の demo.productionready.io は消滅済み)
- API仕様: https://docs.realworld.show/specifications/backend/endpoints/

## 実験の目的

同じアプリを5つのアーキテクチャで作り、差を体感する。比べたいのは「書き心地」より「アーキテクチャの差」。

| # | ディレクトリ | モデル | 構成 |
|---|---|---|---|
| ① | `apps/spring` | MPA(サーバーがHTMLを返す) | Spring Boot + Thymeleaf + htmx。REST API(RealWorld互換)も同じアプリで公開 |
| ② | `apps/vite-react` | SPA | Vite + React + React Router + TanStack Query。①のREST APIを呼ぶ。DBは触らない |
| ③ | `apps/next` | SSR + ハイドレーション | Next.js(App Router)+ Server Components / Server Actions + Drizzle |
| ④ | `apps/astro` | アイランド | Astro(SSRモード)+ お気に入りボタンだけReactの島 + Drizzle |
| ⑤ | `apps/blazor` | サーバーが画面の状態を持つ | Blazor Web App。基本は静的SSR、お気に入りボタンだけ Interactive Server + EF Core |

## 機能(残すもの)

### 1. 記事一覧 `/`
- グローバルフィードを新しい順に表示する。1ページ10件、ページングあり。
- 人気タグの一覧をサイドバーに表示し、クリックでそのタグに絞り込む。
- 各記事: 著者名、日付、タイトル、概要、タグ、お気に入り数(とボタン)。

### 2. 記事詳細 `/article/:slug`
- 本文はMarkdownをHTMLにして表示する。
- 著者本人には「編集」「削除」ボタンを出す。

### 3. 簡易ログイン `/login`
- 新規登録は作らない。シードの3ユーザーだけを使う。
- メールアドレスとパスワードを入力する。**パスワードは検証しない**(何を入れても通る)。メールアドレスが存在すればログイン成功。
- ログアウトできる。
- ログイン状態の持ち方は各フレームワークの流儀に任せる(セッションCookie、JWTなど)。①のREST APIは RealWorld に合わせて `POST /api/users/login` でJWTを返す。

### 4. 記事の投稿・編集 `/editor`, `/editor/:slug`
- ログイン時のみ。タイトル、概要、本文、タグ(カンマ区切りで可)。
- バリデーション: タイトル、概要、本文は必須。タイトルは100文字以内。エラーはフォームの上に表示する。
- slug はタイトルから生成し、重複したら末尾に連番などを付ける。
- 自分の記事を削除できる。

### 5. お気に入りボタン
- ログイン時のみ押せる(未ログインなら `/login` へ)。
- **押したときにページ全体を再読み込みしない**こと。このボタンが「ページの一部だけ動かす方法」の比較対象になる。

## 作らないもの

フォロー、プロフィールページ、コメント、設定画面、新規登録、Your Feed。

## データ

- DB: PostgreSQL。スキーマは `spec/schema.sql`、シードデータは `spec/seed.sql`。
- 全実装が同じDBを使う(②はAPI経由)。スキーマを実装ごとに変えない。ORMのマイグレーション機能は使わず、既存のスキーマに合わせてモデルを定義する。
- 起動: リポジトリ直下で `docker compose up -d db`。接続先は `postgres://conduit:conduit@localhost:5432/conduit`。

## 決定事項(実装中に追加。全実装に適用)

| 項目 | 決定 |
|---|---|
| avatar | `users.image` が NULL のときは画面に `<img>` を出さない(APIは `image: null`) |
| 著者名のリンク | `<a class="author">` を `href` なしで出す |
| 日付表示 | `November 1, 2026` 形式(en-US long、タイムゾーンは Asia/Tokyo) |
| 長さの上限 | タイトル100文字、概要255文字、タグ名50文字。超えたら500にせず、フォームの上にエラーを出す |
| エラー文言 | `title can't be blank`(`description`、`body` も同じ形)、`title is too long (maximum is 100 characters)`、`description is too long (maximum is 255 characters)`、`tag is too long (maximum is 50 characters)` |
| slug | タイトルを小文字化し、Unicodeの文字と数字以外を `-` にする(日本語は残す)。空になったら `article`。重複は `-2`、`-3`。編集でタイトルが変わったら本家どおり slug も作り直す |
| ①のREST APIの範囲 | `POST /api/users/login`、`GET /api/user`、`GET /api/articles`(`tag`、`limit`、`offset` のみ)、記事1件の GET と POST / PUT / DELETE、favorite の POST / DELETE、`GET /api/tags`。`author` / `favorited` 絞り込み、登録、プロフィール、コメント、feed は作らない。形式とステータスは現行の本家仕様(一覧は `body` なし、検証エラー422、401 / 403 / 404) |
| タグの並び | 記事のタグは名前順。人気タグは記事数の多い順(同数なら名前順)で最大10件 |
| お気に入りボタンの文言 | 一覧は `♥ n`。詳細は上が `♥ Favorite Post (n)`、下が `♥ Favorite Article (n)`。お気に入り済みは `Unfavorite` |
| 詳細のボタンの出し分け | 著者本人には「Edit Article」「Delete Article」だけ、それ以外(未ログインを含む)にはお気に入りボタンだけを出す |
| タグ絞り込み中のタブ | `# react` の形(アイコンは使わない) |
| 404 の画面 | `404 Not Found` と表示する |
| ナビの Sign out | 見た目は他のナビと同じ `<a class="nav-link" href="#">Sign out (<username>)</a>`。素の `<button>` にしない。状態を変える操作なので GET のリンクでログアウトさせない(サーバーでログイン状態を持つ実装は、CSRF対策付きの POST を最小限の JavaScript で送る) |

## 関連ファイル

| ファイル | 内容 |
|---|---|
| `spec/acceptance.md` | 受け入れチェックリスト。管理役はこれで判定する |
| `spec/ports.md` | ポートと接続先の割り当て |
| `spec/worker-brief.md` | 作業役への共通指示のテンプレート |
| `spec/assets/conduit.css` | 全実装共通のCSS(編集禁止) |

## 進め方

- Orca のオーケストレーションで、管理役1人と作業役5人(各 worktree)で進める。
- ① spring を先に作り、REST API ができたら ②〜⑤ を並列で進める。
- 並列で作るため、実装の順番による慣れの影響は小さい(記事ではそう書ける)。

## 撤退ライン

12/11の夜に遅れていたら、この順で削る。

1. 記事の投稿・編集(機能4)を全実装から外す
2. ④Astro を丸ごと外す
3. ⑤Blazor は最後まで残す

## 計測(12/12にまとめて)

すべてローカルの `docker compose` 環境で測る。本番環境の値ではない。

| 項目 | 測り方 |
|---|---|
| クライアントに送るJSの量 | 記事一覧と記事詳細で、DevToolsのNetworkタブのJS転送量(gzip後) |
| Lighthouse | 記事一覧ページの Performance スコア、LCP、TBT(モバイル設定) |
| コード量 | `cloc apps/<name>`(自動生成ファイルと依存は除く) |
