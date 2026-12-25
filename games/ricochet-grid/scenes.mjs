// Scenes for `node scripts/shots.mjs ricochet-grid` (v0.16 "Du bist der Kern").
// Each scene gets a fresh page with an empty save; window.__game is the debug hook from src/main.js.
// A real wave as it comes: `units` = [type, stars], `sec` seconds played by the bot that dodges (tests/bots.js).
const play = (page, wave, sec, units, items = [], pick = true) => page.evaluate(async ([wave, sec, units, items, pick]) => {
  const { addUnit } = await import('./src/sim/state.js');
  const { recalc } = await import('./src/sim/mods.js');
  const { step } = await import('./src/sim/step.js');
  const { runner } = await import('./tests/bots.js');
  const g = window.__game; g.meta.runs = 1; g.pick.core = 'prisma'; g.pick.danger = 0; g.act('new');
  const s = g.state;
  s.phase = 'shop'; s.wave = wave; s.units = []; s.items = items; s.light = 23;
  for (const [t, n] of units) for (let i = 0; i < n; i++) addUnit(s, t);
  recalc(s);
  g.act('start');
  const hands = runner();
  for (let i = 0; i < sec * 60 && s.phase === 'wave'; i++) { hands(s); step(s); g.fx.tick(s); s.core.hp = Math.max(s.core.hp, 45); }
  // A moment that shows something: the core in the open, a pack on the field.
  const good = () => !pick || Math.hypot(s.rt.me.x - 600, s.rt.me.y - 420) < 230 && s.rt.alive >= Math.min(24, 8 + wave);
  for (let i = 0; i < 900 && s.phase === 'wave' && !good(); i++) { hands(s); step(s); g.fx.tick(s); s.core.hp = Math.max(s.core.hp, 45); }
  document.querySelector('.banner').classList.remove('show');
  window.__bot = setInterval(() => { hands(s); const { x, y } = s.rt.stick; g.stick.vx = x; g.stick.vy = y; s.core.hp = Math.max(s.core.hp, 45); }, 8); // it plays on while we look
}, [wave, sec, units, items, pick]);
const EARLY = [['runner', 2], ['orbiter', 1], ['gunner', 1]];
const MID = [['runner', 3], ['orbiter', 2], ['gunner', 2], ['tracer', 2], ['weaver', 1], ['pulsar', 1]];
const LATE = [['runner', 4], ['orbiter', 3], ['gunner', 3], ['tracer', 3], ['shuttle', 3], ['pulsar', 3]];
const shop = (page, offers, offer) => page.evaluate(async ([offers, offer]) => {
  const { addUnit } = await import('./src/sim/state.js');
  const { recalc } = await import('./src/sim/mods.js');
  const { toShop } = await import('./src/sim/step.js');
  const { priceOf } = await import('./src/sim/shop.js');
  const g = window.__game; g.meta.runs = 1; g.act('new');
  const s = g.state;
  s.wave = 5; s.light = 34; s.items = ['force', 'heart'];
  for (const t of ['runner', 'orbiter', 'gunner']) addUnit(s, t);
  recalc(s); toShop(s);
  s.last = { wave: 4, collected: 27, interest: 3, damage: 12 };
  s.shop.offers = offers.map(([kind, type, price]) => ({ kind, type, price: price || priceOf(s, type), sold: false }));
  g.ui.setMode('shop'); g.view.offer = offer; g.showShop(true);
}, [offers, offer]);
const OFFERS = [['unit', 'shuttle'], ['item', 'glass', 21], ['unit', 'runner'], ['unit', 'weaver']];

export default {
  // The scripted check of main.js in this window size (--vp 1180x660, --vp 844x390).
  check: async (page) => { await page.evaluate(() => window.__smoke()); },
  title: async () => {},
  // The first run: the wave waits, a ring shows the drag.
  first: async (page) => { await page.evaluate(() => window.__game.act('new')); await page.waitForTimeout(700); },
  wave3: async (page) => { await play(page, 3, 12, EARLY); await page.waitForTimeout(350); },
  wave12: async (page) => { await play(page, 12, 17, MID, ['force', 'spring', 'heart']); await page.waitForTimeout(350); },
  shop: async (page) => { await shop(page, OFFERS, 1); await page.waitForTimeout(900); },
  boss: async (page) => { await play(page, 10, 9, MID); await page.waitForTimeout(500); },
  final: async (page) => { await play(page, 20, 16, LATE, ['force', 'force']); await page.waitForTimeout(500); },
  // All eight unit types side by side on the field (colour, silhouette, trail).
  types: async (page) => { await play(page, 1, 4, ['runner', 'orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar', 'weaver', 'anchor'].slice(0, 6).map(t => [t, 1])); await page.waitForTimeout(500); },
  // The fullest wave (18): frame time, printed for the report.
  perf: async (page) => {
    await play(page, 18, 22, EARLY.concat([['tracer', 1], ['weaver', 1], ['pulsar', 1]]), [], false);
    await page.waitForTimeout(800);
    const ms = await page.evaluate(() => new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window), out = [];
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); out.push(performance.now() - a); });
      setTimeout(() => { window.requestAnimationFrame = raf; done({ out, alive: window.__game.state.rt.alive }); }, 2000);
    }));
    const v = ms.out.sort((a, b) => a - b), med = v[v.length >> 1], p95 = v[Math.floor(v.length * 0.95)];
    console.log(`     Bildzeit: Median ${med.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms, ${v.length} Frames, ${ms.alive} Gegner`);
  },
  // The acceptance run: a new run, three waves played only with a finger (touch events), nothing but taps in the shop.
  finger: async (page) => {
    await page.evaluate(() => { window.__game.act('new'); });
    const cdp = await page.context().newCDPSession(page);
    const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const base = { x: 170, y: 470 };
    await send('touchStart', [base]);
    const seen = [];
    for (let n = 0; n < 1400; n++) {
      const s = await page.evaluate(async () => {
        const g = window.__game, s = g.state;
        if (s.phase !== 'wave') return { phase: s.phase, wave: s.wave, light: s.light };
        window.__hands ??= (await import('./tests/bots.js')).runner(1);
        const keep = { ...s.rt.stick }; window.__hands(s); const v = { ...s.rt.stick }; Object.assign(s.rt.stick, keep);
        return { phase: s.phase, wave: s.wave, hp: s.core.hp, v };
      });
      if (s.phase === 'lost') throw new Error(`fell in wave ${s.wave}`);
      if (s.phase === 'wave') {
        if (s.wave > 3) break;
        if (!seen[s.wave]) { seen[s.wave] = true; await send('touchEnd', []); await send('touchStart', [base]); }
        await send('touchMove', [{ x: base.x + s.v.x * 50, y: base.y + s.v.y * 50 }]);
      } else {
        const btn = page.locator('.go-btn');
        if (!(await btn.isVisible().catch(() => false))) { await page.waitForTimeout(100); continue; }
        console.log(`     Welle ${s.wave - 1} geschafft, Licht ${s.light}`);
        if (s.wave > 3) break;
        for (const i of [0, 1, 2, 3]) {
          await page.locator(`.card[data-arg="${i}"]`).tap();
          if (await page.locator('.card.sel .buy:not(.off)').count()) await page.locator('.card.sel .buy').tap();
          await page.waitForTimeout(260);
        }
        await btn.tap();
      }
      await page.waitForTimeout(40);
    }
  },
};
