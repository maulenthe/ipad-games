import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, weekSettlement, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { factor, pointsLeft, recordProfit } from '../src/sim/development.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { planeUnlocked } from '../src/sim/fleet.js';
import { turnaroundFactor } from '../src/sim/airport.js';
import { gateOrder, updatePlanes } from '../src/sim/flights.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { distanceKm } from '../src/sim/geo.js';
import { CONFIG } from '../src/config.js';

const invest = (s,id) => applyAction(s,{ type:'develop', id }).ok;

test('milestones fund choices once; profitable years add exactly one point', () => {
  const s = createState(3);
  assert.equal(invest(s,'fuel'),false);
  s.stats.delivered = CONFIG.development.milestones[0];
  assert.equal(invest(s,'handling'),false);
  assert.ok(invest(s,'fuel'));
  assert.equal(invest(s,'fuel'),false);
  assert.equal(invest(s,'publicity'),false);
  s.day = CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear;
  assert.equal(applyAction(s,{ type:'develop', id:'widebody' }).reason, 'Der Widebody ist bereits verfügbar.');
  recordProfit(s, 51, 9); recordProfit(s, 52, -10);
  assert.equal(pointsLeft(s), 0);
  recordProfit(s, 104, 1);
  assert.equal(pointsLeft(s), 1);
  assert.deepEqual(deserialize(serialize(s)),s);
});

test('upgrades change real flights, turnaround, premium demand and fleet costs', () => {
  const s = createState(4);
  s.stats.delivered = 400000; s.development.profitableYears = 3;
  const demand = tier => weeklyDemand(s,'PAR','LON',tier);
  const base = demand('normal'), premium = demand('premium');
  const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-8);
  assert.ok(invest(s,'publicity')); assert.ok(invest(s,'premium'));
  close(demand('normal'),base * CONFIG.development.nodes.publicity.factor);
  close(demand('premium'),premium * CONFIG.development.nodes.publicity.factor * CONFIG.development.nodes.premium.factor);
  assert.ok(invest(s,'fuel')); assert.ok(invest(s,'handling'));
  close(turnaroundFactor(s.airports.PAR,s),CONFIG.development.nodes.handling.factor);
  assert.equal(planeUnlocked(s,CONFIG.planes.widebody),false);
  assert.ok(invest(s,'maintenance')); assert.ok(invest(s,'widebody'));
  assert.ok(planeUnlocked(s,CONFIG.planes.widebody));
  const route = applyAction(s,{type:'openRoute',a:'PAR',b:'LON'});
  assert.ok(applyAction(s,{type:'addPlane',routeId:route.routeId,planeType:'narrow'}).ok);
  const p = s.planes[0];
  updatePlanes(s,10);
  assert.equal(s.week.fuel,Math.round(distanceKm(p.from,p.to)*CONFIG.planes[p.type].fuelPerKm*factor(s,'fuel')));
  weekSettlement(s);
  assert.equal(s.lastWeek.maintenance,Math.round(CONFIG.planes[p.type].maintenancePerWeek*factor(s,'maintenance')));
});

test('old saves credit known passenger milestones and skip a partial financial year', () => {
  const s=createState(7); s.saveVersion=7; delete s.development;
  s.lastDay=14; s.day=14; s.stats.delivered=6000;
  const next=deserialize(serialize(s));
  assert.equal(pointsLeft(next),2);
  recordProfit(next,52,1000);
  assert.equal(pointsLeft(next),2);
  recordProfit(next,104,1000);
  assert.equal(pointsLeft(next),3);
});

test('gate queue shows arrival order, omits hangars and breaks ties by aircraft ID', () => {
  const s=createState(8);
  const r=applyAction(s,{type:'openRoute',a:'PAR',b:'LON'});
  s.cash=10000000;
  for(let i=0;i<6;i++) applyAction(s,{type:'addPlane',routeId:r.routeId});
  const [a,b,c,d,e,f]=s.planes;
  for(const p of s.planes){p.from='PAR';p.to='LON';p.groundSince=1;p.wait=1;}
  a.groundSince=2; e.mode='refit'; f.route=null;
  assert.deepEqual(gateOrder(s,'PAR').map(p=>p.id),[b.id,c.id,d.id,a.id]);
  updatePlanes(s,.1);assert.equal(a.wait,1);assert.ok(b.wait<1);
  s.airports.PAR.upgrades.gates++;updatePlanes(s,.1);assert.ok(a.wait<1);
});

test('normal speed advances exactly one day in two and a half seconds', () => {
  const s=createState(8);
  for(let i=0;i<50;i++) step(s,.05);
  assert.equal(s.lastDay,1);
  assert.ok(Math.abs(s.day-1)<1e-8);
});

test('an airline can fund a five-year network while investing its earned points', async () => {
  const { playBot } = await import('./helpers.js');
  const days = 5 * CONFIG.time.daysPerWeek * CONFIG.time.weeksPerYear;
  for (const seed of [1, 7, 42]) {
    const s = playBot({ seed, days, routes: [['LON','PAR'], ['LON','MAD'], ['PAR','ROM']],
      grow: true, hubs: true, premium: true, reserve: 700000,
      development: ['fuel', 'maintenance', 'handling', 'publicity', 'premium'] });
    assert.equal(s.over, null);
    assert.equal(s.lastDay, days);
    assert.ok(s.development.owned.includes('premium'));
    assert.ok(pointsLeft(s) >= 0);
  }
});
