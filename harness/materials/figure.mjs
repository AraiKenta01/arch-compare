// ♥ボタンの通信の図を作る。 使い方: node materials/figure.mjs <harness/out> <出力ディレクトリ>
// 事前に、5実装で `harness/run.sh <name> --stages favorite` を実行しておく。
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
const [outDir, dest] = process.argv.slice(2);
fs.mkdirSync(dest, { recursive: true });
const apps = ['spring', 'vite-react', 'next', 'astro', 'blazor'];
const D = Object.fromEntries(apps.map(a => [a, JSON.parse(fs.readFileSync(path.join(outDir, a, 'favorite.json'), 'utf8'))]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = x => x.toLocaleString('en-US');
const L = a => D[a].pages.list;
const http = a => L(a).http[0];
const ws = a => L(a).ws;
const up = a => (ws(a) ? ws(a).sentBytes : http(a).reqBytes);
const down = a => (ws(a) ? ws(a).recvBytes : http(a).respBytes);

const cards = {
  spring: { model: 'MPA + htmx', send: `<code>POST /article/…/favorite?view=list</code><br>本文なし。<code>HX-Request: true</code> と CSRF のヘッダー`, recv: `<b>押したボタンの HTML 断片</b>(${n(down('spring'))}B)<br><code>${esc('<button … hx-delete="…">♥ 2</button>')}</code>`, who: 'htmx が、返ってきた HTML でボタンを置き換える' },
  'vite-react': { model: 'SPA(REST API)', send: `<code>POST /api/articles/…/favorite</code><br>本文なし。<code>Authorization: Token …</code>`, recv: `<b>記事1件まるごとの JSON</b>(${n(down('vite-react'))}B)<br><code>{"article":{"slug":…,"body":…,"tagList":…}}</code>`, who: 'TanStack Query のキャッシュを書き換え、React が再描画する' },
  next: { model: 'SSR + RSC', send: `<code>POST /</code>(Server Action)<br>本文 <code>[30,true]</code>(${up('next')}B)、ヘッダーに <code>Next-Action: 60ba…</code>`, recv: `<b>一覧を再描画した RSC ペイロード</b>(${n(down('next'))}B)<br><code>2:"$Sreact.fragment" 3:"$Sreact.suspense" …</code>`, who: 'useOptimistic で先に切り替え、返ってきた描画結果(refresh)で画面を更新する' },
  astro: { model: 'アイランド', send: `<code>POST /_actions/setFavorite/</code><br>本文 <code>{"slug":"…","favorited":true}</code>(${up('astro')}B)`, recv: `<b>結果だけ</b>(${n(down('astro'))}B)<br><code>[{"favorited":1,"count":2},true,2]</code>`, who: 'React の島が、nanostores の状態を更新して再描画する' },
  blazor: { model: 'サーバーが状態を持つ', send: `<b>HTTP なし。WebSocket</b>(${ws('blazor').sentFrames}フレーム)<br><code>DispatchEventAsync</code>:クリックイベント(<code>eventHandlerId</code> とマウス座標)`, recv: `<b>描画の差分</b>(${ws('blazor').recvFrames}フレーム)<br><code>JS.RenderBatch</code>:変わった属性(<code>class</code>、<code>disabled</code>)と文字`, who: 'サーバー上のコンポーネントが再描画し、差分だけをブラウザへ送る' },
};
const maxDown = Math.max(...apps.map(down));
const col = a => `<div class="col"><div class="h">${D[a].label}<small>${cards[a].model}</small></div>
  <div class="s"><span>ブラウザが送る</span>${cards[a].send}<div class="num">上り <b>${n(up(a))}B</b></div></div>
  <div class="s"><span>返ってくる</span>${cards[a].recv}<div class="num">下り <b>${n(down(a))}B</b></div><div class="bar"><i style="width:${Math.max(2, (down(a) / maxDown) * 100)}%"></i></div></div>
  <div class="s"><span>画面を更新するのは</span>${cards[a].who}</div>
  <div class="ms">押してから反映まで ${L(a).ms}ms<small>(1回の測定)</small></div></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:22px;background:#fff;font:14px/1.5 "Source Sans Pro","Noto Sans JP",system-ui,sans-serif;color:#222;width:1740px}
h1{font-size:22px;margin:0 0 4px}.sub{color:#666;margin-bottom:16px}
.row{display:flex;gap:12px}.col{flex:1;border:1px solid #ddd;border-radius:8px;overflow:hidden;background:#fafafa}
.h{background:#5cb85c;color:#fff;padding:8px 12px;font-weight:700;font-size:16px}.h small{display:block;font-weight:400;font-size:12px;opacity:.95}
.s{padding:8px 12px;border-bottom:1px solid #eee;min-height:78px}.s>span{display:block;font-size:11px;color:#777;margin-bottom:2px}
code{font:12px/1.4 ui-monospace,Menlo,monospace;background:#eee;padding:0 3px;border-radius:3px;word-break:break-all}
.num{margin-top:4px;color:#444}.num b{color:#111}.bar{height:8px;background:#eee;border-radius:4px;margin-top:4px}.bar i{display:block;height:8px;background:#d9534f;border-radius:4px}
.ms{padding:6px 12px;color:#555;font-size:12px}.ms small{color:#999;margin-left:4px}
.note{color:#777;font-size:12px;margin-top:10px}</style>
<h1>♥ ボタンを1回押したとき、何が通信されるか(記事一覧)</h1>
<div class="sub">同じ画面・同じ見た目のボタン。どれも、ページ全体は再読み込みしません。棒は下り(返ってくる量)の比較です。</div>
<div class="row">${apps.map(col).join('')}</div>
<div class="note">ローカル環境(WSL)で、Chromium から1回ずつ記録(alice でログイン、記事「サンプル記事 30」の♥)。ヘッダーとサイズは実測値。反映までの時間は1回の測定で、ばらつきがあります。</div>`;
fs.writeFileSync(path.join(dest, 'favorite-figure.html'), html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1790, height: 200 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.waitForTimeout(500);
await p.screenshot({ path: path.join(dest, 'favorite-figure.png'), fullPage: true }); await b.close();
console.log(`図を ${dest}/favorite-figure.png に保存しました`);
