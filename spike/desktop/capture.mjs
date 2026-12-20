// Spike only (never merged): captures one desktop application under Xvfb, one state per hash, as window grab + webview
// screenshot + element tree. Usage: node capture.mjs <electron|tauri> <app> <out-dir> <rwa-dist> [states]
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [side, app, outDir, dist, statesArg = 'plain,controls,text'] = process.argv.slice(2);
const states = statesArg.split(',');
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
  LC_ALL: 'en_US.UTF-8',
  LIBGL_ALWAYS_SOFTWARE: '1',
  WEBKIT_DISABLE_COMPOSITING_MODE: '1',
  WEBKIT_DISABLE_DMABUF_RENDERER: '1',
  GDK_BACKEND: 'x11',
  GDK_SCALE: '1',
  NO_AT_BRIDGE: '1',
};
const log = [];
const note = (k, v) => {
  log.push({ [k]: v });
  console.log(k, typeof v === 'string' ? v : JSON.stringify(v));
};

const SETTLE = `(async () => { await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await new Promise((r) => setTimeout(r, 300)); return true; })()`;
const FONTS = "[...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).sort()";

function windowId() {
  for (let i = 0; i < 60; i++) {
    try {
      const ids = execFileSync('xdotool', ['search', '--onlyvisible', '--name', '^spike$'], { env }).toString().trim().split('\n').filter(Boolean);
      if (ids.length) return ids[ids.length - 1];
    } catch {}
    execFileSync('sleep', ['0.5']);
  }
  throw new Error('no window named spike');
}
function grab(id, file) {
  execFileSync('import', ['-silent', '-window', id, `png24:${file}`], { env });
  const geo = execFileSync('xdotool', ['getwindowgeometry', id], { env }).toString();
  return geo.replace(/\s+/g, ' ').trim();
}
function writeTree(base, raw, fonts) {
  const tree = {
    schema: 'rwa.element-tree.v0',
    source: 'web',
    viewport: raw.viewport,
    contentTop: 0,
    contentBottom: raw.viewport.h,
    items: raw.items,
    capabilities: { textBox: 'lines', state: true, look: true },
    meta: { doc: raw.doc, fonts: [...new Set(fonts)], profile: { width: raw.viewport.w, height: raw.viewport.h, scale: 1, mobile: false } },
  };
  fs.writeFileSync(`${base}.tree.json`, `${JSON.stringify(tree, null, 2)}\n`);
}

async function electron(chrome = false) {
  const bin = chrome ? process.env.CHROME_BIN : process.env.ELECTRON_BIN;
  const fontFlags = (process.env.ELECTRON_FONT_FLAGS ?? '--font-render-hinting=none --disable-lcd-text').split(' ').filter(Boolean);
  const plat = process.platform === 'linux' ? ['--ozone-platform=x11', '--no-sandbox'] : [];
  const first = chrome ? ['--headless=new', `--user-data-dir=${home}/chrome`, '--window-size=960,640', '--hide-scrollbars', `file://${app}`] : [app];
  const child = spawn(bin, [...first, '--remote-debugging-port=9333', ...plat, '--disable-gpu', '--force-device-scale-factor=1',
    ...fontFlags, '--force-color-profile=srgb', '--disable-dev-shm-usage'], { env, stdio: ['ignore', 'ignore', 'ignore'] });
  try {
    let target;
    for (let i = 0; i < 60 && !target; i++) {
      await sleep(500);
      try {
        const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
        target = list.find((t) => t.type === 'page');
      } catch {}
    }
    if (!target) throw new Error('no page target');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.error || r.result?.exceptionDetails) throw new Error(JSON.stringify(r.error ?? r.result.exceptionDetails));
      return r.result.result.value;
    };
    if (chrome) await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 640, deviceScaleFactor: 1, mobile: false });
    for (let i = 0; i < 40 && (await ev('document.readyState')) !== 'complete'; i++) await sleep(250);
    note('userAgent', await ev('navigator.userAgent'));
    note('dpr', await ev('devicePixelRatio'));
    note('inner', await ev('[innerWidth, innerHeight]'));
    const win = process.platform === 'linux' && !chrome ? windowId() : null;
    for (const s of states) {
      await ev(`location.hash = '#${s}'`);
      await ev(SETTLE);
      await sleep(500);
      const base = path.join(outDir, s);
      writeTree(base, await ev(EXTRACT_TREE_SCRIPT), await ev(FONTS));
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(`${base}.view.png`, Buffer.from(shot.result.data, 'base64'));
      if (win) note(`geometry.${s}`, grab(win, `${base}.png`)); else fs.copyFileSync(`${base}.view.png`, `${base}.png`);
    }
    ws.close();
  } finally {
    child.kill('SIGTERM');
    await sleep(1000);
    child.kill('SIGKILL');
  }
}

