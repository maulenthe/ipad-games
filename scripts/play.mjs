// Play a game by touch, one step at a time, and look at the screen after every step.
// Built for the blind test in docs/RELEASE_CHECK.md ("Gegenprobe"): a tester sees only pictures and uses only fingers.
// Game time stands still between commands, so thinking costs no game time.
//
//   node scripts/play.mjs start <slug> [--vp 1180x820] [--session name] [--fresh]
//   node scripts/play.mjs tap <x> <y> [ms]            finger down and up, then let <ms> of game time pass (default 500)
//   node scripts/play.mjs drag <x1> <y1> <x2> <y2> [ms] [hold]   drag in <ms> of game time (default 400); "hold" keeps the finger down
//   node scripts/play.mjs down <x> <y> | move <x> <y> [ms] | up     single finger steps
//   node scripts/play.mjs run <ms>                    let game time pass (at most 60000 per call)
//   node scripts/play.mjs shot [name]                 picture of the screen (every command prints one anyway)
//   node scripts/play.mjs reload                      close and reopen the app (saved game stays)
//   node scripts/play.mjs errors                      console errors so far
//   node scripts/play.mjs stop
// Add --session <name> to every command when several sessions run (default name: "play").
// Coordinates are CSS pixels of the viewport. Pictures land in scripts/out/play/<session>/.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const flag = (name, fallback) => { const i = argv.indexOf(name); if (i < 0) return fallback; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const has = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };
const session = flag('--session', 'play');
const dir = fileURLToPath(new URL(`./out/play/${session}/`, import.meta.url));
const stateFile = `${dir}daemon.json`;
const [op, ...rest] = argv;

if (op === 'daemon') await daemon();
else if (op === 'start') await start();
else if (!op) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n')); }
else await client();

async function start() {
  const slug = rest[0];
  if (!slug || !existsSync(fileURLToPath(new URL(`../games/${slug}/index.html`, import.meta.url)))) { console.error('Aufruf: node scripts/play.mjs start <slug> [--vp 1180x820] [--session name]'); process.exit(1); }
  const vp = flag('--vp', '1180x820');
  if (existsSync(stateFile)) { try { await send({ op: 'stop' }); } catch { /* stale */ } }
  if (has('--fresh') || true) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'daemon', slug, vp, '--session', session], { detached: true, stdio: 'ignore' });
  child.unref();
  for (let i = 0; i < 100 && !existsSync(stateFile); i++) await new Promise((r) => setTimeout(r, 200));
  if (!existsSync(stateFile)) { console.error('Der Spiel-Prozess ist nicht gestartet.'); process.exit(1); }
  console.log(JSON.stringify(await send({ op: 'shot', name: 'start' })));
}

async function send(body) {
  const { port } = JSON.parse(readFileSync(stateFile, 'utf8'));
  const res = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify(body) });
  return res.json();
}

async function client() {
  if (!existsSync(stateFile)) { console.error(`Keine laufende Sitzung "${session}". Erst: node scripts/play.mjs start <slug>`); process.exit(1); }
  const n = rest.map(Number);
  const body = {
    tap: { op, x: n[0], y: n[1], ms: n[2] },
    drag: { op, x: n[0], y: n[1], x2: n[2], y2: n[3], ms: n[4], hold: rest.includes('hold') },
    down: { op, x: n[0], y: n[1] },
    move: { op, x: n[0], y: n[1], ms: n[2] },
    up: { op },
    run: { op, ms: n[0] },
    shot: { op, name: rest[0] },
    reload: { op }, errors: { op }, stop: { op },
  }[op];
  if (!body) { console.error(`Unbekannter Befehl: ${op}`); process.exit(1); }
  try { console.log(JSON.stringify(await send(body))); } catch (e) { console.error(`Sitzung antwortet nicht (${e.message}). Neu starten mit "start".`); process.exit(1); }
  if (op === 'stop') rmSync(stateFile, { force: true });
}

async function daemon() {
  const [slug, vp] = rest;
  const [width, height] = vp.split('x').map(Number);
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { startServer } = await import('./serve.mjs');
  const web = await startServer(0);
  const url = `http://127.0.0.1:${web.address().port}/games/${slug}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const errors = [];
  let page, cdp, shots = 0, finger = null, last = Date.now();

  async function open() {
    if (page) await page.close();
    page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
    await page.clock.install();
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(700);        // real time: fonts, images, first frames
    await page.clock.pauseAt(Date.now() + 1000);
    await page.clock.runFor(300);
    cdp = await ctx.newCDPSession(page);
    finger = null;
  }
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  // Game time in slices, so the page can paint in between.
  async function run(ms) {
    let left = Math.max(0, Math.min(60000, ms || 0));
    while (left > 0) { const s = Math.min(left, 250); await page.clock.runFor(s); left -= s; }
  }
  async function shot(name) {
    shots++;
    const path = `${dir}${String(shots).padStart(3, '0')}${name ? `-${String(name).replace(/[^a-z0-9-]/gi, '')}` : ''}.png`;
    await page.waitForTimeout(120);        // real time: let CSS transitions settle a little
    await page.screenshot({ path });
    return path;
  }
  const ops = {
    // 150 ms of real time before lifting: under the frozen clock the browser otherwise
    // drops the click of the first tap after a drag (measured in the HT blind test).
    async tap({ x, y, ms = 500 }) { await touch('touchStart', x, y); await run(60); await page.waitForTimeout(150); await touch('touchEnd'); finger = null; await run(ms); },
    async down({ x, y }) { await touch('touchStart', x, y); finger = { x, y }; await run(30); },
    async move({ x, y, ms = 120 }) {
      if (!finger) throw new Error('Kein Finger auf dem Schirm: erst "down".');
      const steps = Math.max(2, Math.round(ms / 30));
      for (let i = 1; i <= steps; i++) { await touch('touchMove', finger.x + (x - finger.x) * i / steps, finger.y + (y - finger.y) * i / steps); await run(ms / steps); }
      finger = { x, y };
    },
    async up() { await page.waitForTimeout(150); await touch('touchEnd'); finger = null; await run(60); },   // same real pause as in tap: the tap after a drag counts
    async drag({ x, y, x2, y2, ms = 400, hold }) { await ops.down({ x, y }); await ops.move({ x: x2, y: y2, ms }); if (!hold) await ops.up(); },
    async run({ ms = 1000 }) { await run(ms); },
    async shot() {},
    async reload() { await open(); },
    async errors() {},
  };

  await open();
  const api = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', async () => {
      last = Date.now();
      let out;
      try {
        const body = JSON.parse(raw);
        if (body.op === 'stop') { res.end(JSON.stringify({ ok: true })); await browser.close(); web.close(); api.close(); process.exit(0); }
        if (!ops[body.op]) throw new Error(`Unbekannter Befehl: ${body.op}`);
        for (const k of ['x', 'y', 'x2', 'y2', 'ms']) if (body[k] != null && !Number.isFinite(body[k])) delete body[k];
        await ops[body.op](body);
        out = { ok: true, bild: await shot(body.name ?? body.op), fingerUnten: !!finger, fehler: body.op === 'errors' ? errors : errors.length };
      } catch (e) { out = { ok: false, grund: e.message.split('\n')[0] }; }
      res.end(JSON.stringify(out));
    });
  });
  api.listen(0, '127.0.0.1', () => writeFileSync(stateFile, JSON.stringify({ port: api.address().port, slug, vp, pid: process.pid })));
  // A forgotten session ends itself after 45 minutes without a command.
  setInterval(async () => { if (Date.now() - last > 45 * 60000) { await browser.close().catch(() => {}); process.exit(0); } }, 30000);
}
