// Frame-time check for Supply Line (CSO 06.12., CEO): plays the heaviest scenes as a bot save,
// starts the next wave in the browser and measures requestAnimationFrame intervals at 1180 × 820
// with 4× CPU throttling. Prints p50/p95/max in ms per scene. Headless Chromium without GPU is
// slower than an iPad: compare runs with each other, not with 16.7 ms.
// node scripts/perf-sl.mjs [seconds=6] [throttle=4]   (DPR=1 for device pixel ratio 1)
import { startServer } from './serve.mjs';
import { serialize } from '../games/supply-line/src/sim/save-format.js';
import { playBot } from '../games/supply-line/tests/helpers.js';

const [secs = '6', rate = '4'] = process.argv.slice(2);
const scenes = [
  { name: 'Messingküste W2 (Vergleich)', mod: '../games/supply-line/tests/bots-messing.js', bot: 'OPEN_M',
    opts: { mapId: 'messingkueste', rules: 'campaign', spend: true, untilWave: 2 } },
  { name: 'Eisenkessel Endlos W18', mod: '../games/supply-line/tests/bots-eisen.js', bot: 'BOTH_E',
    opts: { mapId: 'eisenkessel', rules: 'campaign', spend: true, untilWave: 18, endless: true, grow: true } },
  { name: 'Polarnacht W12 (Wetter)', mod: '../games/supply-line/tests/bots-polar.js', bot: 'BRIDGE_P',
    opts: { mapId: 'polarnacht', rules: 'campaign', spend: true, untilWave: 12 } },
];

let pw;
for (const n of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(n); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  for (const sc of scenes) {
    const bots = await import(new URL(sc.mod, import.meta.url));
    const s = playBot(bots[sc.bot], sc.opts);
    const save = serialize(s);
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: Number(process.env.DPR ?? 2), hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
    }, { save });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')]
      .find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    await page.waitForTimeout(500);
    await page.evaluate(() => [...document.querySelectorAll('button')]
      .find((x) => /Welle \d+ rufen|Call wave/.test(x.textContent))?.click());
    await page.waitForTimeout(3000);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(rate) });
    const d = await page.evaluate((ms) => new Promise((res) => {
      const out = []; let last = performance.now(); const end = last + ms;
      const tick = (t) => { out.push(t - last); last = t; if (t < end) requestAnimationFrame(tick); else res(out); };
      requestAnimationFrame(tick);
    }), Number(secs) * 1000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    d.sort((a, b) => a - b);
    const q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))].toFixed(1);
    console.log(`${sc.name}: ${d.length} Frames, p50 ${q(0.5)} ms, p95 ${q(0.95)} ms, max ${d[d.length - 1].toFixed(1)} ms, ${s.buildings.length} Gebäude, Fehler: ${errors.length ? errors.join(' | ') : 'keine'}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
