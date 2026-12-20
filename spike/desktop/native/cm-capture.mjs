// Spike only: drives dotenorio/clipboard-manager-electron (unmodified) under Xvfb + a session bus and captures its screens.
// Usage: node cm-capture.mjs <app-dir> <out-dir> <rwa-dist>
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [appDir, outDir, dist] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const { EXTRACT_TREE_SCRIPT } = await import(pathToFileURL(path.resolve(dist, 'src/modes/app/drivers/web/page-script.js')).href);
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-desktop-home-'));
const env = {
  ...process.env,
  HOME: home,
  XDG_CONFIG_HOME: path.join(home, '.config'),
  XDG_DATA_HOME: path.join(home, '.local/share'),
  XDG_CACHE_HOME: path.join(home, '.cache'),
  TZ: 'UTC',
  LANG: 'en_US.UTF-8',
  LIBGL_ALWAYS_SOFTWARE: '1',
  GDK_BACKEND: 'x11',
};
const log = {};
const note = (k, v) => {
  log[k] = v;
  console.log(k, typeof v === 'string' ? v.slice(0, 300) : JSON.stringify(v).slice(0, 300));
};

// Seed: the v3 JSON history (oldest first), which the application migrates into its SQLite database on start.
const clips = [
  'git status',
  'https://example.org/docs/getting-started',
  'Meeting notes: ship the desktop mode on Monday',
  '   ',
  'Ärger über Öl: Unicode lower-case search',
  'SELECT id, title FROM notes WHERE archived = 0 ORDER BY updated_at DESC LIMIT 20;',
  'line one\nline two\nline three',
  'npm run build && npm test',
  'The quick brown fox jumps over the lazy dog, then copies a much longer sentence so that it goes past eighty characters.',
  '42',
  'note to self: buy milk',
  'rewrite-anything',
];
const cfg = path.join(home, '.config', 'clipboard-manager-electron');
fs.mkdirSync(cfg, { recursive: true });
fs.writeFileSync(path.join(cfg, 'copied.json'), JSON.stringify({ firstTime: true, copied: clips }, null, 2));

