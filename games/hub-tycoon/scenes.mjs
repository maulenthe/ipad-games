// Scenes for `node scripts/shots.mjs hub-tycoon`. window.__game is the debug hook from src/main.js.
// Fingers are real touch events of the browser, no dispatch.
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
const connect = async (page, a, b) => drag(page, await city(page, a), await city(page, b));

/** The bot plays a level up to `sec`, until a ring passes `ring`, or until the weekend (`ring` null); then the picture is live and paused. */
const played = (page, level, sec, seed = 3, ring = 2, every = 60) => page.evaluate(async ([level, sec, seed, ring, every]) => {
  const { activeMove } = await import('./tests/bots.js');
  const { createGame, step } = await import('./src/sim/state.js');
  const done = (s) => (ring === null ? s.choice : Object.values(s.cities).some((c) => c.ring > ring));
  const g = window.__game; const s = createGame(level, seed); g.learn(); g.ui.close();
  for (let i = 0; i < sec * 30 && !s.over && !(i > 900 && done(s)); i++) { if (i % every === 0) activeMove(s); step(s, 1 / 30); }
  g.state = s; document.querySelector('.key').click();
}, [level, sec, seed, ring, every]).then(() => page.waitForTimeout(400));

export default {
  home: async (page) => { await page.waitForTimeout(300); },
  career: async (page) => { await tapText(page, 'Karriere'); },
  // First seconds with a real finger, seen while the route is pulled.
  first: async (page) => {
    await tapText(page, 'Losfliegen');
    await drag(page, await city(page, 'BER'), (await city(page, 'PAR')).map((v, i) => v + (i ? -90 : 150)), false);
  },
  ring: async (page) => { await played(page, 'scenario', 180, 4, 0.55, 420); },
  network: async (page) => { await played(page, 'network', 120); },
  money: async (page) => { await played(page, 'alpine', 170, 2, 0.45, 300); },
  south: async (page) => { await played(page, 'transatlantic', 170); await page.waitForTimeout(1500);
    console.log(`     Bildzeit ${await page.evaluate(() => window.__game.frameMs.toFixed(2))} ms`); },
  // Level 5: a real finger taps an airport and buys a terminal and a runway.
  build: async (page) => {
    await played(page, 'hub', 150, 4, 0.2);
    await page.evaluate(() => { window.__game.state.cash = 400; });
    const id = await page.evaluate(() => { const g = window.__game; return Object.keys(g.state.cities).find((c) => !g.state.cities[c].runway); });
    await page.touchscreen.tap(...await city(page, id)); await page.waitForTimeout(250);
    for (const what of ['Zweite Bahn', 'Terminal']) {
      if (await page.evaluate(([c, w]) => { const g = window.__game.state.cities[c]; return w === 'Terminal' ? g.terminal > 1 : g.runway > 0; }, [id, what])) continue;
      const box = await page.locator('.yard.show .step', { hasText: what }).boundingBox();
      await page.touchscreen.tap(box.x + 40, box.y + 20); await page.waitForTimeout(200);
    }
    await must(page, 'Nicht ausgebaut', (c) => window.__game.state.cities[c].runway === 1 && window.__game.state.cities[c].terminal > 0, id);
    await page.waitForTimeout(1200);
  },
  europe: async (page) => { await played(page, 'europe', 185, 3); },
  weekend: async (page) => { await played(page, 'network', 60, 3, null); await page.waitForTimeout(300); },
  // Real fingers: draw two routes, move an aircraft in the air, buy one and drag it out of the hangar.
  touch: async (page) => {
    await tapText(page, 'Losfliegen');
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
    // The same by two taps, back again.
    await page.touchscreen.tap(...await planeAt(page, plane)); await page.waitForTimeout(80);
    await page.touchscreen.tap(...await onRoute(page, first)); await page.waitForTimeout(80);
    await must(page, 'Zwei Tipps setzen nicht um', (r) => window.__game.state.planes[0].route === r, first);
  },
  // One route, then waiting: the level is lost, by the real clock of the page at double speed.
  lose: async (page) => {
    await tapText(page, 'Losfliegen');
    await connect(page, 'BER', 'PAR');
    await page.touchscreen.tap(...await page.evaluate(() => { const r = document.querySelectorAll('.key')[1].getBoundingClientRect(); return [r.x + 20, r.y + 20]; }));
    for (let i = 0; i < 240 && !(await page.evaluate(() => window.__game.state.over)); i++) {
      await page.waitForTimeout(500);
      if (await page.evaluate(() => Boolean(window.__game.state.choice))) await page.locator('.card').first().tap({ timeout: 2000 }).catch(() => {});
    }
    await must(page, 'Warten verliert nicht', () => window.__game.state.over && !window.__game.state.over.won);
    await page.waitForTimeout(400);
  },
  // Level 1 won with fingers only: the bot's idea of the next move, carried out by touch at double speed.
  win: async (page) => {
    await tapText(page, 'Losfliegen');
    await page.evaluate(() => window.__game.learn());
    await page.touchscreen.tap(...await page.evaluate(() => { const r = document.querySelectorAll('.key')[1].getBoundingClientRect(); return [r.x + 20, r.y + 20]; }));
    for (let i = 0; i < 900; i++) {
      const next = await page.evaluate(async () => {
        const { nextMove } = await import('./tests/bots.js');
        const s = window.__game.state;
        return s.over ? { type: 'over' } : s.choice ? { type: 'weekend', index: nextMove(s).index } : nextMove(s);
      });
      if (next?.type === 'over') break;
      if (next?.type === 'weekend') { await page.waitForTimeout(250); await page.locator('.card').nth(next.index).tap({ timeout: 2000 }).catch(() => {}); }
      else if (next?.type === 'openRoute') await connect(page, next.a, next.b);
      else if (next?.type === 'movePlane') {
        const parked = page.locator(`[data-plane="${next.plane}"]`);
        const box = await parked.count() ? await parked.boundingBox() : null;
        const from = box ? [box.x + 28, box.y + 28] : await planeAt(page, next.plane);
        await drag(page, from, await onRoute(page, next.route));
      }
      await page.waitForTimeout(350);
    }
    await must(page, 'Level 1 nicht gewonnen', () => window.__game.state.over?.won && window.__game.career.stars.scenario > 0);
    await page.waitForTimeout(400);
  },
};
