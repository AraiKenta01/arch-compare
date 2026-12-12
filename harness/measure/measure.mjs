// 計測(合否なし。数値を出力するだけ)。 使い方: node measure/measure.mjs --app <n> --base <URL> --out <dir> --apps-json <f>
import { chromium } from 'playwright';
import { parseArgs } from '../lib/pw.mjs';
import zlib from 'zlib';
import fs from 'fs';
import { execSync } from 'child_process';

const args = parseArgs();
const name = args.app, base = args.base, outFile = args.out + '/measure-browser.json';
const DBC = `${name}-verify-db`;
const origin = new URL(base).origin;
const PAGES = { list: '/', detail: '/article/sample-article-30' };
const RUNS = { normal: 12, mobile: 7 };
const browser = await chromium.launch();
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const r1 = x => (x == null ? null : Math.round(x * 10) / 10);
const sqlLines = () => execSync(`docker logs ${DBC} 2>&1 | grep -cE "LOG:  (statement|execute)"`, { shell: '/bin/bash' }).toString().trim() | 0;
const sqlLinesNoTx = () => execSync(`docker logs ${DBC} 2>&1 | grep -E "LOG:  (statement|execute)" | grep -viE "(statement|execute [^:]*): *(BEGIN|COMMIT|ROLLBACK|SET |SHOW|DEALLOCATE|SELECT 1$)" | wc -l`, { shell: '/bin/bash' }).toString().trim() | 0;

async function newPage(profile, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  await page.route(u => { const x = new URL(u.toString()); return x.protocol !== 'data:' && x.hostname !== 'localhost'; }, r => r.abort());
  if (profile === 'mobile') {
    const c = await ctx.newCDPSession(page);
    await c.send('Network.enable');
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  return { ctx, page };
}

const READY = { list: '.article-preview h1', detail: '.article-content p' };

async function once(profile, kind) {
  const { ctx, page } = await newPage(profile);
  const resps = [];
  page.on('response', r => resps.push(r));
  await page.addInitScript(sel => {
    window.__ready = null;
    const check = () => { if (window.__ready == null && document.querySelector(sel)) { window.__ready = performance.now(); return true; } return false; };
    new MutationObserver((_, o) => { if (check()) o.disconnect(); }).observe(document, { childList: true, subtree: true });
    window.__lcp = 0;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  }, READY[kind]);
  await page.goto(base + PAGES[kind], { waitUntil: 'load' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);
  const t = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return { ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, fcp: fcp ? fcp.startTime : null, lcp: window.__lcp, ready: window.__ready };
  });
  const sizes = { doc: [0, 0], js: [0, 0], css: [0, 0], other: [0, 0] };
  let n = 0, xhr = 0, scripts = 0;
  for (const r of resps) {
    const u = r.url();
    if (new URL(u).hostname !== 'localhost') continue;
    const type = r.request().resourceType();
    n++;
    if (type === 'fetch' || type === 'xhr') xhr++;
    let body = null;
    try { body = await r.body(); } catch {}
    const raw = body ? body.length : 0, gz = body ? zlib.gzipSync(body, { level: 6 }).length : 0;
    const k = type === 'document' ? 'doc' : type === 'script' ? 'js' : type === 'stylesheet' ? 'css' : 'other';
    if (k === 'js') scripts++;
    sizes[k][0] += raw; sizes[k][1] += gz;
  }
  await ctx.close();
  return { ...t, requests: n, xhr, scripts, sizes };
}

const out = { name, base, pages: {} };
for (const kind of Object.keys(PAGES)) {
  out.pages[kind] = {};
  for (const profile of ['normal', 'mobile']) {
    await once(profile, kind); // ウォームアップ(サーバーのJIT・初回描画)。結果は捨てる
    const rs = [];
    for (let i = 0; i < RUNS[profile]; i++) rs.push(await once(profile, kind));
    const m = f => r1(med(rs.map(f)));
    out.pages[kind][profile] = {
      runs: rs.length, ttfb: m(r => r.ttfb), fcp: m(r => r.fcp), lcp: m(r => r.lcp), ready: m(r => r.ready), dcl: m(r => r.dcl), load: m(r => r.load),
      requests: rs[0].requests, xhr: rs[0].xhr, scripts: rs[0].scripts,
      docRaw: rs[0].sizes.doc[0], docGz: rs[0].sizes.doc[1], jsRaw: rs[0].sizes.js[0], jsGz: rs[0].sizes.js[1], cssRaw: rs[0].sizes.css[0], cssGz: rs[0].sizes.css[1],
    };
  }
}

