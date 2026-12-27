// Scenes for `node scripts/shots.mjs hub-tycoon`. window.__game is the debug hook from src/main.js.
// Fingers are real touch events of the browser, no dispatch.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

/** An 8-bit RGB PNG without an alpha channel (the store takes no transparency). `rgba` = pixels from a canvas. */
function pngRgb(rgba, size) {
  const row = size * 3 + 1; const raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; const o = y * row + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const cdpOf = new WeakMap();
async function finger(page) {
  if (!cdpOf.has(page)) cdpOf.set(page, await page.context().newCDPSession(page));
  const cdp = cdpOf.get(page);
  return (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1 }] : [] });
}
export async function drag(page, from, to, release = true) {
  const send = await finger(page);
  await send('touchStart', from);
  for (let i = 1; i <= 12; i++) {
    await send('touchMove', [from[0] + (to[0] - from[0]) * i / 12, from[1] + (to[1] - from[1]) * i / 12]);
    await page.waitForTimeout(14);
  }
  if (release) await send('touchEnd');
  await page.waitForTimeout(60);
}
const city = (page, id) => page.evaluate((c) => { const p = window.__game.fit.at[c]; return [p.x, p.y]; }, id);
/** A point on the route with no aircraft under the finger. */
const onRoute = (page, id) => page.evaluate(async (r) => {
  const { onArc, pickPlane } = await import('./src/view.js'); const g = window.__game;
  const route = g.state.routes.find((x) => x.id === r); const spots = [0.5, 0.35, 0.65].map((t) => onArc(g.fit, route.a, route.b, t));
  const p = spots.find((q) => !pickPlane(g.state, g.fit, q.x, q.y)) ?? spots[0]; return [p.x, p.y];
}, id);
const planeAt = (page, id) => page.evaluate(async (n) => {
  const { planeOnScreen } = await import('./src/view.js'); const g = window.__game;
  const p = planeOnScreen(g.state, g.fit, g.state.planes.find((x) => x.id === n), { x: 0, y: 0, angle: 0 }); return [p.x, p.y];
}, id);
const must = async (page, what, f, arg) => { if (!(await page.evaluate(f, arg))) throw new Error(what); };
const tapText = async (page, text) => {
  const box = await page.locator('.modal.open button', { hasText: text }).first().boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(250);
};
/** Tap a button by its data-act (the n-th one that is on the screen). */
const tapAct = async (page, act, n = 0) => {
  const box = await page.locator(`[data-act="${act}"]:visible`).nth(n).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(250);
};
const wait = (page, ms) => page.waitForTimeout(ms);
/** A player who knows the game: the guided flight is behind them, every tip is said. `stars`: stars per level id. */
const knows = (page, stars = {}) => page.evaluate((st) => { const g = window.__game; g.career = { stars: st, learned: true }; g.learn(); g.ui.openHome(); }, stars).then(() => wait(page, 150));
const LEVELS = ['scenario', 'network', 'alpine', 'transatlantic', 'hub', 'europe'];
const starsFor = (n, each = [3, 2, 3, 1, 2, 3]) => Object.fromEntries(LEVELS.slice(0, n).map((id, i) => [id, each[i]]));
/** Let the game run for `sec` seconds of its own clock, fast: the picture is drawn once at the end. */
const run = (page, sec) => page.evaluate(async (sec) => {
  const { step } = await import('./src/sim/state.js'); const g = window.__game;
  for (let i = 0; i < sec * 30 && !g.state.over && !g.state.choice; i++) step(g.state, 1 / 30);
}, sec).then(() => wait(page, 200));

const connect = async (page, a, b) => drag(page, await city(page, a), await city(page, b));

/** The bot plays a level up to `sec`, until a ring passes `ring`, or until the weekend (`ring` null); then the picture is live and paused. */
const played = (page, level, sec, seed = 3, ring = 2, every = 60) => page.evaluate(async ([level, sec, seed, ring, every]) => {
  const { activeMove } = await import('./tests/bots.js');
  const { createGame, step } = await import('./src/sim/state.js');
  const done = (s) => (ring === null ? s.choice : Object.values(s.cities).some((c) => c.ring > ring));
  const g = window.__game; const s = createGame(level, seed); g.learn(); g.ui.close();
  for (let i = 0; i < sec * 30 && !s.over && !(i > 900 && done(s)); i++) { if (i % every === 0) activeMove(s); step(s, 1 / 30); }
  g.state = s; if (!g.paused) document.querySelector('[data-act="pause"]').click();
}, [level, sec, seed, ring, every]).then(() => page.waitForTimeout(400));