function windowId(name) {
  for (let i = 0; i < 40; i++) {
    try {
      const ids = execFileSync('xdotool', ['search', '--onlyvisible', '--name', `^${name}$`], { env }).toString().trim().split('\n').filter(Boolean);
      if (ids.length) return ids[ids.length - 1];
    } catch {}
    execFileSync('sleep', ['0.25']);
  }
  return null;
}
function park() {
  let at = '';
  for (let i = 0; i < 10; i++) {
    // An absolute warp is ignored on a fresh Xvfb before the first input event; a relative XTEST motion is not.
    if (i % 2) execFileSync('xdotool', ['mousemove_relative', '--', '2000', '2000'], { env, timeout: 5000 });
    else execFileSync('xdotool', ['mousemove', '1919', '1079'], { env, timeout: 5000 });
    execFileSync('sleep', ['0.2']);
    at = execFileSync('xdotool', ['getmouselocation'], { env, timeout: 5000 }).toString().trim();
    if (/x:1919 y:1079/.test(at)) return at;
  }
  throw new Error(`pointer did not park: ${at}`);
}
function grab(id, file) {
  note(`pointer.${path.basename(file)}`, execFileSync('xdotool', ['getmouselocation'], { env, timeout: 5000 }).toString().trim());
  execFileSync('import', ['-silent', '-window', id, `png24:${file}`], { env });
  return execFileSync('xdotool', ['getwindowgeometry', id], { env }).toString().replace(/\s+/g, ' ').trim();
}
async function page(title) {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
      const t = list.find((x) => x.type === 'page' && x.title === title);
      if (t) return t;
    } catch {}
    await sleep(250);
  }
  throw new Error(`no page "${title}"`);
}
const FREEZE = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}';
async function connect(target) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.onopen = r;
    ws.onerror = j;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d);
      pending.delete(d.id);
    }
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.error || r.result?.exceptionDetails) throw new Error(JSON.stringify(r.error ?? r.result.exceptionDetails));
    return r.result.result.value;
  };
  // The application's CSP (style-src 'self') refuses an inline <style>; a DevTools style sheet is not subject to it.
  await send('DOM.enable');
  await send('CSS.enable');
  const tree = await send('Page.getFrameTree');
  const sheet = await send('CSS.createStyleSheet', { frameId: tree.result.frameTree.frame.id });
  await send('CSS.setStyleSheetText', { styleSheetId: sheet.result.styleSheetId, text: FREEZE });
  const caret = await ev(`getComputedStyle(document.activeElement || document.body).caretColor`);
  note(`caret.${target.title}`, caret);
  return { ws, send, ev };
}
const SETTLE = `(async () => { await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await new Promise((r) => setTimeout(r, 400)); return true; })()`;
async function capture(name, title, c) {
  await c.ev(SETTLE);
  await sleep(300);
  const raw = await c.ev(EXTRACT_TREE_SCRIPT);
  fs.writeFileSync(path.join(outDir, `${name}.tree.json`), `${JSON.stringify({ schema: 'rwa.element-tree.v0', source: 'web', viewport: raw.viewport, contentTop: 0, contentBottom: raw.viewport.h, items: raw.items, capabilities: { textBox: 'lines', state: true, look: true }, meta: { doc: raw.doc, profile: { width: raw.viewport.w, height: raw.viewport.h, scale: 1, mobile: false } } }, null, 2)}\n`);
  const win = windowId(title);
  note(`window.${name}`, win ? grab(win, path.join(outDir, `${name}.png`)) : 'no X window found');
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, `${name}.view.png`), Buffer.from(shot.result.data, 'base64'));
}
const key = async (c, k, code, vk) => {
  for (const type of ['rawKeyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk });
};

const a11y = spawn('/usr/libexec/at-spi-bus-launcher', ['--launch-immediately'], { env, stdio: 'ignore' });
await sleep(800);
env.ACCESSIBILITY_ENABLED = '1';
env.NO_AT_BRIDGE = '0';
const trayFile = path.join(home, 'tray.txt');
const watcher = spawn('python3', [path.join(here, 'sni-watcher.py'), trayFile], { env, stdio: 'inherit' });
await sleep(800);
const electronBin = path.join(appDir, 'node_modules', 'electron', 'dist', 'electron');
const app = spawn(electronBin, [appDir, '--remote-debugging-port=9333', '--ozone-platform=x11', '--disable-gpu', '--force-device-scale-factor=1',
  '--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb', '--no-sandbox', '--force-renderer-accessibility'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
let appLog = '';
app.stdout.on('data', (d) => { appLog += d; });
app.stderr.on('data', (d) => { appLog += d; });
try {
  await sleep(4000);
  // Warps are ignored on a fresh Xvfb until a client has connected; the application is running now, no window is mapped yet.
  note('pointer.parked', park());
  note('trayRegistrations', fs.existsSync(trayFile) ? fs.readFileSync(trayFile, 'utf8') : 'none');
  try {
    const menu = execFileSync('python3', [path.join(here, 'menu-dump.py'), trayFile], { env, timeout: 15000 }).toString();
    fs.writeFileSync(path.join(outDir, 'tray-menu.json'), menu);
    note('trayMenu', menu.length);
  } catch (e) { note('trayMenuError', String(e.stderr ?? e)); }
  const atspi = (name) => {
    try {
      const t = execFileSync('python3', [path.join(here, 'atspi-dump.py')], { env, timeout: 30000 }).toString();
      fs.writeFileSync(path.join(outDir, `${name}.atspi.txt`), t);
      note(`atspi.${name}`, t.split('\n').slice(0, 3).join(' | '));
    } catch (e) { note(`atspiError.${name}`, String(e.stderr ?? e).slice(0, 500)); }
  };
  atspi('start');

  // Global shortcut: Ctrl+Shift+L opens the history window.
  execFileSync('xdotool', ['key', 'ctrl+shift+l'], { env, timeout: 5000 });
  const hist = await connect(await page('Clipboard history'));
  await capture('history', 'Clipboard history', hist);
  atspi('history');
  await hist.ev(`(() => { const s = document.getElementById('search'); s.value = 'note'; s.dispatchEvent(new Event('input', { bubbles: true })); return true })()`);
  await sleep(400);
  await capture('search', 'Clipboard history', hist);
  await hist.ev(`(() => { const s = document.getElementById('search'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); return true })()`);
  await sleep(400);
  await key(hist, 'ArrowDown', 'ArrowDown', 40);
  await key(hist, 'ArrowDown', 'ArrowDown', 40);
  await capture('keyboard', 'Clipboard history', hist);
  hist.ws.close();

  // Tray menu item: About.
  try {
    execFileSync('python3', [path.join(here, 'menu-dump.py'), trayFile, 'About Clipboard Manager Electron'], { env, timeout: 15000 });
    const about = await connect(await page('About Clipboard Manager Electron'));
    await capture('about', 'About Clipboard Manager Electron', about);
    about.ws.close();
  } catch (e) { note('aboutError', String(e.stderr ?? e).slice(0, 500)); }

  // Clipboard watch: copy a new text, reopen history.
  const xclip = spawn('bash', ['-c', 'printf "copied during the run" | exec xclip -selection clipboard -loops 2'], { env, stdio: 'ignore' });
  setTimeout(() => xclip.kill('SIGKILL'), 8000).unref();
  await sleep(1500);
  execFileSync('xdotool', ['key', 'ctrl+shift+l'], { env, timeout: 5000 });
  const h2 = await connect(await page('Clipboard history'));
  await capture('after-copy', 'Clipboard history', h2);
  h2.ws.close();
} catch (e) {
  note('error', String(e?.stack ?? e));
  process.exitCode = 1;
} finally {
  app.kill('SIGTERM');
  await sleep(1000);
  app.kill('SIGKILL');
  watcher.kill('SIGKILL');
  a11y.kill('SIGKILL');
  note('appLogTail', appLog.slice(-1500));
  fs.writeFileSync(path.join(outDir, 'probe.json'), `${JSON.stringify(log, null, 2)}\n`);
}
