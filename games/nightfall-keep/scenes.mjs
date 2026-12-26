// Scenes for `node scripts/shots.mjs nightfall-keep`. A small village played by hand: `play` runs in the page.
const play = (page, map, seed, days, then) => page.evaluate(async ([map, seed, days, then]) => {
  const { findSite, roadFront } = await import(new URL('./src/tutorial.js', location.href).href);
  const { suggestWallLine } = await import(new URL('./src/sim/wall-line.js', location.href).href);
  const { finishBattle } = await import(new URL('./src/sim/state.js', location.href).href);
  const G = window.__game;
  G.start(map, seed);
  G.finishGuide();
  const put = (building, near) => { const at = findSite(G.state, building, near, 300); if (at) G.act({ type: 'place', building, x: at.x, y: at.y }); };
  const secure = (towers) => {
    for (const { pathId } of G.state.wave.attacks) {
      const line = suggestWallLine(G.state, pathId);
      if (!line.reason && !G.state.paths[pathId].walls.length) G.act({ type: 'buildWallLine', start: line.start, end: line.end });
      const road = G.state.paths[pathId]; const p = road.pts.at(-2); const d = Math.hypot(p.x, p.y);
      for (let i = 0; i < towers; i++) put('archer', { x: p.x / d * 200 - p.y / d * (i % 2 ? 90 : -90), y: p.y / d * 200 + p.x / d * (i % 2 ? 90 : -90) });
    }
  };
  for (const day of days) {
    G.state.gold = 2000;
    for (let i = 0; i < (day.grow ?? 0); i++) G.act({ type: 'upgradeKeep' });
    secure(day.towers ?? 2);
    for (let i = 0; i < (day.houses ?? 0); i++) put('house', { x: -110 + 50 * i, y: -140 });
    for (let i = 0; i < (day.barracks ?? 0); i++) put('barracks', { x: 130, y: 130 - 260 * i });
    if (day.night !== false) { G.act({ type: 'startNight' }); finishBattle(G.state); }
  }
  G.state.gold = then.gold ?? G.state.gold;
  if (then.night) {
    secure(then.towers ?? 1);
    G.act({ type: 'startNight' });
    for (let i = 0; i < then.night * 20; i++) G.step(G.state, 0.05);
    for (const { pathId } of G.state.wave.attacks) { const w = G.state.paths[pathId].walls[0]; if (w) G.act({ type: 'sendSquad', slot: w.slot }); }
    for (let i = 0; i < (then.after ?? 1) * 20; i++) G.step(G.state, 0.05);
  }
  document.querySelector('.report-actions .btn')?.click();
  G.fit();
}, [map, seed, days, then]);
// A village the good bot has built by itself, up to the day (or `seconds` into) this night. `extra` draws walls like a hasty player.
const bot = (page, map, night, { seconds = 0, seed = 1, extra = null } = {}) => page.evaluate(async ([map, seed, night, seconds, extra]) => {
  const { goodBot, runNight } = await import(new URL('./tests/helpers.js', location.href).href);
  const G = window.__game;
  G.start(map, seed);
  G.finishGuide();
  while (G.state.phase === 'day' && G.state.night < night) { goodBot.day(G.state); runNight(G.state); }
  if (G.state.night !== night) throw new Error(`${map}: the bot fell in night ${G.state.night}`);
  for (const points of extra ?? []) { G.state.gold += 400; const r = G.act({ type: 'buildWallPath', points }); if (!r.ok) console.log(r.reason); }
  if (seconds) {
    goodBot.day(G.state);
    G.act({ type: 'startNight' });
    for (let i = 0; i < seconds * 20 && G.state.phase === 'night'; i++) G.step(G.state, 0.05);
  }
  document.querySelector('.report-actions .btn')?.click();
  G.fit();
}, [map, seed, night, seconds, extra]);
const settle = (page) => page.waitForTimeout(1500);

const villages = {};
for (const map of ['graupass', 'ford']) for (const night of [4, 8, 12]) {
  villages[`${map}-${night}`] = async (page) => { await bot(page, map, night); await settle(page); };
  villages[`${map}-${night}-night`] = async (page) => { await bot(page, map, night, { seconds: 22 }); await page.tap('[data-speed="0"]'); await settle(page); };
}

// A hasty player: many short pieces, skew angles, walls over the river, the road, a house and each other. The result must still look planned.
const HASTY = [[[-250, -90], [-235, -20], [-262, 70]], [[-240, 100], [-190, 190], [-120, 225]], [[-140, 205], [-40, 262], [60, 240]],
  [[40, 220], [110, 235], [330, 180]], [[120, -230], [20, -262], [-90, -230]], [[-60, -250], [-160, -205], [-235, -120]],
  [[-300, 40], [-180, 60]], [[-210, 150], [-150, 250]], [[170, -120], [165, 130]], [[270, -150], [250, 120]]];