async function electronPipeProbe() {
  // Does Electron answer CDP over --remote-debugging-pipe (what the web driver uses)?
  const child = spawn(process.env.ELECTRON_BIN, [app, '--remote-debugging-pipe', '--ozone-platform=x11', '--disable-gpu', '--no-sandbox'], { env, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  let buf = '';
  const got = new Promise((r) => {
    child.stdio[4].on('data', (d) => { buf += d.toString(); if (buf.includes('\0')) r(buf.split('\0')[0]); });
    setTimeout(() => r(null), 15000);
  });
  child.stdio[3].write(`${JSON.stringify({ id: 1, method: 'Target.getTargets', params: {} })}\0`);
  const answer = await got;
  note('electronPipe', answer ? `answered: ${answer.slice(0, 160)}` : 'no answer in 15 s');
  child.kill('SIGKILL');
  await sleep(500);
}

async function tauri() {
  const native = process.env.NATIVE_DRIVER ? ['--native-driver', process.env.NATIVE_DRIVER] : [];
  const driver = spawn(process.env.TAURI_DRIVER ?? 'tauri-driver', ['--port', '4444', '--native-port', '4445', ...native], { env, stdio: ['ignore', 'inherit', 'inherit'] });
  const wd = async (method, p, body) => {
    const r = await fetch(`http://127.0.0.1:4444${p}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json();
    if (!r.ok) throw new Error(`${method} ${p}: ${JSON.stringify(j).slice(0, 400)}`);
    return j.value;
  };
  let sid;
  try {
    for (let i = 0; i < 40; i++) {
      try { await fetch('http://127.0.0.1:4444/status'); break; } catch { await sleep(250); }
    }
    const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application: app } } } });
    sid = s.sessionId;
    note('capabilities', s.capabilities);
    const ex = (script) => wd('POST', `/session/${sid}/execute/sync`, { script: `return ${script}`, args: [] });
    const exa = (expr) => wd('POST', `/session/${sid}/execute/async`, { script: `const done = arguments[arguments.length - 1]; Promise.resolve(${expr}).then(done, (e) => done({ __error: String(e) }));`, args: [] });
    for (let i = 0; i < 40 && (await ex('document.readyState')) !== 'complete'; i++) await sleep(250);
    note('userAgent', await ex('navigator.userAgent'));
    note('dpr', await ex('devicePixelRatio'));
    note('inner', await ex('[innerWidth, innerHeight]'));
    note('url', await ex('location.href'));
    const win = process.platform === 'linux' ? windowId() : null;
    for (const st of states) {
      await ex(`(location.hash = '#${st}', true)`);
      await exa(SETTLE);
      await sleep(500);
      const base = path.join(outDir, st);
      writeTree(base, await exa(EXTRACT_TREE_SCRIPT), await ex(FONTS));
      const png = await wd('GET', `/session/${sid}/screenshot`);
      fs.writeFileSync(`${base}.view.png`, Buffer.from(png, 'base64'));
      if (win) note(`geometry.${st}`, grab(win, `${base}.png`)); else fs.copyFileSync(`${base}.view.png`, `${base}.png`);
    }
  } finally {
    if (sid) await wd('DELETE', `/session/${sid}`).catch(() => undefined);
    driver.kill('SIGTERM');
    await sleep(1000);
    driver.kill('SIGKILL');
  }
}

async function cdpAttach(port, child) {
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    await sleep(500);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
  }
  if (!target) throw new Error('no page target');
  return target;
}
async function tauriCdp() {
  // Windows: WebView2 is Chromium, so the same CDP client reaches it through WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS.
  const flags = (process.env.WEBVIEW2_FLAGS ?? '--font-render-hinting=none --disable-lcd-text').split(' ').filter(Boolean);
  env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = ['--remote-debugging-port=9334', '--disable-gpu', '--force-device-scale-factor=1', '--force-color-profile=srgb', ...flags].join(' ');
  const child = spawn(app, [], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  let exited = null;
  child.on('exit', (c) => { exited = c; });
  try {
    let target;
    try { target = await cdpAttach(9334, child); } catch (e) {
      note('tauriExit', String(exited));
      note('tauriOutput', out.slice(-2000));
      try { note('tasklist', execFileSync('tasklist', []).toString().split('\n').filter((l) => /webview|spike/i.test(l)).join('\n')); } catch {}
      try { note('netstat', execFileSync('netstat', ['-ano']).toString().split('\n').filter((l) => /LISTEN/.test(l)).slice(0, 30).join('\n')); } catch {}
      throw e;
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.error || r.result?.exceptionDetails) throw new Error(JSON.stringify(r.error ?? r.result.exceptionDetails));
      return r.result.result.value;
    };
    for (let i = 0; i < 40 && (await ev('document.readyState')) !== 'complete'; i++) await sleep(250);
    note('userAgent', await ev('navigator.userAgent'));
    note('dpr', await ev('devicePixelRatio'));
    note('inner', await ev('[innerWidth, innerHeight]'));
    for (const s of states) {
      await ev(`location.hash = '#${s}'`);
      await ev(SETTLE);
      await sleep(500);
      const base = path.join(outDir, s);
      writeTree(base, await ev(EXTRACT_TREE_SCRIPT), await ev(FONTS));
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(`${base}.png`, Buffer.from(shot.result.data, 'base64'));
    }
    ws.close();
  } finally {
    child.kill();
    await sleep(1500);
  }
}

try {
  if (side === 'tauri-cdp') await tauriCdp();
  else if (side === 'chrome') await electron(true);
  else if (side === 'electron') {
    await electron();
    if (process.env.PIPE_PROBE) await electronPipeProbe();
  } else await tauri();
} catch (e) {
  note('error', String(e?.stack ?? e));
  process.exitCode = 1;
}
fs.writeFileSync(path.join(outDir, 'probe.json'), `${JSON.stringify(log, null, 2)}\n`);
fs.rmSync(home, { recursive: true, force: true });
