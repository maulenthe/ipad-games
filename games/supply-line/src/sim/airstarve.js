// QA-SOFORT 15.12. (Gletscher W20, v0.358.5: „baue Flak“ führt in eine Sackgasse): flyers are the cause, but the flak
// works gets no iron – seven new flak stood empty and the wave cost every life. Before the preview says „baue Flak“, the
// forecast checks whether the works of the air towers can feed more of them. If not, it names the works and its missing
// input, and the root of the chain: the building type whose one more copy brings that input (Gletscher: one more mine
// at the north vein – with it, three flak hold W20 without loss, tests/airstarve.test.js). Pure, no DOM.
import { CONFIG } from '../config.js';
import { def, getNetwork } from './network.js';
import { checkPlacement } from './buildings.js';
import { buildRoom } from './challenge.js';
import { getMap } from './map.js';
import { recipeTime } from './tech.js';
import { chainAnchor, scope } from './chainplan.js';

const DEPTH = 4; // flak works ← iron ← smelter ← ore ← mine

/** The type that makes `good` (the first with a recipe for it), or null. */
function makerOf(good) {
  return Object.keys(CONFIG.buildings).find((x) => CONFIG.buildings[x].recipe?.out?.[good]) ?? null;
}

/** The input of `maker` most short at its online works in `s` (below one cycle), null when all have their inputs. */
function shortInput(s, maker) {
  const net = getNetwork(s);
  const works = s.buildings.filter((b) => b.type === maker && net.online(b) && b.status !== 'depleted');
  const need = CONFIG.buildings[maker].recipe?.in ?? {};
  let good = null;
  let least = Infinity;
  for (const g in need) {
    const have = Math.min(...works.map((b) => (b.input?.[g] ?? 0) / need[g]));
    if (have < 1 && have < least) { least = have; good = g; }
  }
  return good;
}

/**
 * The free tile in the network for one more `type`, nearest to one that stands (else to the works); null: none.
 * Two HQs (Nordlager, Vorposten, Polarnacht): only in the camp of the works – a mine in the other camp feeds nothing.
 */
function spotFor(state, type, near) {
  if (buildRoom(state, type) <= 0) return null;
  const hq = chainAnchor(state, near.type, near);
  const sc = hq == null ? null : scope(state, hq);
  const same = state.buildings.filter((b) => b.type === type && b.status !== 'depleted' && (!sc || sc.has(b)));
  const ref = same.length ? same : [near];
  const map = getMap(state.mapId);
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      if (!checkPlacement(state, type, col, row).ok || (sc && !sc.covers(col, row))) continue;
      const d = Math.min(...ref.map((b) => Math.hypot(b.col - col, b.row - row)));
      if (!best || d < best.d) best = { col, row, d };
    }
  }
  return best && { col: best.col, row: best.row };
}

/**
 * state: the live state; s: the real forecast copy at the end of the wave; made0: state.stats.made at the start of
 * the run; minutes: the run's length; needs: what the towers fired per minute with full supply. With flyers as the
 * cause: { maker, good, made, root, spot } when the works of the air towers made less than they fire and lacks an
 * input (good) – made: what it made per minute; root: the type whose one more copy brings the missing input, spot:
 * a free tile for it ({ col, row, tower } like a pole, or null). Else null.
 */
export function airStarve(state, s, made0, minutes, needs) {
  const tower = Object.keys(CONFIG.buildings).find((x) => CONFIG.buildings[x].tower?.air);
  const ammo = tower && def(tower).tower.ammo;
  const maker = ammo && makerOf(ammo);
  if (!maker || !(minutes > 0)) return null;
  if (!state.buildings.some((b) => b.type === maker)) return null; // no works: the chain plan of the flak answers
  const made = Math.round(((s.stats?.made?.[ammo] ?? 0) - (made0?.[ammo] ?? 0)) / minutes);
  if (made >= (needs?.[ammo] ?? 0)) return null;
  const good = shortInput(s, maker);
  if (!good) return null;
  // The works that waits most for `good` (with two HQs it names the camp where the root must stand).
  const hungry = s.buildings.filter((b) => b.type === maker).sort((a, b) => (a.input?.[good] ?? 0) - (b.input?.[good] ?? 0))[0];
  const works = state.buildings.find((b) => b.id === hungry?.id) ?? state.buildings.find((b) => b.type === maker);
  // Down the chain: the maker of the missing good lacks an input itself → one level deeper; else one more of it.
  let root = makerOf(good);
  const path = [[maker, good]]; // [works, the input it waits for] from the air works down to the root
  for (let i = 0, g = good; i < DEPTH && root; i++) {
    if (!s.buildings.some((b) => b.type === root && b.status !== 'depleted')) break;
    g = shortInput(s, root);
    if (!g || !makerOf(g)) break;
    path.push([root, g]);
    root = makerOf(g);
  }
  const at = root ? spotFor(state, root, works) : null;
  return { maker, good, made, root, spot: at ? { ...at, tower: root } : null, gain: root ? rootGain(state, root, path, made) : 0 };
}

/**
 * QA-SOFORT 15.12. (Gletscher W20: the mine card said „kein Zuwachs“ under „Mine ›“): ammo per minute that one more
 * `root` brings down `path` to the air works – its recipe rate through each step's in → out, at most what the works
 * can still make above `made`.
 */
function rootGain(state, root, path, made) {
  const r = CONFIG.buildings[root].recipe;
  let g = path[path.length - 1][1];
  let rate = (60 / recipeTime(state, { type: root })) * (r.out[g] ?? 0);
  for (let i = path.length - 1; i >= 0; i--) {
    const [type, input] = path[i];
    const rr = CONFIG.buildings[type].recipe;
    const out = i ? path[i - 1][1] : Object.keys(rr.out)[0];
    rate = (rate / rr.in[input]) * rr.out[out];
    g = out;
  }
  const net = getNetwork(state);
  const [maker] = path[0];
  const cap = state.buildings.filter((b) => b.type === maker && net.online(b))
    .reduce((n, b) => n + (60 / recipeTime(state, b)) * CONFIG.buildings[maker].recipe.out[g], 0);
  return Math.round(Math.max(0, Math.min(rate, cap - made)));
}
