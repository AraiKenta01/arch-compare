// ♥ボタンを1回押したときの通信を記録する(記事の図の素材)。合否なし。
// 使い方: node materials/favorite.mjs --app <n> --base <URL> --out <dir> --apps-json <f>   → <out>/favorite.json
import fs from 'fs';
import { parseArgs, newPage, launch, settle } from '../lib/pw.mjs';

const args = parseArgs();
const { base, app, cfg } = args;
const browser = await launch();
const p = await newPage(browser);
const printable = buf => [...Buffer.from(buf).toString('latin1').matchAll(/[\x20-\x7e]{5,}/g)].map(m => m[0]).slice(0, 6);
const head = (s, n = 260) => (s.length > n ? s.slice(0, n) + '…' : s).replace(/\s+/g, ' ');

// ログイン
await p.goto(base + '/login', { waitUntil: 'load' });
await p.getByPlaceholder('Email').fill('alice@example.com'); await p.getByPlaceholder('Password').fill('x');
await p.getByRole('button', { name: 'Sign in' }).click(); await settle(p);

const out = { app, label: cfg.label, kind: cfg.kind, pages: {} };
for (const [label, url, sel] of [['list', '/', '.article-preview button'], ['detail', '/article/sample-article-2', '.article-actions button']]) {
  await p.goto(base + url, { waitUntil: 'load' }); await settle(p); await p.waitForTimeout(1500);
  const btn = p.locator(sel).first();
  const before = (await btn.innerText()).trim();
  const reqs = [], wsFrames = [], pending = [];
  const onReq = r => reqs.push({ r, t: Date.now() });
  const onResp = r => pending.push((async () => { try { r.__body = await r.body(); } catch { r.__body = null; } })());
  const wsHook = ws => { ws.on('framesent', f => wsFrames.push({ dir: '→', payload: f.payload })); ws.on('framereceived', f => wsFrames.push({ dir: '←', payload: f.payload })); };
  p.on('request', onReq); p.on('response', onResp); p.on('websocket', wsHook);
  // 既に張られている WebSocket(blazor の回線)のフレームも拾う: CDP で購読する
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.enable');
  cdp.on('Network.webSocketFrameSent', e => wsFrames.push({ dir: '→', payload: Buffer.from(e.response.payloadData, e.response.opcode === 2 ? 'base64' : 'utf8') }));
  cdp.on('Network.webSocketFrameReceived', e => wsFrames.push({ dir: '←', payload: Buffer.from(e.response.payloadData, e.response.opcode === 2 ? 'base64' : 'utf8') }));
  const t0 = Date.now();
  await btn.click();
  await p.waitForFunction(([s, b]) => document.querySelector(s) && document.querySelector(s).innerText.trim() !== b, [sel, before], { timeout: 8000 }).catch(() => {});
  const ms = Date.now() - t0;
  await p.waitForTimeout(1200); await Promise.all(pending);
  p.off('request', onReq); p.off('response', onResp); p.off('websocket', wsHook); await cdp.detach().catch(() => {});
  const after = (await p.locator(sel).first().innerText()).trim();
  const keep = ['content-type', 'accept', 'hx-request', 'hx-target', 'next-action', 'next-router-state-tree', 'rsc', 'x-csrf-token', 'x-xsrf-token', 'authorization', 'x-requested-with'];
  const http = [];
  for (const { r } of reqs) {
    if (['document', 'stylesheet', 'script', 'image', 'font'].includes(r.resourceType())) continue;
    const resp = await r.response(); const body = resp?.request()?.__none ?? null;
    const rb = resp ? (await resp.body().catch(() => null)) : null;
    const hdr = r.headers(); const reqHdr = Object.fromEntries(Object.entries(hdr).filter(([k]) => keep.includes(k)).map(([k, v]) => [k, v.length > 80 ? v.slice(0, 80) + '…' : v]));
    const post = r.postData() ?? '';
    http.push({ method: r.method(), path: new URL(r.url()).pathname + new URL(r.url()).search, type: r.resourceType(), reqHeaders: reqHdr, reqBytes: Buffer.byteLength(post), reqBody: head(post, 200), status: resp?.status() ?? null, respType: resp?.headers()['content-type'] ?? '', respBytes: rb ? rb.length : null, respBody: rb ? head(rb.toString('utf8'), 260) : '' });
  }
  const sent = wsFrames.filter(f => f.dir === '→'), recv = wsFrames.filter(f => f.dir === '←');
  out.pages[label] = {
    before, after, ms, http,
    ws: wsFrames.length ? { sentFrames: sent.length, sentBytes: sent.reduce((a, f) => a + f.payload.length, 0), recvFrames: recv.length, recvBytes: recv.reduce((a, f) => a + f.payload.length, 0), hints: [...new Set(wsFrames.flatMap(f => printable(f.payload)))].slice(0, 8) } : null,
  };
}
await browser.close();
fs.writeFileSync(`${args.out}/favorite.json`, JSON.stringify(out, null, 1));
console.log(`${cfg.label}: ♥の通信を記録しました → ${args.out}/favorite.json`);
for (const [k, v] of Object.entries(out.pages)) console.log(`  [${k}] ${v.before} → ${v.after} (${v.ms}ms)  HTTP ${v.http.length}件 ${v.http.map(h => `${h.method} ${h.path} ${h.reqBytes}B→${h.respBytes}B`).join(' / ')}${v.ws ? `  WS 上り${v.ws.sentBytes}B/${v.ws.sentFrames}フレーム 下り${v.ws.recvBytes}B/${v.ws.recvFrames}フレーム` : ''}`);
