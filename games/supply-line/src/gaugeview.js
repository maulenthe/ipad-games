// Gauges on the buildings (Code-Atlas Scheibe 19, from render.js `drawBuildings`): tower ammo bar with the ★ of a
// Vorrang tower, store bars of factories, labs and the Wartungshalle, and the warning badges of hungry towers.
// Render-side memory only (never saved): ammo last frame, when a delivery lit the bar, since when a tower is empty.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { towerStats } from './sim/towers.js';
import { capOf } from './sim/tech.js';
import { ammoComing, warnBadgeSize } from './marks.js';
import { warnSigns, gaugeShown, SIGN, warnTone } from './lod.js';
import { rawKind } from './hallview.js';

const TAU = Math.PI * 2;
const BADGE = 6; // badges stride: x, y, empty, width, emptySince, building size

/** Bar with a dark outline. rim: QA 12.12., an etched enemy takes +40 % (Probe „Säure zersetzt“). */
export function bar(ctx, x, y, w, h, frac, color, rim = 0) {
  ctx.fillStyle = rim ? THEME.fx.acid : THEME.shade;
  ctx.fillRect(x - 1 - rim, y - 1 - rim, w + 2 + 2 * rim, h + 2 + 2 * rim);
  if (rim) { ctx.fillStyle = THEME.shade; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

/** Warning sign, 16 world px wide at k = 1 (k scales it, centre of the sign stays at x, y + 1). */
export function warnIcon(ctx, x, y, color, k = 1) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 1 - 7 * k); ctx.lineTo(x + 8 * k, y + 1 + 7 * k); ctx.lineTo(x - 8 * k, y + 1 + 7 * k);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = THEME.outline; ctx.lineWidth = 1.5 * k; ctx.stroke();
  ctx.fillStyle = THEME.ink;
  ctx.fillRect(x - k, y + 1 - 2 * k, 2 * k, 5 * k);
  ctx.fillRect(x - k, y + 1 + 4 * k, 2 * k, 2 * k);
}

