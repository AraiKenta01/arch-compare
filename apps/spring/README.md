# ① spring — MPA(Spring Boot + Thymeleaf + htmx)

サーバーが HTML を返す構成。②vite-react 向けの RealWorld 互換 REST API も同じアプリで公開する。

## 前提ツールとバージョン

| ツール | バージョン |
|---|---|
| JDK(ビルドと実行) | 25(LTS)。無ければ Gradle toolchain が自動で取得する |
| JDK(Gradle の起動) | 17 以上がインストールされていること |
| Gradle | 9.9.3(同梱の wrapper) |
| Spring Boot | 4.2.0(Spring Framework 7.1.0 / Spring Security 7.2.0 / Spring Data JPA 4.2.0) |
| Hibernate ORM | 7.4.15.Final |
| Thymeleaf | 3.1.7(thymeleaf-extras-springsecurity6 3.1.7) |
| htmx | 2.0.11(WebJar で自前配信) |
| commonmark-java | 0.33.0 |
| PostgreSQL | 17(`compose.yaml`) |

依存の全バージョンは `gradle.lockfile` に固定している。更新するときは `./gradlew dependencies --write-locks`。

## 起動

```sh
docker compose up -d db          # リポジトリ直下で
cd apps/spring
./gradlew bootRun                # http://localhost:8080
```

接続先を変える場合: `./gradlew bootRun --args='--spring.datasource.url=jdbc:postgresql://localhost:55432/conduit'`

## ビルド

```sh
./gradlew build
java -jar build/libs/conduit-0.0.1-SNAPSHOT.jar   # java は 25 を使う
```

`spec/assets/conduit.css` はビルド時に `static/` へ取り込む(リポジトリ内にコピーは置かない)。

## 構成

| パッケージ / ディレクトリ | 内容 |
|---|---|
| `domain` | JPA エンティティ、リポジトリ、`ArticleService`、入力の検証 |
| `web` | 画面のコントローラ |
| `api` | REST API のコントローラとエラー形式 |
| `security` | 画面用(セッション + CSRF)と API 用(JWT)の2つのフィルタチェーン |
| `resources/templates` | Thymeleaf テンプレート |

## htmx で部分的に動かしている箇所

| 操作 | 仕組み |
|---|---|
| お気に入り(一覧) | `POST` / `DELETE /article/{slug}/favorite` がボタンの HTML を返し、ボタン自身を差し替える |
| お気に入り(詳細) | 同じ URL が本文上下の2つのボタンを返し、out-of-band swap で差し替える |
| 記事の削除 | `DELETE /article/{slug}` が `HX-Redirect: /` を返す |
| ログアウト | `POST /logout` が `HX-Redirect: /` を返す |

未ログイン(またはセッション切れ)の htmx リクエストには `HX-Redirect: /login` を返す。

## REST API

認証は `Authorization: Token <jwt>`。JWT の署名鍵は起動のたびに生成するので、再起動すると発行済みトークンは無効になる。有効期限は7日。

| メソッドとパス | 認証 |
|---|---|
| `POST /api/users/login` | 不要 |
| `GET /api/user` | 必要 |
| `GET /api/articles`(`tag`、`limit`、`offset`)、`GET /api/articles/{slug}` | 任意 |
| `POST /api/articles`、`PUT` / `DELETE /api/articles/{slug}` | 必要 |
| `POST` / `DELETE /api/articles/{slug}/favorite` | 必要 |
| `GET /api/tags` | 不要 |

CORS は `http://localhost:5173` だけを許可する。
