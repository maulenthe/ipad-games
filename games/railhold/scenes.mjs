// Scenes for `node scripts/shots.mjs railhold`. window.__game is the debug hook from src/main.js.
// `late(page, seconds)`: the good bot from tests/bots.js plays up to this second, then the picture is live.
const late = (page, sec, seed = 7919) => page.evaluate(async ([sec, seed]) => {
  const { play } = await import('./tests/bots.js');
  const g = window.__game; g.state = play('gut', seed, 5, sec); g.fx.list.length = 0;
}, [sec, seed]);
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
const slot = (page, name) => page.evaluate((n) => { const r = document.querySelector(`[aria-label="${n}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, name);
// A tower from the bar: the finger ends 52 px below the place, so the tower stands above it.
const setTower = async (page, x, y, release = true) => { await drag(page, [await slot(page, 'Bolzenturm'), [x + 30, y + 160], [x, y + 52]], release, true); await page.waitForTimeout(250); };
const H = [[392, 112], [330, 440], [752, 128], [930, 434]], D = [462, 337], MILL = [232, 330];

export default {
  start: async (page) => { await page.waitForTimeout(1500); },
  // The tower hangs in the finger: range, piece of road, hits.
  place: async (page) => { await setTower(page, 384, 120, false); await must(page, 'kein Platz', () => window.__game.hand.spot.ok && window.__game.hand.spot.hill); },
  // The guided start with a real finger: tower, line, tower fires, mill, gold, second tower and its line.
  guided: async (page) => {
    await setTower(page, ...H[0]); await must(page, 'Turm 1 steht nicht', () => window.__game.state.towers.length === 1);
    await drag(page, [D, H[0]]); await must(page, 'Linie 1 fehlt', () => window.__game.state.phase === 'play');
    await page.waitForFunction(() => window.__game.state.stats.kills >= 3, null, { timeout: 15000 });
    await drag(page, [D, MILL]); await must(page, 'Mühle nicht angebunden', () => window.__game.state.lines.length === 2);
    await page.waitForFunction(() => window.__game.state.towers.length === 1 && window.__game.state.gold >= 62, null, { timeout: 40000 });
    console.log(`     Gold für Turm 2 nach ${await page.evaluate(() => window.__game.state.t.toFixed(0))} s Spielzeit`);
    await setTower(page, ...H[1]); await must(page, 'Turm 2 steht nicht', () => window.__game.state.towers.length === 2);
    await drag(page, [H[0], H[1]]); await must(page, 'Turm 2 hat keine Linie', () => window.__game.state.lines[0].stops.length === 3);
    await page.waitForTimeout(600);
  },
  // The heart: the line of a tower is pulled on to the mill. Both numbers above the finger.
  mill: async (page) => {
    await setTower(page, ...H[0]); await drag(page, [D, H[0]]); await page.waitForTimeout(9000);
    await drag(page, [H[0], [300, 230], [236, 322]], false); await page.waitForTimeout(300);
    await must(page, 'Mühle rastet nicht ein', () => window.__game.hand.info?.to.gold > 0);
  },
  // Next to the road: more hits, but the enemy reaches the tower. The mine burns until a train comes by.
  risk: async (page) => {
    await late(page, 130); await page.evaluate(() => { const s = window.__game.state, y = s.yards[2]; s.gold = 400; y.hp = 0; y.down = true; y.stock = 0; s.towers[0].hp = 14; });
    await setTower(page, 1010, 482, false); await page.waitForTimeout(400); await must(page, 'kein Risiko', () => window.__game.hand.spot.ok && window.__game.hand.spot.risk);
  },
  // A tap on a tower: upgrade and sell.
  tower: async (page) => {
    await late(page, 300); const p = await page.evaluate(() => { const t = window.__game.state.towers[0]; return [t.x, t.y]; });
    await drag(page, [p]); await page.waitForTimeout(400); await must(page, 'Kein Turm gewählt', () => !!window.__game.hand.picked);
  },
  choice: async (page) => {
    await page.evaluate(async () => { const { play } = await import('./tests/bots.js'); let s, t = 240; do { s = play('gut', 7919, 5, t += 0.5); } while (s.wave < 5 || s.enemies.length + s.spawns.length > 1); window.__game.state = s; });
    await page.waitForFunction(() => window.__game.state.phase === 'reward', null, { timeout: 15000 }); await page.waitForTimeout(700);
  },
  late: async (page) => {
    await late(page, 12 * 60 + 4); await page.waitForTimeout(700);
    const v = await page.evaluate(() => new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window), out = [];
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); out.push(performance.now() - a); });
      setTimeout(() => { window.requestAnimationFrame = raf; done(out.sort((a, b) => a - b)); }, 2000);
    }));
    console.log(`     Bildzeit: Median ${v[v.length >> 1].toFixed(2)} ms, p95 ${v[Math.floor(v.length * 0.95)].toFixed(2)} ms, ${v.length} Frames`);
  },
  lost: async (page) => { await late(page, 400); await page.evaluate(() => { const s = window.__game.state; s.gate = 0; }); await page.waitForTimeout(900); },
};
