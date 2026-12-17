// POLISH (QA 08.–16.12.): text cut off or hidden in panels – HQ window with its way (Rostfluss), depot at stage III
// (Arsenal), tower window in English, end window after a defeat (Polarnacht). Measures the DOM, no screenshot:
// every visible text that an ancestor clips, that leaves the screen, or that a button covers.
// node games/supply-line/tests/cut-panels-try.mjs [lang] [shot-prefix]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CONFIG } from '../src/config.js';
import { playBot } from './helpers.js';

const [lang = 'de', shot = ''] = process.argv.slice(2);

function rostState() {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  for (const c of CONFIG.maps.rostfluss.campaign.learn ?? []) s.learned[c.id] = true;
  s.tech.depot2 = true;
  s.tech.chainB = true;
  s.gold = 5000;
  for (const [b, c, r] of [['sawmill', 10, 12], ['boltshop', 12, 12], ['depot', 12, 16], ['crossbow', 10, 17], ['crossbow', 13, 17], ['mortar', 16, 10]]) {
    const res = applyAction(s, { type: 'build', building: b, col: c, row: r });
    if (!res.ok) throw new Error(`${b} ${c},${r}: ${res.reason}`);
  }
  s.wave = 2;
  s.countdown = 60;
  return s;
}

const scenes = [];
{ // HQ with the Zeughaus at stage II, then stage III
  const s = rostState();
  const hq = s.buildings.find((b) => b.type === 'hq');
  applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 });
  scenes.push({ name: 'hq-II', save: serialize(s), select: hq.id });
  for (let i = 0; i < 3; i++) applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 });
  scenes.push({ name: `hq-${hq.level}`, save: serialize(s), select: hq.id });
}
{ // depot with the Arsenal up to its last stage
  const s = rostState();
  const d = s.buildings.find((b) => b.type === 'depot');
  d.storeOn = true;
  for (let i = 0; i < 4; i++) applyAction(s, { type: 'upgradeDepot', id: d.id, branch: 1 });
  scenes.push({ name: `depot-${d.level}`, save: serialize(s), select: d.id });
}
{ // the mortar window (English: „Steam mortar“ next to „Demolish“)
  const s = rostState();
  scenes.push({ name: 'mortar', save: serialize(s), select: s.buildings.find((b) => b.type === 'mortar').id });
}
for (const [mapId, mod, bot] of [['polarnacht', './bots-polar.js', 'BRIDGE_P'], ['kohlental', null, null]]) { // end window after a defeat
  const all = mod ? (await import(new URL(mod, import.meta.url)))[bot] : [];
  const s = playBot(all.slice(0, Math.round(all.length * 0.4)), { mapId, rules: 'campaign', spend: true });
  scenes.push({ name: `end-${mapId}-${s.phase}-W${s.wave}`, save: serialize(s), end: true });
}

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  for (const sc of scenes) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true, locale: lang === 'de' ? 'de-DE' : 'en-US' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
    }, { save: sc.save });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue|Letzte Partie|Last match/.test(x.textContent))?.click());
    await page.waitForTimeout(1200);
    if (!sc.end) {
      for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
      await page.evaluate((id) => window.__game.select(id), sc.select);
    }
    await page.waitForTimeout(3000);
    const cuts = await page.evaluate(() => {
      const out = [];
      const vis = (el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
      const shown = (el) => { for (let a = el; a; a = a.parentElement) if (!vis(a)) return false; return true; };
      const name = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
      const texts = [...document.querySelectorAll('#ui *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && shown(el));
      const btns = [...document.querySelectorAll('#ui button, #ui .btn')].filter(shown);
      for (const el of texts) {
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const cs = getComputedStyle(el);
        if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`ellipsis: ${name(el)}`);
        if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`off-screen (${r.right | 0},${r.bottom | 0}): ${name(el)}`);
        for (let a = el.parentElement; a && a.id !== 'ui'; a = a.parentElement) {
          const ac = getComputedStyle(a);
          if (ac.overflowX === 'visible' && ac.overflowY === 'visible') continue;
          const ar = a.getBoundingClientRect();
          const scrolls = /auto|scroll/.test(ac.overflowY) && a.scrollHeight > a.clientHeight + 1;
          if (!scrolls && (r.bottom > ar.bottom + 1 || r.top < ar.top - 1)) out.push(`clipped-y by .${a.className}: ${name(el)}`);
          if (r.right > ar.right + 1 || r.left < ar.left - 1) out.push(`clipped-x by .${a.className}: ${name(el)}`);
          break;
        }
        const top = (n) => { while (n.parentElement && n.parentElement.id !== 'ui') n = n.parentElement; return n; };
        for (const b of btns) {
          if (b.contains(el) || el.contains(b) || top(b) !== top(el)) continue;
          const q = b.getBoundingClientRect();
          const w = Math.min(r.right, q.right) - Math.max(r.left, q.left);
          const h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
          if (w > 2 && h > 2) out.push(`under button „${name(b).slice(0, 20)}“ ${[q.left, q.top, q.right, q.bottom].map((v) => v | 0)} .${b.className}: ${name(el)} ${[r.left, r.top, r.right, r.bottom].map((v) => v | 0)}`);
        }
      }
      if (document.querySelector('.panel.end')) out.push(`end window: ${name(document.querySelector('.panel.end'))}`);
      return [...new Set(out)];
    });
    console.log(`${sc.name}: ${cuts.length ? '\n  ' + cuts.join('\n  ') : 'nothing cut'}${errors.length ? `\n  errors: ${errors.join(' | ')}` : ''}`);
    if (shot) await page.screenshot({ path: `${shot}-${sc.name}.png` });
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
