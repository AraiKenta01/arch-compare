# spring

- 実装日: 2026-12-02
- 構成とバージョン: MPA。Spring Boot 4.2.0 / Java 25(LTS) / Gradle 9.9.3 / Spring Security 7.2.0 / Spring Data JPA 4.2.0 + Hibernate 7.4.15 / Thymeleaf 3.1.7 / htmx 2.0.11 / commonmark-java 0.33.0 / PostgreSQL 17。REST API(RealWorld互換)も同じアプリ
- かかった時間(目安): 約25分(AIの作業役1人。18:03開始、管理役への質問の回答待ちを含む)。人間の作業時間は含まない

## 事実メモ(AIの下書き)

- 管理役との往復: 仕様の質問が1回(6項目)
- DBクエリ数(未ログイン): 記事一覧 4本、記事詳細 2本
- 詰まった箇所:
  - Thymeleaf は `th:replace` を `th:unless` より先に処理するため、著者本人の記事にもお気に入りボタンが出た。条件を外側の `th:block` に移して解決
  - htmx は既定で `<style>` を挿入する。`includeIndicatorStyles: false` で止めた
  - htmx のリクエストはログイン画面へのリダイレクトを部分差し替えしてしまうため、`HX-Redirect` ヘッダを返すようにした

## 3行メモ

- 良かった:
- ハマった:
- AIの迷い方:

## スクリーンショット

![記事一覧](./img/spring-list.png)

## 計測(12/12に記入)

| 項目 | 記事一覧 | 記事詳細 |
|---|---|---|
| JS転送量(gzip) | | |
| Lighthouse Performance | | - |
| LCP / TBT | | - |
| コード量(cloc) | | |
