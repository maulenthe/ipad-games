// Netz verständlich Teil 2 + 4 (Gesellschafter 03.12.): one answer to „why does nothing arrive here?“ for every
// building that takes goods – tower, factory, lab and service hall. The panel row, the step under the head and the
// route on the map all come from feedCause, built from the same parts as the warnings (linkAdvice, nodeStep, cutOnWay).
// Pure view data (no DOM, no state change).
import { CONFIG } from './config.js';
import { t, low, indef } from './i18n.js';
import { def, getNetwork } from './sim/network.js';
import { capOf } from './sim/tech.js';
import { missingLink, linkAdvice } from './sim/supply.js';
import { cutOnWay } from './sim/sabotage.js';
import { jamOnWay } from './sim/sapper.js';
import { radioHole } from './sim/jammer.js';
import { supplyRoute, supplyText, starving, nodeStep } from './netplan.js';
import { steerOf } from './sim/steer.js';

/** True when building b can hand out good g now (HQ stock or a maker's output). */
function holds(b, g) {
  return b.type === 'hq' ? (b.store?.[g] ?? 0) >= 1 : (b.output?.[g] ?? 0) >= 1;
}

/** The building type that makes good g (first in CONFIG.buildings), or null. */
export function makerOf(g) {
  return Object.keys(CONFIG.buildings).find((x) => CONFIG.buildings[x].recipe?.out?.[g]) ?? null;
}

/**
 * The input good to explain for building b: a tower its ammo; a factory the input it lacks for the next cycle
 * (empty first, then the lowest share); the lab and the hall the good that is closest to arriving (a maker or HQ
 * stock in the network), else their first good. null for buildings without inputs.
 */
export function feedGood(state, b) {
  const d = def(b.type);
  if (!d.inCap) return null;
  if (d.tower) return d.tower.ammo;
  const goods = Object.keys(d.inCap);
  if (d.recipe) {
    let best = null;
    let least = Infinity;
    for (const g of goods) {
      const have = b.input?.[g] ?? 0;
      if (have >= (d.recipe.in[g] ?? 0) && best !== null) continue;
      const share = have / Math.max(1, capOf(state, b, g));
      if (share < least) { least = share; best = g; }
    }
    return best ?? goods[0];
  }
  // Lab (goods in order of research points) and hall: the first good that someone in the network makes or stores.
  const net = getNetwork(state);
  for (const g of goods) {
    if (state.buildings.some((s) => s !== b && net.online(s) && (holds(s, g) || def(s.type).recipe?.out?.[g]))) return g;
  }
  return goods[0];
}

/** True when a maker of good g is in the network and working right now. */
function makerWorks(state, g) {
  const net = getNetwork(state);
  return state.buildings.some((s) => s.status === 'working' && def(s.type).recipe?.out?.[g] && net.online(s));
}

/** „Zu wenig Holz: baue ein Sägewerk“ for the maker of g (same words as fixAdvice in sim/supply.js). */
function moreText(g) {
  const maker = makerOf(g);
  if (!maker) return null;
  const d = CONFIG.buildings[maker];
  const one = indef(low(d.short ?? d.name), CONFIG.missingLink.neuter.includes(maker) ? 'ein' : 'eine');
  return { maker, hint: t('Zu wenig {good}: baue {one}', { good: low(CONFIG.goods[g].name), one }) };
}

/**
 * Why nothing arrives at building b – one cause, one step. Returns null for buildings without inputs, else
 * { good, route (supplyRoute), kind, row: [label, value, goods, class?], step (sentence|null), act (button|null),
 *   target ({ tool } | { id } | { gap: id } | null) }.
 * kind: 'gap' (no route to the HQ: netgap.js speaks, no row), 'ok' (the row names the source and the way),
 * 'cut' (a saboteur cut a link on the way), 'jam' (a sapper jammed a depot on the way), 'chain' (no maker of the good, or the maker is outside the network),
 * 'node' (a depot on the way is busy), 'short' (the makers make too little; for the lab: the towers come first),
 * 'wait' (the good is on its way), 'steer' (Frostsee: another works with ★ or built earlier takes the short good first).
 * Order = the order of the warnings: cut, missing link, too little (nobody holds the good), busy node.
 */
