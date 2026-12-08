#!/usr/bin/env node
// unslop / audit: open a page in headless Chrome, check it for the 20 AI tells, measure how much of
// the first screen is covered, and photograph it.
//
//   node audit.mjs <url | file.html | folder> [--out DIR] [--compare EARLIER_OUT_DIR] [--json]
//
//   --out       where screenshots and report.json go (default .unslop/audit)
//   --compare   an earlier run's folder: also writes compare.png, that run's hero beside this one
//   --json      print the report as JSON instead of text
//
// Exit 0 = no tell found, 1 = at least one tell found, 2 = the page could not be checked.
// No npm install: Node 22+ and an installed Chrome, Edge, Brave or Chromium (or set CHROME_PATH).
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const flag = (k) => { const i = argv.indexOf('--' + k); if (i < 0) return false; argv.splice(i, 1); return true; };
const out = resolve(opt('out', '.unslop/audit'));
const compare = opt('compare', null);
const asJson = flag('json');
const target = argv[0];
const die = (msg) => { console.error('unslop audit: ' + msg); process.exit(2); };
if (!target || target.startsWith('--')) die('usage: node audit.mjs <url | file.html | folder> [--out DIR] [--compare EARLIER_OUT_DIR] [--json]');
if (typeof WebSocket === 'undefined') die('Node 22 or newer is needed (built-in WebSocket). This is ' + process.version);

