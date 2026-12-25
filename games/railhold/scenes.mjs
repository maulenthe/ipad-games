// Scenes for `node scripts/shots.mjs railhold`. window.__game is the debug hook from src/main.js.
// `late(page, seconds)`: the good bot from tests/bots.js plays up to this second, then the picture is live.
const late = (page, sec, seed = 7919) => page.evaluate(async ([sec, seed]) => {
  const { play } = await import('./tests/bots.js');
  const g = window.__game; g.state = play('gut', seed, 6, sec); g.fx.list.length = 0;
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

export default {
  start: async (page) => { await page.waitForTimeout(900); },
  // First line under the finger, just before the tower catches it.
  pull: async (page) => { await drag(page, [[90, 340], [200, 300], [262, 275]], false); await page.waitForTimeout(150); },
  fire: async (page) => { await drag(page, [[90, 340], [340, 270]]); await page.waitForTimeout(3700); },
  // The guided start with a real finger: first line, tower fires, second tower, line pulled further.
  second: async (page) => {
    await drag(page, [[90, 340], [340, 270]]);
    await page.waitForFunction(() => window.__game.state.towers.length > 1, null, { timeout: 20000 });
    await must(page, 'Turm 1 hat nicht gefeuert', () => window.__game.state.stats.kills === 3);
    await page.waitForTimeout(700); await drag(page, [[340, 270], [352, 350], [360, 428]], false); await page.waitForTimeout(220);
    await must(page, 'Turm 2 ist nicht eingerastet', () => window.__game.hand.stops.join() === 'd0,t0,t3');
  },
  // A reward from the tray onto a line.
  token: async (page) => {
    await late(page, 200); await page.evaluate(() => { window.__game.state.tray.train = 1; }); await page.waitForTimeout(300);
    const b = await page.evaluate(() => { const r = document.querySelectorAll('.slot')[1].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await drag(page, [b, [170, 338]], false, true); await page.waitForTimeout(150);
    await must(page, 'Der Zug findet keine Linie', () => !!window.__game.hand.target);
  },
  minute8: async (page) => { await late(page, 8 * 60 + 41); await page.waitForTimeout(900); },
  late: async (page) => {
    await late(page, 13 * 60 + 8); await page.waitForTimeout(700);
    const v = await page.evaluate(() => new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window), out = [];
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); out.push(performance.now() - a); });
      setTimeout(() => { window.requestAnimationFrame = raf; done(out.sort((a, b) => a - b)); }, 2000);
    }));
    console.log(`     Bildzeit: Median ${v[v.length >> 1].toFixed(2)} ms, p95 ${v[Math.floor(v.length * 0.95)].toFixed(2)} ms, ${v.length} Frames`);
  },
  reward: async (page) => {
    await late(page, 119.5, 4 * 7919);
    await page.waitForFunction(() => window.__game.state.phase === 'reward', null, { timeout: 8000 });
    await page.waitForTimeout(700);
  },
  lost: async (page) => { await late(page, 400); await page.evaluate(() => { const s = window.__game.state; s.gate = 0; }); await page.waitForTimeout(900); },
};
