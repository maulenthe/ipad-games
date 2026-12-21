// Scenes for `node scripts/shots.mjs ricochet-grid` (CEO, 21.12.). Extend them when a package changes what the player sees.
// Each scene gets a fresh page with an empty save; window.__game is the debug hook from src/main.js.
const run = (page) => page.evaluate(() => { const g = window.__game; g.pick.core = 'prisma'; g.pick.danger = 0; g.act('new'); });
const startWave = (page) => page.evaluate(() => document.querySelector('[data-act="start"]')?.click());

export default {
  title: async () => {},
  workshop: async (page) => { await run(page); await page.waitForTimeout(700); },
  wave: async (page) => { await run(page); await startWave(page); await page.waitForTimeout(6000); },
};
