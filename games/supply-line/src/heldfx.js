// ART R1 „Die Welle ist gehalten“ (Art 08.12.): „Die Schicht ist vorbei – das Netz meldet sich, das Land atmet auf.“
// Time 0 = the wave is held (last enemy gone). Real seconds (also at 3×), values in CONFIG.anim.held.
// - Feierabend-Welle: light dots run from the HQ over every link of the network (they split at the depots) and on to
//   each building; every piece they reach lights up once.
// - The road goes still: the path chevrons fade to their quiet part until the next wave (arrowLoud).
// - Towers rest: between waves the barrels swing back towards the nearest path tile (render.js, pathAim).
// - The HQ flag rises from ⅔ to full height and waves faster for a moment (it hangs lower during a wave).
// - The wave gold flies as up to 6 coins from the HQ into the gold counter (ui.flyCoins); the counter counts up. The
//   gold of an early call flies as its own coin with a patina ring when the wave is called.
// heldPlan, flagPose, arrowLoud, coinCount and goldShown are pure (tests/held-fx.test.js); drawHeld takes the frame's ctx.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { centerOf, def } from './sim/network.js';
import { t, int, low, LOCALE } from './i18n.js';

const DEC1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const TAU = Math.PI * 2;
const H = () => CONFIG.anim.held;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * The Feierabend-Welle of a network (getNetwork): { segs: [{ ax, ay, bx, by, t0, t1 }], pieces: [{ x, y, r, t }] } in
 * tiles and seconds after the dots start. Arrival = shortest way from an HQ along the open links (10 tiles/s); one dot
 * per link (from the end reached first) and one per building leg (from its home depot). A far network runs faster, so
 * every dot has arrived after `run` s.
 */
export function heldPlan(state, net) {
  const D = H().dots;
  const depots = net.depots;
  const at = new Map(); // depot id → way from the HQ (tiles)
  const adj = new Map(depots.map((d) => [d.id, []]));
  for (const l of net.links) {
    if (l.locked || l.cut || !adj.has(l.a.id) || !adj.has(l.b.id)) continue;
    const a = centerOf(l.a);
    const b = centerOf(l.b);
    const len = Math.hypot(a.x - b.x, a.y - b.y);
    adj.get(l.a.id).push({ to: l.b, len, key: l.key });
    adj.get(l.b.id).push({ to: l.a, len, key: l.key });
  }
  // Dijkstra over the few depots (O(n²) is enough here).
  const open = [];
  for (const d of depots) if (d.type === 'hq') { at.set(d.id, 0); open.push(d); }
  const done = new Set();
  const order = [];
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (at.get(open[i].id) < at.get(open[k].id)) k = i;
    const d = open.splice(k, 1)[0];
    if (done.has(d.id)) continue;
    done.add(d.id);
    order.push(d);
    for (const e of adj.get(d.id)) {
      const w = at.get(d.id) + e.len;
      if (!(at.get(e.to.id) <= w)) { at.set(e.to.id, w); open.push(e.to); }
    }
  }
  const raw = [];
  const pieces = [];
  const used = new Set();
  for (const d of order) {
    const c = centerOf(d);
    pieces.push({ x: c.x, y: c.y, r: def(d.type).size / 2, t: at.get(d.id) });
    for (const e of adj.get(d.id)) {
      if (used.has(e.key)) continue;
      used.add(e.key);
      const o = centerOf(e.to);
      raw.push({ ax: c.x, ay: c.y, bx: o.x, by: o.y, t0: at.get(d.id), t1: at.get(d.id) + e.len });
    }
  }
  for (const b of state.buildings) {
    if (net.depotById.has(b.id)) continue;
    const home = net.depotById.get(net.homeOf.get(b.id));
    if (!home || !at.has(home.id)) continue;
    const h = centerOf(home);
    const c = centerOf(b);
    const len = Math.hypot(c.x - h.x, c.y - h.y);
    const t1 = at.get(home.id) + len;
    raw.push({ ax: h.x, ay: h.y, bx: c.x, by: c.y, t0: at.get(home.id), t1 });
    pieces.push({ x: c.x, y: c.y, r: def(b.type).size / 2, t: t1 });
  }
  let far = 0;
  for (const s of raw) far = Math.max(far, s.t1);
  const speed = Math.max(D.speed, far / D.run);
  for (const s of raw) { s.t0 /= speed; s.t1 /= speed; }
  for (const p of pieces) p.t /= speed;
  return { segs: raw, pieces };
}

