// Scenes for `node scripts/shots.mjs nightfall-keep [scene ...] [--vp 1180x660]` (release check: every screen).
// Each scene gets a fresh page with an empty save; window.__game is the developer hook of src/main.js.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

// A small village played by hand: `play` runs in the page.
const play = (page, map, seed, days, then) => page.evaluate(async ([map, seed, days, then]) => {
  const { findSite } = await import(new URL('./src/guide.js', location.href).href);
  const { suggestWallLine } = await import(new URL('./src/sim/wall-line.js', location.href).href);
  const { finishBattle } = await import(new URL('./src/sim/state.js', location.href).href);
  const G = window.__game;
  G.start(map, seed);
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
    for (let i = 0; i < then.night * 20; i++) G.tick(G.state, 0.05);
    for (const { pathId } of G.state.wave.attacks) { const w = G.state.paths[pathId].walls[0]; if (w) G.act({ type: 'sendSquad', slot: w.slot }); }
    for (let i = 0; i < (then.after ?? 1) * 20; i++) G.tick(G.state, 0.05);
  }
  document.querySelector('.report-actions .btn')?.click();
  G.fit();
}, [map, seed, days, then]);
// A village the good bot has built by itself, up to the day (or `seconds` into) this night. `extra` draws walls like a hasty player.
const bot = (page, map, night, { seconds = 0, seed = 1, extra = null } = {}) => page.evaluate(async ([map, seed, night, seconds, extra]) => {
  const { goodBot, runNight } = await import(new URL('./tests/helpers.js', location.href).href);
  const G = window.__game;
  G.start(map, seed);
  while (G.state.phase === 'day' && G.state.night < night) { goodBot.day(G.state); runNight(G.state); }
  if (G.state.night !== night) throw new Error(`${map}: the bot fell in night ${G.state.night}`);
  for (const points of extra ?? []) { G.state.gold += 400; const r = G.act({ type: 'buildWallPath', points }); if (!r.ok) console.log(r.reason); }
  if (seconds) {
    goodBot.day(G.state);
    G.act({ type: 'startNight' });
    for (let i = 0; i < seconds * 20 && G.state.phase === 'night'; i++) G.tick(G.state, 0.05);
  }
  document.querySelector('.report-actions .btn')?.click();
  G.fit();
}, [map, seed, night, seconds, extra]);
const settle = (page) => page.waitForTimeout(1500);

// Gegenprobe 1: a village of someone who only follows the morning card (tests/helpers.js cardBot), on the first map on "Leicht",
// at the morning of `night`. From there the scenes go on by touch.
const card = (page, night, { map = 'short', seed = 1, difficulty = 'easy' } = {}) => page.evaluate(async ([map, seed, difficulty, night]) => {
  const { cardBot, runNight } = await import(new URL('./tests/helpers.js', location.href).href);
  const G = window.__game;
  G.start(map, seed, difficulty);
  const bot = cardBot();
  while (G.state.phase === 'day' && G.state.night < night) { bot.day(G.state); runNight(G.state); }
  if (G.state.night !== night) throw new Error(`${map}: the card player fell in night ${G.state.night}`);
  document.querySelector('.report-actions .btn')?.click();
  G.fit();
}, [map, seed, difficulty, night]);
/** Game time until the boss walks on the field (or the night ends). */
const untilBoss = (page) => page.evaluate(async () => {
  const { CONFIG } = await import(new URL('./src/config.js', location.href).href);
  const G = window.__game;
  for (let i = 0; i < 9000 && G.state.phase === 'night' && !G.state.enemies.some(e => CONFIG.enemies[e.type].boss); i++) G.tick(G.state, 0.05);
  for (let i = 0; i < 200 && G.state.phase === 'night'; i++) G.tick(G.state, 0.05);
});

const villages = {};
for (const map of ['graupass', 'ford']) for (const night of [4, 8, 12]) {
  villages[`${map}-${night}`] = async (page) => { await bot(page, map, night); await settle(page); };
  villages[`${map}-${night}-night`] = async (page) => { await bot(page, map, night, { seconds: 22 }); await page.tap('[data-speed="0"]'); await settle(page); };
}

