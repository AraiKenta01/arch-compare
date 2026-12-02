# ⑤ Blazor Web App

RealWorld/Conduit 縮小版の Blazor 実装。ページは静的SSR、お気に入りボタンだけが Interactive Server。DBアクセスは EF Core。仕様は [`spec/`](../../spec/README.md)。

## 前提ツールとバージョン

| ツール | バージョン |
|---|---|
| .NET SDK | 11.0.100(`global.json` で固定) |
| ASP.NET Core / Blazor | 11.0.0 |
| Entity Framework Core | 11.0.0 |
| Npgsql.EntityFrameworkCore.PostgreSQL | 11.0.0 |
| Markdig(Markdown) | 1.6.0 |
| HtmlSanitizer | 11.0.74 |
| Docker(PostgreSQL 17) | リポジトリ直下の `compose.yaml` |

NuGet の依存は `packages.lock.json` で固定している。

## 起動

```sh
# リポジトリ直下で
docker compose up -d db

cd apps/blazor
dotnet run
```

http://localhost:5000 で開く(HTTPのみ)。ログインは `alice@example.com` / `bob@example.com` / `carol@example.com` と任意のパスワード。

接続先は `appsettings.json` の `ConnectionStrings:Conduit`。一時的に差し替えるときは環境変数を使う。

```sh
ConnectionStrings__Conduit="Host=localhost;Port=55436;Database=conduit;Username=conduit;Password=conduit" dotnet run
```

## ビルド

```sh
dotnet restore --locked-mode
dotnet publish -c Release -o <出力先>

# 本番モードでの起動(出力先で実行する)
cd <出力先> && dotnet Conduit.dll
```

## 構成

| 場所 | 内容 |
|---|---|
| `Program.cs` | サービス登録、Cookie認証、`/logout` |
| `Components/Pages` | 静的SSRのページ(一覧、詳細、ログイン、エディタ、404) |
| `Components/Shared/FavoriteButton.razor` | 唯一の対話型コンポーネント(`@rendermode="InteractiveServer"` で配置) |
| `Services` | 記事の読み書き、slug、Markdown、日付表示 |
| `Data` | 既存スキーマに合わせた EF Core のモデル。マイグレーションは使わない |
| `wwwroot/submit-form.js` | ナビの「Sign out」リンクから、隠したPOSTフォームを送る数行のJS |
| `wwwroot/conduit.css` | `spec/assets/conduit.css` の無編集コピー |

## お気に入りボタンの仕組み

- ページは静的SSRで返り、ボタンの位置だけが事前レンダリングされた対話型コンポーネントになる。
- ブラウザの `blazor.web.js` がサーバーと回線(SignalR)を張ると、ボタンが有効になる。それまでは `disabled`。
- クリックは回線でサーバーに送られ、サーバーがDBを更新して、変わったDOMの差分だけを返す。
- 記事詳細の上下2つのボタンは、回線ごとの `FavoriteNotifier` で状態を揃える。