export function createGauges(ctx) {
  const lastAmmo = new Map(); // ART F4: ammo per tower last frame
  const ammoLit = new Map(); // ART F4: tower id -> time a delivery lit the bar tip
  const emptySince = new Map(); // tower id -> time it ran empty (ART N2: the longest empty tower keeps the triangle)
  const badges = []; // reused every frame, stride BADGE
  const warnX = [], warnY = [], warnE = [], warnS = [], warnSign = []; // reused per frame (ART N2 grouping)
  let zoom = 1;
  let lod = 'near';
  let wave = false; // U7: only in a wave is an empty tower red

  /**
   * Tower ammo gauge (Art 2026-11-30): never smaller on screen than CONFIG.anim.ammoGauge, so a hungry
   * tower is visible at the overview zoom. Bar with a dark outline at the bottom, warning sign top right.
   * Art 2026-12-03 (Clean-Pass): an empty tower has exactly one red sign – the red badge (no extra ring).
   */
  function ammoGauge(x, y, s, frac, color, low, empty, lit = 0, since = 0) {
    const G = CONFIG.anim.ammoGauge;
    const z = zoom;
    // Art 2026-12-01: the sign is a badge on the top right corner, drawn after all buildings (ART N2 picks its form).
    if (low) badges.push(x + s, y, empty ? 1 : 0, warnBadgeSize(s, z, G), since, s);
    if (!gaugeShown(lod, frac)) return; // ART N: Mittel only low gauges, Fern none
    const w = Math.min(s + 4, Math.max(s - 12, G.barW / z));
    const h = Math.min(s * 0.2, Math.max(5, G.barH / z));
    const bx = x + (s - w) / 2;
    const by = y + s - h - 2;
    ctx.fillStyle = THEME.gaugeTrack;
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(bx, by, w * Math.max(0, Math.min(1, frac)), h);
    if (lit > 0) { // ART F4: a delivery lights the new tip of the bar
      const tw = Math.max(3 / z, w * 0.12);
      ctx.globalAlpha = lit;
      ctx.fillStyle = THEME.fx.bolt;
      ctx.fillRect(bx + Math.max(0, w * Math.min(1, frac) - tw), by - h * 0.25, tw, h * 1.5);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = THEME.gaugeRim;
    ctx.lineWidth = Math.max(1.5, 1.5 / z);
    ctx.strokeRect(bx, by, w, h);
  }

  /** Ammo bar (and ★ of a Vorrang tower) of tower b at x, y with size s. */
  function tower(state, b, x, y, s, now) {
    const ts = towerStats(b);
    const cap = capOf(state, b, ts.ammo);
    const ammo = b.input[ts.ammo];
    const frac = ammo / cap;
    // QA 2026-12-01: ammo on the way in the build phase: plain bar, no ⚠, no red ring.
    const calm = ammoComing(state, b);
    const empty = !calm && ammo < ts.ammoPerShot;
    const low = !calm && frac < CONFIG.logistics.lowAmmoAt;
    const tone = warnTone(empty, low, state.phase); // U7: red only while it costs lives (in a wave)
    const color = tone ? THEME[tone] : THEME.goods[ts.ammo];
    if (!empty) emptySince.delete(b.id);
    else if (!emptySince.has(b.id)) emptySince.set(b.id, now);
    const was = lastAmmo.get(b.id);
    if (was !== undefined && ammo > was) ammoLit.set(b.id, now);
    lastAmmo.set(b.id, ammo);
    const litAge = now - (ammoLit.get(b.id) ?? -1e9);
    const flash = CONFIG.anim.fx.ammoFlash;
    ammoGauge(x, y, s, frac, color, low, empty, litAge < flash ? 1 - litAge / flash : 0, emptySince.get(b.id) ?? now);
    if (b.prio) {
      ctx.fillStyle = THEME.gold;
      ctx.font = `700 ${Math.round(s * 0.3)}px ${THEME.font}`;
      ctx.textAlign = 'center';
      ctx.fillText('★', x + 9, y + s * 0.3);
    }
  }

  /** Store bar of a non-tower building with definition d (Wartungshalle, lab, factory). */
  function store(state, b, d, x, y, s) {
    if (d.service) {
      bar(ctx, x + 6, y + s - 7, s - 12, 4, b.input.iron / d.inCap.iron, THEME.goods.iron);
    } else if (d.lab) {
      const g = b.input.iron >= 1 ? 'iron' : 'bolts';
      bar(ctx, x + 6, y + s - 7, s - 12, 4, b.input[g] / capOf(state, b, g), THEME.goods[g]);
    } else if (d.recipe) {
      let out = 0;
      for (const g in b.output) out += b.output[g];
      // Art 2026-12-02: „Lager voll“ needs no action – the store bar turns brass instead of a chip.
      // ART I1: on a raw plate the stock bar sits above the chain band (the band stays visible)
      const P = THEME.role.raw;
      const by = rawKind(b.type) ? y + s * ((1 + P.plate) / 2 - P.band) - 6 : y + s - 7;
      bar(ctx, x + 6, by, s - 12, 4, out / d.outCap, b.status === 'outputFull' ? THEME.brass : THEME.steam);
    }
  }

  /**
   * Warning badges of hungry towers, on top of every building (flat list, stride BADGE). ART N2: on Mittel and Fern
   * one triangle per group of hungry towers (the longest empty one), other empty towers a red dot, low ones nothing.
   */
  function drawBadges() {
    const n = badges.length / BADGE;
    const T = CONFIG.world.tile;
    const L = CONFIG.lod;
    for (let i = 0; i < n; i++) {
      const o = i * BADGE;
      warnX[i] = (badges[o] - badges[o + 5] / 2) / T;
      warnY[i] = (badges[o + 1] + badges[o + 5] / 2) / T;
      warnE[i] = badges[o + 2];
      warnS[i] = badges[o + 4];
    }
    warnSigns(lod, warnX, warnY, warnE, warnS, n, warnSign);
    for (let i = 0; i < n; i++) {
      const o = i * BADGE;
      if (warnSign[i] === SIGN.tri) {
        const w = lod === 'near' ? badges[o + 3] : Math.min(badges[o + 3], L.tri * T);
        const k = w / 16;
        warnIcon(ctx, badges[o], badges[o + 1] - k, badges[o + 2] && wave ? THEME.danger : THEME.warn, k);
      } else if (warnSign[i] === SIGN.dot) {
        const r = Math.max((L.dot * T) / 2, L.dotPx / 2 / zoom);
        ctx.beginPath();
        ctx.arc(badges[o], badges[o + 1], r, 0, TAU);
        ctx.fillStyle = wave ? THEME.danger : THEME.warn;
        ctx.fill();
        ctx.strokeStyle = THEME.outline;
        ctx.lineWidth = 1 / zoom;
        ctx.stroke();
      }
    }
    badges.length = 0;
  }

  return {
    /** Start of drawBuildings: camera zoom, detail level and whether a wave runs this frame. */
    begin(z, l, w) { zoom = z; lod = l; wave = w; badges.length = 0; },
    /** A tower outside the view: only note its ammo, so no old ammo flash shows when it comes into view. */
    note(b) { lastAmmo.set(b.id, b.input[towerStats(b).ammo]); },
    tower,
    store,
    drawBadges,
    /** A demolished building. */
    forget(id) { lastAmmo.delete(id); ammoLit.delete(id); },
    /** New game or loaded save. */
    clear() { lastAmmo.clear(); ammoLit.clear(); emptySince.clear(); },
  };
}