// JS を切ったとき、記事が「見える」か(非表示の要素は数えない。ストリーミングで hidden の中に入っている実装があるため)
out.noJs = {};
{
  const { ctx, page } = await newPage('normal', { javaScriptEnabled: false });
  const visibleCount = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.checkVisibility({ checkVisibilityCSS: true })).length, sel);
  await page.goto(base + '/', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  out.noJs.listTitles = await visibleCount('.article-preview h1');
  out.noJs.listInDom = await page.locator('.article-preview h1').count();
  await page.goto(base + '/article/sample-article-30', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  out.noJs.detailParagraphs = await visibleCount('.article-content p');
  await page.goto(base + '/login', { waitUntil: 'load' }); await page.waitForTimeout(800);
  try {
    await page.getByPlaceholder('Email').fill('alice@example.com'); await page.getByPlaceholder('Password').fill('x');
    await page.getByRole('button', { name: 'Sign in' }).click(); await page.waitForTimeout(2500);
    out.noJs.loginWorks = await page.evaluate(() => [...document.querySelectorAll('nav')].filter(e => e.checkVisibility({ checkVisibilityCSS: true })).some(e => e.innerText.includes('Sign out')));
  } catch (e) { out.noJs.loginWorks = false; }
  await ctx.close();
}

// SQL の本数(ウォーム後に、ページを1回開く)
out.sql = {};
{
  const { ctx, page } = await newPage('normal');
  for (const kind of Object.keys(PAGES)) {
    await page.goto(base + PAGES[kind], { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
    const b = [sqlLines(), sqlLinesNoTx()];
    await page.goto(base + PAGES[kind], { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    out.sql[kind] = { all: sqlLines() - b[0], noTx: sqlLinesNoTx() - b[1] };
  }
  await ctx.close();
}

// お気に入りボタン: クリックで何が通信されるか、どれだけで切り替わるか
out.favorite = {};
for (const [label, path, sel] of [['list', '/', '.article-preview button'], ['detail', '/article/sample-article-2', '.article-actions button']]) {
  const { ctx, page } = await newPage('normal');
  await page.goto(base + '/login', { waitUntil: 'networkidle' });
  await page.getByPlaceholder('Email').fill('alice@example.com'); await page.getByPlaceholder('Password').fill('x');
  await page.getByRole('button', { name: 'Sign in' }).click(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800);
  await page.goto(base + path, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  const results = [];
  for (let i = 0; i < 4; i++) {
    const btn = page.locator(sel).first();
    const before = (await btn.innerText()).trim();
    const reqs = [];
    const onReq = r => reqs.push({ method: r.method(), url: new URL(r.url()).pathname + new URL(r.url()).search, type: r.resourceType(), req: (r.postData() || '').length });
    const resp = [];
    const onResp = async r => { try { const b = await r.body(); resp.push({ url: new URL(r.url()).pathname, bytes: b.length }); } catch {} };
    page.on('request', onReq); page.on('response', onResp);
    const t0 = Date.now();
    await btn.click();
    await page.waitForFunction(([s, b]) => document.querySelector(s) && document.querySelector(s).innerText.trim() !== b, [sel, before], { timeout: 8000 }).catch(() => {});
    const dt = Date.now() - t0;
    await page.waitForTimeout(600);
    page.off('request', onReq); page.off('response', onResp);
    results.push({ ms: dt, reqs, resp, before, after: (await page.locator(sel).first().innerText()).trim() });
  }
  const last = results[results.length - 1];
  out.favorite[label] = { medianMs: med(results.map(r => r.ms)), requests: last.reqs.length, requestList: last.reqs.map(r => `${r.method} ${r.url} [${r.type}] req=${r.req}B`), responseBytes: last.resp.reduce((a, b) => a + b.bytes, 0), responses: last.resp, sample: `${results[0].before} -> ${results[0].after}` };
  await ctx.close();
}

fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
await browser.close();
console.log('done', name);
