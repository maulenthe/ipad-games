// Fehler-Suche (17.12., Rostfluss: the wave button lay on „Kupfermine“ – a tap there called the wave): plays each
// map with its main bot to a wave, loads the save and looks for two tap targets on top of each other, or a tap
// target cut by the screen edge. Three views: plain board, wave preview open, a tower window open.
// node games/supply-line/tests/tap-clash-try.mjs [wave] [lang] [width×height] [map …]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';

const [wave = '9', lang = 'de', size = '1180x820', ...only] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const BOTS = {
  kohlental: ['./helpers.js', 'LAB_K'], messingkueste: ['./bots-messing.js', 'SOLID_M'], kupferschlucht: ['./bots-kupfer.js', 'TESLA_K'],
  rostfluss: ['./bots-rost.js', 'WEST_R'], eisenkessel: ['./bots-eisen.js', 'BOTH_E'], bergpass: ['./bots-berg.js', 'VALLEY_P'],
  salzkueste: ['./bots-salz.js', 'ACID_S'], ausgeschoepft: ['./bots-ausg.js', 'MAIN_A'], vorposten: ['./bots-vor.js', 'LEAN_V'],
  hafenfestung: ['./bots-hafen.js', 'FORT_H'], frostsee: ['./bots-frost.js', 'FLAK_F'], eisgang: ['./bots-eis.js', 'ICE_E'],
  gletscher: ['./bots-glacier.js', 'ICE_G'], nordlager: ['./bots-nord.js', 'EAST_N'], polarnacht: ['./bots-polar.js', 'BRIDGE_P'],
};

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
let found = 0;
try {
  for (const [mapId, [mod, bot]] of Object.entries(BOTS)) {
    if (only.length && !only.includes(mapId)) continue;
    const orders = (await import(new URL(mod, import.meta.url)))[bot];
    const s = playBot(orders, { untilWave: Number(wave), mapId, rules: 'campaign', spend: true, grow: true });
    s.mode = 'campaign';
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, locale: lang === 'de' ? 'de-DE' : 'en-US' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
    }, { save: serialize(s) });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    await page.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
    const views = {
      board: async () => {},
      preview: async () => page.evaluate(() => document.querySelector('.preview-mini')?.click()),
      tower: async () => page.evaluate(() => { const g = window.__game; const b = g.state.buildings.find((x) => x.type === 'crossbow'); if (b) g.select(b.id); }),
    };
    const lines = [];
    for (const [view, go] of Object.entries(views)) {
      await go();
      await page.waitForTimeout(2500);
      const clash = await page.evaluate(() => {
        const out = [];
        const shown = (el) => { for (let a = el; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05 || cs.pointerEvents === 'none') return false; } return true; };
        const name = (el) => `${(el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 28)} (.${String(el.className).split(' ')[0]})`;
        const taps = [...document.querySelectorAll('#ui button, #ui .btn')].filter(shown)
          .map((el) => ({ el, r: el.getBoundingClientRect() })).filter((x) => x.r.width > 4 && x.r.height > 4);
        for (const { el, r } of taps) if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`edge: ${name(el)} ${[r.left, r.top, r.right, r.bottom].map((v) => v | 0)}`);
        for (let i = 0; i < taps.length; i++) for (let j = i + 1; j < taps.length; j++) {
          const a = taps[i], b = taps[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const l = Math.max(a.r.left, b.r.left), r = Math.min(a.r.right, b.r.right), t = Math.max(a.r.top, b.r.top), btm = Math.min(a.r.bottom, b.r.bottom);
          if (r - l <= 4 || btm - t <= 4) continue;
          const hit = document.elementFromPoint((l + r) / 2, (t + btm) / 2);
          const top = a.el.contains(hit) ? a.el : b.el.contains(hit) ? b.el : null;
          if (!top) continue; // something else (a modal) lies on both
          const under = top === a.el ? b.el : a.el;
          out.push(`clash: ${name(top)} lies on ${name(under)} (${(r - l) | 0}×${(btm - t) | 0} px)`);
        }
        return [...new Set(out)];
      });
      for (const c of clash) lines.push(`  ${view}: ${c}`);
    }
    found += lines.length;
    console.log(`${mapId} W${s.wave} ${s.phase}${lines.length ? '\n' + lines.join('\n') : ' – ok'}${errors.length ? `\n  errors: ${errors.join(' | ')}` : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`${found} findings (${lang}, ${W}×${H}, wave ${wave})`);