export default {
  ...villages,
  messy: async (page) => { await page.evaluate((lines) => {
    const G = window.__game;
    G.start('ford', 1); G.finishGuide(); G.state.gold = 9999;
    for (let i = 0; i < 3; i++) G.act({ type: 'upgradeKeep' });
    for (const [building, x, y] of [['house', -170, 100], ['house', -190, -60], ['archer', -250, 95], ['archer', 100, -245], ['archer', -140, -200]]) G.act({ type: 'place', building, x, y });
    for (const line of lines) G.act({ type: 'buildWallPath', points: line.map(([x, y]) => ({ x, y })) });
    G.fit();
  }, HASTY); await settle(page); },
  // The new material runs outwards: halfway through the change from Burg to Festung.
  grow: async (page) => { await bot(page, 'graupass', 12); await settle(page);
    await page.evaluate(() => { const G = window.__game; G.state.gold = 999; G.act({ type: 'upgradeKeep' }); }); await page.waitForTimeout(950); },
  danger: async (page) => { await bot(page, 'ford', 12, { seconds: 30 }); await page.tap('[data-speed="0"]'); await settle(page); },
  morning: async (page) => { await play(page, 'graupass', 1, [], {}); await settle(page); },
  report: async (page) => { await play(page, 'graupass', 1, [{ towers: 1, houses: 2, night: false }], { gold: 20 });
    await page.evaluate(() => { window.__game.act({ type: 'startNight' }); }); await page.click('.main-action'); await settle(page); },
  stage4: async (page) => { await play(page, 'ford', 1, [{ grow: 1, houses: 3, barracks: 1 }, { grow: 1, houses: 2 }, { grow: 1, houses: 2 }], { gold: 150 }); await settle(page); },
  stage5: async (page) => { await play(page, 'frost', 2, [{ grow: 4, houses: 6, barracks: 2 }, { towers: 3 }], { gold: 150 }); await settle(page); },
  keep: async (page) => { await play(page, 'graupass', 1, [{ houses: 2, grow: 1 }], { gold: 90 }); await page.click('.keep-res'); await settle(page); },
  slot: async (page) => { await play(page, 'graupass', 1, [{ houses: 2, grow: 1 }], { gold: 90 }); await page.evaluate(() => window.__game.selectSlot(window.__game.state.slots.find(s => s.building?.type === 'archer').id)); await settle(page); },
  place: async (page) => { await play(page, 'graupass', 1, [], {}); await page.click('.choice-secure'); await settle(page); },
  stage1: async (page) => { await play(page, 'graupass', 1, [], {}); await page.click('.keep-res'); await settle(page); },
  night: async (page) => { await play(page, 'graupass', 1, [{ grow: 1, houses: 3, barracks: 2, towers: 2 }, { towers: 2, houses: 1 }], { night: 12, after: 1 }); await page.tap('[data-speed="0"]'); await settle(page); },
  // Real taps: the guide from the first house to the first night, then a squad sent to a wall by touch.
  taps: async (page) => {
    await page.evaluate(() => { window.__game.start('short', 1); });
    await page.waitForTimeout(300);
    for (const building of ['house', 'archer']) {
      await page.tap(`[data-build="${building}"]`);
      await page.waitForTimeout(150);
      const ring = await page.locator('.guide-ring').boundingBox();
      await page.touchscreen.tap(ring.x + ring.width / 2, ring.y + ring.height / 2);
      await page.waitForTimeout(150);
      await page.tap('.wall-confirm .accent');
      await page.waitForTimeout(150);
    }
    await page.tap('.main-action'); await page.waitForTimeout(200);
    await page.tap('.main-action'); await page.waitForTimeout(400); // skip the night
    const night = await page.evaluate(() => [window.__game.state.night, window.__game.state.phase]);
    if (night.join() !== '2,day') throw new Error('guide: ' + night);
    await play(page, 'graupass', 1, [{ grow: 1, barracks: 1, night: false }], {});
    await page.evaluate(() => window.__game.act({ type: 'startNight' }));
    await page.waitForTimeout(300);
    const at = await page.evaluate(() => { const { state, cam } = window.__game; const w = state.slots.find(s => s.building?.type === 'palisade'); return [(w.x - cam.x) * cam.zoom + cam.viewW / 2, (w.y - cam.y) * cam.zoom + cam.viewH / 2]; });
    await page.touchscreen.tap(...at);
    await page.waitForTimeout(300);
    if (!await page.evaluate(() => window.__game.state.slots.some(s => s.post != null))) throw new Error('the tap on the wall sent nobody');
  },
  guide: async (page) => { await page.evaluate(() => { window.__game.start('short', 1); }); await settle(page); },
};
