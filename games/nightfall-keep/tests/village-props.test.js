// NK-078: village props answer their building and their place (render-only layout, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf, distToPolyline, groundAt } from '../src/sim/terrain.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { villageProps, windGust, chimneyTop, smokePuff, nextFields, ruinParts, onRuinColumn, drawDamage, ruinSigns } from '../src/village-props.js';
import { place } from './helpers.js';
import { villageLanes, laneWear, laneWidth } from '../src/landscape.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { SAVE_VERSION } from '../src/sim/state.js';

const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };
const kinds = (props) => props.map(p => p.kind);

test('a farm fences its fields and a house keeps a garden', () => {
  const s = village();
  assert.ok(place(s, 'farm', { x: 200, y: -40 }));
  assert.ok(place(s, 'house', { x: -130, y: 70 }));
  const props = villageProps(s, terrainOf(s));
  const fence = props.find(p => p.kind === 'fence');
  assert.ok(fence && fence.pts.filter(Boolean).length >= 6, 'fence has posts');
  assert.ok(props.filter(p => p.kind === 'field' || p.kind === 'sprouts').length >= 2);
  assert.ok(kinds(props).includes('garden'));
});

test('farm plots fill the fence as a fan and leave roads and lanes as meadow', () => {
  const s = village();
  const T = terrainOf(s);
  const farms = [place(s, 'farm', { x: 200, y: -40 }), place(s, 'farm', { x: -200, y: 190 }), place(s, 'farm', { x: 60, y: 220 })];
  const props = villageProps(s, T);
  const F = THEME.village.field;
  let total = 0;
  for (const farm of farms.filter(Boolean)) {
    const plots = props.filter(p => (p.kind === 'field' || p.kind === 'sprouts') && p.slot === farm.id);
    total += plots.length;
    for (const p of plots) {
      assert.ok(p.a1 - p.a0 > 0.6 && p.a1 - p.a0 < 0.9, 'a plot spans about a third of the fan');
      // Corners and middle of the plot: inside the fence, never on a road.
      for (const a of [p.a0, (p.a0 + p.a1) / 2, p.a1]) {
        for (const r of [F.inner, p.outer]) {
          const x = p.cx + Math.cos(a) * r; const y = p.cy + Math.sin(a) * r * F.squash;
          assert.ok(Math.hypot((x - farm.x) / 64, (y - farm.y) / 54) < 1, 'plot inside the fence');
          for (const road of T.roads) assert.ok(distToPolyline(road.pts, x, y) > 8, 'plot clear of the road');
        }
      }
    }
  }
  assert.ok(total >= 6, `most plots fit (${total})`);
});

test('NK-128: fields and fence grow with the farm, one more hay stack per level', () => {
  const s = village();
  const T = terrainOf(s);
  const farm = place(s, 'farm', { x: 200, y: -40 });
  const F = THEME.village.field;
  const look = () => {
    const props = villageProps(s, T);
    const fence = props.find(p => p.kind === 'fence' && p.x === farm.x && p.y === farm.y);
    const posts = fence.pts.filter(Boolean);
    return {
      outer: Math.max(...props.filter(p => p.slot === farm.id && (p.kind === 'field' || p.kind === 'sprouts')).map(p => p.outer)),
      fence: Math.max(...posts.map(([x, y]) => Math.hypot(x - farm.x, y - farm.y))),
      hay: props.filter(p => p.kind === 'hay').length,
    };
  };
  const before = look();
  assert.equal(before.outer, F.outer);
  applyAction(s, { type: 'upgrade', slot: farm.id, path: Object.keys(CONFIG.upgrades.farm)[0] });
  assert.equal(s.slots[farm.id].building.level, 2);
  const after = look();
  assert.equal(after.outer, F.outer + F.grow, 'plots reach further');
  assert.ok(after.fence > before.fence + F.grow / 2, 'fence moves out');
  assert.equal(after.hay, before.hay + 1);
});

test('NK-128: wind in the grain comes in gusts and stays small', () => {
  const W = THEME.village.wind;
  let low = Infinity; let high = 0;
  for (let now = 0; now < 2 * Math.PI / W.gustSpeed; now += 0.1) {
    const g = windGust(now);
    low = Math.min(low, g); high = Math.max(high, g);
  }
  assert.ok(low < 0.05, 'calm between gusts');
  assert.ok(high > W.bend * 0.9 && high <= W.bend, 'a gust bends the ears by at most W.bend px');
});

