// SLC-007: run with Playwright already installed; no production or CI dependencies.
// node games/supply-line/tests/screen-check.mjs [output-directory]
// SL_STORE_CAPTURE=1 uses five store scenarios and iPad pixel dimensions.
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { serialize } from '../src/sim/save-format.js';
import { stepAt, stepCount } from '../src/tutorial.js';

async function playwright() {
  for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
    try { return await import(name); } catch { /* try next installed location */ }
  }
  throw new Error('Playwright is required for the screen check.');
}

function fixture({ mapId = 'kohlental', phase = 'build', tutorial = 'done', lab = false } = {}) {
  const s = createState(1, mapId, 'normal', 'campaign');
  s.wave = phase === 'won' || phase === 'lost' ? CONFIG.maps[mapId].campaign.waves.length : 1;
  s.phase = phase;
  if (phase === 'lost') s.lives = 0;
  if (phase === 'wave') s.spawnQueue = [{ type: 'runner', t: 100000 }];
  for (const stage of CONFIG.maps[mapId].campaign.learn ?? []) s.learned[stage.id] = true;
  if (lab) {
    s.buildings.push(makeBuilding(s, 'lab', 6, 10));
    s.fp = 100;
  }
  return { save: serialize(s), meta: { tutorial, tipsSeen: {} } };
}

function tutorialFixture(index) {
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 10000;
  for (let i = 0; i < index; i++) {
    const step = stepAt(i);
    if (step.build) {
      const [col, row] = step.tile;
      const result = applyAction(s, { type: 'build', building: step.build, col, row });
      if (!result.ok) throw new Error(`Tutorial fixture ${i + 1}: ${result.reason}`);
    }
    if (step.until?.wave) { s.wave = step.until.wave; s.phase = 'build'; }
  }
  if (index === stepCount() - 1) {
    s.phase = 'wave';
    s.spawnQueue = [{ type: 'runner', t: 100000 }];
  }
  return { save: serialize(s), meta: { tutorial: index, tipsSeen: {} } };
}

const TEXT = {
  de: { campaign: 'Kampagne', settings: 'Einstellungen', commander: 'Kommandant', resume: 'Weiterspielen', last: 'Letzte Partie' },
  en: { campaign: 'Campaign', settings: 'Settings', commander: 'Commander', resume: 'Continue', last: 'Last match' },
};

