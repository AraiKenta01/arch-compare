// 計測結果を表で表示する。 使い方: node measure/report.mjs <measure.json>
import fs from 'fs';
const m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const P = m.pages, f = (x, u = '') => (x == null ? '-' : x + u);
console.log(`\n==== 計測(合否なし・この環境の目安): ${m.app} ====`);
console.log(`起動 ${m.startup_s}s / メモリ idle ${m.rss_mb.idle}MB → ブラウザ後 ${m.rss_mb.after_browser}MB → 負荷後 ${m.rss_mb.after_load}MB`);
for (const page of ['list', 'detail']) for (const prof of ['normal', 'mobile']) {
  const x = P[page][prof];
  console.log(`${page.padEnd(6)} ${prof.padEnd(6)} TTFB ${f(x.ttfb)}ms FCP ${f(x.fcp)}ms LCP ${f(x.lcp)}ms 記事が出るまで ${f(x.ready)}ms | JS ${f(x.jsGz)}B(gzip) HTML ${f(x.docGz)}B 要求 ${x.requests}(fetch ${x.xhr})`);
}
console.log(`JSなし(見えるもの): 一覧の記事 ${m.noJs.listTitles}件(DOMには ${m.noJs.listInDom ?? '-'}件) / 詳細の本文 ${m.noJs.detailParagraphs} / ログイン ${m.noJs.loginWorks}`);
console.log(`SQL(1ページ表示): 一覧 ${m.sql.list.noTx}本 / 詳細 ${m.sql.detail.noTx}本`);
for (const k of ['list', 'detail']) { const x = m.favorite[k]; console.log(`お気に入り(${k}): ${x.medianMs}ms 通信${x.requests}回 応答${x.responseBytes}B  ${x.requestList.join(' / ') || '(HTTPなし)'}`); }
if (m.cpu) console.log(`1リクエストあたりのCPU時間(逐次): 一覧 ${m.cpu.list_ms}ms / 詳細 ${m.cpu.detail_ms}ms`);
console.log(`サーバー単体: 一覧 ${m.load.list.rps}件/s(p50 ${m.load.list.p50}ms p99 ${m.load.list.p99}ms) 詳細 ${m.load.detail.rps}件/s`);