test('towers carry two torches at their foot', () => {
  const s = village();
  const tower = place(s, 'archer', { x: -160, y: 160 });
  const torches = villageProps(s, terrainOf(s)).filter(p => p.kind === 'torch');
  assert.equal(torches.length, 2);
  for (const t of torches) assert.ok(Math.hypot(t.x - tower.x, t.y - tower.y) < 40);
});

test('the woodcutter leaves stumps on the way to the forest', () => {
  const s = village();
  const T = terrainOf(s);
  const [fx, fy, fr] = T.forests[0];
  const lumber = place(s, 'lumber', { x: fx * 0.7, y: fy * 0.7 });
  assert.ok(lumber);
  const edge = (x, y) => Math.hypot(x - fx, y - fy) - fr;
  const stumps = villageProps(s, T).filter(p => p.kind === 'stump');
  assert.ok(stumps.length >= 1, 'at least one stump');
  for (const st of stumps) assert.ok(edge(st.x, st.y) < edge(lumber.x, lumber.y), 'stump lies towards the forest');
});

test('the green gains a well from three houses and a market from eight buildings', () => {
  const s = village();
  const T = terrainOf(s);
  const spots = [[-130, 70], [120, 100], [-60, 160], [200, -40], [-210, -60], [40, -160], [-170, 170], [210, 170]];
  const types = ['house', 'house', 'house', 'farm', 'farm', 'barracks', 'archer', 'mage'];
  for (let i = 0; i < 2; i++) assert.ok(place(s, types[i], { x: spots[i][0], y: spots[i][1] }));
  assert.ok(!kinds(villageProps(s, T)).includes('well'), 'no well with two houses');
  for (let i = 2; i < 7; i++) assert.ok(place(s, types[i], { x: spots[i][0], y: spots[i][1] }));
  let props = villageProps(s, T);
  assert.ok(kinds(props).includes('well'), 'well with three houses');
  assert.ok(!kinds(props).includes('market'), 'no market with seven buildings');
  assert.ok(place(s, types[7], { x: spots[7][0], y: spots[7][1] }));
  props = villageProps(s, T);
  assert.ok(kinds(props).includes('market'), 'market with eight buildings');
  // Props never stand on a road or in the water.
  for (const p of props) {
    if (p.kind === 'fence' || p.kind === 'field' || p.kind === 'sprouts' || p.kind === 'hay' || p.kind === 'garden' || p.kind === 'torch') continue;
    for (const road of T.roads) assert.ok(distToPolyline(road.pts, p.x, p.y) >= THEME.village.clearRoad, `${p.kind} on a road`);
    assert.notEqual(groundAt(T, p.x, p.y), 'water');
  }
});

test('the layout is cached until the village changes', () => {
  const s = village();
  place(s, 'house', { x: -130, y: 70 });
  const T = terrainOf(s);
  const a = villageProps(s, T);
  assert.equal(villageProps(s, T), a);
  place(s, 'archer', { x: -160, y: 160 });
  assert.notEqual(villageProps(s, T), a);
});

test('a hit building smokes, a badly hit one burns, a ruin smoulders', async () => {
  const { damageLevel } = await import('../src/village-props.js');
  const { smokeBelow, fireBelow } = THEME.village;
  assert.equal(damageLevel(100, 100, false), null);
  assert.equal(damageLevel(100 * smokeBelow, 100, false), null);
  assert.equal(damageLevel(100 * smokeBelow - 1, 100, false), 'smoke');
  assert.equal(damageLevel(100 * fireBelow - 1, 100, false), 'fire');
  assert.equal(damageLevel(0, 100, true), 'ruin');
});

test('3.0: a lane starts as a thin track and wears in over the nights; the starting village is worn in', () => {
  const { fresh, wearNights, max } = THEME.lane;
  assert.equal(laneWear(0), fresh);
  assert.equal(laneWear(wearNights), 1);
  assert.equal(laneWear(99), 1);
  assert.ok(laneWidth(1, fresh) < laneWidth(1, 1) && laneWidth(50, 1) === max);
  const start = villageLanes(createState(7, 'normal', 'short'));
  assert.ok(start.length && start.every(l => l.wear === 1), 'start buildings stand on worn lanes');
  const s = village();
  const house = place(s, 'house', { x: -150, y: -120 });
  const lane = () => villageLanes(s).find(l => l.seed === house.id);
  assert.equal(lane().wear, fresh);
  const thin = lane().width;
  s.night += wearNights;
  assert.equal(lane().wear, 1);
  assert.ok(lane().width > thin * 2, 'the lane grows with use');
});