/**
 * The dots and the lit pieces `age` s after the wave was held (world px, camera set): like the new link of ART P1.4,
 * each dot draws its link behind it, the line fades `fade` s after the dot arrived. False once all are over.
 */
export function drawHeld(ctx, plan, age, T, zoom, day) {
  const D = H().dots;
  const P = H().piece;
  const t = age - D.at;
  if (!plan || t < 0 || zoom < H().minZoom) return t < 0;
  let live = false;
  ctx.save();
  ctx.strokeStyle = THEME.held.dot;
  ctx.fillStyle = THEME.held.dot;
  ctx.lineWidth = D.px / zoom;
  ctx.lineCap = 'round';
  const r = Math.max(D.r * T, D.minPx / zoom);
  for (const s of plan.segs) {
    if (t < s.t0) { live = true; continue; }
    const k = clamp01((t - s.t0) / (s.t1 - s.t0 || 1));
    const fade = t > s.t1 ? 1 - (t - s.t1) / D.fade : 1;
    if (fade <= 0) continue;
    live = true;
    const ax = s.ax * T;
    const ay = s.ay * T;
    const x = ax + (s.bx * T - ax) * k;
    const y = ay + (s.by * T - ay) * k;
    ctx.globalAlpha = D.lineA * fade;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x, y); ctx.stroke();
    if (k < 1) {
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }
  // Every piece the light reaches: a ring once (0 → alpha → 0 in `life` s).
  ctx.strokeStyle = THEME.held.ring;
  ctx.lineWidth = P.px / zoom;
  for (const p of plan.pieces) {
    const f = (t - p.t) / P.life;
    if (f < 0 || f > 1) { if (f < 0) live = true; continue; }
    live = true;
    ctx.globalAlpha = (day ? P.alphaDay : P.alpha) * Math.sin(Math.PI * f);
    ctx.beginPath();
    ctx.arc(p.x * T, p.y * T, (p.r + P.pad) * T, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  return live;
}

/**
 * The HQ flag: lift 0..1 of the free pole (low = in a wave) and how fast it waves (1 calm, `flutter` while it rises).
 * sinceHeld: s since the last wave was held (null: none this match); sinceStart: s since the running wave started.
 */
export function flagPose(phase, sinceHeld, sinceStart) {
  const F = H().flag;
  if (phase === 'wave') return { lift: F.low + (1 - F.low) * (1 - clamp01(sinceStart / F.sink)), flutter: 1 };
  if (sinceHeld == null) return { lift: 1, flutter: 1 };
  const k = clamp01((sinceHeld - F.at) / F.rise);
  return { lift: F.low + (1 - F.low) * k, flutter: sinceHeld >= F.at && sinceHeld < H().total ? F.flutter : 1 };
}

/**
 * ART R1.1 „Die Straße wird still“: how loud the path chevrons are (1 = as always, 0 = only their quiet part). After a
 * held wave they go quiet in `fade` s and stay so; when the next wave starts they come back in `back` s.
 */
export function arrowLoud(phase, sinceHeld, sinceStart) {
  const Q = H().quiet;
  if (sinceHeld == null) return 1;
  return phase === 'wave' ? clamp01(sinceStart / Q.back) : 1 - clamp01(sinceHeld / Q.fade);
}

/** k coins for the wave gold: min(6, ⌈gold / 10⌉), none without gold. */
export function coinCount(gold) {
  const C = H().coins;
  return gold > 0 ? Math.min(C.max, Math.ceil(gold / C.per)) : 0;
}

/** Seconds after the hold when the first coin lands on the counter (the count-up starts then). */
export function coinLanding() {
  return H().coins.at + H().coins.fly;
}

/**
 * What the gold counter shows `age` s after the hold: the gold of the wave counts up in `count` s once the first coin
 * lands; until then it is still missing. Spending in the meantime counts at once (gold − the part not yet counted).
 */
export function goldShown(gold, waveGold, age) {
  if (!(waveGold > 0) || age == null) return gold;
  const k = clamp01((age - coinLanding()) / H().count);
  return Math.round(gold - waveGold * (1 - k));
}

/**
 * n + 1 points of a coin's flight from (x0, y0) to (x1, y1) (screen px): a quadratic arc whose top lies `arc` px above
 * the middle of the straight line (control point 2 × arc above it).
 */
export function coinPath(x0, y0, x1, y1, arc, n) {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 - 2 * arc;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const a = (1 - k) * (1 - k);
    const b = 2 * (1 - k) * k;
    const c = k * k;
    out.push({ x: a * x0 + b * cx + c * x1, y: a * y0 + b * cy + c * y1 });
  }
  return out;
}

/**
 * ART R2: how many scenery groups are lived in after the waves of `history` (stats.history): one per `every` held waves
 * without a lost life (a wave with a loss adds nothing, takes nothing), in endless (waves after `total`) one per
 * `endless`. startLives = lives before the first wave.
 */
export function homeCount(history, startLives, total) {
  return homeProgress(history, startLives, total).n;
}

/**
 * QA-Spaß 09.12.: { n, next, every } – n homes, `next` held waves without loss until the next one, `every` the rule of
 * the part the match is in (campaign or endless).
 */
export function homeProgress(history, startLives, total) {
  const R = H().home;
  let camp = 0;
  let endless = 0;
  let before = startLives;
  for (const h of history) {
    if (h.lives >= before) { if (h.wave > total) endless++; else camp++; }
    before = h.lives;
  }
  const late = (history.at(-1)?.wave ?? 0) >= total; // the next wave is an endless one
  const every = late ? R.endless : R.every;
  return { n: Math.floor(camp / R.every) + Math.floor(endless / R.endless), next: every - ((late ? endless : camp) % every), every };
}

/**
 * QA-Spaß 13.12. (Vorposten, „Zeig, was der Brand tut“): the label over the flamer of the held wave (history entry
 * `fire` of sim/stats.js recordWave) – { text, x, y (world px, centre of the flamer), r (half its size), alpha } from CONFIG.stats.fireTag.at
 * s after the hold for `seconds` s, or null.
 */
export function fireTag(fire, b, age, T) {
  const C = CONFIG.stats.fireTag;
  const a = age - C.at;
  if (!fire || !b || a < 0 || a > C.seconds) return null;
  // QA-Spaß 13.12. (6/10): a tip, not praise – only when the flamer led per gold (fire.lead from sim/stats.js), with the factor;
  // when the other towers stood empty (fire.vsDry), the tip names the ammo instead of a factor against empty towers
  if (fire.lead != null && fire.lead < C.lead) return null;
  return {
    text: fire.vsDry ? t('🔥 {n} zugleich · {tower} war {p} % leer – erst {ammo}', { n: fire.foes, p: fire.vsDry, tower: low(def(fire.vs).name), ammo: low(CONFIG.goods[def(fire.vs).tower.ammo].name) })
      : fire.lead != null ? t('🔥 {n} zugleich · lohnt {x}× so viel wie {tower}', { n: fire.foes, x: DEC1.format(fire.lead), tower: low(def(fire.vs).name) })
      : t('🔥 {n} Gegner zugleich · {dmg}', { n: fire.foes, dmg: t('{n} Schaden', { n: int(fire.dmg) }) }),
    x: centerOf(b).x * T, y: centerOf(b).y * T, r: (def(b.type).size / 2) * T, alpha: clamp01(Math.min(a, C.seconds - a) / C.fade),
  };
}