async function measure(page) {
  return page.evaluate(() => {
    const findings = [];
    const viewport = { width: innerWidth, height: innerHeight };
    const laidOut = (el) => {
      const modal = document.querySelector('.modal:not(.hidden)');
      if (modal && !modal.contains(el)) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      for (let node = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility !== 'visible' || +style.opacity === 0) return false;
        if (node !== el && /(auto|scroll)/.test(style.overflowX + ' ' + style.overflowY)) {
          const box = node.getBoundingClientRect();
          if (rect.right <= box.left || rect.left >= box.right || rect.bottom <= box.top || rect.top >= box.bottom) return false;
        }
      }
      return true;
    };
    const visible = (el) => {
      const modal = document.querySelector('.modal:not(.hidden)');
      if (modal && !modal.contains(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      let left = r.left, top = r.top, right = r.right, bottom = r.bottom;
      for (let node = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility !== 'visible' || +style.opacity === 0) return false;
        if (node !== el && /(hidden|clip|auto|scroll)/.test(style.overflowX + ' ' + style.overflowY)) {
          const box = node.getBoundingClientRect();
          if (/(hidden|clip|auto|scroll)/.test(style.overflowX)) { left = Math.max(left, box.left); right = Math.min(right, box.right); }
          if (/(hidden|clip|auto|scroll)/.test(style.overflowY)) { top = Math.max(top, box.top); bottom = Math.min(bottom, box.bottom); }
        }
      }
      return right > 0 && bottom > 0 && left < innerWidth && top < innerHeight && right > left && bottom > top;
    };
    const describe = (el) => {
      const text = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 100);
      return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} ${text}`.trim();
    };
    for (const el of document.querySelectorAll('#ui .panel, #ui .coach, #ui .hint, #ui .alert, #ui .preview, #ui .preview-mini, #ui .info, #ui .report, #ui .unlock-card, #ui button, #ui textarea, #ui select, #ui input')) {
      if (!laidOut(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.top < -1 || r.right > viewport.width + 1 || r.bottom > viewport.height + 1)
        findings.push({ rule: 'outside-viewport', element: describe(el), bounds: [r.left, r.top, r.right, r.bottom].map(Math.round) });
      if (el.matches('button, textarea, select, input') && visible(el) && !el.disabled && getComputedStyle(el).pointerEvents !== 'none' && (r.width < 44 || r.height < 44))
        findings.push({ rule: 'tap-target', element: describe(el), bounds: [Math.round(r.width), Math.round(r.height)] });
    }
    for (const el of document.querySelectorAll('#ui button, #ui p, #ui label, #ui h1, #ui h2, #ui h3, #ui span, #ui b')) {
      if (!visible(el) || !el.textContent.trim()) continue;
      const style = getComputedStyle(el);
      if ((el.scrollWidth > el.clientWidth + 1 && style.overflowX !== 'visible') ||
          (el.scrollHeight > el.clientHeight + 1 && style.overflowY !== 'visible' && style.overflowY !== 'auto' && style.overflowY !== 'scroll'))
        findings.push({ rule: 'clipped-text', element: describe(el), bounds: [el.clientWidth, el.clientHeight, el.scrollWidth, el.scrollHeight] });
    }
    const hud = document.querySelector('.hud-bar');
    const modal = document.querySelector('.modal:not(.hidden)');
    if (hud && visible(hud) && !modal) {
      const h = hud.getBoundingClientRect();
      for (const el of document.querySelectorAll('.coach, .hint, .alert, .preview, .preview-mini, .info, .report, .unlock-card')) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.left < h.right && r.right > h.left && r.top < h.bottom && r.bottom > h.top)
          findings.push({ rule: 'hud-overlap', element: describe(el), bounds: [r.left, r.top, r.right, r.bottom].map(Math.round), hudBounds: [h.left, h.top, h.right, h.bottom].map(Math.round) });
      }
    }
    return findings;
  });
}

function storeBuildFixture() {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 1000;
  for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) {
    const result = applyAction(s, { type: 'build', building, col, row });
    if (!result.ok) throw new Error(`Store fixture ${building}: ${result.reason}`);
  }
  return { save: serialize(s), meta: { tutorial: 'done', tipsSeen: {} } };
}
const storeCapture = process.env.SL_STORE_CAPTURE === '1';
const allScenarios = [
  { id: 'menu', setup: async () => {} },
  { id: 'campaign', setup: async (p, t) => p.locator('.title-btn').filter({ hasText: t.campaign }).click() },
  { id: 'settings', setup: async (p, t) => p.locator('.title-row').getByRole('button', { name: t.settings, exact: true }).click() },
  { id: 'commander', setup: async (p, t) => p.locator('.title-btn').filter({ hasText: t.commander }).click() },
  ...CONFIG.campaign.order.map((mapId) => ({ id: `start-${mapId}`, setup: async (p) => p.evaluate((id) => window.__game.start(id, 'normal'), mapId) })),
  { id: 'build', fixture: storeCapture ? storeBuildFixture() : fixture(), setup: async (p, t) => p.locator('.title-btn').filter({ hasText: t.resume }).click() },
  { id: 'wave', fixture: fixture({ phase: 'wave' }), setup: async (p, t) => p.locator('.title-btn').filter({ hasText: t.resume }).click() },
  { id: 'research', fixture: fixture({ lab: true }), setup: async (p, t) => { await p.locator('.title-btn').filter({ hasText: t.resume }).click(); await p.locator('.tech-btn').click(); } },
  ...['won', 'lost'].map((phase) => ({ id: phase, fixture: fixture({ phase }), setup: async (p, t) => p.locator('.title-btn').filter({ hasText: t.last }).click() })),
  ...Array.from({ length: stepCount() }, (_, index) => ({
    id: `tutorial-${index + 1}`, fixture: tutorialFixture(index),
    setup: async (p, t) => {
      const resume = p.locator('.title-btn').filter({ hasText: t.resume });
      if (await resume.count()) await resume.click();
      else await p.evaluate(() => window.__game.start('kohlental', 'normal'));
      await p.locator('.coach:not(.hidden)').waitFor();
      const label = await p.locator('.coach-step').innerText();
      if (!label.replace(/\s/g, '').includes(`${index + 1}/${stepCount()}`)) throw new Error(`Expected tutorial ${index + 1}, got ${label}`);
    },
  })),
];

const scenarios = storeCapture ? allScenarios.filter((s) => ['menu', 'campaign', 'build', 'research', 'won'].includes(s.id)) : allScenarios;

// Guard the measurement itself: each rule must detect a deliberately faulty fixture.
async function verifyDetector(browser) {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  try {
    await page.setContent(`<style>
      body { margin: 0 } .hud-bar { position: absolute; top: 0; left: 0; width: 400px; height: 40px; }
      .coach { position: absolute; top: 5px; right: 0; width: 80px; height: 30px; }
      button { position: absolute; left: -5px; top: 70px; width: 25px; height: 25px; overflow: hidden; }
      span { position: absolute; left: 100px; top: 100px; display: block; width: 20px; overflow: hidden; white-space: nowrap; }
    </style><div id="ui"><div class="hud-bar"></div><div class="coach">Card</div>
      <button>small</button><button style="left:20px;top:350px;width:50px;height:50px">offscreen</button>
      <span>A deliberately clipped label</span></div>`);
    const rules = new Set((await measure(page)).map((item) => item.rule));
    for (const expected of ['tap-target', 'outside-viewport', 'clipped-text', 'hud-overlap']) {
      if (!rules.has(expected)) throw new Error(`Screen detector self-test missed: ${expected}`);
    }
    if (!(await measure(page)).some((item) => item.rule === 'outside-viewport' && item.element.includes('offscreen')))
      throw new Error('Screen detector self-test missed a fully offscreen control');
  } finally {
    await page.close();
  }
}

const output = resolve(process.argv[2] ?? join(tmpdir(), 'supply-line-screen-check'));
await mkdir(output, { recursive: true });
const { chromium } = await playwright();
const server = await startServer(0);
const browser = await chromium.launch();
const report = [];
try {
  await verifyDetector(browser);
  const viewports = storeCapture ? [{ width: 1194, height: 834 }, { width: 1366, height: 1024 }] : [{ width: 1180, height: 820 }, { width: 1366, height: 1024 }];
  for (const viewport of viewports) {
    for (const lang of ['de', 'en']) {
      for (const scenario of scenarios) {
        const name = `${scenario.id}-${lang}-${viewport.width}x${viewport.height}`;
        const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: storeCapture ? 2 : 1 });
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        page.setDefaultNavigationTimeout(10000);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          const data = scenario.fixture ?? { meta: { tutorial: 'done', tipsSeen: {} } };
          await page.addInitScript(({ save, meta }) => {
            localStorage.clear();
            if (save) localStorage.setItem('supply-line:save', save);
            localStorage.setItem('supply-line:meta', JSON.stringify(meta));
          }, data);
          await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
          await page.waitForFunction(() => !!window.__game);
          await scenario.setup(page, TEXT[lang]);
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(350);
          await page.screenshot({ path: join(output, `${name}.png`) });
          for (const item of await measure(page)) report.push({ screen: name, ...item });
          for (const message of errors) report.push({ screen: name, rule: 'page-error', message });
          console.log(`checked ${name}`);
        } catch (error) {
          report.push({ screen: name, rule: 'screen-unavailable', message: error.message.split('\n')[0] });
          console.error(`FAILED ${name}: ${error.message.split('\n')[0]}`);
        } finally {
          await context.close();
        }
      }
    }
  }
  await writeFile(join(output, 'findings.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${scenarios.length * 4} screens, ${report.length} findings. Output: ${output}`);
  if (report.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
