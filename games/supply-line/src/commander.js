// Kommandant (v1.1, VISION §0.3): view model of the talent tree for the menu. Pure (no DOM): ui.js draws it.
// Every node shows its effect as a before → after number, computed with the same rules the match uses.
import { CONFIG } from './config.js';
import { t, LOCALE } from './i18n.js';
import { level } from './sim/difficulty.js';
import {
  talentMul, talentAdd, hasTalent, buildCost, upgradeCost, refundRate, talentPoints, spentPoints, nodeState, nodeInfo,
} from './sim/talents.js';

const B = CONFIG.buildings;
const bow = B.crossbow;

// [label, value(state with talents, difficulty), unit, decimals] – one row per node (Vorher/Nachher).
// QA 2026-12-02: values depend on the chosen difficulty where it matters (start gold), so every screen shows the
// numbers the player really plays with.
const ROWS = {
  quickCarriers: [t('Träger'), (s) => CONFIG.logistics.carrierSpeed * talentMul(s, 'carrierSpeed'), t('Felder/s'), 1],
  wideNet: [t('Netzradius HQ'), (s) => B.hq.depot.radius + talentAdd(s, 'radius'), t('Felder'), 1],
  fullTowers: [t('Neue {tower}', { tower: bow.name }), (s) => (hasTalent(s, 'fullTowers') ? bow.inCap.bolts : 0), t('Bolzen'), 0],
  bigHub: [t('Durchsatz HQ'), (s) => B.hq.depot.throughput * talentMul(s, 'throughput'), t('Güter/s'), 1],
  fieldRail: [t('Güter je Fahrt'), (s) => talentMul(s, 'carry'), '', 0],
  startGold: [(d) => t('Startgold {diff}', { diff: level(d).name }), (s, d) => level(d).gold + talentAdd(s, 'gold'), t('Gold'), 0],
  goodTools: [t('Fabrik-Tempo'), (s) => 100 * talentMul(s, 'speed'), '%', 0],
  cheapRaw: [B.sawmill.name, (s) => buildCost(s, 'sawmill'), t('Gold'), 0],
  fieldLab: [t('FP je Bolzen'), (s) => B.lab.lab.fp.bolts * talentMul(s, 'fp'), t('FP'), 1],
  fullRefund: [t('Abriss'), (s) => 100 * refundRate(s), '%', 0],
  drill: [t('{tower}-Schaden', { tower: bow.name }), (s) => bow.tower.damage * talentMul(s, 'damage'), '', 2],
  bigMags: [t('{tower}-Lager', { tower: bow.name }), (s) => Math.round(bow.inCap.bolts * talentMul(s, 'cap')), t('Bolzen'), 0],
  sharpEyes: [t('{tower}-Reichweite', { tower: bow.name }), (s) => bow.tower.range + talentAdd(s, 'range'), t('Felder'), 1],
  cheapUpgrade: [`${bow.paths[0].name} I`, (s) => upgradeCost(s, bow.paths[0].tiers[0].cost), t('Gold'), 0],
  spareMag: [t('Schuss ohne Nachschub'), (s) => talentAdd(s, 'shots'), t('je Welle'), 0],
};

const NUM = [0, 1, 2].map((d) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: d }));

/** „6 → 6,9 Felder/s“ for node id (the node alone against no talent) on difficulty d. */
export function nodeDelta(id, d = CONFIG.difficulty.default) {
  const r = ROWS[id];
  if (!r) return null;
  const [name, value, unit, dec] = r;
  const label = typeof name === 'function' ? name(d) : name;
  const before = value({ talents: {} }, d);
  const after = value({ talents: { [id]: true } }, d);
  const u = unit ? ` ${unit}` : '';
  return { label, before, after, text: `${NUM[dec].format(before)} → ${NUM[dec].format(after)}${u}` };
}

/**
 * Difficulty l (from level()) with blurbs that name the real start gold of these talents:
 * „… und 260 Gold + 40 Startkapital.“ (QA 2026-12-02). Without a gold talent: l unchanged.
 */
export function levelWithTalents(l, talents) {
  const add = talentAdd({ talents }, 'gold');
  if (!add) return l;
  // CEO 2026-12-03: both parts through t(), so the English blurb („260 gold“) gets its funds too.
  const fix = (b) => b?.replace(t('{gold} Gold', { gold: l.gold }), t('{gold} Gold + {add} Startkapital', { gold: l.gold, add }));
  return { ...l, blurb: fix(l.blurb), campaignBlurb: fix(l.campaignBlurb) };
}

