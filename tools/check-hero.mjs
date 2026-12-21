#!/usr/bin/env node
/**
 * حماية تخطيط هيرو سَنَد — بتتشغل قبل أي نشر.
 *
 * بتتأكد من ٤ حاجات:
 *  1) ملف css/style.css مايحطّش بطاقة الهيرو (.float) في position:absolute/fixed
 *     ولا بإزاحة أو هامش سالب — دي كانت سبب التراكب الأصلي.
 *  2) البطاقة جوّه .hero-photo وبعد الصورة في index.html، وفيه «قفل تخطيط» inline.
 *  3) رقم نسخة الـCSS في صفحات HTML (?v=) مطابق لبصمة محتوى الملف — يعني أي تعديل
 *     في الـCSS بيغيّر رابط الملف، فمستحيل متصفح يفضل شغّال بنسخة قديمة من الكاش.
 *  4) فحص رسم حقيقي في Chrome بعرض 1280 و390: البطاقة والبادج مش داخلين على
 *     الصورة ومفيش سكرول أفقي — مرة بالـCSS الحالي ومرة بنسخة ما قبل الإصلاح،
 *     عشان نتأكد إن القفل بيمنع الرجوع حتى لو المتصفح عرض CSS قديم من الكاش.
 *
 * الاستخدام:
 *   node tools/check-hero.mjs             # فحص
 *   node tools/check-hero.mjs --fix       # يصلّح رقم النسخة ?v= تلقائيًا
 *   node tools/check-hero.mjs --shots DIR # + يحفظ سكرين شوت للفحص البصري
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const FIX = args.includes('--fix');
const shotsIdx = args.indexOf('--shots');
const SHOTS = shotsIdx >= 0 ? path.resolve(args[shotsIdx + 1]) : null;

const problems = [];
const notes = [];
const fail = (m) => problems.push(m);
const ok = (m) => notes.push(m);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* ---------- 1) الـCSS نفسه ---------- */
const css = read('css/style.css');
const hash = crypto.createHash('sha256').update(css).digest('hex').slice(0, 8);

const floatRules = [];
const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
let m;
while ((m = ruleRe.exec(css))) {
  const sel = m[1].trim().replace(/\s+/g, ' ');
  if (!/(^|[\s,>])\.float(\b|[\s,:.>])/.test(sel)) continue;
  floatRules.push({ sel, body: m[2] });
}
if (!floatRules.length) fail('مفيش أي قاعدة .float في css/style.css — البطاقة هتظهر بدون تنسيق.');

const badRules = [];
for (const r of floatRules) {
  if (/position\s*:\s*(absolute|fixed)/i.test(r.body)) badRules.push(`${r.sel} → position مطلق`);
  if (/(bottom|top|inset-inline-start|inset-inline-end|left|right|inset)\s*:\s*-/i.test(r.body)) badRules.push(`${r.sel} → إزاحة سالبة`);
  if (/(margin-top|margin)\s*:\s*-/i.test(r.body)) badRules.push(`${r.sel} → هامش سالب بيسحب البطاقة على الصورة`);
  if (/translate/i.test(r.body) && /translate\s*:\s*[^;]*-\d/i.test(r.body)) badRules.push(`${r.sel} → إزاحة translate`);
}
if (badRules.length) fail('قواعد .float بترجّع التراكب على الصورة: ' + badRules.join(' | '));
else ok(`قواعد .float سليمة (${floatRules.length} قاعدة، كلها في المسار العادي بدون إزاحات سالبة).`);

/* ---------- 2) هيكل index.html ---------- */
const html = read('index.html');
const heroPhoto = html.indexOf('class="hero-photo"');
const picture = html.indexOf('<picture', heroPhoto);
const card = html.indexOf('class="float"', heroPhoto);
if (heroPhoto < 0) fail('index.html: مفيش .hero-photo.');
else if (picture < 0) fail('index.html: مفيش <picture> جوّه .hero-photo.');
else if (card < picture) fail('index.html: البطاقة .float جاية قبل الصورة — لازم بعدها.');
else ok('index.html: البطاقة بعد الصورة جوّه .hero-photo.');

if (!/\.hero\s+\.hero-photo\s*>\s*\.float\s*\{[^}]*position\s*:\s*static\s*!important/i.test(html))
  fail('index.html: قفل تخطيط البطاقة (inline <style> بقاعدة .hero .hero-photo > .float) ناقص — من غيره كاش CSS قديم يقدر يرجّع التراكب.');
else ok('index.html: قفل التخطيط inline موجود وبيقهر أي قاعدة .float قديمة.');

/* ---------- 3) رقم النسخة (cache-busting) ---------- */
const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const versionOf = (src) => {
  const mm = src.match(/href="css\/style\.css(?:\?v=([^"]*))?"/);
  return mm ? (mm[1] || '') : null;
};
const stale = [];
for (const f of htmlFiles) {
  const v = versionOf(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  if (v === null) continue;
  if (v !== hash) stale.push(`${f}: ?v=${v || 'بدون رقم'}`);
}
if (stale.length && FIX) {
  for (const f of htmlFiles) {
    const p = path.join(ROOT, f);
    const src = fs.readFileSync(p, 'utf8');
    const out = src.replace(/href="css\/style\.css(\?v=[^"]*)?"/g, `href="css/style.css?v=${hash}"`);
    if (out !== src) fs.writeFileSync(p, out);
  }
  notes.push(`--fix: تم تحديث رقم النسخة إلى ${hash}.`);
  stale.length = 0;
}
if (stale.length) fail('رقم نسخة الـCSS قديم — المتصفحات هتفضل على نسخة قديمة من الكاش: ' + stale.join(' | '));
else ok(`رقم نسخة الـCSS مطابق لبصمة الملف (${hash}).`);