test('save v26 -> v27: old buildings count as old (worn lanes); a moved building gets a new lane', () => {
  const s = village();
  const house = place(s, 'house', { x: -150, y: -120 });
  assert.equal(house.building.since, s.night);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 26;
  for (const slot of old.slots) if (slot?.building) delete slot.building.since;
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.ok(loaded.slots.filter(x => x?.building).every(x => x.building.since === null));
  loaded.night = 5;
  assert.equal(applyAction(loaded, { type: 'relocate', slot: house.id, x: -170, y: -60 }).ok, true);
  assert.equal(loaded.slots[house.id].building.since, 5);
});

test('NK-129: chimney smoke leaves the chimney of the picture and leans with the wind in the grain', () => {
  const CH = THEME.village.chimney;
  // The thatch house has its chimney on the left; mirrored (door to a lane on the right) it moves to the right.
  const left = chimneyTop('village-house-thatch', 100, 200, -6, 61, 1.12, false, {});
  const right = chimneyTop('village-house-thatch', 100, 200, -6, 61, 1.12, true, {});
  assert.ok(left.x < 100 && right.x > 100, 'chimney follows the picture');
  assert.equal(Math.round(left.x + right.x), 200);
  assert.ok(left.y < 200 - 6, 'chimney above the centre of the picture');
  // A picture without an entry does not smoke.
  assert.equal(chimneyTop('enemy-camp', 0, 0, -5, 64, 1, false, {}), null);
  // Every look of farm and barracks smokes (the storehouse and the spear barracks got a stack in v0.110.1).
  for (const name of ['farm', 'farm-large', 'farm-storehouse', 'barracks-v2', 'barracks-knights', 'barracks-spears']) {
    assert.ok(chimneyTop(name, 0, 0, -5, 64, 1, false, {}), name + ' smokes');
  }
  // A stack is drawn only where the picture has no chimney of its own.
  assert.equal(CH.tops['village-house'][2], 1);
  assert.equal(CH.tops['village-house-thatch'][2], undefined);
  // Puffs start at the chimney, rise, and drift downwind (+x, the way the ears bend); a gust pushes them further and flatter.
  const top = { x: 0, y: 0 };
  const start = smokePuff(top, 0, 0, 0, {});
  assert.deepEqual([start.x, start.y], [0, 0]);
  const calm = smokePuff(top, 1, 0, 0, {});
  const gusty = smokePuff(top, 1, THEME.village.wind.bend, 0, {});
  assert.ok(calm.x > 0 && calm.y < 0);
  assert.ok(gusty.x > calm.x, 'gust leans the smoke');
  assert.ok(gusty.y > calm.y, 'gust flattens the rise');
  assert.ok(calm.r > start.r, 'puffs grow as they rise');
});

test('NK-129: a plain house has a fruit tree behind it, a market none', () => {
  const s = village();
  const T = terrainOf(s);
  const house = place(s, 'house', { x: -130, y: 70 });
  const trees = () => villageProps(s, T).filter(p => p.kind === 'fruit' && p.slot === house.id);
  assert.equal(trees().length, 1);
  const [tree] = trees();
  assert.ok(Math.hypot(tree.x - house.x, tree.y - house.y) >= THEME.village.clearBuilding, 'tree clear of its house');
  for (const road of T.roads) assert.ok(distToPolyline(road.pts, tree.x, tree.y) >= THEME.village.clearRoad);
  s.gold = 999;
  assert.ok(applyAction(s, { type: 'upgrade', slot: house.id, path: 'market' }).ok);
  assert.equal(trees().length, 0, 'the market square has no orchard');
});

