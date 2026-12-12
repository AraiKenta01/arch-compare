// スクリーンショットを基準(spring)と比べる。合格の条件: ページの高さが一致、かつ差のある画素が全体の 0.2% 以内。
// 使い方: node visual/compare.mjs --shots <dir> --baseline <dir> --out <dir> --app <n> --apps-json <f> --base <URL>
import fs from 'fs';
import path from 'path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { parseArgs, Results } from '../lib/pw.mjs';
const args = parseArgs();
const R = new Results('visual', args.out);
const MAX_RATIO = 0.002;
console.log(`見た目の比較: ${args.cfg.label} → 基準 spring(差の上限 ${MAX_RATIO * 100}%、高さは一致)`);
if (!fs.existsSync(args.baseline)) { console.error(`基準画像がありません: ${args.baseline}(spring で run.sh spring --stages visual --update-baseline を実行)`); process.exit(2); }
const names = fs.readdirSync(args.baseline).filter(f => f.endsWith('.png')).sort();
fs.mkdirSync(path.join(args.out, 'diff'), { recursive: true });
const LABEL = { '01-home': '記事一覧', '02-home-page2': '一覧2ページ目', '03-home-tag-react': 'タグ絞り込み', '04-home-empty': '0件', '05-detail': '詳細(未ログイン)', '06-login': 'ログイン', '07-login-error': 'ログイン失敗', '08-notfound': '404', '09-home-loggedin': '一覧(ログイン中)', '10-detail-own': '詳細(著者本人)', '11-detail-other': '詳細(他人)', '12-editor-new': '投稿画面', '13-editor-error': '投稿エラー', '14-editor-edit': '編集画面' };
names.forEach((f, i) => {
  const id = `V-${String(i + 1).padStart(2, '0')}`, key = f.replace('.png', '');
  const mine = path.join(args.shots, f);
  if (!fs.existsSync(mine)) { R.add(id, `${LABEL[key] ?? key}`, 'FAIL', '画像がありません'); return; }
  const A = PNG.sync.read(fs.readFileSync(path.join(args.baseline, f))), B = PNG.sync.read(fs.readFileSync(mine));
  if (A.height !== B.height || A.width !== B.width) { R.add(id, `${LABEL[key] ?? key}`, 'FAIL', `サイズが違う: 基準 ${A.width}x${A.height} / 実装 ${B.width}x${B.height}`); return; }
  const D = new PNG({ width: A.width, height: A.height });
  const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: 0.1, includeAA: false });
  fs.writeFileSync(path.join(args.out, 'diff', f), PNG.sync.write(D));
  const ratio = n / (A.width * A.height);
  R.add(id, `${LABEL[key] ?? key}`, ratio <= MAX_RATIO ? 'PASS' : 'FAIL', `差 ${n}px (${(ratio * 100).toFixed(3)}%)`);
});
process.exit(R.save() ? 1 : 0);
