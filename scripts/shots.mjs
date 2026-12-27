// Scene screenshots for visual review, so agents do not write their own Playwright script each time.
//
// Usage: node scripts/shots.mjs <slug> [scene ...]       (default: all scenes)
//        node scripts/shots.mjs <slug> --dpr 2            (sharp images for Mauritz)
//        node scripts/shots.mjs <slug> --vp 1180x660      (other viewport; 1180x660 = iPad Safari with tab bar)
//        node scripts/shots.mjs <slug> --keep             (do not clear the saved game before loading)
//        node scripts/shots.mjs <slug> --browser webkit   (Safari engine; needs the WebKit build, present in the CI)
//
// Scenes live in games/<slug>/scenes.mjs: `export default { name: async (page) => { ... } }`.
// Each scene starts from a fresh page (iPad 1180x820, touch) and is shot after it returns.
// Without scenes.mjs the script shoots the start screen. Prints one line per image and any page errors.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { startServer } from './serve.mjs';

const args = process.argv.slice(2);
const slug = args[0];
const dprAt = args.indexOf('--dpr');
const dpr = dprAt > 0 ? Number(args[dprAt + 1]) || 1 : 1;
const vpAt = args.indexOf('--vp');
const [vw, vh] = vpAt > 0 ? args[vpAt + 1].split('x').map(Number) : [1180, 820];
const brAt = args.indexOf('--browser');
const engine = brAt > 0 ? args[brAt + 1] : 'chromium';
const keep = args.includes('--keep');
const flags = ['--dpr', '--vp', '--browser'];
const only = args.slice(1).filter((a, i, all) => a !== '--keep' && !flags.includes(a) && !flags.includes(all[i - 1]));
if (!slug || !existsSync(new URL(`../games/${slug}/index.html`, import.meta.url))) {
  console.error('Aufruf: node scripts/shots.mjs <slug> [szene ...] [--dpr 2]'); process.exit(1);
}

const sceneFile = new URL(`../games/${slug}/scenes.mjs`, import.meta.url);
const scenes = existsSync(sceneFile) ? (await import(sceneFile.href)).default : { start: async () => {} };
const names = only.length ? only : Object.keys(scenes);

const pw = createRequire(import.meta.url)('playwright');
const out = new URL(`./out/shots/${slug}/`, import.meta.url);
await mkdir(out, { recursive: true });
const server = await startServer(0);
const url = `http://127.0.0.1:${server.address().port}/games/${slug}/`;
const browser = await pw[engine].launch();
let failed = 0;
for (const name of names) {
  if (!scenes[name]) { console.log(`?    ${name}: keine solche Szene`); failed++; continue; }
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, hasTouch: true, isMobile: true, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Clear the saved game once per scene, not again on a reload inside the scene.
  if (!keep) await page.addInitScript(() => { try { if (!sessionStorage.getItem('__shots')) { localStorage.clear(); sessionStorage.setItem('__shots', '1'); } } catch {} });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  try { await scenes[name](page); } catch (e) { errors.push(`scene: ${e.message}`); }
  const file = new URL(`${name}.png`, out).pathname;
  await page.screenshot({ path: file });
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${file}${errors.length ? `\n     ${errors.slice(0, 3).join('\n     ')}` : ''}`);
  if (errors.length) failed++;
  await ctx.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