test('NK-130: a selected farm shows its next level before the upgrade – the same fence and plots it gets', () => {
  const s = village();
  const T = terrainOf(s);
  const farm = place(s, 'farm', { x: 200, y: -40 });
  const F = THEME.village.field;
  const next = nextFields(s, T, farm);
  assert.equal(next.fence, THEME.village.fenceRadius + F.grow);
  assert.ok(next.plots.length > 0 && next.plots.every(p => p.outer === F.outer + F.grow));
  applyAction(s, { type: 'upgrade', slot: farm.id, path: Object.keys(CONFIG.upgrades.farm)[0] });
  const after = villageProps(s, T).filter(p => p.slot === farm.id && (p.kind === 'field' || p.kind === 'sprouts') && p.outer === F.outer + F.grow);
  assert.equal(after.length, next.plots.length, 'the preview promised exactly the plots that grew');
  // Not for other buildings, and not at the top level.
  assert.equal(nextFields(s, T, place(s, 'house', { x: -130, y: 70 })), null);
  s.slots[farm.id].building.level = 3;
  assert.equal(nextFields(s, T, s.slots[farm.id]), null);
});

test('NK-153: a ruin is a burnt house – footing with one open side, two posts, rubble in front, embers inside, same parts for the same seed', () => {
  const R = THEME.village.ruin;
  for (const seed of [0, 3, 17, 42]) {
    const p = ruinParts(seed);
    assert.deepEqual(p, ruinParts(seed));
    assert.equal(p.sides.filter((s) => !s.stub).length, 1, 'one side is broken open');
    for (const s of p.sides) if (s.stub) assert.ok(s.stub >= R.stub[0] && s.stub <= R.stub[1]);
    assert.equal(p.posts.length, 2);
    assert.equal(p.stones.length, R.stones);
    assert.ok(p.stones.every((s) => s.y > 0), 'rubble lies in front');
    assert.ok(p.embers.every((e) => Math.abs(e.x) < p.half && Math.abs(e.y) < p.half), 'embers stay inside the footing');
  }
});

test('NK-156: by day a tall smoke column rises over a ruin and a tap on it opens the ruin; at night only the embers smoulder', () => {
  const C = THEME.village.ruin.column;
  const ruin = { id: 7, x: 100, y: 50, kind: 'building', building: { type: 'house', level: 1, hp: 0, maxHp: 60, ruined: true } };
  assert.ok(onRuinColumn(ruin, 100 + C.lean / 2, 50 - C.rise + 5), 'the top of the column is a tap target');
  assert.ok(onRuinColumn(ruin, 105, 20));
  assert.ok(!onRuinColumn(ruin, 100 + C.lean / 2 + C.hitHalf + 1, 0), 'beside the column');
  assert.ok(onRuinColumn(ruin, 100 + C.lean / 2, 50 - 8 - C.rise - C.signGap - C.signHit / 2), 'the price sign on top is part of it');
  assert.ok(!onRuinColumn(ruin, 100, 50 - 8 - C.rise - C.signGap - C.signHit - 5), 'above the sign');
  assert.ok(!onRuinColumn({ ...ruin, building: { ...ruin.building, ruined: false, hp: 60 } }, 105, 20), 'a standing house has no column');
  const tops = (t) => {
    let top = Infinity;
    // NK-168: smoke puffs are soft pictures (drawImage); their centre is the puff's height. A stub canvas stands in for the DOM.
    const stub = () => new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
    globalThis.document ??= { createElement: () => ({ getContext: stub }) };
    const ctx = new Proxy({}, { get: (_, k) => (k === 'ellipse' ? (x, y) => { top = Math.min(top, y); }
      : k === 'drawImage' ? (img, x, y, w, h) => { top = Math.min(top, y + h / 2); } : () => {}), set: () => true });
    drawDamage(ctx, { slots: [ruin], castle: { hp: 1, maxHp: 1 } }, 3.3, t, 0);
    return top;
  };
  assert.ok(tops(0) < 50 - C.rise * 0.6, `by day the smoke stands tall (${Math.round(tops(0))})`);
  assert.ok(tops(1) > 50 - C.rise * 0.5, 'at night the column is gone');
});

test('QA 15.12.: by day a price sign "⚒ cost" tops the smoke column of each ruin; red when the gold is short; none at night or for walls', () => {
  const C = THEME.village.ruin.column;
  const house = { id: 7, x: 100, y: 50, kind: 'building', building: { type: 'house', level: 1, hp: 0, maxHp: 60, ruined: true } };
  const wall = { id: 8, x: 0, y: 0, kind: 'wall', building: { type: 'palisade', level: 1, hp: 0, maxHp: 60, ruined: true } };
  const state = { phase: 'day', gold: 0, slots: [house, wall], council: { decrees: {} } };
  const signs = ruinSigns(state);
  assert.equal(signs.length, 1, 'only the house');
  const cost = Number(signs[0].text.split(' ')[1]);
  assert.ok(signs[0].text.startsWith('⚒ ') && cost > 0);
  assert.ok(signs[0].poor);
  assert.ok(signs[0].y < house.y - C.rise, 'above the column');
  assert.equal(ruinSigns({ ...state, gold: cost })[0].poor, false);
  assert.equal(ruinSigns({ ...state, phase: 'night' }).length, 0);
});

