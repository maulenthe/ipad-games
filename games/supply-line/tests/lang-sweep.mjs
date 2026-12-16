// Tool (SL-Lead 16.12., App Store DE + EN): plays the main bot of every map (tests/lesson-margins.mjs) to a middle and a
// late wave, loads the match in the browser and opens the wave preview and the panel of every building type in the
// match. Prints per map: console errors, German words left in English text, and texts that run out of their box.
// node games/supply-line/tests/lang-sweep.mjs [lang=en] [map,map…]   (SHOT=dir: one picture per finding)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';
import { waveCount } from '../src/sim/waves.js';

const [lang = 'en', only] = process.argv.slice(2);
const maps = [];
for (const [map, , orders, opts] of ROWS) if (!maps.some((m) => m.map === map) && (!only || only.split(',').includes(map))) maps.push({ map, orders, opts });

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
const GERMAN = /[äöüÄÖÜß]|\b(und|oder|nicht|mit|der|die|das|Welle|Wellen|Turm|Türme|baue|bleibt|fehlt|Nachschub|Armbrust|Mörser|Depot-Lager|kein|keine|jetzt|hält)\b/;
let total = 0;
try {
  for (const { map, orders, opts } of maps) {
    const n = waveCount({ mapId: map, rules: opts.rules });
    const E = Number(process.env.ENDLESS ?? 0); // ENDLESS=8: endless, 8 waves after the last one
    for (const until of E ? [n + E] : [Math.round(n * 0.45), n - 2]) {
      let s;
      try { s = playBot(orders, { ...opts, untilWave: until, endless: !!E, milestone: E ? (st) => st.milestoneOffer?.ids?.[0] : null }); } catch (e) { console.log(map, until, 'bot error', e.message); continue; }
      if (s.phase !== 'build') { console.log(map, until, `phase ${s.phase}, skipped`); continue; }
      if (!E) s.mode = 'campaign';
      const save = serialize(s);
      const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.addInitScript(({ save }) => {
        localStorage.clear();
        localStorage.setItem('supply-line:save', save);
        localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
      }, { save });
      await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
      await page.waitForFunction(() => !!window.__game);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
      await page.waitForTimeout(800);
      const found = [];
      const scan = (where) => page.evaluate(({ where, german, lang }) => {
        const re = new RegExp(german);
        const out = [];
        const seen = new Set();
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
          if (el.closest('[hidden], .hidden')) continue;
          const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' ').trim();
          if (lang === 'en' && own && re.test(own) && !seen.has(own)) { seen.add(own); out.push(`${where} DE: „${own.slice(0, 90)}“`); }
          const cs = getComputedStyle(el);
          const clipX = el.scrollWidth > el.clientWidth + 1 && /hidden|clip/.test(cs.overflowX) && own;
          const clipE = cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1;
          if ((clipX || clipE) && !seen.has(`c${own}`)) { seen.add(`c${own}`); out.push(`${where} CLIP ${el.className || el.tagName}: „${(own || el.textContent).trim().slice(0, 70)}“`); }
          if (own && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1) && cs.position !== 'static' && !seen.has(`o${own}`)) {
            seen.add(`o${own}`); out.push(`${where} OFFSCREEN ${el.className || el.tagName}: „${own.slice(0, 60)}“`);
          }
        }
        return out;
      }, { where, german: GERMAN.source, lang });
      // cards first (learn cards come after loading)
      for (let i = 0; i < 4; i++) {
        found.push(...await scan('card'));
        const closed = await page.evaluate(() => { const b = document.querySelector('.card .btn.primary, .modal .btn.primary'); b?.click(); return !!b; });
        if (!closed) break;
        await page.waitForTimeout(300);
      }
      await page.waitForTimeout(5000); // the forecast runs
      found.push(...await scan('build'));
      await page.evaluate(() => document.querySelector('.preview-mini')?.click());
      await page.waitForTimeout(400);
      found.push(...await scan('preview'));
      if (process.env.DEBUG) console.log('   preview:', await page.evaluate(() => document.querySelector('.preview')?.innerText.replace(/\s+/g, ' ').slice(0, 300)));
      const types = await page.evaluate(() => [...new Set(window.__game.state.buildings.map((b) => b.type))]);
      for (const type of types) {
        await page.evaluate((type) => window.__game.select(window.__game.state.buildings.find((b) => b.type === type).id), type);
        await page.waitForTimeout(250);
        found.push(...await scan(`panel ${type}`));
        if (process.env.DEBUG) console.log('   panel', type, await page.evaluate(() => document.querySelector('.info:not(.hidden)')?.innerText.replace(/\s+/g, ' ').slice(0, 160)));
      }
      const uniq = [...new Set(found)];
      total += uniq.length + errors.length;
      console.log(`${map} W${s.wave}: ${uniq.length} Befunde${errors.length ? `, errors: ${[...new Set(errors)].join(' | ').slice(0, 300)}` : ''}`);
      for (const f of uniq) console.log('   ', f);
      if (process.env.SHOT && uniq.length) await page.screenshot({ path: `${process.env.SHOT}/${map}-${s.wave}.png` });
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`total ${total}`);
