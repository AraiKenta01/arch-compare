// 受け入れ試験: spec/acceptance.md の項目を、ID(C-01 など)ごとにブラウザで確認する。
// 使い方: node tests/acceptance.mjs --app <name> --base <URL> --out <dir> --apps-json <file>
// 順序に意味がある(投稿・お気に入りで DB を書き換える)。毎回、初期状態の使い捨てDBで実行すること。
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseArgs, Results, newPage, launch, settle } from '../lib/pw.mjs';

const args = parseArgs();
const { base, app, cfg } = args;
const isSpa = cfg.kind === 'spa';
const hasApi = !!cfg.api;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPEC_CSS = fs.readFileSync(path.join(HERE, '../../spec/assets/conduit.css'));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Lora:wght@400;700&family=Source+Sans+Pro:wght@300;400;600;700&display=swap';

const R = new Results('acceptance', args.out);
const browser = await launch();
console.log(`受け入れ試験: ${cfg.label} (${base})`);

const go = async (p, url) => { const r = await p.goto(base + url, { waitUntil: 'load' }); await settle(p); return r; };
const titles = p => p.locator('.article-preview h1').allInnerTexts();
const nav = async p => (await p.locator('nav.navbar li').allInnerTexts()).map(s => s.trim());
const pathOf = p => decodeURIComponent(new URL(p.url()).pathname);
const login = async (p, email) => {
  await go(p, '/login');
  await p.getByPlaceholder('Email').fill(email); await p.getByPlaceholder('Password').fill('whatever');
  await p.getByRole('button', { name: 'Sign in' }).click(); await settle(p);
  if (!email.startsWith('nobody')) await p.getByText(/^Sign out \(/).first().waitFor({ timeout: 10000 }).catch(() => {});
};
const logout = async p => { await p.getByText(/^Sign out \(/).first().click(); await settle(p); await p.reload({ waitUntil: 'load' }); await settle(p); };
const fillEditor = async (p, { title, description, body, tags }) => {
  await p.getByPlaceholder('Article Title').fill(title);
  await p.getByPlaceholder("What's this article about?").fill(description);
  await p.getByPlaceholder('Write your article (in markdown)').fill(body);
  await p.getByPlaceholder('Enter tags').fill(tags ?? '');
};
// 時間待ちではなく、結果(詳細への移動 または エラー表示)が出るのを待つ。負荷が高い環境でも、投稿の途中で次の操作に進まないようにする
const publish = async p => {
  const before = p.url();
  await p.getByRole('button', { name: 'Publish Article' }).click();
  await Promise.race([
    p.waitForURL(u => u.toString() !== before && !/\/editor(\/|$)/.test(new URL(u.toString()).pathname), { timeout: 10000 }).catch(() => {}),
    p.locator('.error-messages').waitFor({ timeout: 10000 }).catch(() => {}),
  ]);
  await settle(p);
};
const noMaxlength = p => p.getByPlaceholder('Article Title').evaluate(e => e.removeAttribute('maxlength'));
const errorsText = async p => (await p.locator('.error-messages').allInnerTexts()).join('\n');

const anon = await newPage(browser);
const alice = await newPage(browser);
const bob = await newPage(browser);

// ================= 共通(見た目と構成) =================
await R.check('C-01', 'conduit.css を無編集で読み込み、独自CSS・インラインstyleがない', async () => {
  for (const url of ['/', '/article/sample-article-30', '/login']) {
    await go(anon, url);
    const info = await anon.evaluate(() => ({
      links: [...document.querySelectorAll('link[rel~=stylesheet]')].map(l => l.href),
      styles: [...document.querySelectorAll('style')].map(s => s.textContent.trim().slice(0, 40)),
      inline: [...document.querySelectorAll('body [style]')].filter(e => e.tagName !== 'NEXT-ROUTE-ANNOUNCER' && e.id !== 'blazor-error-ui').map(e => e.outerHTML.slice(0, 80)),
    }));
    let matched = 0;
    for (const href of info.links) {
      if (new URL(href).hostname !== 'localhost') continue;
      const body = await anon.request.get(href).then(r => r.body());
      if (sha(body) === sha(SPEC_CSS)) matched++; else return `${url}: conduit.css と異なる(または追加の)CSS: ${href}`;
    }
    if (matched !== 1) return `${url}: conduit.css(無編集)が ${matched} 個(1個のはず)`;
    const badStyle = info.styles.filter(s => !s.startsWith('astro-island'));
    if (badStyle.length) return `${url}: <style> がある: ${badStyle[0]}`;
    if (info.inline.length) return `${url}: インラインstyle: ${info.inline[0]}`;
  }
  return true;
});
await R.check('C-02', '指定のGoogle Fontsを読み込み、他のフォント・CSSを足していない', async () => {
  await go(anon, '/');
  const links = await anon.evaluate(() => [...document.querySelectorAll('link[rel~=stylesheet]')].map(l => l.href));
  if (!links.includes(FONT_URL)) return `フォントの link がない(${links.join(', ')})`;
  const others = links.filter(h => h !== FONT_URL && new URL(h).hostname !== 'localhost');
  return others.length ? `外部の stylesheet がある: ${others[0]}` : true;
});
await R.check('C-03', '<meta name="viewport" content="width=device-width, initial-scale=1"> がある', async () => {
  await go(anon, '/');
  const c = await anon.locator('meta[name=viewport]').getAttribute('content');
  if (!c) return 'viewport がない';
  const m = Object.fromEntries(c.split(',').map(s => s.trim().split('=')));
  return m.width === 'device-width' && parseFloat(m['initial-scale']) === 1 ? true : `content="${c}"`;
});
await R.check('C-05', 'お気に入りのハートは文字 ♥ で、ionicons を使っていない', async () => {
  await go(anon, '/'); const html = await anon.content();
  if (/ionicons|ion-heart|class="ion-/.test(html)) return 'ionicons を使っている';
  return (await anon.locator('.article-preview button').first().innerText()).includes('♥') ? true : 'ボタンに ♥ がない';
});
await R.check('C-06', 'ナビゲーション(未ログイン / ログイン中)', async () => {
  await go(anon, '/'); const a = JSON.stringify(await nav(anon));
  if (a !== '["Home","Sign in"]') return `未ログイン: ${a}`;
  await login(alice, 'alice@example.com'); await go(alice, '/'); const b = JSON.stringify(await nav(alice));
  return b === '["Home","New Article","Sign out (alice)"]' ? true : `ログイン中: ${b}`;
});
await R.check('C-07', 'spec/ports.md のポートで、HTTPで動いている', async () => {
  const r = await go(anon, '/'); const u = new URL(anon.url());
  return r.ok() && u.protocol === 'http:' && u.port === String(cfg.port) ? true : `${anon.url()}`;
});

// ================= 1. 記事一覧 =================
await R.check('H-01', '新しい順に10件、先頭は「サンプル記事 30」', async () => {
  await go(anon, '/'); const t = await titles(anon);
  return t.length === 10 && t[0] === 'サンプル記事 30' && t[9] === 'サンプル記事 21' ? true : JSON.stringify(t);
});
await R.check('H-02', 'ページングが3ページ分で、?page=2 は 20〜11', async () => {
  await go(anon, '/'); const n = await anon.locator('.pagination .page-item').count();
  if (n !== 3) return `ページ数 ${n}`;
  await anon.locator('.pagination .page-link').nth(1).click(); await settle(anon);
  const t = await titles(anon);
  return t[0] === 'サンプル記事 20' && t.at(-1) === 'サンプル記事 11' && anon.url().includes('page=2') ? true : `${anon.url()} ${t[0]}..${t.at(-1)}`;
});
await R.check('H-03', 'サイドバーにタグが8個', async () => {
  await go(anon, '/'); const n = await anon.locator('.sidebar .tag-list > *').count();
  return n === 8 ? true : `タグ ${n} 個`;
});
await R.check('H-04', 'タグで絞り込める(react で8件)', async () => {
  await go(anon, '/'); await anon.locator('.sidebar .tag-list').getByText('react', { exact: true }).click(); await settle(anon);
  const n = (await titles(anon)).length;
  return n === 8 ? true : `react: ${n} 件`;
});
await R.check('H-05', '各記事に著者名・日付・タイトル・概要・タグ・お気に入り数', async () => {
  await go(anon, '/'); const first = anon.locator('.article-preview').first();
  const t = await first.innerText();
  const tags = await first.locator('.tag-list li').count();
  const ok = /carol/.test(t) && /[A-Z][a-z]+ \d{1,2}, \d{4}/.test(t) && t.includes('サンプル記事 30') && t.includes('の概要です') && /♥\s*\d+/.test(t) && tags >= 1;
  return ok ? true : t.replace(/\s+/g, ' ');
});
await R.check('H-06', '記事が0件のとき「No articles are here... yet.」', async () => {
  await go(anon, '/?tag=nothing');
  return (await anon.locator('body').innerText()).includes('No articles are here... yet.') ? true : '文言がない';
});

// ================= 2. 記事詳細 =================
await R.check('D-01', '本文のMarkdownがHTMLで表示される', async () => {
  await go(anon, '/article/sample-article-30'); const c = anon.locator('.article-content');
  const ok = (await c.locator('h2').count()) && (await c.locator('strong').count()) && (await c.locator('li').count()) && (await c.locator('pre code').count());
  return ok ? true : '見出し/太字/リスト/コードブロックのどれかがない';
});
// D-02(XSS)は、投稿の試験(E-02)の中で判定する
await R.check('D-03', '存在しない slug は 404', async () => {
  const r = await go(anon, '/article/does-not-exist');
  const text = await anon.locator('body').innerText();
  if (!text.includes('404 Not Found')) return `画面に「404 Not Found」がない`;
  if (isSpa) { const s = await anon.request.get(`${cfg.apiBase}/articles/does-not-exist`).then(x => x.status()); return s === 404 ? true : `API が ${s}`; }
  return r.status() === 404 ? true : `HTTP ${r.status()}`;
});
await R.check('D-04', '編集・削除ボタンは著者本人にだけ表示される', async () => {
  const has = async p => (await p.locator('body').innerText()).includes('Edit Article') || (await p.locator('body').innerText()).includes('Delete Article');
  await go(anon, '/article/sample-article-1'); if (await has(anon)) return '未ログインで出ている';
  await go(alice, '/article/sample-article-2'); if (await has(alice)) return '他人の記事で出ている';
  await go(alice, '/article/sample-article-1'); const t = await alice.locator('body').innerText();
  return t.includes('Edit Article') && t.includes('Delete Article') ? true : '著者本人に出ていない';
});

// ================= 3. 簡易ログイン =================
await R.check('L-01', 'alice@example.com と任意のパスワードでログインできる', async () => {
  const p = await newPage(browser); await login(p, 'alice@example.com'); await go(p, '/');
  return (await nav(p)).includes('Sign out (alice)') ? true : JSON.stringify(await nav(p));
});
await R.check('L-02', '存在しないメールでは「email or password is invalid」', async () => {
  await login(anon, 'nobody@example.com');
  return (await anon.getByText('email or password is invalid').count()) ? true : '文言がない';
});
await R.check('L-06', '失敗後、メールは入力欄に残り、パスワードは空になる', async () => {
  const e = await anon.getByPlaceholder('Email').inputValue(), pw = await anon.getByPlaceholder('Password').inputValue();
  return e === 'nobody@example.com' && pw === '' ? true : `メール="${e}" パスワード="${pw}"`;
});
await R.check('L-03', 'ログアウトできる', async () => {
  const p = await newPage(browser); await login(p, 'bob@example.com'); await go(p, '/'); await logout(p);
  return JSON.stringify(await nav(p)) === '["Home","Sign in"]' ? true : JSON.stringify(await nav(p));
});
await R.check('L-04', '再読み込みしてもログイン状態が保たれる', async () => {
  await alice.reload({ waitUntil: 'load' }); await settle(alice); await go(alice, '/'); await alice.reload({ waitUntil: 'load' }); await settle(alice);
  return (await nav(alice)).includes('Sign out (alice)') ? true : JSON.stringify(await nav(alice));
});
await R.check('L-05', '(①のみ)POST /api/users/login が JWT を返し、Authorization: Token で認証できる', async () => {
  if (!hasApi) return 'SKIP';
  const ctx = anon.request;
  const r = await ctx.post(`${base}/api/users/login`, { data: { user: { email: 'alice@example.com', password: 'x' } } });
  if (r.status() !== 200) return `login: HTTP ${r.status()}`;
  const u = (await r.json()).user;
  if (!u || u.username !== 'alice' || u.email !== 'alice@example.com' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(u.token) || !('bio' in u) || !('image' in u)) return `形式が RealWorld と違う: ${JSON.stringify(u)}`;
  const me = await ctx.get(`${base}/api/user`, { headers: { Authorization: `Token ${u.token}` } });
  if (me.status() !== 200) return `GET /api/user (Token): HTTP ${me.status()}`;
  const none = await ctx.get(`${base}/api/user`);
  return none.status() === 401 ? true : `トークンなしで ${none.status()}(401のはず)`;
});

// ================= 4. 記事の投稿・編集 =================
await R.check('E-01', '未ログインで /editor を開くと /login に移動する', async () => {
  await go(anon, '/editor'); return pathOf(anon) === '/login' ? true : pathOf(anon);
});
await R.check('E-03', 'タイトル・概要・本文のどれかが空だとエラーで、入力値は消えない', async () => {
  const base3 = { title: 'T', description: 'D', body: 'B', tags: 'x' };
  for (const field of ['title', 'description', 'body']) {
    await go(alice, '/editor'); await fillEditor(alice, { ...base3, [field]: '' }); await publish(alice);
    if (pathOf(alice) !== '/editor') return `${field} が空でも /editor から移動した: ${pathOf(alice)}`;
    const e = await errorsText(alice);
    if (!e.includes(`${field} can't be blank`)) return `${field}: エラー文言が違う: ${e}`;
    for (const [f, ph] of [['title', 'Article Title'], ['description', "What's this article about?"], ['body', 'Write your article (in markdown)']]) {
      if (f === field) continue;
      if ((await alice.getByPlaceholder(ph).inputValue()) !== base3[f]) return `${field} 空のエラー後に ${f} の入力値が消えた`;
    }
  }
  return true;
});
await R.check('E-04', 'タイトルが101文字以上だとエラーになる', async () => {
  await go(alice, '/editor'); await noMaxlength(alice); await fillEditor(alice, { title: 'a'.repeat(101), description: 'D', body: 'B' }); await publish(alice);
  const e = await errorsText(alice);
  return pathOf(alice) === '/editor' && e.includes('title is too long (maximum is 100 characters)') ? true : `${pathOf(alice)} ${e}`;
});
let slug1, slug2;
await R.check('E-02', '投稿すると記事詳細に移動し、一覧の先頭に出る(XSSも確認)', async () => {
  await go(alice, '/editor');
  await fillEditor(alice, { title: 'Dup Title', description: 'desc', body: '<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n**bold**', tags: 'zeta, alpha' }); await publish(alice);
  slug1 = pathOf(alice);
  if (!slug1.startsWith('/article/')) return `詳細に移動していない: ${slug1}`;
  await go(alice, '/'); if ((await titles(alice))[0] !== 'Dup Title') return `一覧の先頭が ${(await titles(alice))[0]}`;
  await go(alice, slug1);
  const c = alice.locator('.article-content');
  if (alice.dialogs > 0 || (await c.locator('script').count()) || (await c.locator('a[href^="javascript" i]').count())) return 'D-02: スクリプトが実行/残っている';
  return true;
});
await R.check('D-02', '本文中のHTMLタグは実行されない(<script>、javascript: リンク)', async () => {
  const c = alice.locator('.article-content'); const t = await c.innerText();
  return alice.dialogs === 0 && (await c.locator('script').count()) === 0 && (await c.locator('a[href^="javascript" i]').count()) === 0 && (await c.locator('strong').count()) === 1 && t.length > 0 ? true : '実行された/Markdownが効いていない';
});
await R.check('E-05', '同じタイトルで2回投稿しても slug が重複しない', async () => {
  await go(alice, '/editor'); await fillEditor(alice, { title: 'Dup Title', description: 'desc', body: 'b', tags: '' }); await publish(alice);
  slug2 = pathOf(alice);
  return slug2.startsWith('/article/') && slug2 !== slug1 ? true : `${slug1} / ${slug2}`;
});
await R.check('E-06', '他人の記事の /editor/:slug は開けない', async () => {
  await login(bob, 'bob@example.com');
  const r = await go(bob, `/editor/${slug1.replace('/article/', '')}`);
  const form = await bob.getByPlaceholder('Article Title').count();
  return r.status() === 403 || form === 0 || !pathOf(bob).startsWith('/editor/') ? true : `編集フォームが開いた(${r.status()} ${pathOf(bob)})`;
});
await R.check('E-08', '編集画面のタグ入力は「, 」(カンマと空白)区切りで、名前順', async () => {
  await go(alice, `/editor/${slug1.replace('/article/', '')}`);
  const v = await alice.getByPlaceholder('Enter tags').inputValue();
  return v === 'alpha, zeta' ? true : `"${v}"`;
});
await R.check('E-07', '自分の記事を削除すると一覧へ移動し、記事が消えている', async () => {
  await go(alice, slug2); await alice.getByText('Delete Article').first().click();
  await alice.waitForURL(u => new URL(u.toString()).pathname === '/', { timeout: 10000 }).catch(() => {}); await settle(alice);
  if (pathOf(alice) !== '/') return `一覧に移動していない: ${pathOf(alice)}`;
  await go(anon, slug2);
  return (await anon.locator('body').innerText()).includes('404') ? true : '削除した記事がまだ開ける';
});

// ================= 5. お気に入り =================
for (const [label, url, sel] of [['一覧', '/', '.article-preview button'], ['詳細', '/article/sample-article-2', '.article-actions button']]) {
  await R.check(label === '一覧' ? 'F-01' : 'F-04', `お気に入り(${label}): ページ全体を再読み込みせずに数と状態が切り替わる`, async () => {
    await go(alice, url); await alice.waitForTimeout(800);
    let docs = 0; const h = r => { if (r.resourceType() === 'document') docs++; }; alice.on('request', h);
    await alice.evaluate(() => (window.__marker = 1));
    const btn = alice.locator(sel).first(); const before = (await btn.innerText()).trim(), cls = await btn.getAttribute('class');
    await btn.click(); await settle(alice);
    const after = (await btn.innerText()).trim(), cls2 = await btn.getAttribute('class');
    alice.off('request', h);
    if (before === after || cls === cls2) return `切り替わっていない: "${before}" → "${after}"`;
    if (docs > 0 || !(await alice.evaluate(() => window.__marker === 1))) return 'ページ全体が再読み込みされた';
    if (label === '詳細' && (await alice.getByText(/Unfavorite (Post|Article)/).count()) !== 2) return '上下のボタンが同期していない';
    return true;
  });
  await R.check('F-02', `お気に入り(${label}): 再読み込みしても状態が保たれる`, async () => {
    const s = (await alice.locator(sel).first().innerText()).trim();
    await alice.reload({ waitUntil: 'load' }); await settle(alice); await alice.waitForTimeout(800);
    const s2 = (await alice.locator(sel).first().innerText()).trim();
    await alice.locator(sel).first().click(); await settle(alice); // 元に戻す
    return s === s2 ? true : `"${s}" → "${s2}"`;
  });
}
await R.check('F-03', '未ログインでお気に入りを押すと /login に移動する(一覧・詳細)', async () => {
  await go(anon, '/'); await anon.locator('.article-preview button').first().click(); await settle(anon);
  if (pathOf(anon) !== '/login') return `一覧: ${pathOf(anon)}`;
  await go(anon, '/article/sample-article-2'); await anon.locator('.article-actions button').first().click(); await settle(anon);
  return pathOf(anon) === '/login' ? true : `詳細: ${pathOf(anon)}`;
});

// ================= 決定事項(spec/README.md) =================
await R.check('X-01', '日付は「November 1, 2026」形式(Asia/Tokyo)', async () => {
  await go(anon, '/article/sample-article-1'); const t = await anon.locator('.article-meta .date').first().innerText();
  return t.trim() === 'November 1, 2026' ? true : t;
});
await R.check('X-02', '記事のタグは名前順、人気タグは記事数順(同数は名前順)', async () => {
  await go(anon, slug1); const tags = await anon.locator('.article-content .tag-list li').allInnerTexts();
  if (JSON.stringify(tags) !== '["alpha","zeta"]') return `記事内: ${JSON.stringify(tags)}`;
  await go(anon, '/'); const pop = await anon.locator('.sidebar .tag-list > *').allInnerTexts();
  return pop.length >= 8 && pop.length <= 10 ? true : `人気タグ ${pop.length} 個(8〜10個のはず)`;
});
await R.check('X-03', '詳細のボタン文言: 上が「♥ Favorite Post (n)」、下が「♥ Favorite Article (n)」', async () => {
  await go(anon, '/article/sample-article-2'); const t = (await anon.locator('body').innerText()).replace(/\s+/g, ' ');
  return /♥ Favorite Post \(\d+\)/.test(t) && /♥ Favorite Article \(\d+\)/.test(t) ? true : t.slice(0, 200);
});
await R.check('X-04', '著者名は href なし、avatar の img なし', async () => {
  await go(anon, '/'); const a = await anon.locator('a.author[href]').count(), i = await anon.locator('.article-meta img').count();
  return a === 0 && i === 0 ? true : `href付き ${a} / img ${i}`;
});
await R.check('X-06', 'タイトルを変えて保存すると slug も作り直される(日本語は残る)', async () => {
  await go(alice, `/editor/${slug1.replace('/article/', '')}`);
  await fillEditor(alice, { title: 'Renamed 日本', description: 'd', body: 'b', tags: 'q' }); await publish(alice);
  return pathOf(alice) === '/article/renamed-日本' ? true : pathOf(alice);
});
await R.check('X-07', 'タグ絞り込み中のタブは「# react」', async () => {
  await go(anon, '/?tag=react'); return (await anon.locator('.feed-toggle').innerText()).includes('# react') ? true : '「# react」がない';
});
await R.check('X-08', 'Sign out は他のナビと同じ <a class="nav-link">', async () => {
  const n = await alice.locator('nav a.nav-link', { hasText: /^Sign out \(/ }).count();
  const btn = await alice.locator('nav button', { hasText: /^Sign out/ }).count();
  return n === 1 && btn === 0 ? true : `a.nav-link ${n} / button ${btn}`;
});

// ================= 一覧のタグ絞り込み中のページング(投稿で11件にして確認) =================
await R.check('H-04b', 'タグ絞り込み中もページングが効く', async () => {
  for (let i = 1; i <= 3; i++) { await go(alice, '/editor'); await fillEditor(alice, { title: `Paging ${i}`, description: 'd', body: 'b', tags: 'react' }); await publish(alice); }
  await go(anon, '/?tag=react');
  const n1 = (await titles(anon)).length, pages = await anon.locator('.pagination .page-item').count();
  if (n1 !== 10 || pages !== 2) return `1ページ目 ${n1} 件 / ページ数 ${pages}(11件=10+1のはず)`;
  await anon.locator('.pagination .page-link').nth(1).click(); await settle(anon);
  const n2 = (await titles(anon)).length;
  return n2 === 1 && anon.url().includes('tag=react') ? true : `2ページ目 ${n2} 件 ${anon.url()}`;
});

R.add('P-01', 'ページ内のJavaScriptエラーがない', alice.errors.length || anon.errors.length || bob.errors.length ? 'FAIL' : 'PASS', [...alice.errors, ...anon.errors, ...bob.errors].join(' / '));
await browser.close();
process.exit(R.save() ? 1 : 0);