const scenes = {
  // The scripted check of main.js in this window size (--vp 1180x660).
  check: async (page) => { await page.evaluate(() => window.__smoke()); await wait(page, 300); },
  // --- Title and career -------------------------------------------------------------------------------------------
  title: async (page) => { await wait(page, 300); },
  titleKnown: async (page) => { await knows(page, starsFor(2)); },
  career0: async (page) => { await knows(page); await tapAct(page, 'career'); await wait(page, 300); },
  career1: async (page) => { await knows(page, starsFor(1)); await tapAct(page, 'career'); await wait(page, 300); },
  career2: async (page) => { await knows(page, starsFor(2)); await tapAct(page, 'career'); await wait(page, 300); },
  career3: async (page) => { await knows(page, starsFor(3)); await tapAct(page, 'career'); await wait(page, 300); },
  career4: async (page) => { await knows(page, starsFor(4)); await tapAct(page, 'career'); await wait(page, 300); },
  career5: async (page) => { await knows(page, starsFor(5)); await tapAct(page, 'career'); await wait(page, 300); },
  career6: async (page) => { await knows(page, starsFor(6)); await tapAct(page, 'career'); await wait(page, 300); },
  careerPerfect: async (page) => { await knows(page, starsFor(6, [3, 3, 3, 3, 3, 3])); await tapAct(page, 'career'); await wait(page, 300); },
  // The X at the top right leads back to the title.
  careerX: async (page) => { await scenes.career6(page); await tapAct(page, 'close'); await must(page, 'Das X führt nicht zum Titel', () => window.__game.ui.kind === 'home'); },
  // The moment after a win: the new part rises (seen half way).
  careerGrow: async (page) => { await knows(page, starsFor(2)); await page.evaluate(() => window.__game.ui.openCareer(1)); await wait(page, 700); },

  // --- The guided first flight, with a real finger ---------------------------------------------------------------
  intro1: async (page) => { await tapAct(page, 'play'); await wait(page, 600); },
  intro2: async (page) => { await tapAct(page, 'play'); await wait(page, 6100); },
  introNudge: async (page) => { await tapAct(page, 'play'); await wait(page, 14400); },
  intro3: async (page) => { await tapAct(page, 'play'); await wait(page, 5300); await connect(page, 'BER', 'PAR'); await wait(page, 2500); },
  intro4: async (page) => { await tapAct(page, 'play'); await wait(page, 5300); await connect(page, 'BER', 'PAR'); await page.waitForFunction(() => window.__game.guide.id === 'shape', null, { timeout: 30000 }); await wait(page, 700); },
  intro5: async (page) => { await introTo(page, 'city'); await wait(page, 900); },
  introWeekend: async (page) => { await introTo(page, 'weekend'); await wait(page, 400); },
  intro6: async (page) => { await introTo(page, 'park'); await wait(page, 1000); },
  intro7: async (page) => { await introTo(page, 'ring'); await wait(page, 1000); },
  intro8: async (page) => { await introTo(page, 'lose'); await wait(page, 500); },
  introStars: async (page) => { await introTo(page, 'stars'); await wait(page, 500); },
  intro9: async (page) => { await introTo(page, 'win'); await wait(page, 500); },
  introEnd: async (page) => { await introTo(page, 'end'); await wait(page, 500); },

  // --- Every level, early and late (the bot plays, the picture is paused) -----------------------------------------
  l1early: async (page) => { await played(page, 'scenario', 28, 3); }, l1late: async (page) => { await played(page, 'scenario', 180, 4, 0.55, 420); },
  l2early: async (page) => { await played(page, 'network', 33, 3); }, l2late: async (page) => { await played(page, 'network', 190, 3, 0.5); },
  l3early: async (page) => { await played(page, 'alpine', 30, 2); }, l3late: async (page) => { await played(page, 'alpine', 200, 2, 0.45, 300); },
  l4early: async (page) => { await played(page, 'transatlantic', 30, 3); }, l4late: async (page) => { await played(page, 'transatlantic', 200, 3, 0.5); },
  l5early: async (page) => { await played(page, 'hub', 30, 4); }, l5late: async (page) => { await played(page, 'hub', 200, 4, 0.5); },
  l6early: async (page) => { await played(page, 'europe', 30, 3); }, l6late: async (page) => { await played(page, 'europe', 200, 3, 0.5); },
  // The shortest route (Copenhagen–Berlin): full halls at both ends, then both over.
  shortRoute: async (page) => {
    await played(page, 'network', 100, 3, 9);
    await page.evaluate(() => {
      const g = window.__game; const s = g.state;
      g.dispatch({ type: 'openRoute', a: 'BER', b: 'CPH' }); g.dispatch({ type: 'openRoute', a: 'BER', b: 'PAR' }); g.dispatch({ type: 'openRoute', a: 'LON', b: 'PAR' });
      for (const [id, n, ring] of [['BER', 13, 0.3], ['CPH', 10, 0], ['LON', 8, 0], ['PAR', 10, 0]]) { s.cities[id].waiting = Array.from({ length: n }, (_, i) => Object.keys(s.cities).filter((c) => c !== id)[i % 4]); s.cities[id].ring = ring; }
      if (!g.paused) document.querySelector('[data-act="pause"]').click();
    });
    await wait(page, 500);
  },
  // Can the travellers be counted at a glance? Halls of 10, 14 and 22 seats: almost full, full, and over.
  fullHall: async (page) => {
    await played(page, 'europe', 120, 3);
    await page.evaluate(() => {
      const s = window.__game.state; const ids = Object.keys(s.cities);
      const fill = (id, n) => { s.cities[id].waiting = Array.from({ length: n }, (_, i) => ids.filter((c) => c !== id)[i % (ids.length - 1)]); s.cities[id].ring = 0; };
      s.cities.ROM.terminal = 2; s.cities.VIE.terminal = 1;
      fill('ZRH', 10); fill('BCN', 9); fill('PAR', 10); fill('ROM', 21); fill('VIE', 16);
      if (s.cities.LIS) { fill('LIS', 13); s.cities.LIS.ring = 0.86; }
    });
    await wait(page, 500);
  },
  // The first seconds of level 3: the till is explained, then the first buy.
  moneyTip: async (page) => { await knows(page); await page.evaluate(() => { const g = window.__game; g.career.tips = { empty: true, ring: true }; g.start('alpine', 5); }); await wait(page, 5600); },
  buyTip: async (page) => { await knows(page); await page.evaluate(() => { const g = window.__game; g.career.tips = { empty: true, ring: true, cash: true }; g.start('alpine', 5); }); await wait(page, 300); await connect(page, 'ZRH', 'PAR'); await wait(page, 1500); },
  shopPoor: async (page) => { await played(page, 'transatlantic', 60, 3); await page.evaluate(() => { window.__game.state.cash = 12; }); await wait(page, 300); await tapAct(page, 'buy', 1); },
  shopFull: async (page) => { await played(page, 'europe', 60, 3); await page.evaluate(() => { const g = window.__game; g.state.cash = 98765; for (let i = 0; i < 3; i++) g.dispatch({ type: 'buyPlane', plane: 'jumbo' }); }); await wait(page, 500); },
  rushTip: async (page) => {
    await knows(page); await page.evaluate(() => { const g = window.__game; g.career.tips.rush = false; g.start('network', 5); }); await wait(page, 300);
    await connect(page, 'LON', 'PAR'); await connect(page, 'PAR', 'BER');
    await page.waitForFunction(() => window.__game.state.rush, null, { timeout: 60000 }); await wait(page, 1300);
  },
  // Level 5: the guide shows where to tap; a real finger taps and builds.
  buildTip: async (page) => {
    await knows(page); await page.evaluate(() => { const g = window.__game; g.career.tips.build = false; g.start('hub', 5); }); await wait(page, 300);
    await connect(page, 'MUC', 'LON');
    await page.evaluate(() => { window.__game.state.cities.MUC.waiting = Array(9).fill('ROM'); }); await wait(page, 1500);
  },
  yard: async (page) => {
    await played(page, 'hub', 150, 4, 0.2);
    await page.evaluate(() => { window.__game.state.cash = 120; });
    const id = await page.evaluate(() => { const g = window.__game; return Object.keys(g.state.cities).find((c) => !g.state.cities[c].runway); });
    await page.touchscreen.tap(...await city(page, id)); await wait(page, 300);
  },
  build: async (page) => {
    await scenes.yard(page);
    for (const what of ['runway', 'terminal']) { const box = await page.locator(`.yard.show [data-what="${what}"]`).boundingBox(); await page.touchscreen.tap(box.x + 40, box.y + 20); await wait(page, 250); }
    await must(page, 'Nicht ausgebaut', () => Object.values(window.__game.state.cities).some((c) => c.runway === 1 && c.terminal > 0));
    await wait(page, 600);
  },
  weekend: async (page) => { await played(page, 'network', 60, 3, null); await wait(page, 300); },
  weekendMoney: async (page) => { await played(page, 'alpine', 60, 3, null); await wait(page, 300); },
  routeChip: async (page) => { await played(page, 'scenario', 60, 3); const id = await page.evaluate(() => window.__game.state.routes[0].id); await page.touchscreen.tap(...await onRoute(page, id)); await wait(page, 300); },
  // --- Menu, questions, manual -------------------------------------------------------------------------------------
  menu: async (page) => { await played(page, 'alpine', 60, 2); await tapAct(page, 'menu'); },
  ask: async (page) => { await played(page, 'alpine', 60, 2); await tapAct(page, 'menu'); await tapAct(page, 'restart'); },
  manual1: (page) => manual(page, 0), manual2: (page) => manual(page, 1), manual3: (page) => manual(page, 2), manual4: (page) => manual(page, 3), manual5: (page) => manual(page, 4),
  lookupSigns: (page) => lookup(page, 'signs'), lookupCities: (page) => lookup(page, 'cities'), lookupPlanes: (page) => lookup(page, 'planes'), lookupBuild: (page) => lookup(page, 'build'), lookupPerks: (page) => lookup(page, 'perks'),
  // --- Ends ----------------------------------------------------------------------------------------------------------
  won: async (page) => { await ended(page, 'network', true, 0.41); },
  won6: async (page) => { await ended(page, 'europe', true, 0.41); },
  won3: async (page) => { await ended(page, 'scenario', true, 0.12); },
  wonGrow: async (page) => { await ended(page, 'network', true, 0.41); await tapAct(page, 'next'); await wait(page, 2200); },
  lost: async (page) => { await ended(page, 'alpine', false); },
  lostNoWay: async (page) => { await knows(page, starsFor(1)); await page.evaluate(() => { const g = window.__game; g.start('network', 5); }); await connect(page, 'LON', 'PAR'); await page.evaluate(() => { const s = window.__game.state; s.cities.BER.waiting = Array(11).fill('LON'); s.cities.BER.ring = 0.985; }); await page.waitForFunction(() => window.__game.ui.kind === 'end', null, { timeout: 20000 }); await wait(page, 400); },
  // A save that can be read but breaks the game: the error sheet, and after the second time the level is gone.
  broken: async (page) => { await played(page, 'alpine', 40, 2); await page.evaluate(() => { window.__game.state.planes[0].type = 'zeppelin'; document.querySelector('[data-act="pause"]').click(); }); await wait(page, 600); },
  // (That the level is dropped after two crashes is proved in tests/release.test.js; this is the sheet the player sees then.)
  dropped: async (page) => { await page.evaluate(() => { const g = window.__game; g.ui.openError(true, () => g.ui.openHome()); }); await wait(page, 300); },
  portrait: async (page) => { await played(page, 'scenario', 60, 3); await page.evaluate(() => document.querySelector('[data-act="pause"]').click()); await page.setViewportSize({ width: 820, height: 1180 }); await wait(page, 500); },
  // --- The same with a foreign, wide font and 110 % type ---------------------------------------------------------------
  hardShop: async (page) => { await page.evaluate(() => window.__game.harden()); await scenes.shopFull(page); },
  hardYard: async (page) => { await page.evaluate(() => window.__game.harden()); await scenes.yard(page); await page.evaluate(() => { window.__game.state.cash = 3; }); await wait(page, 300); },
  hardMenu: async (page) => { await page.evaluate(() => window.__game.harden()); await scenes.menu(page); },
  hardManual: async (page) => { await page.evaluate(() => window.__game.harden()); await manual(page, 2); },
  hardLookup: async (page) => { await page.evaluate(() => window.__game.harden()); await lookup(page, 'signs'); },
  hardCareer: async (page) => { await page.evaluate(() => window.__game.harden()); await scenes.career6(page); },
  hardLost: async (page) => { await page.evaluate(() => window.__game.harden()); await ended(page, 'alpine', false); },
  hardIntro: async (page) => { await page.evaluate(() => window.__game.harden()); await scenes.introNudge(page); },
  // --- Real fingers ------------------------------------------------------------------------------------------------
  // Draw two routes, move an aircraft in the air by dragging and by two taps.
  touch: async (page) => {
    await knows(page); await tapAct(page, 'play');
    await connect(page, 'BER', 'PAR');
    await must(page, 'Route BER-PAR fehlt', () => window.__game.state.routes.length === 1 && window.__game.state.planes[0].route !== null);
    await page.waitForFunction(() => window.__game.state.cities.MUC, null, { timeout: 30000 });
    await connect(page, 'BER', 'MUC');
    await must(page, 'Route BER-MUC fehlt', () => window.__game.state.routes.length === 2);
    await page.waitForFunction(() => { const p = window.__game.state.planes[0]; return p.to && p.t > 0.3 && p.t < 0.6; }, null, { timeout: 30000 });
    const [first, second] = await page.evaluate(() => window.__game.state.routes.map((r) => r.id));
    const plane = await page.evaluate(() => window.__game.state.planes[0].id);
    await drag(page, await planeAt(page, plane), await onRoute(page, second));
    await must(page, 'Flugzeug nicht umgesetzt', (r) => window.__game.state.planes[0].route === r, second);
    await page.touchscreen.tap(...await planeAt(page, plane)); await wait(page, 80);
    await page.touchscreen.tap(...await onRoute(page, first)); await wait(page, 80);
    await must(page, 'Zwei Tipps setzen nicht um', (r) => window.__game.state.planes[0].route === r, first);
  },
  // One route, then waiting: the level is lost, by the real clock of the page at double speed.
  loseReal: async (page) => {
    await knows(page); await tapAct(page, 'play');
    await connect(page, 'BER', 'PAR');
    await tapAct(page, 'speed');
    for (let i = 0; i < 240 && !(await page.evaluate(() => window.__game.state.over)); i++) {
      await wait(page, 500);
      if (await page.evaluate(() => Boolean(window.__game.state.choice))) await page.locator('.card').first().tap({ timeout: 2000 }).catch(() => {});
    }
    await must(page, 'Warten verliert nicht', () => window.__game.state.over && !window.__game.state.over.won);
    await wait(page, 400);
  },
  // A whole level won with fingers only: the bot's idea of the next move, carried out by touch at double speed. WIN=<level id> picks the level.
  winReal: async (page) => {
    const level = process.env.WIN || 'scenario';
    await knows(page, starsFor(LEVELS.indexOf(level)));
    await tapAct(page, 'play');
    await tapAct(page, 'speed');
    for (let i = 0; i < 1200; i++) {
      const next = await page.evaluate(async () => {
        const { nextMove, buildMove } = await import('./tests/bots.js');
        const g = window.__game; const s = g.state;
        if (s.over) return { type: 'over' };
        if (s.choice) return g.ui.kind === 'weekend' ? { type: 'weekend', index: nextMove(s).index } : null;
        return buildMove(s) ?? nextMove(s);
      });
      if (next?.type === 'over') break;
      if (next?.type === 'weekend') { await wait(page, 250); await page.locator('.card').nth(next.index).tap({ timeout: 2000 }).catch(() => {}); }
      else if (next?.type === 'openRoute') await connect(page, next.a, next.b);
      else if (next?.type === 'buyPlane') await page.locator(`[data-act="buy"][data-type="${next.plane}"]`).tap({ timeout: 2000 }).catch(() => {});
      else if (next?.type === 'build') {
        if (!(await page.locator('.yard.show').count())) { await page.touchscreen.tap(...await city(page, next.city)); await wait(page, 200); }
        if (await page.evaluate((c) => window.__game.view.city === c, next.city)) await page.locator(`.yard.show [data-what="${next.what}"]`).tap({ timeout: 2000 }).catch(() => {});
        else await page.touchscreen.tap(...await city(page, next.city)); // another sheet was open: close it
      } else if (next?.type === 'movePlane') {
        const parked = page.locator(`[data-plane="${next.plane}"]`);
        const box = await parked.count() ? await parked.boundingBox() : null;
        const from = box ? [box.x + 28, box.y + 28] : await planeAt(page, next.plane);
        await drag(page, from, await onRoute(page, next.route));
      }
      await wait(page, 300);
    }
    await must(page, `${level} nicht gewonnen`, (id) => window.__game.state.over?.won && window.__game.career.stars[id] > 0, level);
    await wait(page, 400);
    console.log(`     ${level}: ${await page.evaluate(() => { const s = window.__game.state; return `${s.over.stars} Sterne, ${Math.round(s.time)} s, Ring bis ${Math.floor(s.peak * 100)} %`; })}`);
  },
  // --- Measurements --------------------------------------------------------------------------------------------------
  // Start to a title that can be tapped.
  start: async (page) => {
    const t = await page.evaluate(() => new Promise((done) => { const t0 = performance.timeOrigin; const f = () => (document.querySelector('.home [data-act="play"]') ? done(performance.now()) : requestAnimationFrame(f)); f(); void t0; }));
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const img = performance.getEntriesByType('resource').find((r) => r.name.includes('atlas')); return [n.responseStart, n.loadEventEnd, img ? img.responseEnd : 0, img ? img.transferSize : 0]; });
    console.log(`     Titel tippbar spätestens nach ${Math.round(t)} ms (gemessen nach dem Laden), Seite geladen nach ${Math.round(nav[1])} ms, Gemälde da nach ${Math.round(nav[2])} ms (${Math.round(nav[3] / 1024)} KB)`);
  },
  // The heaviest picture: level 6 late, every airport full, at double sharpness. Median and 95 % of 600 frames.
  perf: async (page) => {
    await played(page, 'europe', 205, 3, 2);
    await page.evaluate(() => { const g = window.__game; const s = g.state; for (const id in s.cities) s.cities[id].waiting = Array(18).fill(Object.keys(s.cities).find((c) => c !== id)); if (g.paused) document.querySelector('[data-act="pause"]').click(); });
    const stats = await page.evaluate(() => new Promise((done) => {
      const g = window.__game; const times = []; let last = 0;
      const f = () => {
        if (g.frameMs !== last) { last = g.frameMs; }
        const t0 = performance.now(); g.ui.update(g.state, g.view); const draw = performance.now() - t0; void draw;
        times.push(g.frameMs);
        if (times.length < 600) requestAnimationFrame(f); else { times.sort((a, b) => a - b); done([times[300], times[570], g.state.planes.length, g.state.routes.length, Object.keys(g.state.cities).length]); }
      };
      requestAnimationFrame(f);
    }));
    console.log(`     Bildzeit (geglättet): Median ${stats[0].toFixed(2)} ms, 95 % unter ${stats[1].toFixed(2)} ms · ${stats[2]} Flugzeuge, ${stats[3]} Routen, ${stats[4]} Flughäfen`);
  },
  // 30 minutes of game time through the real loop with the bot at the wheel: heap and DOM nodes every 5 minutes.
  soak: async (page) => {
    const cdp = await page.context().newCDPSession(page);
    await knows(page);
    await page.evaluate(async () => {
      const { activeMove } = await import('./tests/bots.js');
      const { step } = await import('./src/sim/state.js');
      const g = window.__game; const ids = ['scenario', 'network', 'alpine', 'transatlantic', 'hub', 'europe'];
      window.__runs = 0; window.__wins = 0; let n = 0;
      g.start(ids[0], 1);
      // One minute of game time: 1,800 steps, a bot move every 2 s, and every 6th step a whole frame of the real loop.
      window.__pump = (minutes) => new Promise((done) => {
        let left = minutes * 1800;
        const go = () => {
          for (let i = 0; i < 180 && left > 0; i++, left--) {
            const s = g.state;
            if (s.over) { window.__runs += 1; if (s.over.won) window.__wins += 1; n += 1; g.start(ids[n % ids.length], n + 1); continue; }
            if (g.ui.modalOpen) g.ui.close();
            if (left % 60 === 0) activeMove(s);
            step(s, 1 / 30);
          }
          if (left > 0) requestAnimationFrame(go); else done();
        };
        go();
      });
    });
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    for (let min = 0; min <= 30; min += 5) {
      if (min) await page.evaluate(() => window.__pump(5));
      const mb = await heap(); const dom = await page.evaluate(() => [document.getElementsByTagName('*').length, window.__runs, window.__wins, window.__game.state.level]);
      console.log(`     ${min} min Spielzeit: ${mb.toFixed(2)} MB, ${dom[0]} DOM-Knoten, ${dom[1]} Level beendet (${dom[2]} gewonnen), jetzt ${dom[3]}`);
    }
  },

  // Draws the app icon in three sizes and writes them as PNG without an alpha channel (icon-1024, -512, -180).
  icon: async (page) => {
    for (const size of [1024, 512, 180]) {
      const data = await page.evaluate(async (size) => {
        const { drawAppIcon } = await import('./src/pictures.js');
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
};

async function manual(page, at) { await tapAct(page, 'manual'); for (let i = 0; i < at; i++) await tapAct(page, 'next'); await wait(page, 300); }
async function lookup(page, tab) { await tapAct(page, 'manual'); const box = await page.locator(`[data-act="tab"][data-tab="${tab}"]`).boundingBox(); await page.touchscreen.tap(box.x + 20, box.y + 20); await wait(page, 400); }
/** The end of a level as the game shows it: the bot plays to the last moment, the last travellers arrive (or the ring closes) in the running game. */
async function ended(page, level, won, peak = 0.5) {
  await knows(page, starsFor(LEVELS.indexOf(level)));
  await page.evaluate(async ([level, won, peak]) => {
    const { activeMove, passiveMove } = await import('./tests/bots.js');
    const { createGame, step, levelOf } = await import('./src/sim/state.js');
    const g = window.__game; const s = createGame(level, 3); g.ui.close();
    let clock = 0; let next = 0; // the cadence of tests/bots.js play()
    while (clock < 400 && !s.over) {
      if (clock >= next) { next = clock + 2; (won ? activeMove : passiveMove)(s); }
      if (won && s.delivered >= levelOf(s).goal - 6) break;
      if (!won && Object.values(s.cities).some((c) => c.ring > 0.97)) break;
      step(s, 1 / 30); clock += 1 / 30;
    }
    if (won) s.peak = peak;
    g.state = s;
    // The last travellers arrive in the running game; the bot keeps its hands on it.
    if (won) { const hand = setInterval(() => { if (g.state.over) clearInterval(hand); else { g.state.peak = peak; for (const id in g.state.cities) g.state.cities[id].ring = Math.min(g.state.cities[id].ring, peak); activeMove(g.state); } }, 200); }
  }, [level, won, peak]);
  await page.waitForFunction(() => window.__game.ui.kind === 'end', null, { timeout: 60000 });
  await wait(page, 500);
}

/** Play the guided flight with real fingers, always doing what the guide shows, until `stop` stands (a step id, 'weekend' or 'end'). */
async function introTo(page, stop) {
  await tapAct(page, 'play');
  for (let i = 0; i < 400; i++) {
    const now = await page.evaluate(() => { const g = window.__game; return { id: g.guide.id, kind: g.ui.kind, over: Boolean(g.state.over), mark: g.view.mark && g.view.mark.from ? [[g.view.mark.from.x, g.view.mark.from.y], [g.view.mark.to.x, g.view.mark.to.y]] : null }; });
    if (now.kind === 'weekend') { if (stop === 'weekend') return; await tapAct(page, 'perk'); continue; }
    if (now.kind === 'end') { if (stop === 'end') return; throw new Error(`Die Einführung endete vor "${stop}"`); }
    if (now.id === stop) return;
    if (now.mark && ['route', 'city', 'park', 'empty', 'ring'].includes(now.id)) await drag(page, now.mark[0], now.mark[1]);
    await wait(page, 350);
  }
  throw new Error(`Die Einführung kam nicht bis "${stop}"`);
}
export default scenes;
