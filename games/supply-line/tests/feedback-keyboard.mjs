// Reproduce SLC-020: node games/supply-line/tests/feedback-keyboard.mjs
import assert from 'node:assert/strict';
import { startServer } from '../../../scripts/serve.mjs';

let playwright;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { playwright = await import(name); break; } catch { /* try next installed location */ }
}
if (!playwright) throw new Error('Playwright is required for the feedback keyboard check.');

const server = await startServer(0);
const browser = await playwright.chromium.launch();
try {
  for (const [lang, menu, feedback, send] of [['de', 'Menü', 'Feedback', 'Senden'], ['en', 'Menu', 'Feedback', 'Send']]) {
    const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await context.route('https://github.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: 'Offline test' }));
    await page.addInitScript(() => localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done' })));
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => window.__game.start('rostfluss', 'normal'));
    await page.getByRole('button', { name: menu, exact: true }).click();
    await page.getByRole('button', { name: feedback, exact: true }).click();
    const input = page.locator('#feedback-message');
    await input.fill('Test');
    const before = await page.evaluate(() => JSON.stringify(window.__game.state));
    await page.setViewportSize({ width: 1180, height: 189 });
    await page.waitForTimeout(300);
    const popupPromise = context.waitForEvent('page');
    await page.getByRole('button', { name: send, exact: true }).click();
    const popup = await popupPromise;
    await popup.waitForURL('https://github.com/**');
    await popup.waitForLoadState('domcontentloaded');
    const issue = new URL(popup.url());
    assert.equal(issue.origin, 'https://github.com');
    assert.match(issue.searchParams.get('body'), /1180 × 820/);
    await popup.close();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('pagehide'));
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => JSON.stringify(window.__game.state)), before);
    assert.equal(await input.inputValue(), 'Test');
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`Feedback keyboard + return: ${lang} OK`);
  }
} finally {
  await browser.close();
  server.close();
}
