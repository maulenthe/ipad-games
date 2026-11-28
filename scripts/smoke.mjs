// Browser smoke test: loads every game in an iPad-sized touch viewport,
// lets it run, performs a few taps/drags, and fails on any JS error.
// Screenshots land in scripts/out/<slug>.png for visual review.
//
// Usage: npm run smoke            (all games)
//        npm run smoke -- hub-tycoon   (one game)
//
// Needs Playwright + Chromium. If they are not available, the test is skipped
// (exit 0) with a clear message – unit tests (npm test) still run in CI.
import { readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { startServer } from './serve.mjs';

async function loadPlaywright() {
  const candidates = ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs'];
  for (const c of candidates) {
    try { return await import(c); } catch { /* try next */ }
  }
  return null;
}

const pw = await loadPlaywright();
if (!pw) {
  console.log('SKIP smoke: Playwright nicht installiert (npm i -g playwright && npx playwright install chromium).');
  process.exit(0);
}

const only = process.argv[2];
const games = (await readdir(new URL('../games/', import.meta.url), { withFileTypes: true }))
  .filter((d) => d.isDirectory() && existsSync(new URL(`../games/${d.name}/index.html`, import.meta.url)))
  .map((d) => d.name)
  .filter((g) => !only || g === only);

await mkdir(new URL('./out/', import.meta.url), { recursive: true });
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await pw.chromium.launch();
} catch (e) {
  console.log(`SKIP smoke: Chromium nicht startbar (${e.message.split('\n')[0]}).`);
  server.close();
  process.exit(0);
}

let failed = 0;
const viewports = [
  { width: 1180, height: 820 },
  { width: 1366, height: 1024 },
];

for (const slug of ['', ...games]) {
  for (const viewport of viewports) {
    const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

    const url = slug ? `${base}/games/${slug}/` : `${base}/`;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(800);

    if (slug) {
      // Generic interaction: a few taps on the canvas and a drag (pan).
      const { width: w, height: h } = viewport;
      for (const [x, y] of [[w * 0.5, h * 0.5], [w * 0.35, h * 0.6], [w * 0.65, h * 0.4]]) {
        await page.touchscreen.tap(x, y);
        await page.waitForTimeout(150);
      }
      await page.mouse.move(w * 0.5, h * 0.5);
      await page.mouse.down();
      await page.mouse.move(w * 0.4, h * 0.45, { steps: 8 });
      await page.mouse.up();
      // Optional game-specific hook: window.__smoke?.() may drive a scripted run.
      await page.evaluate(() => window.__smoke?.());
      await page.waitForTimeout(1500);
    }

    const name = `${slug || 'index'}-${viewport.width}x${viewport.height}`;
    await page.screenshot({ path: new URL(`./out/${name}.png`, import.meta.url).pathname });
    if (errors.length) {
      failed++;
      console.log(`FAIL ${name}\n  ${errors.join('\n  ')}`);
    } else {
      console.log(`ok   ${name}`);
    }
    await ctx.close();
  }
}

await browser.close();
server.close();
if (failed) { console.log(`\n${failed} Smoke-Test(s) fehlgeschlagen.`); process.exit(1); }
console.log('\nAlle Smoke-Tests grün. Screenshots: scripts/out/');
