// D3 Scheibe 2: the ground bitmap must not change the picture. Draws the same late Eisenkessel frame with and without
// CONFIG.perf.groundCache at several zooms and pan offsets and compares every pixel. Measured 16.12.: on the map
// 0 pixels differ; on the table around the board (zoomed out) a few grain pixels differ by up to 6 of 255.
// Usage: node games/supply-line/tests/d3-ground-check.mjs   (uses the pre-installed Playwright)
import { createRequire } from 'node:module';
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { playBot, DT } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const state = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', difficulty: 'normal', spend: true, untilWave: 14, seed: 1 });
if (!applyAction(state, { type: 'startWave' }).ok) throw new Error('Bot did not start wave 15');
for (let i = 0; i < 40 * CONFIG.sim.tickRate && !isOver(state); i++) step(state, DT);
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await startServer(0);
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
  for (const [zoom, dx] of [[1, 0], [1, 0.37], [0.45, 0.2], [0.7, 0], [1.6, 0.13]]) {
    const r = await page.evaluate(async ([snap, zoom, dx]) => {
      const { createRenderer } = await import('./src/render.js');
      const { createCamera, setViewport } = await import('./src/engine/camera.js');
      const { CONFIG } = await import('./src/config.js');
      const frame = (cache) => {
        CONFIG.perf.groundCache = cache;
        const canvas = document.createElement('canvas');
        const renderer = createRenderer(canvas);
        const cam = createCamera({ x: snap.world.cols * CONFIG.world.tile / 2 + dx, y: snap.world.rows * CONFIG.world.tile / 2, zoom, minZoom: 0.1 });
        setViewport(cam, 1180, 820);
        renderer.resize(1180, 820);
        for (let i = 0; i < 6; i++) renderer.draw(snap, cam, { showNet: false, fields: false, time: snap.time, now: snap.time + i / 60 });
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      };
      const a = frame(false);
      const b = frame(true);
      CONFIG.perf.groundCache = true;
      let diff = 0;
      let max = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { diff++; max = Math.max(max, Math.abs(a[i] - b[i])); }
      return { diff, max, size: a.length / 4 };
    }, [state, zoom, dx]);
    console.log(`zoom ${zoom} dx ${dx}: ${r.diff} channels differ (max ${r.max}) of ${r.size} px`);
    if (r.max > 8) bad++;
  }
} finally { await browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