// A hasty player: many short pieces, skew angles, walls over the river, the road, a house and each other. The result must still look planned.
const HASTY = [[[-250, -90], [-235, -20], [-262, 70]], [[-240, 100], [-190, 190], [-120, 225]], [[-140, 205], [-40, 262], [60, 240]],
  [[40, 220], [110, 235], [330, 180]], [[120, -230], [20, -262], [-90, -230]], [[-60, -250], [-160, -205], [-235, -120]],
  [[-300, 40], [-180, 60]], [[-210, 150], [-150, 250]], [[170, -120], [165, 130]], [[270, -150], [250, 120]]];

function pngRgb(rgba, size) {
  const row = size * 3 + 1, raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, o = y * row + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const tapText = async (page, words) => { await page.locator('.modal button', { hasText: words }).first().tap(); await page.waitForTimeout(250); };
const fresh = (page) => page.evaluate(() => window.__game.reset());
/** The introduction, played by touch up to `until` (a step name). */
const intro = async (page, until) => {
  await page.evaluate(() => window.__game.intro());
  await page.waitForTimeout(400);
  const step = () => page.evaluate(() => window.__game.step);
  const ring = async () => { const b = await page.locator('.guide-ring').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  for (let guard = 0; guard < 40; guard++) {
    const s = await step();
    if (!s || s === until) return;
    if (['goal', 'danger', 'lose', 'plan'].includes(s)) await page.tap('.guide-next');
    else if (s.startsWith('pick')) await page.tap(`[data-build="${{ Tower: 'archer', House: 'house', Wall: 'palisade' }[s.slice(4)]}"]`);
    else if (s.startsWith('place')) await page.touchscreen.tap(...await ring());
    else if (s === 'drawWall') {
      const [a, b] = await page.evaluate(() => { const { cam, guideWall } = window.__game; const w = guideWall(); return [w.start, w.end].map(p => [(p.x - cam.x) * cam.zoom + cam.viewW / 2, (p.y - cam.y) * cam.zoom + cam.viewH / 2]); });
      const cdp = await page.context().newCDPSession(page);
      const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
      await send('touchStart', [a]);
      for (let i = 1; i <= 8; i++) { await send('touchMove', [[a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8]]); await page.waitForTimeout(30); }
      await send('touchEnd', []);
    } else if (s.startsWith('confirm')) await page.tap('.wall-confirm .accent');
    else if (s.startsWith('startNight')) await page.tap('.main-action');
    else if (s === 'watch') { await page.waitForTimeout(700); await page.tap('.main-action'); await page.waitForTimeout(500); await page.tap('.report-actions .btn'); }
    await page.waitForTimeout(350);
  }
};
const ended = (page, map, to) => page.evaluate(async ([map, to]) => {
  const { createState } = await import(new URL('./src/sim/state.js', location.href).href);
  const s = createState(1, 'normal', map);
  Object.assign(s, to.state); Object.assign(s.stats, to.stats ?? {}); if (to.points) s.council.points = to.points;
  window.__game.load(s);
}, [map, to]);
const close = async (page, x, y, zoom = 1.7) => { await page.evaluate(([x, y, zoom]) => { const { cam } = window.__game; cam.zoom = zoom; cam.x = x; cam.y = y; }, [x, y, zoom]); await settle(page); };
const frameTimes = (page, ms) => page.evaluate((ms) => new Promise((done) => {
  const raf = window.requestAnimationFrame.bind(window), work = [], at = [];
  window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); at.push(a); cb(t); work.push(performance.now() - a); });
  setTimeout(() => { window.requestAnimationFrame = raf; done({ work, gaps: at.slice(1).map((t, i) => t - at[i]), enemies: window.__game.state.enemies.length }); }, ms);
}), ms);
const stat = (v) => { const s = [...v].sort((a, b) => a - b); return `Median ${s[s.length >> 1].toFixed(1)} ms, p95 ${s[Math.floor(s.length * 0.95)].toFixed(1)} ms, max ${s.at(-1).toFixed(1)} ms`; };

