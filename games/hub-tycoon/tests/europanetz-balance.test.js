import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { routeProfitAdvice } from '../src/sim/report-advice.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { monthReport } from '../src/report-panels.js';
import { playMinutes } from './bots.js';

test('Europanetz rewards continued growth beyond a settled four-aircraft network', () => {
  for (const seed of [1, 3, 7]) {
    const seconds = CONFIG.scenarios.network.days * CONFIG.time.secondsPerDay + 1;
    const settled = playMinutes({ mode: 'network', strategy: 'settled', seed, seconds });
    const active = playMinutes({ mode: 'network', strategy: 'active', seed, seconds });
    assert.equal(settled.state.routes.length, 3);
    assert.equal(settled.state.planes.length, 4);
    assert.ok(settled.log.every(action => action.t <= 240), 'the settled player stops within four minutes');
    assert.ok(settled.state.routes.every(route => settled.state.planes.some(plane => plane.route === route.id)));
    assert.ok(settled.state.over.stars <= 2, 'a settled network does not earn three stars');
    assert.equal(active.state.over.stars, 3, 'active growth earns three stars');
    assert.ok(active.state.stats.delivered > settled.state.stats.delivered);
    assert.ok(active.cashByMinute.length >= 10 && settled.cashByMinute.length >= 10);
    assert.ok([...active.cashByMinute, ...settled.cashByMinute].every(Number.isFinite));
  }
});

test('a loss-making route gets advice suited to its current fleet and past load', () => {
  assert.equal(routeProfitAdvice(null), null);
  assert.equal(routeProfitAdvice({ profit: 0, load: 0.3 }, 2), null);
  assert.match(routeProfitAdvice({ profit: -1, load: 0 }, 0), /kein Flugzeug/);
  assert.doesNotMatch(routeProfitAdvice({ profit: -1, load: 0.2 }, 1), /weniger Flugzeuge/);
  assert.match(routeProfitAdvice({ profit: -1, load: 0.2 }, 2), /weniger Flugzeuge/);
  assert.doesNotMatch(routeProfitAdvice({ profit: -1, load: CONFIG.report.lowLoadAdvice }, 2), /weniger Flugzeuge/);
  assert.match(routeProfitAdvice({ profit: -1, load: 0.9 }, 2), /Ticketpreis und Flugkosten/);
});

test('the weekly report shows useful advice for a single loss-making route', () => {
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ style: {}, children: [], setAttribute() {}, addEventListener() {},
    append(...children) { this.children.push(...children); } }) };
  try {
    const state = createState(1, 'network');
    const opened = applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
    assert.ok(opened.ok);
    const route = state.routes[0];
    state.lastMonth = { no: 1, totals: { delivered: 0, revenue: 0, fuel: 0, maintenance: 0, slots: 0, overhead: 0, profit: -1 },
      routes: [{ ...route, pax: 0, profit: -1, load: 0 }] };
    const text = nodes => nodes.flatMap(node => typeof node === 'string' ? [node] : node?.children ? text(node.children) : []).join(' ');
    const ctx = { show() {}, closeModal() {} };
    assert.match(text(monthReport(state, ctx)), /Die Route hat kein Flugzeug/);
    state.planes[0].route = route.id;
    state.lastMonth.routes[0].load = 0.9;
    const highLoad = text(monthReport(state, ctx));
    assert.match(highLoad, /Ticketpreis und Flugkosten/);
    assert.doesNotMatch(highLoad, /weniger Flugzeuge/);
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});