// ---------- a local file is served from 127.0.0.1, so its relative assets load as they will online ----------
let url = target;
let server = null;
if (!/^https?:\/\//i.test(target)) {
  const p = resolve(target);
  if (!existsSync(p)) die('no such file or folder: ' + p);
  const isDir = statSync(p).isDirectory();
  const root = isDir ? p : dirname(p);
  const entry = isDir ? 'index.html' : basename(p);
  const MIME = { '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm' };
  server = createServer((req, res) => {
    try {
      let f = resolve(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (f !== root && !f.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
      if (statSync(f).isDirectory()) f = join(f, 'index.html');
      res.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      createReadStream(f).pipe(res);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/${encodeURI(entry)}`;
}

// ---------- headless Chrome over the DevTools protocol ----------
function findChrome() {
  const home = process.env.HOME || process.env.USERPROFILE || '';
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files';
  const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  return [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge',
    join(pf, 'Google/Chrome/Application/chrome.exe'), join(pf86, 'Google/Chrome/Application/chrome.exe'), join(local, 'Google/Chrome/Application/chrome.exe'),
    join(pf86, 'Microsoft/Edge/Application/msedge.exe'), join(pf, 'Microsoft/Edge/Application/msedge.exe'),
  ].find((c) => c && existsSync(c));
}

async function launch() {
  const exe = findChrome();
  if (!exe) die('no Chrome, Edge, Brave or Chromium found. Install one or set CHROME_PATH.');
  const profile = mkdtempSync(join(tmpdir(), 'unslop-chrome-'));
  const proc = spawn(exe, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--disable-background-networking', '--mute-audio', '--hide-scrollbars',
    '--force-color-profile=srgb', '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  const close = () => {
    try { proc.kill('SIGKILL'); } catch {}
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
  };
  process.once('exit', close);
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => process.exit(130));

  const portFile = join(profile, 'DevToolsActivePort');
  let port = '';
  for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = readFileSync(portFile, 'utf8').split('\n')[0].trim(); } catch {} }
  if (!port) die('Chrome did not start (' + exe + ')');
  let page = null;
  for (let i = 0; i < 50 && !page; i++) {
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
    if (!page) await sleep(100);
  }
  if (!page) die('Chrome opened no page to drive');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('could not connect to Chrome')); });
  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(typeof e.data === 'string' ? e.data : e.data.toString());
    if (m.id && pending.has(m.id)) {
      const { ok, fail, method } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) fail(new Error(`${method}: ${m.error.message}`)); else ok(m.result);
    } else if (m.method) for (const l of listeners) l(m);
  };
  const send = (method, params = {}) => new Promise((ok, fail) => { const id = ++seq; pending.set(id, { ok, fail, method }); ws.send(JSON.stringify({ id, method, params })); });
  const next = (method, ms) => new Promise((ok) => {
    const l = (m) => { if (m.method === method) { clearTimeout(t); listeners.delete(l); ok(m.params); } };
    const t = setTimeout(() => { listeners.delete(l); ok(null); }, ms);
    listeners.add(l);
  });
  return { send, next, close: () => { try { ws.close(); } catch {} close(); } };
}

// Counts the non-media elements the page watches with IntersectionObserver (scroll reveals).
const IO_HOOK = `(() => {
  const O = window.IntersectionObserver; if (!O) return;
  const seen = (window.__unslopIO = []);
  window.IntersectionObserver = class extends O {
    observe(el) { try { if (el && el.tagName && !/^(IMG|VIDEO|IFRAME|SOURCE|PICTURE)$/.test(el.tagName)) seen.push(el); } catch {} return super.observe(el); }
  };
})();`;
const DETECTOR = readFileSync(join(here, 'tells.js'), 'utf8');

const chrome = await launch();
const { send, next } = chrome;
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const viewport = (width, height, scale, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
async function open(u) {
  const loaded = next('Page.loadEventFired', 30000);
  const r = await send('Page.navigate', { url: u });
  if (r.errorText) throw new Error(`could not open ${u}: ${r.errorText}`);
  await loaded;
  await evaluate('document.fonts ? document.fonts.ready.then(() => true) : true');
  await sleep(1200);
}
async function shot(file, params = {}) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', ...params });
  writeFileSync(file, Buffer.from(data, 'base64'));
}

let report;
try {
  mkdirSync(out, { recursive: true });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: IO_HOOK });

  // desktop: photograph the first screen, scroll through like a visitor, come back, check
  await viewport(1440, 900, 1, false);
  await open(url);
  await evaluate(DETECTOR);
  await evaluate('__unslop.pre()');
  await shot(join(out, 'hero-desktop.png'));
  const height = await evaluate('document.documentElement.scrollHeight');
  for (let y = 0; y <= height; y += 450) { await evaluate(`scrollTo(0, ${y})`); await sleep(160); }
  await sleep(700);
  await evaluate('scrollTo(0, 0)');
  await sleep(500);
  report = await evaluate('__unslop.audit()');
  const full = Math.min(await evaluate('document.documentElement.scrollHeight'), 16000);
  await shot(join(out, 'page-desktop.jpg'), { format: 'jpeg', quality: 72, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: full, scale: 1 } });

  // phone
  await viewport(390, 844, 2, true);
  await open(url);
  await shot(join(out, 'hero-mobile.png'));
  report.phoneOverflow = await evaluate('Math.max(0, document.documentElement.scrollWidth - innerWidth)');

  // before beside after
  if (compare) {
    const before = join(resolve(compare), 'hero-desktop.png');
    if (!existsSync(before)) report.compareError = 'no hero-desktop.png in ' + compare;
    else {
      const img = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
      const fig = (label, f) => `<figure style="margin:0;flex:1"><figcaption style="margin:0 0 10px">${label}</figcaption><img src="${img(f)}" style="display:block;width:100%;border-radius:6px"></figure>`;
      await viewport(1512, 534, 1, false);
      await send('Page.navigate', { url: 'about:blank' });
      await sleep(200);
      const { frameTree } = await send('Page.getFrameTree');
      await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<!doctype html><body style="margin:0;padding:24px;display:flex;gap:24px;background:#111;color:#aaa;font:600 15px system-ui">${fig('Before', before)}${fig('After', join(out, 'hero-desktop.png'))}</body>` });
      await sleep(500);
      await shot(join(out, 'compare.png'));
    }
  }
  report.target = target;
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
} catch (e) {
  chrome.close();
  if (server) server.close();
  die(e.message);
}
chrome.close();
if (server) server.close();

// ---------- print ----------
if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  const L = [`unslop audit: ${target}`];
  if (report.firstScreenFill != null) L.push(`First screen ${report.viewport}: about ${report.firstScreenFill}% covered (premium hero target: about 40% or less)`);
  if (report.phoneOverflow) L.push(`Phone 390px: the page is ${report.phoneOverflow}px wider than the screen (horizontal scroll)`);
  L.push('');
  for (const t of report.tells) {
    const tag = t.status === 'found' ? 'FOUND' : t.status === 'check' ? 'CHECK' : 'clear';
    L.push(`${String(t.n).padStart(2, '0')}  ${t.title.padEnd(33)} ${tag}${t.count ? ` (${t.count})` : ''}${t.note ? '  ' + t.note : ''}`);
    if (t.status === 'clear') continue;
    for (const e of t.evidence.slice(0, 6)) L.push('      ' + e);
    if (t.evidence.length > 6) L.push(`      …and ${t.evidence.length - 6} more in report.json`);
  }
  L.push('');
  L.push(`${report.found} of 20 tells found${report.check ? `, ${report.check} to check by eye` : ''}.`);
  const dir = relative(process.cwd(), out) || '.';
  L.push(`Saved in ${dir}/: hero-desktop.png, hero-mobile.png, page-desktop.jpg, report.json${compare && !report.compareError ? ', compare.png' : ''}`);
  if (report.compareError) L.push('Compare skipped: ' + report.compareError);
  console.log(L.join('\n'));
}
process.exit(report.found ? 1 : 0);
