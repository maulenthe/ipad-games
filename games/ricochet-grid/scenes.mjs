// Scenes for `node scripts/shots.mjs ricochet-grid` (v0.12: workshop, steering in a wave, tree).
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
  tree: async (page) => { await run(page); await page.evaluate(() => document.querySelector('[data-act="tree"]').click()); await page.waitForTimeout(500); },
};