export function feedCause(state, b) {
  const good = feedGood(state, b);
  if (!good) return null;
  const d = def(b.type);
  const route = supplyRoute(state, b, good);
  const out = { good, route, kind: 'ok', row: null, step: null, act: null, target: null };
  if (!route.online) { out.kind = 'gap'; return out; }
  const icons = [good];
  const src = supplyText(route);
  const hungry = starving(state, b) || (d.tower && (b.status === 'noAmmo' || b.status === 'lowAmmo'));
  // QA 04.12. (Vorposten W11): a cut link between the building and a part of the network is the cause.
  const cut = hungry || src?.bottleneck ? cutOnWay(state, b) : null;
  if (cut) {
    const n = Math.ceil(cut.left);
    out.kind = 'cut';
    out.row = [t('Engpass'), t('Verbindung gekappt · noch {n} s', { n }), icons, 'warn'];
    out.step = t('Ein Saboteur hat die Verbindung gekappt. In {n} s fließt es wieder.', { n });
    return out;
  }
  // SL-052 Sappeur: a jammed depot (the home or one on the route) passes nothing for a while.
  const jam = hungry || src?.bottleneck ? jamOnWay(state, b, route.depots) : null;
  if (jam) {
    const n = Math.ceil(jam.left);
    out.kind = 'jam';
    out.row = [t('Engpass'), t('Depot lahm · noch {n} s', { n }), icons, 'warn'];
    out.step = t('Ein Sappeur hat ein Depot auf dem Weg lahmgelegt. In {n} s arbeitet es wieder.', { n });
    out.target = { id: jam.depot.id };
    return out;
  }
  // QA 2026-12-04 (Probe Störsender): carriers to this building stand in a radio hole – that is the cause, not a depot.
  const hole = hungry || src?.bottleneck || d.tower ? radioHole(state, [b.id]) : null;
  if (hole) {
    out.kind = 'radio';
    out.row = [t('Engpass'), t('Funkloch · {n} Träger stehen', { n: hole.count }), icons, 'warn'];
    out.step = t('Ein Störsender hält die Träger an. Fällt er oder zieht er weiter, fahren sie wieder.');
    out.act = t('Zeigen ›');
    out.target = { jammer: { x: hole.x, y: hole.y } };
    return out;
  }
  // Probe Werk-Vorrang (Frostsee): another works is served first for the short good – the ★ under the head is the step.
  const steer = hungry && !d.tower ? steerOf(state, b) : null;
  if (steer?.taker?.good === good) {
    const name = def(steer.taker.type).name;
    out.kind = 'steer';
    out.row = [t('Engpass'), t('{good} geht zuerst an: {name}', { name, good: low(CONFIG.goods[good].name) }), icons, 'warn'];
    out.step = t('{good} ist knapp. Zuerst bekommt es: {name}. Gib diesem Werk ★ Vorrang.', { good: CONFIG.goods[good].name, name });
    return out;
  }
  if (!route.src || hungry) {
    const miss = missingLink(state, good);
    const link = linkAdvice(miss);
    if (link) {
      out.kind = 'chain';
      out.row = [t('Engpass'), link.lack, icons, 'warn'];
      out.step = link.text;
      if (miss.offline) {
        const net = getNetwork(state);
        const maker = state.buildings.find((s) => s.type === miss.maker && !net.online(s));
        if (maker) { out.act = t('Depot setzen ›'); out.target = { gap: maker.id }; }
      } else {
        out.act = t('Bauen ›');
        out.target = { tool: miss.maker };
      }
      return out;
    }
  }
  // QA 05.12. (Nordlager, new service hall): a maker of the good works in the network – its next unit comes. The build
  // tip („Zu wenig Eisen: baue eine Schmelze“) only when no maker works (it stands, or there is none).
  if (route.src && hungry && !holds(route.src, good) && !d.tower && !makerWorks(state, good)) {
    // Nobody in the network holds the good: the makers make too little (the lab waits behind the towers).
    // Before the busy node: a node with nothing to carry is not the cause.
    const more = moreText(good);
    const first = !!d.lab && state.buildings.some((x) => def(x.type).tower?.ammo === good);
    out.kind = 'short';
    out.row = [t('Engpass'), first ? t('Türme zuerst · zu wenig {good}', { good: low(CONFIG.goods[good].name) }) : t('Zu wenig {good}', { good: low(CONFIG.goods[good].name) }), icons, 'warn'];
    out.step = more ? `${first ? `${t('Türme haben Vorrang.')} ` : ''}${more.hint}.` : null;
    if (more) { out.act = t('Bauen ›'); out.target = { tool: more.maker }; }
    return out;
  }
  if (src?.bottleneck) {
    const ns = nodeStep(route.bottleneck);
    out.kind = 'node';
    out.row = [t('Engpass'), src.state, icons, 'warn'];
    out.step = ns.text;
    out.act = t('Zum Ausbau ›');
    out.target = { id: route.bottleneck.id };
    return out;
  }
  if (!route.src) {
    out.row = [t('Nachschub'), t('Kein Hersteller für {good}', { good: CONFIG.goods[good].name }), icons];
    return out;
  }
  // A tower names only its source: its warning and „Ursache zeigen ›“ explain a slow chain (dryStep).
  const wait = hungry && !d.tower;
  out.kind = wait ? 'wait' : 'ok';
  out.row = [t('Nachschub'), wait ? t('{source} · unterwegs', { source: src.source }) : src.source, icons];
  return out;
}