/**
 * What the circle left of a talent shows (QA 2026-12-03, Clean-Pass): only the state, never the cost.
 * The cost stands once, as „· 1 TP“ next to the name. 'on' → tick, 'locked' → padlock, 'open'/'poor' → empty.
 */
export function nodeMark(state) {
  return state === 'on' ? 'tick' : state === 'locked' ? 'lock' : '';
}

/**
 * Model of the commander screen. stars = meta.stars, sel = meta.talents (cleaned).
 * { points, spent, free, top (icon), branches: [{ id, name, icon, spent, max, nodes: [{ id, name, desc, cost, state, delta, need }] }] }
 * need: what is missing for a 'poor' or 'locked' node („Dir fehlen 2 TP“, „Wähle zuerst …“).
 */
export function commanderModel(stars, sel, difficulty) {
  const points = talentPoints(stars);
  const spent = spentPoints(sel);
  const branches = CONFIG.commander.branches.map((br) => ({
    id: br.id,
    name: br.name,
    icon: br.icon,
    spent: br.nodes.reduce((n, id) => n + (sel?.[id] ? nodeInfo(id).cost : 0), 0),
    max: br.nodes.reduce((n, id) => n + nodeInfo(id).cost, 0),
    nodes: br.nodes.map((id, i) => {
      const n = CONFIG.commander.nodes[id];
      const cost = nodeInfo(id).cost;
      const state = nodeState(sel, points, id);
      const need = state === 'poor' ? t('Dir fehlen {n} TP.', { n: spent + cost - points })
        : state === 'locked' ? t('Wähle zuerst „{name}“.', { name: CONFIG.commander.nodes[br.nodes[i - 1]].name }) : '';
      return { id, name: n.name, desc: n.desc, cost, state, delta: nodeDelta(id, difficulty), need };
    }),
  }));
  // icon of the strongest branch (most TP, first on a tie) for the menu button, like the HUD badge
  const top = branches.reduce((a, b) => (b.spent > a.spent ? b : a));
  return { points, spent, free: points - spent, top: top.icon, branches };
}

/**
 * Talents of the running match (state.talents), in branch order: [{ id, name, icon (branch icon), branch, delta }].
 * The HUD shows their count, the goal card lists them with the before → after number (Design-Grundsatz 8).
 */
export function matchTalents(talents, difficulty) {
  const out = [];
  for (const br of CONFIG.commander.branches) {
    for (const id of br.nodes) {
      if (!talents?.[id]) continue;
      out.push({ id, name: CONFIG.commander.nodes[id].name, icon: br.icon, branch: br.name, delta: nodeDelta(id, difficulty) });
    }
  }
  return out;
}

/**
 * Goal card: the talents of the match grouped by branch (at most 3 groups). Each talent has one short line with its
 * effect as before → after (QA 2026-12-02: the player sees in the match what „Weites Netz“ does).
 * [{ icon, name (branch), count, names: 'Flinke Träger · Weites Netz', items: [{ name, label, text }] }]
 */
export function talentRows(talents, difficulty) {
  const rows = [];
  for (const t of matchTalents(talents, difficulty)) {
    let r = rows.find((x) => x.name === t.branch);
    if (!r) rows.push((r = { icon: t.icon, name: t.branch, count: 0, items: [] }));
    r.count++;
    r.items.push({ name: t.name, label: t.delta?.label ?? '', text: t.delta?.text ?? '' });
  }
  return rows.map((r) => ({ ...r, names: r.items.map((i) => i.name).join(' · ') }));
}

/** HUD badge: { count, icon (icon of the branch with the most talents) } or null without talents. */
export function talentBadge(talents) {
  const list = matchTalents(talents);
  if (!list.length) return null;
  const n = {};
  for (const t of list) n[t.icon] = (n[t.icon] ?? 0) + 1;
  const icon = Object.keys(n).reduce((a, b) => (n[b] > n[a] ? b : a));
  return { count: list.length, icon };
}

/**
 * Clean-Pass (Art 2026-12-03): the head of the Kommandant window says the TP number once – what the player may
 * still set. The bar behind it shows spent/total without a number. → { text, tone: 'free' | 'done' | 'none' }.
 */
export function tpHead(points, spent) {
  const free = points - spent;
  if (!points) return { text: t('Hol Sterne in der Kampagne'), tone: 'none' };
  if (free > 0) return { text: t('{n} TP frei', { n: free }), tone: 'free' };
  return { text: t('Alle {n} TP verteilt', { n: points }), tone: 'done' };
}