export default {
  // The release check of src/smoke.js in this size (the picture shows where it stopped).
  check: async (page) => { await page.evaluate(() => window.__smoke()); },

  // ---- Title, "So spielst du", the map picker
  title: async (page) => { await fresh(page); await settle(page); },
  manual1: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await settle(page); },
  manual2: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await page.tap('.manual-foot .accent'); await settle(page); },
  manual3: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); for (let i = 0; i < 2; i++) await page.tap('.manual-foot .accent'); await settle(page); },
  manual4: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); for (let i = 0; i < 3; i++) await page.tap('.manual-foot .accent'); await settle(page); },
  manual5: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); for (let i = 0; i < 4; i++) await page.tap('.manual-foot .accent'); await settle(page); },
  lookupSigns: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await page.tap('[data-tab="lookup"]'); await settle(page); },
  lookupBuildings: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await page.tap('[data-tab="lookup"]'); await page.tap('[data-list="buildings"]'); await settle(page); },
  lookupKeep: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await page.tap('[data-tab="lookup"]'); await page.tap('[data-list="keep"]'); await settle(page); },
  lookupEnemies: async (page) => { await fresh(page); await tapText(page, 'So spielst du'); await page.tap('[data-tab="lookup"]'); await page.tap('[data-list="enemies"]'); await settle(page); },
  picker: async (page) => { await bot(page, 'graupass', 2); await page.evaluate(() => { const G = window.__game; G.meta.records['short:normal'] = 3; G.meta.records['graupass:normal'] = 2; G.ui.openTitle(); }); await tapText(page, 'Karte wählen'); await settle(page); },
  titleRunning: async (page) => { await bot(page, 'graupass', 4); await page.evaluate(() => window.__game.ui.openTitle()); await settle(page); },

  // ---- The introduction, step by step (played by touch)
  intro1: async (page) => { await intro(page, 'goal'); await settle(page); },
  intro2: async (page) => { await intro(page, 'pickTower'); await settle(page); },
  intro3: async (page) => { await intro(page, 'placeTower'); await settle(page); },
  intro4: async (page) => { await intro(page, 'confirmTower'); await settle(page); },
  intro5: async (page) => { await intro(page, 'startNight'); await settle(page); },
  intro6: async (page) => { await intro(page, 'watch'); await page.waitForTimeout(6500); },
  intro7: async (page) => { await intro(page, 'pickHouse'); await settle(page); },
  intro8: async (page) => { await intro(page, 'danger'); await settle(page); },
  intro9: async (page) => { await intro(page, 'drawWall'); await page.waitForTimeout(1900); },
  intro10: async (page) => { await intro(page, 'confirmWall'); await settle(page); },
  intro11: async (page) => { await intro(page, 'lose'); await settle(page); },
  intro12: async (page) => { await intro(page, 'plan'); await settle(page); },
  intro13: async (page) => { await intro(page, 'startNight2'); await settle(page); },
  // Eight seconds without the right tap: the step shows again, larger; eight more and the game picks the tower itself.
  introNudge: async (page) => { await intro(page, 'pickTower'); await page.waitForTimeout(9000); },
  introHelp: async (page) => { await intro(page, 'pickTower'); await page.waitForTimeout(17500); },
  introDone: async (page) => { await intro(page, null); await page.waitForTimeout(900); },
  // The first free morning: the question, and the first tip.
  firstMorning: async (page) => { await intro(page, null); await page.waitForTimeout(700); await page.tap('.main-action'); await page.waitForTimeout(500); await page.tap('.report-actions .btn'); await page.waitForTimeout(2200); },

  // ---- A game: early, middle, late; day and night; every window
  ...villages,
  // Gegenprobe 1: the last nights of a player who follows the card, step by step by touch.
  'card-3': async (page) => { await card(page, 3); await settle(page); },
  'card-4': async (page) => { await card(page, 4); await settle(page); },
  'card-8': async (page) => { await card(page, 8); await settle(page); },
  'card-10': async (page) => { await card(page, 10); await settle(page); },
  'card-10-row': async (page) => { await card(page, 10); await page.tap('.choice-boss'); await settle(page); },
  'card-10-secure': async (page) => { await card(page, 10); await page.tap('.choice-secure'); await settle(page); },
  'card-10-grow': async (page) => { await card(page, 10); await page.tap('.choice-grow'); await settle(page); },
  'card-12': async (page) => { await card(page, 12); await settle(page); },
  // How high the morning card stands (it must not cover the map): prints its height on the first free morning and on a late one.
  cardSize: async (page) => {
    for (const night of [3, 4, 8, 10, 11]) { await card(page, night); await settle(page); console.log('night', night, 'card px', await page.evaluate(() => Math.round(document.querySelector('.choice').getBoundingClientRect().height))); }
  },
  // A tower's window by day: every upgrade says what it does to the protection the card shows.
  towerSheet: async (page) => {
    await card(page, 8);
    const fit = await page.evaluate(() => { const G = window.__game; G.selectSlot(G.state.slots.find(s => s.building?.type === 'archer' && s.building.level === 1).id); const sh = document.querySelector('.sheet'); return [sh.scrollHeight, sh.clientHeight]; });
    console.log('sheet scroll/client', fit.join('/'));
    await settle(page);
  },

  'card-12-night': async (page) => { await card(page, 12); await page.tap('.main-action'); await page.waitForTimeout(900); await untilBoss(page); await page.tap('[data-speed="0"]'); await settle(page); },
  'card-12-keep': async (page) => {
    await card(page, 12); await page.tap('.main-action'); await page.waitForTimeout(900); await untilBoss(page);
    const at = await page.evaluate(() => { const { cam } = window.__game; return { x: (0 - cam.x) * cam.zoom + cam.viewW / 2, y: (-30 - cam.y) * cam.zoom + cam.viewH / 2 }; });
    await page.touchscreen.tap(at.x, at.y); await page.waitForTimeout(600); await page.tap('[data-speed="0"]'); await settle(page);
  },
  'card-12-end': async (page) => { await card(page, 12); await page.tap('.main-action'); await page.waitForTimeout(900); await page.tap('.main-action'); await settle(page); },
  // The wall tool on a free morning: the squares where a wall ends tight; a tower too close to another shows the ground it keeps free.
  anchors: async (page) => { await bot(page, 'graupass', 3); await page.tap('[data-build="palisade"]'); await settle(page); },
  tooClose: async (page) => {
    await bot(page, 'graupass', 4); await page.tap('[data-build="archer"]'); await page.waitForTimeout(300);
    const at = await page.evaluate(() => { const { cam, state } = window.__game; const t = state.slots.filter(s => s.building?.type === 'archer').sort((a, b) => a.x - b.x)[0]; return { x: (t.x - 52 - cam.x) * cam.zoom + cam.viewW / 2, y: (t.y + 34 - cam.y) * cam.zoom + cam.viewH / 2 }; });
    await page.touchscreen.tap(at.x, at.y); await settle(page);
  },
  // The chosen pace of the night stays after closing and opening the app.
  pace: async (page) => {
    await bot(page, 'graupass', 3, { seconds: 2 }); await page.tap('[data-speed="next"]'); await page.waitForTimeout(300);
    await page.reload(); await page.waitForTimeout(900); await tapText(page, 'Weiterspielen'); await page.waitForTimeout(400);
    const shown = await page.evaluate(() => document.querySelector('[data-speed="next"]').textContent);
    if (shown !== '2×') throw new Error('after a restart the pace is ' + shown);
    await settle(page);
  },
  morning: async (page) => { await play(page, 'graupass', 1, [], {}); await settle(page); },
  report: async (page) => { await play(page, 'graupass', 1, [{ towers: 1, houses: 2, night: false }], { gold: 20 });
    await page.evaluate(() => { window.__game.act({ type: 'startNight' }); }); await page.click('.main-action'); await settle(page); },
  reportMore: async (page) => { await bot(page, 'ford', 9); await page.evaluate(() => window.__game.ui.showNightReport(window.__game.state.report, { state: window.__game.state })); await page.tap('.report-more summary'); await settle(page); },
  keep: async (page) => { await play(page, 'graupass', 1, [{ houses: 2, grow: 1 }], { gold: 90 }); await page.click('.keep-res'); await settle(page); },
  keepFull: async (page) => { await bot(page, 'ford', 12); await page.evaluate(() => { const G = window.__game; G.state.gold = 999; G.act({ type: 'upgradeKeep' }); }); await page.click('.keep-res'); await settle(page); },
  slot: async (page) => { await play(page, 'graupass', 1, [{ houses: 2, grow: 1 }], { gold: 90 }); await page.evaluate(() => window.__game.selectSlot(window.__game.state.slots.find(s => s.building?.type === 'archer').id)); await settle(page); },
  slotWall: async (page) => { await bot(page, 'graupass', 6); await page.evaluate(() => window.__game.selectSlot(window.__game.state.slots.find(s => s.building?.type === 'palisade' && s.pathId != null).id)); await settle(page); },
  ruin: async (page) => { await bot(page, 'ford', 9); await page.evaluate(() => { const G = window.__game; const s = G.state.slots.find(x => x.building?.type === 'house'); s.building.ruined = true; s.building.hp = 0; G.selectSlot(s.id); }); await settle(page); },
  place: async (page) => { await play(page, 'graupass', 1, [], {}); await page.click('.choice-secure'); await settle(page); },
  // The build preview: the picture of the house, the green dots where a pair works, and the sign of its bonus.
  bonus: async (page) => { await play(page, 'graupass', 1, [{ grow: 1, houses: 1 }], { gold: 120 }); await page.tap('[data-build="house"]'); await page.waitForTimeout(300);
    const at = await page.evaluate(async () => { const G = window.__game; const farm = G.state.slots.find(s => s.building?.type === 'farm'); const site = G.findSite(G.state, 'house', { x: farm.x + 70, y: farm.y + 30 }, 120); return [(site.x - G.cam.x) * G.cam.zoom + G.cam.viewW / 2, (site.y - G.cam.y) * G.cam.zoom + G.cam.viewH / 2]; });
    await page.touchscreen.tap(...at); await settle(page); },
  blocked: async (page) => { await bot(page, 'graupass', 4); await page.tap('[data-build="house"]'); await page.waitForTimeout(300); await page.touchscreen.tap(590, 330); await settle(page); },
  council: async (page) => { await bot(page, 'graupass', 6); await page.evaluate(() => { window.__game.state.council.points = 3; }); await page.tap('.council-open'); await settle(page); },
  night: async (page) => { await play(page, 'graupass', 1, [{ grow: 1, houses: 3, barracks: 2, towers: 2 }, { towers: 2, houses: 1 }], { night: 12, after: 1 }); await page.tap('[data-speed="0"]'); await settle(page); },
  enemyCard: async (page) => { await bot(page, 'ford', 9, { seconds: 16 }); await page.tap('[data-speed="0"]');
    const at = await page.evaluate(() => { const { state, cam } = window.__game; const e = state.enemies.find(x => x.hp > 0); return [(e.x - cam.x) * cam.zoom + cam.viewW / 2, (e.y - cam.y) * cam.zoom + cam.viewH / 2]; });
    await page.touchscreen.tap(...at); await settle(page); },
  pause: async (page) => { await bot(page, 'ford', 5, { seconds: 8 }); await page.tap('.menu-open'); await settle(page); },
  ask: async (page) => { await bot(page, 'ford', 5); await page.tap('.menu-open'); await tapText(page, 'Neu starten'); await settle(page); },
  // The app went to the background in a running night: it waits behind the pause menu.
  background: async (page) => { await bot(page, 'ford', 5, { seconds: 8 }); await page.evaluate(() => window.__game.away()); await settle(page); },
  won: async (page) => { await ended(page, 'short', { state: { phase: 'won', night: 12, gold: 87, result: { stars: 2, castle: true, buildings: false } }, stats: { kills: 412, built: 31, lost: 4, goldEarned: 1960 } }); await settle(page); },
  lost: async (page) => { await ended(page, 'ford', { state: { phase: 'lost', night: 9, gold: 12, result: { side: 0, enemy: 'ram', breach: true, defence: null } }, stats: { kills: 212, built: 19, lost: 9, goldEarned: 1140 } }); await settle(page); },
  lostEarly: async (page) => { await ended(page, 'graupass', { state: { phase: 'lost', night: 3, gold: 81, result: { side: 4, enemy: 'wolf', breach: false, defence: 'open' } }, points: 2, stats: { kills: 9, built: 3, lost: 1, goldEarned: 96 } }); await settle(page); },
  lostBoss: async (page) => { await ended(page, 'moor', { state: { phase: 'lost', night: 12, gold: 4, result: { side: 6, enemy: 'hydra', breach: true, defence: null } }, stats: { kills: 905, built: 44, lost: 17, goldEarned: 3120 } }); await settle(page); },
  error: async (page) => { await bot(page, 'graupass', 3); await page.evaluate(() => window.__game.fatal(new Error('scene'))); await settle(page); },
  // A save that cannot be read, in both slots: the game starts new and says why.
  broken: async (page) => { await page.evaluate(() => { localStorage.setItem('nightfall-keep:save', '{"saveVersion":31,"gold":'); localStorage.setItem('nightfall-keep:save-backup', 'x'); sessionStorage.setItem('nk-keep', '1'); });
    await page.addInitScript(() => { if (sessionStorage.getItem('nk-keep')) { localStorage.setItem('nightfall-keep:save', '{"saveVersion":31,"gold":'); localStorage.setItem('nightfall-keep:save-backup', 'x'); } });
    await page.reload({ waitUntil: 'load' }); await settle(page); },
  portrait: async (page) => { await bot(page, 'graupass', 3); await page.setViewportSize({ width: 820, height: 1180 }); await settle(page); },
  notch: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--safe-l', '59px'); r.setProperty('--safe-r', '59px'); r.setProperty('--safe-b', '21px'); r.setProperty('--safe-t', '24px'); }); await bot(page, 'graupass', 6); await settle(page); },
  calm: async (page) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await intro(page, 'pickTower'); await settle(page); },
  // The same screens with a foreign, wide typeface and 110 % text size (the hardening of the release check).
  hardMorning: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--font', '"DejaVu Serif", serif'); r.setProperty('--ts', '1.1'); }); await bot(page, 'ford', 12); await settle(page); },
  hardKeep: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--font', '"DejaVu Serif", serif'); r.setProperty('--ts', '1.1'); }); await bot(page, 'graupass', 4); await page.click('.keep-res'); await settle(page); },
  hardCouncil: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--font', '"DejaVu Serif", serif'); r.setProperty('--ts', '1.1'); }); await bot(page, 'graupass', 6); await page.tap('.council-open'); await settle(page); },

  // ---- Late castles: built by the good bot, and untidily by hand
  // Close views (zoom 1.7) of the walls of a night-12 castle: every corner, gate and tower has to look meant.
  closeWest: async (page) => { await bot(page, 'ford', 12); await close(page, -230, 0); },
  closeGate: async (page) => { await bot(page, 'ford', 12); await close(page, -245, -20, 3.2); },
  // Bogenturm, Langbogen and Ballista side by side (level 1, 2, 3), houses with their stars.
  closeTowers: async (page) => { await page.evaluate(() => {
    const G = window.__game; G.start('graupass', 1); G.state.gold = 9999;
    for (let i = 0; i < 4; i++) G.act({ type: 'upgradeKeep' });
    const put = (building, x, y, path, n) => { const r = G.act({ type: 'place', building, x, y }); for (let i = 0; i < n; i++) G.act({ type: 'upgrade', slot: r.slot, path }); };
    put('archer', -220, 120, null, 0); put('archer', -120, 130, 'longbow', 1); put('archer', -20, 140, 'longbow', 2); put('archer', 80, 140, 'ballista', 1); put('archer', 180, 130, 'ballista', 2);
    put('house', -170, 215, 'market', 1); put('house', -70, 225, 'guild', 2); put('mage', 30, 230, 'fire', 2); put('barracks', 140, 225, 'knights', 1);
  }); await close(page, -20, 150, 2.4); },
  closeEast: async (page) => { await bot(page, 'ford', 12); await close(page, 230, 20); },
  closeNorth: async (page) => { await bot(page, 'ford', 12); await close(page, 0, -230); },
  closeSouth: async (page) => { await bot(page, 'ford', 12); await close(page, 0, 230); },
  closePass: async (page) => { await bot(page, 'graupass', 12); await close(page, -200, 60); },
  closePassEast: async (page) => { await bot(page, 'graupass', 12); await close(page, 200, -40); },
  closeNight: async (page) => { await bot(page, 'ford', 12, { seconds: 26 }); await page.tap('[data-speed="0"]'); await close(page, 0, -200); },
  messy: async (page) => { await page.evaluate((lines) => {
    const G = window.__game;
    G.start('ford', 1); G.state.gold = 9999;
    for (let i = 0; i < 3; i++) G.act({ type: 'upgradeKeep' });
    for (const [building, x, y] of [['house', -170, 100], ['house', -190, -60], ['archer', -250, 95], ['archer', 100, -245], ['archer', -140, -200]]) G.act({ type: 'place', building, x, y });
    for (const line of lines) G.act({ type: 'buildWallPath', points: line.map(([x, y]) => ({ x, y })) });
    G.fit();
  }, HASTY); await settle(page); },
  // The new material runs outwards: halfway through the change from Steinburg to Festung.
  grow: async (page) => { await bot(page, 'graupass', 12); await settle(page);
    await page.evaluate(() => { const G = window.__game; G.state.gold = 999; G.act({ type: 'upgradeKeep' }); }); await page.waitForTimeout(950); },
  danger: async (page) => { await bot(page, 'ford', 12, { seconds: 30 }); await page.tap('[data-speed="0"]'); await settle(page); },

  // ---- Measurements (printed for RELEASE.md)
  // Start: from the first byte to a title that can be tapped.
  start: async (page) => {
    await page.reload({ waitUntil: 'commit' });
    const t0 = Date.now();
    await page.locator('.home-actions .btn').first().waitFor();
    console.log(`     Start bis bedienbar: ${Date.now() - t0} ms`);
  },
  // The heaviest scene: a Festung in night 12, 30 seconds into the attack, at normal pace. `work` = time spent in a frame (sim, UI, drawing
  // calls); `gap` = time from frame to frame (with the painting itself; without a graphics card the browser paints on the CPU).
  perf: async (page) => {
    for (const map of ['ford', 'graupass']) {
      await bot(page, map, 12, { seconds: 30 });
      await page.waitForTimeout(1500);
      const ms = await frameTimes(page, 4000);
      console.log(`     ${map} Nacht 12, ${ms.enemies} Gegner: Arbeit je Bild ${stat(ms.work)}; Bild zu Bild ${stat(ms.gaps)}`);
    }
  },
  // 30 minutes on the clock at triple pace: the good bot plays game after game through the real loop, every frame is drawn (30 a second),
  // reports and end screens are built. Memory after a forced clean-up every 5 minutes, and the number of DOM nodes. The page's frame clock is
  // pumped by hand; without a graphics card the half hour takes about as long in real time.
  soak: async (page) => {
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async () => {
      const { goodBot } = await import(new URL('./tests/helpers.js', location.href).href);
      const G = window.__game, queue = [], maps = ['ford', 'graupass', 'moor', 'short'];
      let now = performance.now();
      window.requestAnimationFrame = (cb) => queue.push(cb);
      performance.now = () => now;
      window.__games = 0; window.__wins = 0;
      G.start(maps[0], 1);
      const bot = () => {
        const s = G.state;
        document.querySelector('.report-actions .btn')?.click();
        if (s.phase === 'won' || s.phase === 'lost') { window.__games++; if (s.phase === 'won') window.__wins++; G.ui.closeModal(); G.start(maps[window.__games % maps.length], 1 + window.__games); }
        else if (s.phase === 'day') { goodBot.day(s); document.querySelector('.main-action').click(); while (document.querySelector('[data-speed="next"]').textContent[0] !== '3') document.querySelector('[data-speed="next"]').click(); }
      };
      /** Plays `seconds` of frames (30 a second). */
      window.__pump = async (seconds) => {
        for (let f = 0; f < seconds * 30; f++) {
          now += 1000 / 30;
          if (f % 15 === 0) bot();
          for (const cb of queue.splice(0)) cb(now);
          if (f % 120 === 0) await new Promise(r => setTimeout(r, 0));
        }
      };
    });
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    for (let min = 0; min <= 30; min += 5) {
      if (min) for (let i = 0; i < 10; i++) await page.evaluate(() => window.__pump(30)).catch((e) => { console.log(`     pump: ${e.message.split('\n')[0]}`); throw e; });
      const mb = await heap(), info = await page.evaluate(() => [document.getElementsByTagName('*').length, window.__games, window.__wins, window.__game.state.night, window.__game.state.campaign]);
      console.log(`     ${min} min: ${mb.toFixed(2)} MB, ${info[0]} DOM-Knoten, ${info[1]} Partien beendet (${info[2]} gewonnen), jetzt ${info[4]} Nacht ${info[3]}`);
    }
  },
  // Draws the app icon in three sizes and writes them as PNG without an alpha channel (icon-1024, -512, -180).
  icon: async (page) => {
    for (const size of [1024, 512, 180]) {
      const data = await page.evaluate(async (size) => {
        const { drawAppIcon } = await import(new URL('./src/menu-art.js', location.href).href);
        const castle = new Image(); castle.src = new URL('./assets/keep-stage-4.png', location.href).href; await castle.decode();
        const c = document.createElement('canvas'); c.width = c.height = size;
        drawAppIcon(c, castle);
        if (size === 1024) { c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;height:100vh;width:auto'; document.body.appendChild(c); }
        const px = c.getContext('2d').getImageData(0, 0, size, size).data;
        let s = ''; for (let i = 0; i < px.length; i += 8192) s += String.fromCharCode(...px.subarray(i, i + 8192));
        return btoa(s);
      }, size);
      writeFileSync(new URL(`./icon-${size}.png`, import.meta.url), pngRgb(Buffer.from(data, 'base64'), size));
    }
  },
};
