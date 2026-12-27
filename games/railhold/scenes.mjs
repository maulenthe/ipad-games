// Scenes for `node scripts/shots.mjs railhold [scene ...] [--vp 1180x660]` (release check: every screen).
// Each scene gets a fresh page with an empty save; window.__game is the hook from src/main.js.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

/** A player who knows the game: no intro, no tips. */
const known = (page) => page.evaluate(() => { const g = window.__game; g.meta.guided = true; for (const k of ['raid', 'hungry', 'tough', 'up', 'rich', 'brute', 'roads', 'shell', 'swarm', 'three', 'last']) g.meta.tips[k] = true; });
const tap = async (page, name, arg) => { await page.locator(arg === undefined ? `[data-act="${name}"]` : `[data-act="${name}"][data-arg="${arg}"]`).first().tap(); await page.waitForTimeout(350); };
// `late(page, seconds)`: the good bot from tests/bots.js plays up to this second, then the picture is live.
const late = async (page, sec, seed = 7919) => {
  await known(page);
  await page.evaluate(async ([sec, seed]) => {
    const { play } = await import('./tests/bots.js');
    const g = window.__game; g.state = play('gut', seed, 5, sec); g.fx.list.length = 0;
  }, [sec, seed]);
};
// A finger along world points.
const at = (page, x, y) => page.evaluate(([x, y]) => { const v = window.__game.view.view; return [v.ox + x * v.k, v.oy + y * v.k]; }, [x, y]);
const drag = async (page, pts, release = true, screen = false) => { // real touch events through the browser
  const cdp = await page.context().newCDPSession(page);
  const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1 }] : [] });
  const px = []; for (const p of pts) px.push(p === pts[0] && screen ? p : await at(page, ...p));
  await send('touchStart', px[0]);
  for (let i = 1; i < px.length; i++) for (let k = 1; k <= 10; k++) {
    await send('touchMove', [px[i - 1][0] + (px[i][0] - px[i - 1][0]) * k / 10, px[i - 1][1] + (px[i][1] - px[i - 1][1]) * k / 10]);
    await page.waitForTimeout(16);
  }
  if (release) await send('touchEnd');
};
const must = async (page, what, f) => { if (!(await page.evaluate(f))) throw new Error(what); };
const slot = (page, kind) => page.evaluate((k) => { const r = document.querySelector(`[data-act="lift"][data-arg="${k}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, kind);
// A tower from the bar: the finger ends 52 px below the place, so the tower stands above it.
const setTower = async (page, x, y, release = true) => { await drag(page, [await slot(page, 'bolt'), [x + 30, y + 160], [x, y + 52]], release, true); await page.waitForTimeout(250); };
const H = [[392, 112], [330, 440], [752, 128], [930, 434]], D = [462, 337], MILL = [232, 330];
const wait = (page, f, ms = 20000) => page.waitForFunction(f, null, { timeout: ms });

/** An 8-bit RGB PNG without an alpha channel (the store takes no transparency). `rgba` = pixels from a canvas. */
function pngRgb(rgba, size) {
  const row = size * 3 + 1, raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, o = y * row + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

export default {
  // ---- Title, menu, "So spielst du"
  title: async (page) => { await page.waitForTimeout(900); },
  titleSaved: async (page) => { await late(page, 300); await page.evaluate(() => window.__game.act('menu')); await tap(page, 'home'); },
  menu: async (page) => { await late(page, 200); await tap(page, 'menu'); },
  ask: async (page) => { await late(page, 200); await tap(page, 'menu'); await tap(page, 'restart'); },
  manual1: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); },
  manual2: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualNext'); },
  manual3: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); for (let i = 0; i < 2; i++) await tap(page, 'manualNext'); },
  manual4: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); for (let i = 0; i < 3; i++) await tap(page, 'manualNext'); },
  manual5: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); for (let i = 0; i < 4; i++) await tap(page, 'manualNext'); },
  lookThings: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualLook'); },
  lookPlaces: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualLook'); await tap(page, 'manualTab', 'places'); },
  lookFoes: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualLook'); await tap(page, 'manualTab', 'foes'); },
  lookSigns: async (page) => { await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualLook'); await tap(page, 'manualTab', 'signs'); },

  // ---- The intro, step by step, with a real finger
  intro1: async (page) => { await tap(page, 'play'); await page.waitForTimeout(1200); },
  intro2: async (page) => { await tap(page, 'play'); await page.waitForTimeout(6500); },
  introBold: async (page) => { await tap(page, 'play'); await page.waitForTimeout(15200); await must(page, 'kein Nachhaken', () => window.__game.guide.bold); },
  // The tower hangs in the finger: range, piece of road, shots.
  place: async (page) => { await tap(page, 'play'); await setTower(page, 384, 120, false); await must(page, 'kein Platz', () => window.__game.hand.spot.ok && window.__game.hand.spot.hill); },
  intro3: async (page) => { await tap(page, 'play'); await setTower(page, ...H[0]); await page.waitForTimeout(900); await must(page, 'Schritt Linie', () => window.__game.guide.step === 'line'); },
  intro4: async (page) => { await tap(page, 'play'); await setTower(page, ...H[0]); await drag(page, [D, H[0]]); await page.waitForTimeout(1300); await must(page, 'Schritt Feuer', () => window.__game.guide.step === 'fire'); },
  introFoe: async (page) => { await tap(page, 'play'); await setTower(page, ...H[0]); await drag(page, [D, H[0]]); await wait(page, () => window.__game.guide.step === 'foe'); await page.waitForTimeout(900); },
  intro5: async (page) => { await tap(page, 'play'); await setTower(page, ...H[0]); await drag(page, [D, H[0]]); await wait(page, () => window.__game.guide.step === 'mill'); await page.waitForTimeout(1500); },
  // The whole intro: tower, line, tower fires, mill, gold, second tower and its line, danger, how it ends.
  guided: async (page) => {
    await tap(page, 'play');
    await setTower(page, ...H[0]); await must(page, 'Turm 1 steht nicht', () => window.__game.state.towers.length === 1);
    await drag(page, [D, H[0]]); await must(page, 'Linie 1 fehlt', () => window.__game.state.phase === 'play');
    await wait(page, () => window.__game.guide.step === 'mill');
    await drag(page, [D, MILL]); await must(page, 'Mühle nicht angebunden', () => window.__game.state.lines.length === 2);
    await wait(page, () => window.__game.guide.step === 'buy', 60000);
    console.log(`     Gold für Turm 2 nach ${await page.evaluate(() => window.__game.state.t.toFixed(0))} s Spielzeit`);
    const hill = await page.evaluate(() => ({ nw: 0, sw: 1, ne: 2, se: 3 })[window.__game.state.plan.groups[0].road]);
    await setTower(page, ...H[hill || 1]); await must(page, 'Turm 2 steht nicht', () => window.__game.state.towers.length === 2);
    await must(page, 'Schritt Verlängern', () => { window.__game.frame(0.1); return window.__game.guide.step === 'link'; });
    await drag(page, [H[0], [H[0][0] - 70, H[0][1] + 60], H[hill || 1]]); await must(page, 'Turm 2 hat keine Linie', () => window.__game.state.lines[0].stops.length === 3);
    await wait(page, () => window.__game.guide.step === 'raid'); await page.waitForTimeout(800);
  },
  introRaid: async (page) => { await tap(page, 'play'); await page.evaluate(async () => { const { play } = await import('./tests/bots.js'); const g = window.__game, s = play('gut', 7919, 5, 60); s.guide = true; s.easy = true; g.meta.guided = false; g.state = s; Object.assign(g.guide.done, { goal: 1, loot: 1, foe: 1 }); }); await page.waitForTimeout(900); await must(page, 'Schritt Plündern', () => window.__game.guide.step === 'raid'); },
  introEnd: async (page) => { await tap(page, 'play'); await page.evaluate(async () => { const { play } = await import('./tests/bots.js'); const g = window.__game, s = play('gut', 7919, 5, 60); s.guide = true; s.easy = true; g.meta.guided = false; g.state = s; Object.assign(g.guide.done, { goal: 1, loot: 1, foe: 1, raid: 1 }); }); await page.waitForTimeout(900); await must(page, 'Schritt Ende', () => window.__game.guide.step === 'end'); },

  // ---- The game
  // The heart: the line of a tower is pulled on to the mill. Both numbers above the finger.
  mill: async (page) => {
    await known(page); await tap(page, 'play');
    await setTower(page, ...H[0]); await drag(page, [D, H[0]]); await page.waitForTimeout(9000);
    await drag(page, [H[0], [300, 230], [236, 322]], false); await page.waitForTimeout(300);
    await must(page, 'Mühle rastet nicht ein', () => window.__game.hand.info?.to.gold > 0);
  },
  early: async (page) => { await late(page, 100); await page.waitForTimeout(600); },
  mid: async (page) => { await late(page, 8 * 60 + 10); await page.waitForTimeout(600); },
  // Next to the road: more shots, but the enemy reaches the tower. The mine burns until a train comes by.
  risk: async (page) => {
    await late(page, 130); await page.evaluate(() => { const s = window.__game.state, y = s.yards[2]; s.gold = 400; y.hp = 0; y.down = true; y.stock = 0; s.towers[0].hp = 14; });
    await setTower(page, 1010, 482, false); await page.waitForTimeout(400); await must(page, 'kein Risiko', () => window.__game.hand.spot.ok && window.__game.hand.spot.risk);
  },
  blocked: async (page) => { await late(page, 130); await page.evaluate(() => { window.__game.state.gold = 400; }); await setTower(page, 880, 316, false); await page.waitForTimeout(400); },
  // A tap on a tower: what the next level makes of it, both prices.
  tower: async (page) => {
    await late(page, 300); const p = await page.evaluate(() => { const t = window.__game.state.towers[0]; return [t.x, t.y]; });
    await drag(page, [p]); await page.waitForTimeout(400); await must(page, 'Kein Turm gewählt', () => !!window.__game.hand.picked);
  },
  line: async (page) => {
    await late(page, 300); const p = await page.evaluate(() => { const l = window.__game.state.lines[0]._path, i = l.xs.length >> 1; return [l.xs[i], l.ys[i]]; });
    await drag(page, [p]); await page.waitForTimeout(400); await must(page, 'Keine Linie gewählt', () => !!window.__game.hand.selected);
  },
  // Selling asks first. The sheet lies where the bar is.
  sellSure: async (page) => { await late(page, 300); const p = await page.evaluate(() => { const t = window.__game.state.towers[2]; return [t.x, t.y]; }); await drag(page, [p]); await page.waitForTimeout(300); const n = await page.evaluate(() => window.__game.state.towers.length); await tap(page, 'sell'); if (n !== await page.evaluate(() => window.__game.state.towers.length) || !(await page.evaluate(() => !!document.querySelector('.sure')))) throw new Error('Verkauf ohne Nachfrage'); },
  // Something hangs on the finger: the bar says where to let go to give it up.
  cancel: async (page) => { await late(page, 300); const p = await page.evaluate(() => { const g = window.__game, l = g.state.lines[0], t = g.state.towers.find((q) => q.id === l.stops.at(-1)) ?? g.state.yards.find((q) => q.id === l.stops.at(-1)); return [t.x, t.y]; }); await drag(page, [p, [p[0] + 90, p[1] + 60]], false); await page.waitForTimeout(300); await must(page, 'Kein Abbrechen-Feld', () => document.querySelector('.drop.on')); },
  // A tower set at a track hangs on that line at once: the label says so, with the price now and next.
  join: async (page) => { await late(page, 300); await page.evaluate(() => { window.__game.state.gold = 400; }); const p = await page.evaluate(async () => { const { judge } = await import('./src/sim/ground.js'); const g = window.__game, s = g.state; for (const l of s.lines) for (let i = 4; i < l._path.xs.length - 4; i++) { const j = judge(s, 'bolt', l._path.xs[i], l._path.ys[i]); if (j.ok && j.join) return [j.x, j.y]; } return null; }); await setTower(page, ...p, false); await page.waitForTimeout(300); await must(page, 'Kein Anschluss', () => window.__game.hand.spot.join); },
  taken: async (page) => { await late(page, 300); const p = await page.evaluate(() => { const g = window.__game, s = g.state, l = s.lines.find((q) => !q.stops.some((id) => id[0] === 'y')) ?? s.lines.at(-1), y = s.yards.find((q) => !l.stops.includes(q.id) && s.lines.some((o) => o.stops.includes(q.id))), e = [...s.towers, ...s.yards].find((q) => q.id === l.stops.at(-1)); return [[e.x, e.y], [y.x, y.y]]; }); await drag(page, [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2 + 40], p[1]], false); await page.waitForTimeout(300); },
  breach: async (page) => { await late(page, 300); await page.evaluate(() => { const s = window.__game.state; s.enemies.push({ id: 9999, road: 'se', kind: 'runner', d: 640, hp: 99, max: 99, off: 0 }); }); await wait(page, () => !!window.__game.ui.news); await page.waitForTimeout(500); },
  round: async (page) => { await late(page, 300); await wait(page, () => window.__game.ui.news.includes('vorbei'), 30000); await page.waitForTimeout(400); },
  poor: async (page) => { await late(page, 300); await page.evaluate(() => { window.__game.state.gold = 3; }); await page.locator('[data-act="lift"][data-arg="train"]').tap(); await page.waitForTimeout(300); },
  train: async (page) => {
    await late(page, 300); await page.evaluate(() => { window.__game.state.gold = 500; });
    const p = await page.evaluate(() => { const l = window.__game.state.lines[0]._path, i = l.xs.length >> 1; return [l.xs[i], l.ys[i] + 52]; });
    await drag(page, [await slot(page, 'train'), p], false, true); await page.waitForTimeout(300); await must(page, 'Keine Linie unter dem Zug', () => !!window.__game.hand.info);
  },
  // A fifth train: red and with its reason while the finger is still down.
  full: async (page) => {
    await late(page, 300); const p = await page.evaluate(() => { const s = window.__game.state, l = s.lines[0]; s.gold = 500; while (l.trains.length < 4) l.trains.push({ ...l.trains[0] }); const i = l._path.xs.length >> 1; return [l._path.xs[i], l._path.ys[i] + 52]; });
    await drag(page, [await slot(page, 'train'), p], false, true); await page.waitForTimeout(300); await must(page, 'Kein Grund', () => window.__game.hand.deny.startsWith('Mehr als'));
  },
  // The track is pulled over a tower of its own line: that tower would lose its line, so the label is red.
  cutoff: async (page) => {
    await known(page); await page.evaluate(async () => { const g = window.__game, { newGame } = await import('./src/sim/state.js'), { applyAction: act } = await import('./src/sim/actions.js'), s = newGame(1); s.gold = 900; for (const [x, y] of [[392, 112], [752, 128]]) act(s, { type: 'build', ware: 'bolt', x, y }); act(s, { type: 'line', stops: ['d0', s.towers[0].id, s.towers[1].id] }); g.state = s; });
    await drag(page, [[572, 112], [480, 150], [396, 114]], false); await page.waitForTimeout(300); await must(page, 'Kein Verlust gezeigt', () => window.__game.hand.lost.length === 1);
  },
  choicePicked: async (page) => { await late(page, 300); await page.evaluate(() => { const g = window.__game; g.state.offer = ['gold', 'clear']; g.state.phase = 'reward'; }); await page.waitForTimeout(1600); await tap(page, 'reward', 1); await must(page, 'Nicht gewählt', () => window.__game.ui.pick === 1); },
  tip: async (page) => { await late(page, 7 * 60 + 2); await page.evaluate(() => { delete window.__game.meta.tips.shell; }); await page.waitForTimeout(900); await must(page, 'Kein Hinweis', () => window.__game.guide.tip === 'shell'); },
  choice: async (page) => {
    await known(page);
    await page.evaluate(async () => { const { play } = await import('./tests/bots.js'); let s, t = 240; do { s = play('gut', 7919, 5, t += 0.5); } while (s.wave < 5 || s.enemies.length + s.spawns.length > 1); window.__game.state = s; });
    await wait(page, () => window.__game.state.phase === 'reward'); await page.waitForTimeout(700);
  },
  late: async (page) => { await late(page, 12 * 60 + 4); await page.waitForTimeout(700); },
  // The heaviest moment: the last attack over all four roads (62 enemies, 12 towers). Time per picture over 3 seconds.
  perf: async (page) => {
    await late(page, 18 * 60); await page.waitForTimeout(500);
    const v = await page.evaluate(() => new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window), out = [], g = window.__game; let most = 0;
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); out.push(performance.now() - a); most = Math.max(most, g.state.enemies.length); });
      setTimeout(() => { window.requestAnimationFrame = raf; out.sort((a, b) => a - b); done([out[out.length >> 1], out[Math.floor(out.length * 0.95)], out.at(-1), out.length, most, g.state.towers.length]); }, 3000);
    }));
    console.log(`     Bildzeit: Median ${v[0].toFixed(2)} ms, p95 ${v[1].toFixed(2)} ms, längstes Bild ${v[2].toFixed(1)} ms, ${v[3]} Bilder in 3 s, bis zu ${v[4]} Feinde, ${v[5]} Türme`);
  },
  lost: async (page) => { await late(page, 400); await page.evaluate(() => { const s = window.__game.state; s.gate = 1; s.enemies.push({ id: 9999, road: 'se', kind: 'runner', d: 640, hp: 99, max: 99, off: 0 }); }); await wait(page, () => window.__game.state.phase === 'lost'); await page.waitForTimeout(900); },
  won: async (page) => { await late(page, 400); await page.evaluate(() => { const s = window.__game.state; s.wave = 20; s.plan = null; s.spawns.length = 0; s.enemies.length = 0; }); await wait(page, () => window.__game.state.phase === 'won'); await page.waitForTimeout(900); },

  // ---- Edges
  // A save that cannot be read: the backup is tried, then a new game begins and says so.
  broken: async (page) => {
    await page.evaluate(() => { localStorage.setItem('railhold:save', '{"saveVersion":3,"phase":"play","towers":"x"}'); localStorage.setItem('railhold:save-backup', 'kaputt'); });
    await page.addInitScript(() => { window.__keep = true; }); // (shots.mjs clears the store before every load; the reload below must keep it)
    await page.evaluate(() => { const s = localStorage.getItem('railhold:save'), b = localStorage.getItem('railhold:save-backup'); sessionStorage.setItem('s', s); sessionStorage.setItem('b', b); });
    await page.addInitScript(() => { try { const s = sessionStorage.getItem('s'); if (s) { localStorage.setItem('railhold:save', s); localStorage.setItem('railhold:save-backup', sessionStorage.getItem('b')); sessionStorage.clear(); } } catch {} });
    await page.reload(); await page.waitForTimeout(900);
    await must(page, 'Der defekte Stand muss gemeldet werden', () => !!document.querySelector('.note') && !!document.querySelector('[data-act="play"]'));
  },
  error: async (page) => { await late(page, 200); await page.evaluate(() => window.dispatchEvent(new Event('error'))); await page.waitForTimeout(600); },
  portrait: async (page) => { const v = page.viewportSize(); await late(page, 200); await page.setViewportSize({ width: v.height, height: v.width }); await page.waitForTimeout(500); },
  // Safe areas as on a device with a notch and a home bar (the insets are CSS variables, here set by hand).
  notch: async (page) => { await page.evaluate(() => { const r = document.documentElement.style; r.setProperty('--sa-l', '59px'); r.setProperty('--sa-r', '59px'); r.setProperty('--sa-b', '21px'); r.setProperty('--sa-t', '24px'); }); await late(page, 300); await page.waitForTimeout(400); },
  // The same screens with a foreign, wide font and 110 % type: no field may hang on the metrics of one font.
  hardGame: async (page) => { await late(page, 300); await page.evaluate(() => window.__game.harden()); const p = await page.evaluate(() => { const t = window.__game.state.towers[0]; return [t.x, t.y]; }); await drag(page, [p]); await page.waitForTimeout(400); },
  hardIntro: async (page) => { await page.evaluate(() => window.__game.harden()); await tap(page, 'play'); await page.waitForTimeout(6500); },
  hardManual: async (page) => { await page.evaluate(() => window.__game.harden()); await page.waitForTimeout(900); await tap(page, 'manual'); for (let i = 0; i < 2; i++) await tap(page, 'manualNext'); },
  hardLook: async (page) => { await page.evaluate(() => window.__game.harden()); await page.waitForTimeout(900); await tap(page, 'manual'); await tap(page, 'manualLook'); await tap(page, 'manualTab', 'places'); },
  hardLost: async (page) => { await late(page, 400); await page.evaluate(() => { window.__game.harden(); const s = window.__game.state; s.gate = 1; s.enemies.push({ id: 9999, road: 'se', kind: 'runner', d: 640, hp: 99, max: 99, off: 0 }); }); await wait(page, () => window.__game.state.phase === 'lost'); await page.waitForTimeout(900); },
  hardChoice: async (page) => { await late(page, 300); await page.evaluate(() => { const g = window.__game; g.harden(); g.state.offer = ['gold', 'depot']; g.state.phase = 'reward'; }); await page.waitForTimeout(900); },
  // 30 minutes of game time: the good bot plays game after game through the real loop, every second tick is drawn,
  // end sheets are built and tapped away. Memory after a forced clean-up every 5 minutes, and the number of DOM nodes.
  soak: async (page) => {
    await known(page);
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async () => {
      const { move } = await import('./tests/bots.js');
      const g = window.__game; window.__runs = 0; window.__wins = 0;
      g.act('play');
      window.__pump = async (seconds) => {
        for (let i = 0; i < seconds * 30; i++) {
          const s = g.state;
          if (s.phase === 'won' || s.phase === 'lost') { window.__runs++; if (s.phase === 'won') window.__wins++; g.frame(1 / 30); g.act('again'); continue; }
          if (i % 150 === 0 || s.phase === 'reward' || s.phase === 'intro') move('gut', s);
          g.update(); if (i % 2 === 0) g.frame(1 / 15);
          if (i % 900 === 0) await new Promise((r) => setTimeout(r, 0));
        }
      };
    });
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    for (let min = 0; min <= 30; min += 5) {
      if (min) for (let i = 0; i < 5; i++) await page.evaluate(() => window.__pump(60));
      const mb = await heap(), d = await page.evaluate(() => [document.getElementsByTagName('*').length, window.__runs, window.__wins, window.__game.state.wave, window.__game.fx.list.length]);
      console.log(`     ${min} min Spielzeit: ${mb.toFixed(2)} MB, ${d[0]} DOM-Knoten, ${d[1]} Partien beendet (${d[2]} gewonnen), Angriff ${d[3]}, ${d[4]} Effekte`);
    }
  },
  // Start: from the first byte to a title that can be tapped.
  startTime: async (page) => {
    const ms = await page.evaluate(() => new Promise((done) => { const t0 = performance.timeOrigin; const tick = () => (document.querySelector('.sheet.on [data-act="play"]') ? done(Math.round(performance.now())) : requestAnimationFrame(tick)); void t0; tick(); }));
    console.log(`     Titel bedienbar (dieser Lauf wurde nach ${ms} ms geprüft; Start siehe unten)`);
    await page.reload(); const t = await page.evaluate(() => new Promise((done) => { const tick = () => (document.querySelector('.sheet.on [data-act="play"]') ? done(Math.round(performance.now())) : requestAnimationFrame(tick)); tick(); }));
    const art = await page.evaluate(() => new Promise((done) => { const tick = () => (document.querySelector('.sheet[data-art]') ? done(Math.round(performance.now())) : requestAnimationFrame(tick)); tick(); }));
    console.log(`     Start bis bedienbar: ${t} ms, Titelbild da nach ${art} ms`);
  },
  // Draws the app icon with the renderer of the game and writes it as PNG without an alpha channel (icon-1024, -512, -180).
  icon: async (page) => {
    await page.waitForTimeout(900);
    for (const size of [1024, 512, 180]) {
      const data = await page.evaluate(async (size) => {
        const { appIcon } = await import('./src/manual.js');
        const big = appIcon(window.__game.view, 1024), c = document.createElement('canvas'); c.width = c.height = size;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, size, size);
        if (size === 1024) { c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;height:100vh;width:auto'; document.body.appendChild(c); }
        const px = g.getImageData(0, 0, size, size).data;
        let s = ''; for (let i = 0; i < px.length; i += 8192) s += String.fromCharCode(...px.subarray(i, i + 8192));
        return btoa(s);
      }, size);
      writeFileSync(new URL(`./icon-${size}.png`, import.meta.url), pngRgb(Buffer.from(data, 'base64'), size));
    }
  },
  // The scripted check of main.js in this window size, also with a foreign font and bigger type.
  check: async (page) => { await page.evaluate(() => window.__smoke()); },
};