/* ---------- 4) فحص الرسم الحقيقي في Chrome ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };

const PROBE = (legacy) => `<pre id="out">pending</pre><script>
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const inter = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  if (${legacy}) {
    const link = document.querySelector('link[href*="style.css"]');
    if (link) {
      await new Promise((res) => {
        link.addEventListener('load', res, { once: true });
        link.addEventListener('error', res, { once: true });
        link.href = '/tools/legacy-css/style-20261219g.css';
        setTimeout(res, 1500);
      });
    }
  }
  await sleep(600);
  const img = document.querySelector('.hero-photo img');
  const card = document.querySelector('.hero-photo .float');
  const badge = document.querySelector('.hero-photo .float .badge');
  const out = document.getElementById('out');
  if (!img || !card) { out.textContent = JSON.stringify({ error: 'مفيش صورة أو بطاقة في الصفحة' }); return; }
  const ir = img.getBoundingClientRect(), cr = card.getBoundingClientRect();
  const br = badge ? badge.getBoundingClientRect() : null;
  out.textContent = JSON.stringify({
    w: window.innerWidth,
    position: getComputedStyle(card).position,
    gap: Math.round((cr.top - ir.bottom) * 10) / 10,
    overlapCard: inter(ir, cr),
    overlapBadge: br ? inter(ir, br) : false,
    hScroll: Math.round((document.documentElement.scrollWidth - window.innerWidth) * 10) / 10,
  });
})().catch((e) => { document.getElementById('out').textContent = JSON.stringify({ error: e.message }); });
</script>`;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__probe.html') {
    const legacy = /legacy=1/.test(req.url);
    const page = read('index.html').replace('</body>', PROBE(legacy) + '</body>');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(page);
  }
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const port = await new Promise((r) => server.listen(0, '127.0.0.1', () => r(server.address().port)));
const chrome = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].find((b) => {
  try { execFileSync('which', [b], { stdio: 'ignore' }); return true; } catch { return false; }
});

if (!chrome) {
  fail('مفيش Chrome على الجهاز — فحص الرسم ماتنفّذش.');
} else {
  const tmp = fs.mkdtempSync('/tmp/hero-guard-');
  const chromeRun = (argv, timeoutMs = 60000) => new Promise((resolve) => {
    const p = spawn(chrome, argv, { stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    const t = setTimeout(() => { try { p.kill('SIGKILL'); } catch {} resolve({ out, timeout: true }); }, timeoutMs);
    p.on('close', () => { clearTimeout(t); resolve({ out }); });
    p.on('error', () => { clearTimeout(t); resolve({ out, failed: true }); });
  });
  const run = async (w, h, legacy) => {
    const { out: dom, timeout } = await chromeRun(['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', `--user-data-dir=${tmp}`, `--window-size=${w},${h}`, '--hide-scrollbars', '--virtual-time-budget=8000', '--dump-dom', `http://127.0.0.1:${port}/__probe.html${legacy ? '?legacy=1' : ''}`]);
    if (timeout) return { error: 'Chrome ماخلّصش في الوقت المحدد.' };
    const mm = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
    if (!mm) return { error: 'فحص الرسم مارجّعش نتيجة.' };
    try { return JSON.parse(mm[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')); }
    catch { return { error: 'نتيجة غير مفهومة: ' + mm[1].slice(0, 160) }; }
  };
  for (const [w, h, name] of [[1280, 900, 'desktop'], [390, 844, 'mobile']]) {
    for (const legacy of [false, true]) {
      const r = await run(w, h, legacy);
      const tag = `${name} ${w}px / ${legacy ? 'CSS قديم (كاش)' : 'CSS حالي'}`;
      if (r.error) { fail(`${tag}: ${r.error}`); continue; }
      const bad = [];
      if (r.overlapCard) bad.push('البطاقة داخلة على الصورة');
      if (r.overlapBadge) bad.push('بادج «تم التحقق» داخل على الصورة');
      if (r.gap < 0) bad.push(`البطاقة أعلى من آخر الصورة (${r.gap}px)`);
      if (r.position !== 'static') bad.push(`position=${r.position}`);
      if (r.hScroll > 1) bad.push(`سكرول أفقي ${r.hScroll}px`);
      if (bad.length) fail(`${tag}: ${bad.join(' + ')}`);
      else ok(`${tag}: البطاقة تحت الصورة بفارق ${r.gap}px، مفيش تراكب ولا سكرول أفقي.`);
    }
  }
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    for (const [w, h, name] of [[1280, 900, 'desktop'], [390, 844, 'mobile']]) {
      await chromeRun(['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', `--user-data-dir=${tmp}-s`, `--window-size=${w},${h}`, '--hide-scrollbars', '--virtual-time-budget=8000', `--screenshot=${path.join(SHOTS, name + '.png')}`, `http://127.0.0.1:${port}/index.html`]);
    }
    notes.push(`سكرين شوت: ${SHOTS}`);
  }
}
server.close();

console.log('\n  فحص هيرو سَنَد\n');
for (const n of notes) console.log('  ✓ ' + n);
for (const p of problems) console.log('  ✗ ' + p);
console.log(problems.length ? `\n  فشل: ${problems.length} مشكلة — ماتنشرش.\n` : '\n  كله تمام — آمن للنشر.\n');
process.exit(problems.length ? 1 : 0);
