// Scenes for `node scripts/shots.mjs ricochet-grid [scene ...] [--vp 852x393]` (release check: every screen).
// Each scene gets a fresh page with an empty save; window.__game is the hook from src/main.js.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

/** A player who has been through the guided run (most scenes start there). */
const known = (page, runs = 1) => page.evaluate((runs) => { const g = window.__game; g.meta.guided = true; g.meta.runs = runs; for (const t of ['runner', 'swarm', 'charger', 'brute', 'shooter', 'divider', 'elite', 'ram', 'anticore', 'star', 'refill', 'safe', 'hit', 'fade']) g.meta.seen[t] = true; }, runs);
// A real wave as it comes: `units` = [type, stars], `sec` seconds played by the bot that dodges (tests/bots.js).
const play = async (page, wave, sec, units, items = [], pick = true) => {
  await known(page);
  await page.evaluate(async ([wave, sec, units, items, pick]) => {
    const { addUnit } = await import('./src/sim/state.js');
    const { recalc } = await import('./src/sim/mods.js');
    const { step } = await import('./src/sim/step.js');
    const { runner } = await import('./tests/bots.js');
    const g = window.__game; g.pick.core = 'prisma'; g.pick.danger = 0; g.act('new');
    const s = g.state;
    s.phase = 'shop'; s.wave = wave; s.units = []; s.items = items; s.light = 23;
    for (const [t, n] of units) for (let i = 0; i < n; i++) addUnit(s, t);
    recalc(s);
    g.view.inShop = true; g.act('start');
    const hands = runner();
    for (let i = 0; i < sec * 60 && s.phase === 'wave'; i++) { hands(s); step(s); g.fx.tick(s); g.fx.update(1 / 60); s.core.hp = Math.max(s.core.hp, 45); }
    // A moment that shows something: the core in the open, a pack on the field.
    const good = () => !pick || Math.hypot(s.rt.me.x - 600, s.rt.me.y - 420) < 230 && s.rt.alive >= Math.min(24, 8 + wave);
    for (let i = 0; i < 900 && s.phase === 'wave' && !good(); i++) { hands(s); step(s); g.fx.tick(s); g.fx.update(1 / 60); s.core.hp = Math.max(s.core.hp, 45); }
    document.querySelector('.banner').classList.remove('show');
    window.__bot = setInterval(() => { hands(s); const { x, y } = s.rt.stick; g.stick.vx = x; g.stick.vy = y; s.core.hp = Math.max(s.core.hp, 45); }, 8); // it plays on while we look
  }, [wave, sec, units, items, pick]);
};
const EARLY = [['runner', 2], ['orbiter', 1], ['gunner', 1]];
const MID = [['runner', 3], ['orbiter', 2], ['gunner', 2], ['tracer', 2], ['weaver', 1], ['pulsar', 1]];
const LATE = [['runner', 4], ['orbiter', 3], ['gunner', 3], ['tracer', 3], ['shuttle', 3], ['pulsar', 3]];
/** The shop of wave 5 with set offers; `offer` = chosen card (-1 none), `unit` = index of a chosen own unit (-1 none). */
const shop = async (page, offers, offer, { light = 34, unit = -1 } = {}) => {
  await known(page);
  await page.evaluate(async ([offers, offer, light, unit]) => {
    const { addUnit } = await import('./src/sim/state.js');
    const { recalc } = await import('./src/sim/mods.js');
    const { toShop } = await import('./src/sim/step.js');
    const { priceOf } = await import('./src/sim/shop.js');
    const g = window.__game; g.act('new');
    const s = g.state;
    s.wave = 5; s.light = light; s.items = ['force', 'heart'];
    for (const t of ['runner', 'orbiter', 'gunner']) addUnit(s, t);
    recalc(s); toShop(s);
    s.last = { wave: 4, collected: 27, interest: 3, damage: 12, by: {}, swept: 6, boss: '', bosses: 0, down: 0 };
    [214.2, 131, 57.6].forEach((d, i) => { s.units[i].dealt = d; }); // what each unit did in the wave before
    s.shop.offers = offers.map(([kind, type, price]) => ({ kind, type, price: price || priceOf(s, type), sold: false }));
    g.ui.setMode('shop'); g.view.offer = offer; g.view.selected = unit >= 0 ? s.units[unit].id : null; g.showShop(true);
  }, [offers, offer, light, unit]);
  await page.waitForTimeout(900);
};
const OFFERS = [['unit', 'shuttle'], ['item', 'glass', 21], ['unit', 'runner'], ['unit', 'weaver']];
/** Steps of the guided first run, driven by real taps and a real finger. */
const intro = async (page, upTo) => {
  await page.locator('[data-act="new"]').tap();
  await page.waitForTimeout(900);
  if (upTo === 'goal') return;
  await page.locator('.coach .ok').tap(); // the goal waits for its yes
  await page.waitForTimeout(700);
  if (upTo === 'mate') return;
  await page.locator('.coach .ok').tap(); // and so does the own unit
  await page.waitForTimeout(2300);
  if (upTo === 'move') return;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const { width, height } = page.viewportSize(), bx = width * 0.2, by = height * 0.7;
  await touch('touchStart', [{ x: bx, y: by }]); await touch('touchMove', [{ x: bx + 50, y: by }]);
  // The bot steers the finger until the step we want stands on the plate.
  for (let n = 0; n < 700; n++) {
    const s = await page.evaluate(async () => {
      const g = window.__game, s = g.state;
      window.__hands ??= (await import('./tests/bots.js')).runner(1, 3);
      if (s.phase !== 'wave') return { id: g.guide.id(), phase: s.phase };
      const keep = { ...s.rt.stick }; window.__hands(s); const v = { ...s.rt.stick }; Object.assign(s.rt.stick, keep);
      return { id: g.guide.id(), phase: s.phase, v, wave: s.wave };
    });
    if (s.id === upTo) break;
    if (s.phase === 'wave') await touch('touchMove', [{ x: bx + s.v.x * 50, y: by + s.v.y * 50 }]);
    else if (s.id === 'pick') { await touch('touchEnd', []); await page.waitForTimeout(700); await page.locator('.card:not(.poor)').first().tap(); }
    else if (s.id === 'buy') { await page.waitForTimeout(500); await page.locator('.card.sel .buy').tap(); }
    else if (s.id === 'go') { await page.waitForTimeout(700); await page.locator('.go-btn').tap(); await touch('touchStart', [{ x: bx, y: by }]); }
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(500);
};
/** The end of a run: `wave` reached, `won` or fallen to `by`. */
const end = async (page, wave, won, by = 'charger', full = won) => {
  await known(page, 0);
  await page.evaluate(async ([wave, won, by, full]) => {
    const { addUnit } = await import('./src/sim/state.js');
    const { recalc } = await import('./src/sim/mods.js');
    const g = window.__game; g.act('new');
    const s = g.state;
    s.phase = 'shop'; s.wave = wave; s.light = full ? 12 : 41;
    for (const [t, n] of full ? [['runner', 3], ['orbiter', 3], ['gunner', 4], ['weaver', 2], ['pulsar', 2]] : [['orbiter', 1]]) for (let i = 0; i < n; i++) addUnit(s, t);
    recalc(s);
    s.stats.kills = full ? 1342 : 187; s.stats.collected = full ? 1065 : 112;
    g.view.inShop = true; g.act('start');
    if (won) s.rt.waveTick = s.rt.endTick - 2;
    else { s.last.by[by] = 38; s.last.by.runner = 21; s.core.hp = 0; }
  }, [wave, won, by, full]);
  await page.waitForTimeout(2600);
};
const manual = async (page, n) => { await page.locator('[data-act="manual"]').tap(); for (let i = 0; i < n; i++) await page.locator('.manual footer .btn.main').tap(); await page.waitForTimeout(500); };
const lookup = async (page, tab) => { await page.locator('[data-act="manual"]').tap(); await page.locator('[data-act="how"][data-tab="lookup"]').tap(); await page.locator(`[data-act="tab"][data-tab="${tab}"]`).tap(); await page.waitForTimeout(400); };

/** An 8-bit RGB PNG without an alpha channel (the store takes no transparency). `rgba` = pixels from a canvas. */
function pngRgb(rgba, size) {
  const row = size * 3 + 1, raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, o = y * row + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export default {
  // The scripted check of main.js in this window size (--vp 1180x660, --vp 852x393).
  check: async (page) => { await page.evaluate(() => window.__smoke()); },

  // ---- Title and "So spielst du"
  title: async () => {},
  titleFull: async (page) => { await known(page, 3); await page.evaluate(() => { const g = window.__game; g.meta.feats.boss = true; g.meta.cores.prisma = { best: 0, endless: 0 }; g.meta.feats.win = true; g.act('quit'); g.act('core', 'magnet'); }); await page.waitForTimeout(500); },
  titleSave: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { window.__game.act('reroll'); window.__game.act('quit'); }); await page.waitForTimeout(400); },
  manual1: (page) => manual(page, 0), manual2: (page) => manual(page, 1), manual3: (page) => manual(page, 2), manual4: (page) => manual(page, 3), manual5: (page) => manual(page, 4),
  lookupUnits: (page) => lookup(page, 'units'), lookupItems: (page) => lookup(page, 'items'), lookupEnemies: (page) => lookup(page, 'enemies'), lookupSigns: (page) => lookup(page, 'signs'),

  // ---- The guided first run, step by step
  introGoal: (page) => intro(page, 'goal'),
  introMate: (page) => intro(page, 'mate'),
  introMove: (page) => intro(page, 'move'),
  introMoveBold: async (page) => { await intro(page, 'move'); await page.waitForTimeout(7600); },
  introStop: (page) => intro(page, 'stop'),
  introDodge: (page) => intro(page, 'dodge'),
  introUnit: (page) => intro(page, 'unit'),
  introLight: (page) => intro(page, 'light'),
  introClock: (page) => intro(page, 'clock'),
  introPick: (page) => intro(page, 'pick'),
  introBuy: async (page) => { await intro(page, 'pick'); await page.waitForTimeout(700); await page.locator('.card:not(.poor)').first().tap(); await page.waitForTimeout(500); },
  introStar: (page) => intro(page, 'star'),
  introGo: (page) => intro(page, 'go'),
  introCross: (page) => intro(page, 'cross'),
  introLife: (page) => intro(page, 'life'),
  // A new enemy kind is named once.
  tip: async (page) => { await page.evaluate(() => { const g = window.__game; g.meta.guided = true; g.meta.runs = 1; g.act('new'); g.state.phase = 'shop'; g.state.wave = 3; g.view.inShop = true; g.act('start'); }); await page.waitForTimeout(1900); },

  // A boss wave says what counts (every time), in the band of the numbers.
  bossTip: async (page) => { await known(page); await page.evaluate(() => { const g = window.__game; g.act('new'); g.state.phase = 'shop'; g.state.wave = 10; g.view.inShop = true; g.act('start'); }); await page.waitForTimeout(2600); },
  // The shop after a boss wave: beaten (its light) or not – and the light that was swept up at the end.
  bossShop: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { const g = window.__game, s = g.state; s.wave = 11; s.last = { wave: 10, collected: 58, interest: 4, damage: 30, by: {}, swept: 37, boss: 'ram', bosses: 1, down: 1 }; g.showShop(false); }); await page.waitForTimeout(300); },
  bossLeft: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { const g = window.__game, s = g.state; s.wave = 11; s.last = { wave: 10, collected: 21, interest: 2, damage: 61, by: {}, swept: 4, boss: 'ram', bosses: 1, down: 0 }; g.showShop(false); }); await page.waitForTimeout(300); },
  // Before a boss wave: the button says "Boss", the list says what counts.
  bossFoes: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { const g = window.__game; g.state.wave = 10; g.showShop(false); }); await page.locator('.next').tap(); await page.waitForTimeout(400); },
  // A boss falls: the wave ends at once, its name stands for a moment, then the shop.
  bossDown: async (page) => {
    await play(page, 10, 6, MID);
    await page.evaluate(async () => {
      clearInterval(window.__bot);
      const { hurt } = await import('./src/sim/enemies.js');
      const g = window.__game, s = g.state, boss = s.rt.enemies.find(e => e.alive && e.type === 'ram');
      if (!boss) throw new Error('no boss on the field');
      hurt(s, boss, 1e6, 0);
    });
    await page.waitForTimeout(650);
  },
  // A hit on the core shows what it cost; a big light shows what it is worth; light that runs out shrinks.
  hit: async (page) => {
    await play(page, 6, 9, EARLY);
    await page.evaluate(async () => {
      const { hitCore } = await import('./src/sim/core.js');
      const g = window.__game, s = g.state, me = s.rt.me;
      [[4, 0], [1, 380], [1, 460], [12, 0]].forEach(([val, age], i) => Object.assign(s.rt.shards[40 + i], { alive: true, x: me.x - 190 + i * 110, y: me.y + 150, px: me.x - 190 + i * 110, py: me.y + 150, val, born: s.rt.waveTick - age, pull: 0 }));
      s.rt.shardTop = Math.max(s.rt.shardTop, 44); me.safe = 0; hitCore(s, 22, 'brute', me.x + 30, me.y);
    });
    await page.waitForTimeout(330);
  },
  menuShop: async (page) => { await shop(page, OFFERS, -1); await page.locator('.menu-btn').tap(); await page.waitForTimeout(500); if (!(await page.locator('.menu-sheet').count())) throw new Error('the menu must open in the shop'); },

  // ---- A run: early, middle, late, bosses
  wave3: async (page) => { await play(page, 3, 12, EARLY); await page.waitForTimeout(350); },
  wave12: async (page) => { await play(page, 12, 17, MID, ['force', 'spring', 'heart']); await page.waitForTimeout(350); },
  wave15: async (page) => { await play(page, 15, 16, LATE.slice(0, 5), ['force', 'spring', 'heart']); await page.waitForTimeout(350); },
  boss: async (page) => { await play(page, 10, 9, MID); await page.waitForTimeout(500); },
  final: async (page) => { await play(page, 20, 6, LATE.slice(0, 5)); await page.waitForTimeout(500); },
  // All eight unit types side by side on the field (colour, silhouette, trail).
  types: async (page) => { await play(page, 1, 4, ['runner', 'orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar', 'weaver', 'anchor'].slice(0, 6).map(t => [t, 1])); await page.waitForTimeout(500); },

  // ---- Shop
  shop: (page) => shop(page, OFFERS, 1),                       // an item is chosen: before → after in the values
  shopUnit: (page) => shop(page, OFFERS, 3),                   // a new unit is chosen: its place on the board
  shopStar: (page) => shop(page, OFFERS, 2),                   // one more star: 25 → 48
  shopPoor: (page) => shop(page, OFFERS, 0, { light: 9 }),     // too dear: how much is missing
  shopSell: (page) => shop(page, OFFERS, -1, { unit: 0 }),     // an own unit: what it is, what selling pays
  shopFull: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(async () => { const { addUnit } = await import('./src/sim/state.js'); const g = window.__game, s = g.state; for (const t of ['tracer', 'pulsar', 'anchor']) addUnit(s, t); s.light = 12345; g.view.offer = 3; g.showShop(false); }); await page.waitForTimeout(300); },

  // The hard check as a picture: a foreign wide font and 110 % text (what `check` runs as its second pass).
  hardShop: async (page) => { await page.evaluate(() => window.__game.harden()); await shop(page, OFFERS, 1); },
  hardStar: async (page) => { await page.evaluate(() => window.__game.harden()); await shop(page, OFFERS, 2); await page.evaluate(async () => { const { addUnit } = await import('./src/sim/state.js'); const g = window.__game, s = g.state; for (let i = 0; i < 2; i++) for (const t of ['runner', 'orbiter', 'gunner']) addUnit(s, t); g.showShop(false); }); },
  hardLost: async (page) => { await page.evaluate(() => window.__game.harden()); await end(page, 7, false); },
  hardManual: async (page) => { await page.evaluate(() => window.__game.harden()); await manual(page, 2); },
  hardIntro: async (page) => { await page.evaluate(() => window.__game.harden()); await intro(page, 'pick'); },
  hardGoal: async (page) => { await page.evaluate(() => window.__game.harden()); await intro(page, 'goal'); },

  // What the next wave brings (a tap on its signs), a line that is said once, coming back into a wave that was running.
  foes: async (page) => { await shop(page, OFFERS, -1); await page.locator('.next').tap(); await page.waitForTimeout(400); },
  shopTip: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { const g = window.__game; for (const k of ['dealt', 'star', 'prices']) delete g.meta.seen[k]; g.saver.save(g.state); g.act('quit'); g.act('resume'); }); await page.waitForTimeout(900); },
  again: async (page) => { await shop(page, OFFERS, -1); await page.evaluate(() => { const g = window.__game; g.saver.save(g.state); g.meta.inWave = g.state.wave; g.saver.saveMeta(g.meta); g.act('quit'); g.act('resume'); }); await page.waitForTimeout(900); },
  // The core as high as it gets: the numbers of the HUD stay free and fully visible.
  top: async (page) => {
    await play(page, 3, 6, EARLY);
    await page.evaluate(() => { clearInterval(window.__bot); const g = window.__game; g.state.rt.spawns.length = g.state.rt.spawnAt; for (const e of g.state.rt.enemies) e.alive = false; g.state.rt.alive = 0; window.__bot = setInterval(() => { g.stick.vx = 0.05; g.stick.vy = -1; }, 8); });
    await page.waitForTimeout(2500);
  },

  // ---- Menu, questions, ends, errors
  pause: async (page) => { await play(page, 3, 6, EARLY); await page.locator('.menu-btn').tap(); await page.waitForTimeout(500); },
  ask: async (page) => { await play(page, 3, 6, EARLY); await page.locator('.menu-btn').tap(); await page.locator('[data-tab="restart"]').tap(); await page.waitForTimeout(500); },
  lost: (page) => end(page, 7, false),
  lostEarly: (page) => end(page, 2, false, 'swarm'),
  lostBoss: (page) => end(page, 20, false, 'anticore', true),
  won: (page) => end(page, 20, true),
  error: async (page) => { await play(page, 3, 6, EARLY); await page.evaluate(() => window.__game.ui.error(false)); await page.waitForTimeout(400); },
  // Both saves broken: the game opens on its title and offers a new run.
  broken: async (page) => {
    await page.addInitScript(() => { localStorage.setItem('ricochet-grid:save', '{"saveVersion":11,"phase":"shop"'); localStorage.setItem('ricochet-grid:save-backup', '{"saveVersion":11,"units":[{"type":"dragon"}]}'); });
    await page.reload(); await page.waitForTimeout(800);
    if (!(await page.locator('[data-act="new"]').count())) throw new Error('with two broken saves the title must offer a new run');
  },
  // Upright: the hint to turn the device.
  portrait: async (page) => { const v = page.viewportSize(); await play(page, 3, 6, EARLY); await page.setViewportSize({ width: v.height, height: v.width }); await page.waitForTimeout(500); },
  // Safe areas as on an iPhone with a notch (the insets are CSS variables, here set by hand).
  notch: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--sa-l', '59px'); r.setProperty('--sa-r', '59px'); r.setProperty('--sa-b', '21px'); }); await shop(page, OFFERS, 1); await page.evaluate(() => window.__smoke); },
  notchWave: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--sa-l', '59px'); r.setProperty('--sa-r', '59px'); r.setProperty('--sa-b', '21px'); }); await play(page, 3, 8, EARLY); await page.waitForTimeout(300); },

  // ---- Measurements (printed for RELEASE.md)
  // Start: from the first byte to a title that can be tapped.
  start: async (page) => {
    await page.reload({ waitUntil: 'commit' });
    const t0 = Date.now();
    await page.locator('[data-act="new"]').waitFor();
    console.log(`     Start bis bedienbar: ${Date.now() - t0} ms`);
  },
  // The fullest wave (18): frame time.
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
  // 30 minutes of game time: bots play run after run through the real loop, every frame is drawn, shops and end sheets
  // are built. Memory after a forced clean-up every 5 minutes, and the number of DOM nodes. The page's frame clock is
  // pumped by hand (16.7 ms per frame), so half an hour takes a few minutes.
  soak: async (page) => {
    await known(page, 3);
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async () => {
      const { runner, goodShop } = await import('./tests/bots.js');
      const hands = runner(1), buy = goodShop(), g = window.__game, queue = [];
      let now = performance.now();
      window.requestAnimationFrame = (cb) => queue.push(cb);
      performance.now = () => now;
      window.__runs = 0; window.__wins = 0;
      const bot = () => {
        const s = g.state;
        if (g.sheet === 'end') { if (document.querySelector('.sheet [data-act="new"]')) { window.__runs++; if (s.phase === 'won') window.__wins++; g.act('new'); } return; }
        if (s.phase === 'wave') { hands(s); g.stick.vx = s.rt.stick.x; g.stick.vy = s.rt.stick.y; }
        else if (s.phase === 'shop' && g.view.inShop) { buy(s); g.showShop(false); g.act('start'); }
      };
      /** Plays `seconds` of game time; real timers (the breath before the shop, the end scene) get their turn in between. */
      window.__pump = async (seconds) => {
        for (let f = 0; f < seconds * 60; f++) {
          now += 1000 / 60; bot();
          for (const cb of queue.splice(0)) cb(now);
          const s = g.state;
          if (s.phase !== 'wave' && !g.view.inShop) await new Promise(r => setTimeout(r, 30)); // a timer of the game is due
          else if (f % 120 === 0) await new Promise(r => setTimeout(r, 0));
        }
      };
      g.act('new');
    });
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    for (let min = 0; min <= 30; min += 5) {
      if (min) for (let i = 0; i < 10; i++) await page.evaluate(() => window.__pump(30)).catch((e) => { console.log(`     pump: ${e.message.split('\n')[0]}`); throw e; });
      const mb = await heap(), dom = await page.evaluate(() => [document.getElementsByTagName('*').length, window.__runs, window.__game.state.wave, window.__wins]);
      console.log(`     ${min} min Spielzeit: ${mb.toFixed(2)} MB, ${dom[0]} DOM-Knoten, ${dom[1]} Partien beendet (${dom[3]} gewonnen), Welle ${dom[2]}`);
    }
  },
  // Draws the app icon in three sizes and writes them as PNG without an alpha channel (icon-1024, -512, -180).
  icon: async (page) => {
    for (const size of [1024, 512, 180]) {
      const data = await page.evaluate(async (size) => {
        const { drawAppIcon } = await import('./src/render.js');
        const c = document.createElement('canvas'); c.width = c.height = size;
        drawAppIcon(c);
        if (size === 1024) { c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;height:100vh;width:auto'; document.body.appendChild(c); }
        const px = c.getContext('2d').getImageData(0, 0, size, size).data;
        let s = ''; for (let i = 0; i < px.length; i += 8192) s += String.fromCharCode(...px.subarray(i, i + 8192));
        return btoa(s);
      }, size);
      writeFileSync(new URL(`./icon-${size}.png`, import.meta.url), pngRgb(Buffer.from(data, 'base64'), size));
    }
  },
  // The acceptance run: the guided first run and two waves more, played only with a finger (touch events), nothing but taps in the shop.
  finger: async (page) => {
    await page.locator('[data-act="new"]').tap();
    const cdp = await page.context().newCDPSession(page);
    const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const base = { x: 170, y: 470 };
    await page.waitForTimeout(3000);
    await send('touchStart', [base]);
    const seen = [];
    for (let n = 0; n < 1600; n++) {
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
        await send('touchMove', [{ x: base.x + (s.v.x || 0.6) * 50, y: base.y + s.v.y * 50 }]);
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
