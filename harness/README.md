# harness

5つの実装(`apps/*`)を**同じ条件で検証する**仕組み。`spec/acceptance.md` の項目を、ブラウザで実行できる試験にしたもの。

- 保守するのは**管理役だけ**。作業役は実行だけで、変更しない(変更が必要だと思ったら管理役に提案する)。
- 共有DB(5432)には触らない。実装ごとに使い捨てのPostgreSQLを作って実行する。

## 使い方

```sh
harness/run.sh <spring|vite-react|next|astro|blazor>
```

`run.sh` が、次を順に行う。自分が起動したものだけを、最後に止める。

1. 使い捨てDBを起動(`spec/schema.sql` と `spec/seed.sql` を投入。ポートは `spec/ports.md` の割り当て: spring 55432 / vite-react 55433 / next 55434 / astro 55435 / blazor 55436)
2. ビルドと起動(コマンドは `apps.json`。②は、①(spring)も同じDBで起動する)
3. 試験(見た目 → 受け入れ → 静的チェックの順)
4. 後始末と、結果の表示

| オプション | 意味 |
|---|---|
| `--stages static,visual,acceptance` | 実行するステージを絞る(既定は3つすべて) |
| `--skip-build` | ビルドを省略する(ビルド済みのとき) |
| `--keep` | 終了後も使い捨てDBを残す(調査用) |
| `--update-baseline` | 見た目の基準画像を更新する(管理役が `spring` で `--stages visual` と組み合わせて使う) |

終了コードは、`0`=全部PASS、`1`=FAILあり、`2`=環境の問題(道具がない、ポートが埋まっている)。

結果は `harness/out/<name>/`(コミットしない)。`result.json` に全項目の結果、`diff/` に見た目の差分画像、`server-*.log` と `build-*.log` に実装のログが入る。

## ステージ

| ステージ | ID | 内容 | 合否 |
|---|---|---|---|
| `static` | C-08〜C-11 | README、lockfile、秘密情報、DBスキーマ(前後比較)、変更範囲 | 合否 |
| `visual` | V-01〜V-14(まとめて C-04) | 14画面を、基準(spring)のスクリーンショットと比べる。高さが一致し、差が全体の0.2%以内 | 合否 |
| `acceptance` | C-、H-、D-、L-、E-、F-、X-、P- | `spec/acceptance.md` の項目をブラウザで確認する | 合否 |

ID は `spec/acceptance.md` の `[ID]` と対応している。

## 計測(合否なし)

```sh
harness/measure.sh <name>
```

JS量、表示までの時間(通常/モバイル相当)、SQL本数、お気に入りの通信、サーバー単体の処理速度、メモリを測る。数値は環境で揺れるので、**合否には使わない**。結果は `harness/out/<name>/measure.json`。

## 記事の素材(合否なし)

```sh
harness/run.sh <name> --stages favorite        # ♥ を1回押したときの通信を記録 → harness/out/<name>/favorite.json
node harness/materials/figure.mjs harness/out <出力先>   # 5実装を並べた図(PNG)
```

## 前提

| 道具 | 内容 |
|---|---|
| Docker | 動いていること(Docker Desktop など)。`postgres:17` を使う |
| Node.js | 22 以上(ハーネス自身と、②③のビルド) |
| ブラウザ | Playwright の Chromium。初回に `run.sh` が自動で入れる |
| JDK 25(spring) | Gradle が自動取得する(`./gradlew` を一度実行すると `~/.gradle/jdks/` に入る)。`JAVA25` で指定もできる |
| Node.js 26.14.0 以上(astro) | `~/.local/opt/node-v26.14.0/` に展開するか、`HARNESS_NODE26` で `node` のパスを指定する。配布元: https://nodejs.org/dist/v26.14.0/ |
| .NET SDK 11(blazor) | `~/.dotnet/` に導入するか、`DOTNET` で `dotnet` のパスを指定する |

ハーネスは、**マシン全体で1本しか同時に動かない**(`/tmp/arch-compare-harness.lock`)。ほかの実行中は、終わるまで待つ(最長30分)。ポート(`spec/ports.md`)がハーネス以外に使われているときは、何も止めずに終了する(終了コード 2)。起動した実装がそのポートを実際に持っていることも確かめる。

## 見た目の基準

基準は ① spring の画面(`baseline/spring/`、14枚)。画面を変える決定をしたときは、管理役が基準を作り直す。

```sh
harness/run.sh spring --stages visual --update-baseline
```

フォントの描画は環境(OS、Chromium のバージョン)で変わる。基準を作った環境と別の環境で全画面が落ちるときは、基準の作り直しを検討する。

## 試験を足すとき(管理役)

1. `spec/` に決定を書く(`spec/README.md` の決定事項と `spec/acceptance.md` の項目)。
2. `tests/acceptance.mjs` に、同じ ID の試験を足す。
3. 全実装で流して、**赤になる実装だけが赤**になることを確かめてから、作業役へ差し戻す。