test('NK-165: a master-stage building stands on a cobbled plinth – same cobbles per slot, all inside the plinth; drawn by day and night', async () => {
  const { plinthStones, drawPlinth } = await import('../src/village-props.js');
  const L = THEME.village.plinth;
  const a = plinthStones(5);
  assert.deepEqual(a, plinthStones(5), 'deterministic per slot');
  assert.notDeepEqual(a, plinthStones(6));
  assert.equal(a.length, L.cobbles);
  for (const c of a) assert.ok((c.x / L.rx) ** 2 + (c.y / L.ry) ** 2 < 1, 'cobble inside the plinth');
  for (const t of [0, 1]) {
    const fills = [];
    const ctx = new Proxy({}, { get: (_, k) => () => {}, set: (_, k, v) => { if (k === 'fillStyle') fills.push(v); return true; } });
    drawPlinth(ctx, { id: 5, x: 0, y: 0 }, t);
    assert.equal(fills.length, 3 + 2 * L.cobbles, 'rim, mortar, top, then joint + stone per cobble');
    assert.ok(fills.every((f) => !String(f).includes('NaN')));
  }
});

test('NK-169: level 2 draws only the stone kerb – no fill inside, joints dashed, by day and night', async () => {
  const { drawPlinth } = await import('../src/village-props.js');
  const L = THEME.village.plinth;
  for (const t of [0, 1]) {
    const calls = { fill: 0, stroke: 0, dash: [] }; const strokes = [];
    const ctx = new Proxy({}, {
      get: (_, k) => (k === 'fill' ? () => calls.fill++ : k === 'stroke' ? () => calls.stroke++ : k === 'setLineDash' ? (d) => calls.dash.push(d) : () => {}),
      set: (_, k, v) => { if (k === 'strokeStyle') strokes.push(v); return true; },
    });
    drawPlinth(ctx, { id: 5, x: 0, y: 0 }, t, true);
    assert.equal(calls.fill, 0, 'grass stays visible inside the kerb');
    assert.equal(calls.stroke, 3, 'side band, mortar, kerb stones');
    assert.deepEqual(calls.dash, [L.kerbDash, []], 'dash set for the stones and reset');
    assert.ok(strokes.every((f) => !String(f).includes('NaN')));
  }
});

test('QA 15.12.: the master plinth is warm sandstone with dark joints – it stands out from grey towers and green grass', () => {
  const L = THEME.village.plinth;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [r, g, b] = rgb(L.top[0]);
  assert.ok(r - b > 60 && r > g, 'warm sandstone, not grey and not green');
  assert.ok(lum(L.mortar[0]) < lum(L.stone[0]) * 0.55, 'the joints are clearly darker than the stones');
  assert.ok(L.joint > 0 && L.rx > 22, 'wide enough to show beside a soldier or a field');
});

test('QA 15.12.: the ready mark is gold at the front of the ring – kerb stones at level 2, a dashed arc at level 1', async () => {
  const { drawReadyMark } = await import('../src/village-props.js');
  const R = THEME.village.plinth.ready;
  assert.ok(R.arc[0] < 0.5 && R.arc[1] > 0.5, 'the arc holds the front (half turn 0.5)');
  for (const level of [1, 2]) {
    const strokes = []; const fills = []; const dash = [];
    const ctx = new Proxy({}, {
      get: (_, k) => (k === 'setLineDash' ? (d) => dash.push(d) : () => {}),
      set: (_, k, v) => { if (k === 'strokeStyle') strokes.push(v); if (k === 'fillStyle') fills.push(v); return true; },
    });
    drawReadyMark(ctx, { id: 3, x: 0, y: 0 }, level);
    assert.deepEqual(strokes, [R.edge, R.gold], 'dark under-stroke, then gold');
    assert.deepEqual(fills.at(-1), R.gold, 'one gold stone at the front');
    assert.deepEqual(dash.at(-1), [], 'dash reset');
  }
});
