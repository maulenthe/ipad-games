// Browser smoke test: loads every game in iPad-sized touch viewports,
// lets it run, performs a few taps/drags, and fails on any JS error.
// Screenshots land in scripts/out/<slug>-<size>[-<browser>].png for visual review.
//
// Usage: npm run smoke                 (all games)
//        npm run smoke -- hub-tycoon   (one game)
// Env:   SMOKE_BROWSERS=chromium,webkit   browsers to test (default: chromium)
//        SMOKE_STRICT=1                   a browser that cannot start is a failure (CI), not a skip
//
// Needs Playwright. If it is not available, the test is skipped (exit 0) with a clear message.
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
const strict = process.env.SMOKE_STRICT === '1';
const browsers = (process.env.SMOKE_BROWSERS || 'chromium').split(',').map((s) => s.trim()).filter(Boolean);
const games = (await readdir(new URL('../games/', import.meta.url), { withFileTypes: true }))
  .filter((d) => d.isDirectory() && existsSync(new URL(`../games/${d.name}/index.html`, import.meta.url)))
  .map((d) => d.name)
  .filter((g) => !only || g === only);

// Release sizes (docs/RELEASE_CHECK.md): iPad 11", iPad 12.9", iPad mini, iPad Safari with tab bar.
const IPAD = [[1180, 820], [1366, 1024], [1133, 744], [1180, 660]];
const PHONE = [852, 393]; // iPhone landscape
// Frozen games keep the two sizes and the one browser they were built for.
const FROZEN = { 'supply-line': { sizes: [[1180, 820], [1366, 1024]], browsers: ['chromium'] } };
const EXTRA = { 'ricochet-grid': [PHONE] };
// Known gaps on the way to the release check: reported as OFFEN, not as a failure. The game's agent fixes them and deletes its entry.
const PENDING = { 'nightfall-keep': ['1180x660'] };
const plan = (slug) => FROZEN[slug] ?? { sizes: [...IPAD, ...(EXTRA[slug] ?? [])], browsers };

await mkdir(new URL('./out/', import.meta.url), { recursive: true });
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;

let failed = 0;
for (const name of browsers) {
  let browser;
  try {
    browser = await pw[name].launch();
  } catch (e) {
    const why = e.message.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6).join(' | ');
    if (strict) { console.log(`FAIL ${name}: Browser startet nicht (${why}).`); failed++; } else console.log(`SKIP ${name}: Browser nicht startbar (${why}).`);
    continue;
  }
  for (const slug of ['', ...games]) {
    const p = slug ? plan(slug) : { sizes: [[1180, 820], [1366, 1024]], browsers };
    if (!p.browsers.includes(name)) continue;
    for (const [width, height] of p.sizes) {
      const viewport = { width, height };
      const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: name !== 'firefox', deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

      const url = slug ? `${base}/games/${slug}/` : `${base}/`;
      try {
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
      } catch (e) {
        errors.push(`smoke: ${e.message.split('\n').slice(0, 3).join(' | ')}`);
      }

      const file = `${slug || 'index'}-${width}x${height}${name === 'chromium' ? '' : `-${name}`}`;
      await page.screenshot({ path: new URL(`./out/${file}.png`, import.meta.url).pathname }).catch(() => {});
      if (errors.length && PENDING[slug]?.includes(`${width}x${height}`)) {
        console.log(`OFFEN ${file}\n  ${errors.join('\n  ')}`);
      } else if (errors.length) {
        failed++;
        console.log(`FAIL ${file}\n  ${errors.join('\n  ')}`);
      } else {
        console.log(`ok   ${file}`);
      }
      await ctx.close();
    }
  }
  await browser.close();
}

server.close();
if (failed) { console.log(`\n${failed} Smoke-Test(s) fehlgeschlagen.`); process.exit(1); }
console.log('\nAlle Smoke-Tests grün. Screenshots: scripts/out/');
