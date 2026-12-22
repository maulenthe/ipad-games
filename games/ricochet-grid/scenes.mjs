// Scenes for `node scripts/shots.mjs ricochet-grid` (v0.14: weight – boss warning at the gate, a heavy blow's number, the core pulse's pressure wave).
// Each scene gets a fresh page with an empty save; window.__game is the debug hook from src/main.js.
// A run after the first one (no guided start), in wave 4 with a few units, boosts, light and one tree point.
const run = (page) => page.evaluate(() => {
  const g = window.__game; g.meta.runs = 1; g.pick.core = 'prisma'; g.pick.danger = 0; g.act('new');
  const s = g.state;
  s.light = 60;
  for (const i of [0, 1, 2]) { g.act('offer', i); g.act('buy', i); }
  s.wave = 4; s.points = 1; s.light = 31; s.tree = { schaden: 1 };
  s.modules.push({ id: 'force' });
  s.last = { wave: 3, collected: 17, swept: 4, interest: 3, extra: 0, damage: 4, stolen: 0, points: 1 };
  g.act('reroll'); s.light = 31; g.act('closeTree');
});
// A finger in screen px on a point of the field.
const touch = (page, type, x, y) => page.evaluate(([type, x, y]) => {
  const c = document.getElementById('game'), k = Math.min(innerWidth / 1200, innerHeight / 840);
  const ox = (innerWidth - 1200 * k) / 2, oy = (innerHeight - 840 * k) / 2;
  c.dispatchEvent(new PointerEvent(type, { clientX: ox + x * k, clientY: oy + y * k, pointerId: 1, bubbles: true }));
}, [type, x, y]);

export default {
  title: async () => {},
  workshop: async (page) => { await run(page); await page.waitForTimeout(700); },
  card: async (page) => { await run(page); await page.evaluate(() => window.__game.act('offer', 1)); await page.waitForTimeout(500); },
  // Wave 4: the finger holds the orbiter (from 100 px beside it) and drags it out to a wide circle.
  steer: async (page) => {
    await run(page);
    await page.evaluate(() => document.querySelector('[data-act="start"]').click());
    await page.waitForTimeout(3500);
    const u = await page.evaluate(() => { const o = window.__game.state.units.find(x => x.type === 'orbiter'); return { x: o.x, y: o.y }; });
    await touch(page, 'pointerdown', u.x + 70, u.y + 40);
    await page.waitForTimeout(150);
    const out = { x: 600 + (u.x - 600) * 2.4, y: 420 + (u.y - 420) * 2.4 };
    await touch(page, 'pointermove', out.x + 70, out.y + 40);
    await page.waitForTimeout(400);
  },
  // A full wave for the poster and the frame-time check: six units, about 200 enemies on the field.
  wave: async (page) => {
    await run(page);
    await page.evaluate(async () => {
      const { makeUnit } = await import('./src/sim/state.js');
      const { recalc } = await import('./src/sim/mods.js');
      const { respaceOrbit } = await import('./src/sim/shop.js');
      const { spawnAt } = await import('./src/sim/enemies.js');
      const g = window.__game, s = g.state;
      s.units = [];
      for (const [t, tier] of [['runner', 3], ['orbiter', 2], ['gunner', 2], ['tracer', 1], ['pulsar', 2], ['weaver', 1]]) { const u = makeUnit(s, t); u.tier = tier; s.units.push(u); }
      respaceOrbit(s); recalc(s);
      s.wave = 12;
      document.querySelector('[data-act="start"]').click();
      const kinds = ['runner', 'runner', 'swarm', 'swarm', 'swarm', 'brute'];
      for (let i = 0; i < 200; i++) {
        const a = (i * 2.399) % (Math.PI * 2), d = 300 + (i * 37) % 280;
        const e = spawnAt(s, kinds[i % kinds.length], 600 + Math.cos(a) * d * 1.35, 420 + Math.sin(a) * d, i % 4);
        if (e) e.maxHp = e.hp = e.hp * 6;
      }
    });
    await page.waitForTimeout(1800);
    // Time of each frame callback (render + sim) over 2 s, printed for the report.
    const ms = await page.evaluate(() => new Promise((done) => {
      const raf = window.requestAnimationFrame.bind(window), out = [];
      window.requestAnimationFrame = (cb) => raf((t) => { const a = performance.now(); cb(t); out.push(performance.now() - a); });
      setTimeout(() => { window.requestAnimationFrame = raf; done({ out, alive: window.__game.state.rt.alive }); }, 2000);
    }));
    const v = ms.out.sort((a, b) => a - b), med = v[v.length >> 1], p95 = v[Math.floor(v.length * 0.95)];
    console.log(`     Bildzeit: Median ${med.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms, ${v.length} Frames, ${ms.alive} Gegner`);
  },
  // Weight (v0.14): a Rammbock arrives in a moment (its gate burns rose), a heavy blow shows its number, the core pulse runs out.
  impact: async (page) => {
    await run(page);
    await page.evaluate(() => document.querySelector('[data-act="start"]').click());
    await page.waitForTimeout(1500);
    await page.evaluate(async () => {
      const { spawnAt } = await import('./src/sim/enemies.js');
      const g = window.__game, s = g.state, rt = s.rt;
      rt.spawns.splice(rt.spawnAt, 0, { tick: rt.waveTick + 45, type: 'ram', edge: 1, t: 0.4, clump: false });
      const b = spawnAt(s, 'brute', 820, 250, 0);
      if (b) g.fx.on('big', b.x, b.y, 148, 0);
    });
    await page.waitForTimeout(300);
    await touch(page, 'pointerdown', 600, 420); await touch(page, 'pointerup', 600, 420);
    await page.waitForTimeout(110);
  },
  // The run falls: the end scene halfway (field goes dark, an ember ring closes in).
  fallen: async (page) => {
    await run(page);
    await page.evaluate(() => { document.querySelector('[data-act="start"]').click(); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { window.__game.state.core.hp = 0; });
    await page.waitForFunction(() => window.__game.state.phase === 'lost', null, { timeout: 15000 });
    await page.waitForTimeout(700);
  },
  tree: async (page) => { await run(page); await page.evaluate(() => document.querySelector('[data-act="tree"]').click()); await page.waitForTimeout(500); },
};
