// D3: sample the real renderer's main-thread call stacks without changing render.js.
// Existing browser tools: D3_PLAYWRIGHT=... D3_CHROMIUM=... [D3_ZOOM=0.45] node games/supply-line/tests/d3-render-profile.mjs [seed]
// (D3_PLAYWRIGHT must be an ES module entry, e.g. …/playwright/index.mjs.)
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';
import { step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { playBot, DT } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';

const seed = Number(process.argv[2] ?? 1);
const zoom = Number(process.env.D3_ZOOM ?? 1); // 1 = start zoom, CONFIG.camera.minZoom = whole board
if (!Number.isInteger(seed) || seed < 0) throw new Error('seed must be a non-negative integer');
if (!process.env.D3_PLAYWRIGHT) throw new Error('Set D3_PLAYWRIGHT to an existing Playwright module');
const state = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', difficulty: 'normal', spend: true, untilWave: 14, seed });
if (state.phase !== 'build' || state.wave !== 14 || !applyAction(state, { type: 'startWave' }).ok) throw new Error('Bot did not start wave 15');
let snapshot = null;
let peakEnemies = 0;
for (let i = 0; i < 3600 * CONFIG.sim.tickRate && state.phase === 'wave' && !isOver(state); i++) {
  step(state, DT);
  if (state.enemies.length > peakEnemies) { peakEnemies = state.enemies.length; snapshot = structuredClone(state); }
}
if (!snapshot || state.phase === 'wave') throw new Error('No completed wave or busy snapshot');
const pw = await import(process.env.D3_PLAYWRIGHT);
const server = await startServer(0);
let browser;
try {
  browser = await pw.chromium.launch(process.env.D3_CHROMIUM ? { executablePath: process.env.D3_CHROMIUM } : {});
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/`);
  const session = await page.context().newCDPSession(page);
  await session.send('Profiler.enable');
  await session.send('Profiler.setSamplingInterval', { interval: 100 });
  // Prepare the actual renderer, same map, camera and warmup as the D3 timing script.
  await page.evaluate(async ([snapshot, zoom]) => {
    const { createRenderer } = await import('./src/render.js');
    const { createCamera, setViewport } = await import('./src/engine/camera.js');
    const { CONFIG } = await import('./src/config.js');
    const renderer = createRenderer(document.createElement('canvas'));
    const cam = createCamera({ x: snapshot.world.cols * CONFIG.world.tile / 2, y: snapshot.world.rows * CONFIG.world.tile / 2, zoom, minZoom: 0.1 });
    setViewport(cam, 1180, 820);
    renderer.resize(1180, 820);
    const view = { showNet: false, fields: false, time: snapshot.time, now: snapshot.time };
    for (let i = 0; i < 15; i++) renderer.draw(snapshot, cam, view);
    window.__d3Profile = { renderer, cam, view, snapshot };
  }, [snapshot, zoom]);
  await session.send('Profiler.start');
  const drawMs = await page.evaluate(() => {
    const { renderer, cam, view, snapshot } = window.__d3Profile;
    const start = performance.now();
    for (let i = 0; i < 240; i++) renderer.draw(snapshot, cam, view);
    return performance.now() - start;
  });
  const { profile } = await session.send('Profiler.stop');
  // Use the nearest known ancestor for each sample. The drawGround remainder includes its direct canvas calls.
  const parts = [
    ['terrain', 'drawLitTerrain', '/src/render.js'], ['table', 'drawTable', '/src/boardview.js'],
    ['plate', 'drawPlate', '/src/boardview.js'], ['windows', 'drawWindows', '/src/sceneryview.js'],
    ['arrows', 'drawPathArrows', '/src/render.js'], ['biome', 'drawBiomeLive', '/src/biomeview.js'],
    ['winter', 'drawWinterLive', '/src/winterview.js'], ['groundOther', 'drawGround', '/src/render.js'],
    ['setup', 'beginFrame', '/src/render.js'], ['network', 'drawNetLayer', '/src/render.js'],
    ['buildings', 'drawBuildings', '/src/render.js'], ['guides', 'drawGuides', '/src/render.js'],
    ['battle', 'drawBattle', '/src/render.js'], ['warnings', 'drawWarnings', '/src/render.js'],
  ];
  const nodes = new Map(profile.nodes.map(node => [node.id, node]));
  const parent = new Map();
  for (const node of profile.nodes) for (const child of node.children ?? []) parent.set(child, node.id);
  const totals = Object.fromEntries(parts.map(([label]) => [label, 0]));
  let unattributed = 0;
  for (let i = 0; i < (profile.samples?.length ?? 0); i++) {
    let id = profile.samples[i];
    const dt = profile.timeDeltas[i] ?? 0;
    let stage = null;
    while (id != null) {
      const frame = nodes.get(id)?.callFrame;
      const part = parts.find(([, name, url]) => frame?.functionName === name && frame.url.endsWith(url));
      if (part) { stage = part[0]; break; }
      id = parent.get(id);
    }
    if (stage) totals[stage] += dt; else unattributed += dt;
  }
  const total = Object.values(totals).reduce((a, b) => a + b, 0) + unattributed;
  if (!profile.samples?.length || total <= 0) throw new Error('CPU profiler returned no samples');
  console.log(JSON.stringify({ seed, map: state.mapId, wave: 15, phase: state.phase, lives: state.lives,
    browserVersion: browser.version(), buildings: snapshot.buildings.length,
    enemies: peakEnemies, carriers: snapshot.carriers.length, viewport: `1180x820 DPR 2, zoom ${zoom}`, draws: 240,
    drawMs, profilerSamples: profile.samples?.length ?? 0,
    partSampleMs: Object.fromEntries(Object.entries(totals).map(([stage, us]) => [stage, Number((us / 1000).toFixed(1))])),
    unattributedMs: Number((unattributed / 1000).toFixed(1)), totalSampleMs: Number((total / 1000).toFixed(1)),
    caveat: 'sampled main-thread call stacks of synchronous repeated drawing, not GPU time, FPS, or an iPad' }));
} finally { if (browser) await browser.close(); server.close(); }
