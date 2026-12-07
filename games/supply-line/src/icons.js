import { drawAcidGoodIcon } from './acidview.js';
// Goods icons (FEEDBACK Info-Pass, Punkt 1): every good has its own small Canvas picture.
// Used on the map (carriers carry a token with the icon) and in the DOM panels (iconCanvas in ui.js).
// Draw only – no state. Colours come from THEME.goods / THEME.icons.
import { THEME } from './theme.js';

const TAU = Math.PI * 2;
const C = THEME.icons;

function line(ctx, w, color = THEME.outline) {
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function ingot(ctx, s, body, light) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, s * 0.2); ctx.lineTo(s * 0.38, s * 0.2);
  ctx.lineTo(s * 0.26, -s * 0.12); ctx.lineTo(-s * 0.26, -s * 0.12); ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); line(ctx, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, -s * 0.06); ctx.lineTo(s * 0.22, -s * 0.06); ctx.lineTo(s * 0.17, -s * 0.0); ctx.lineTo(-s * 0.17, 0); ctx.closePath();
  ctx.fillStyle = light; ctx.fill();
}

function lump(ctx, x, y, r, body, light) {
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.3);
  ctx.lineTo(x - r * 0.6, y - r * 0.7); ctx.lineTo(x + r * 0.3, y - r * 0.9);
  ctx.lineTo(x + r, y - r * 0.1); ctx.lineTo(x + r * 0.6, y + r * 0.8); ctx.lineTo(x - r * 0.5, y + r * 0.8);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); line(ctx, r * 0.18);
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, y - r * 0.4); ctx.lineTo(x + r * 0.2, y - r * 0.6);
  ctx.strokeStyle = light; ctx.lineWidth = r * 0.22; ctx.stroke();
}

const DRAW = {
  wood(ctx, s) {
    // two logs, end grain to the front
    for (const [x, y] of [[-s * 0.1, s * 0.12], [s * 0.08, -s * 0.12]]) {
      ctx.beginPath(); ctx.roundRect(x - s * 0.3, y - s * 0.13, s * 0.56, s * 0.26, s * 0.13);
      ctx.fillStyle = THEME.goods.wood; ctx.fill(); line(ctx, s * 0.05);
      ctx.beginPath(); ctx.arc(x + s * 0.26, y, s * 0.12, 0, TAU);
      ctx.fillStyle = C.woodEnd; ctx.fill(); line(ctx, s * 0.04);
      ctx.beginPath(); ctx.arc(x + s * 0.26, y, s * 0.05, 0, TAU);
      ctx.strokeStyle = THEME.goods.wood; ctx.lineWidth = s * 0.025; ctx.stroke();
    }
  },
  bolts(ctx, s, bold = s < BOLD_BELOW) {
    // Art 2026-12-02: at small sizes (status chip, carrier token, 22 px) the thin bolt read as a slash („gesperrt“).
    // Small icons (or bold = true, e.g. the token sprite) use a bolt with a shaft ≥ 2.5 px and a head ≥ 6 px on screen.
    if (bold) { boldBolt(ctx, s); return; }
    ctx.save(); ctx.rotate(-Math.PI / 4);
    ctx.beginPath(); ctx.rect(-s * 0.34, -s * 0.055, s * 0.56, s * 0.11);
    ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.lineTo(s * 0.2, -s * 0.12); ctx.lineTo(s * 0.2, s * 0.12); ctx.closePath();
    ctx.fillStyle = C.steel; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.lineTo(-s * 0.22, -s * 0.15); ctx.lineTo(-s * 0.18, 0); ctx.lineTo(-s * 0.22, s * 0.15); ctx.closePath();
    ctx.fillStyle = C.fletch; ctx.fill();
    ctx.restore();
  },
  ore(ctx, s) {
    lump(ctx, 0, s * 0.02, s * 0.36, THEME.goods.ore, C.stoneLight);
    for (const [x, y] of [[-s * 0.12, s * 0.06], [s * 0.12, -s * 0.06], [s * 0.04, s * 0.18]]) {
      ctx.beginPath(); ctx.arc(x, y, s * 0.05, 0, TAU); ctx.fillStyle = C.oreFleck; ctx.fill();
    }
  },
  coal(ctx, s) {
    lump(ctx, -s * 0.14, s * 0.12, s * 0.2, THEME.goods.coal, C.coalLight);
    lump(ctx, s * 0.16, s * 0.1, s * 0.18, THEME.goods.coal, C.coalLight);
    lump(ctx, 0, -s * 0.14, s * 0.2, THEME.goods.coal, C.coalLight);
  },
  iron(ctx, s) { ingot(ctx, s, THEME.goods.iron, C.ironLight); },
  copper(ctx, s) { ingot(ctx, s, THEME.goods.copper, C.copperLight); },
  grenades(ctx, s) {
    ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.27, 0, TAU);
    ctx.fillStyle = THEME.goods.grenades; ctx.fill(); line(ctx, s * 0.05);
    ctx.beginPath(); ctx.arc(-s * 0.09, -s * 0.03, s * 0.08, 0, TAU); ctx.fillStyle = C.ironLight; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.18); ctx.quadraticCurveTo(s * 0.22, -s * 0.34, s * 0.3, -s * 0.3);
    ctx.strokeStyle = C.fuse; ctx.lineWidth = s * 0.05; ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.31, -s * 0.31, s * 0.06, 0, TAU); ctx.fillStyle = C.spark; ctx.fill();
  },
  oil(ctx, s) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.38);
    ctx.bezierCurveTo(s * 0.1, -s * 0.18, s * 0.28, -s * 0.02, s * 0.28, s * 0.14);
    ctx.arc(0, s * 0.14, s * 0.28, 0, Math.PI);
    ctx.bezierCurveTo(-s * 0.28, -s * 0.02, -s * 0.1, -s * 0.18, 0, -s * 0.38);
    ctx.fillStyle = THEME.goods.oil; ctx.fill(); line(ctx, s * 0.05, C.oilEdge);
    ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.14, s * 0.07, 0, TAU); ctx.fillStyle = C.oilSheen; ctx.fill();
  },
  fireoil(ctx, s) {
    // flask with burning oil
    ctx.beginPath(); ctx.rect(-s * 0.07, -s * 0.34, s * 0.14, s * 0.16);
    ctx.fillStyle = C.glass; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.27, 0, TAU);
    ctx.fillStyle = C.glass; ctx.fill(); line(ctx, s * 0.05);
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.22, -0.1 * Math.PI, 1.1 * Math.PI);
    ctx.closePath(); ctx.fillStyle = THEME.goods.fireoil; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.12, -s * 0.3, 0, -s * 0.22); ctx.quadraticCurveTo(-s * 0.12, -s * 0.3, 0, -s * 0.42);
    ctx.fillStyle = C.spark; ctx.fill();
  },
  coils(ctx, s) {
    ctx.beginPath(); ctx.roundRect(-s * 0.2, -s * 0.32, s * 0.4, s * 0.64, s * 0.06);
    ctx.fillStyle = C.core; ctx.fill(); line(ctx, s * 0.05);
    ctx.strokeStyle = THEME.goods.copper; ctx.lineWidth = s * 0.07;
    for (let i = 0; i < 5; i++) {
      const y = -s * 0.22 + i * s * 0.11;
      ctx.beginPath(); ctx.moveTo(-s * 0.26, y); ctx.lineTo(s * 0.26, y + s * 0.03); ctx.stroke();
    }
  },
};

// Effect icons for tower values (Info-Pass, Punkt 1): same size and style as the goods icons.
const FX = {
  damage(ctx, s) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? s * 0.16 : s * 0.38;
      const a = (i / 16) * TAU - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fillStyle = C.fxHot; ctx.fill(); line(ctx, s * 0.04);
  },
  rate(ctx, s) {
    ctx.beginPath();
    for (const x of [-s * 0.2, s * 0.08]) { ctx.moveTo(x, -s * 0.24); ctx.lineTo(x + s * 0.2, 0); ctx.lineTo(x, s * 0.24); }
    ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.12; ctx.stroke();
  },
  range(ctx, s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, 0, TAU); ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.07; ctx.stroke();
    ctx.setLineDash([s * 0.08, s * 0.08]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, TAU); ctx.lineWidth = s * 0.05; ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.07, 0, TAU); ctx.fillStyle = C.fxCool; ctx.fill();
  },
  splash(ctx, s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, TAU); ctx.fillStyle = C.fxHot; ctx.fill();
    ctx.strokeStyle = C.fxHot; ctx.lineWidth = s * 0.06;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.26, Math.sin(a) * s * 0.26); ctx.lineTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4); ctx.stroke();
    }
  },
  pierce(ctx, s) {
    ctx.beginPath(); ctx.rect(-s * 0.06, -s * 0.34, s * 0.12, s * 0.68); ctx.fillStyle = C.ironLight; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(s * 0.28, 0);
    ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.08; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.22, -s * 0.13); ctx.lineTo(s * 0.22, s * 0.13); ctx.closePath(); ctx.fillStyle = C.fxCool; ctx.fill();
  },
  burn(ctx, s) {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.32, -s * 0.1, s * 0.3, s * 0.36, 0, s * 0.36);
    ctx.bezierCurveTo(-s * 0.3, s * 0.36, -s * 0.32, -s * 0.02, -s * 0.08, -s * 0.18);
    ctx.quadraticCurveTo(-s * 0.04, -s * 0.02, 0, -s * 0.4);
    ctx.fillStyle = THEME.goods.fireoil; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.arc(0, s * 0.16, s * 0.1, 0, TAU); ctx.fillStyle = C.spark; ctx.fill();
  },
  // POLISH 4 (QA 06.12., milestones): a heart (lives) and a gold coin, drawn like the other effect icons.
  heart(ctx, s) {
    ctx.beginPath(); ctx.moveTo(0, s * 0.36);
    ctx.bezierCurveTo(-s * 0.46, s * 0.04, -s * 0.36, -s * 0.38, 0, -s * 0.16);
    ctx.bezierCurveTo(s * 0.36, -s * 0.38, s * 0.46, s * 0.04, 0, s * 0.36);
    ctx.fillStyle = THEME.danger; ctx.fill(); line(ctx, s * 0.04);
  },
  coin(ctx, s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.36, 0, TAU); ctx.fillStyle = THEME.gold; ctx.fill(); line(ctx, s * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, TAU); ctx.strokeStyle = THEME.brass; ctx.lineWidth = s * 0.06; ctx.stroke();
  },
  chain(ctx, s) {
    ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.4); ctx.lineTo(-s * 0.16, s * 0.04); ctx.lineTo(s * 0.06, s * 0.04); ctx.lineTo(-s * 0.1, s * 0.4);
    ctx.lineTo(s * 0.22, -s * 0.06); ctx.lineTo(0, -s * 0.06); ctx.lineTo(s * 0.18, -s * 0.4); ctx.closePath();
    ctx.fillStyle = C.spark; ctx.fill(); line(ctx, s * 0.04);
  },
};

// Research icons (SL-027): one picture per tech node. Chains reuse the icon of their final good.
function gear(ctx, x, y, r, teeth, body) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * TAU;
    const rr = (i % 4 < 2) ? r : r * 0.78;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = body; ctx.fill(); line(ctx, r * 0.1);
  ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, TAU); ctx.fillStyle = C.core; ctx.fill(); line(ctx, r * 0.08);
}

function crate(ctx, x, y, w, h, body) {
  ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fillStyle = body; ctx.fill(); line(ctx, w * 0.07);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x + w / 2, y + h / 2);
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
  ctx.strokeStyle = C.woodEnd; ctx.lineWidth = w * 0.07; ctx.stroke();
}

function hub(ctx, s, rings) {
  // network node: centre with spokes and one dashed ring per depot stage
  ctx.strokeStyle = THEME.brass; ctx.lineWidth = s * 0.045;
  for (let i = 0; i < rings; i++) {
    ctx.setLineDash([s * 0.07, s * 0.05]);
    ctx.beginPath(); ctx.arc(0, 0, s * (0.2 + i * 0.1), 0, TAU); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const r = s * (0.2 + (rings - 1) * 0.1);
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, s * 0.055, 0, TAU); ctx.fillStyle = THEME.ok; ctx.fill(); line(ctx, s * 0.025);
  }
  ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, TAU); ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.04);
}

const TECH = {
  doubleShift(ctx, s) {
    gear(ctx, -s * 0.1, s * 0.06, s * 0.26, 8, THEME.steelLight);
    gear(ctx, s * 0.2, -s * 0.2, s * 0.16, 6, THEME.brass);
  },
  chainB(ctx, s) { DRAW.grenades(ctx, s); },
  chainC(ctx, s) { DRAW.fireoil(ctx, s); },
  chainD(ctx, s) { DRAW.coils(ctx, s); },
  depot2(ctx, s) { hub(ctx, s, 2); },
  depot3(ctx, s) { hub(ctx, s, 3); },
  storage(ctx, s) {
    crate(ctx, -s * 0.16, s * 0.16, s * 0.3, s * 0.26, THEME.goods.wood);
    crate(ctx, s * 0.16, s * 0.16, s * 0.3, s * 0.26, THEME.goods.wood);
    crate(ctx, 0, -s * 0.12, s * 0.3, s * 0.26, THEME.goods.wood);
  },
  service(ctx, s) {
    // wrench across a small gear
    gear(ctx, s * 0.14, s * 0.14, s * 0.18, 6, THEME.goods.iron);
    ctx.save(); ctx.rotate(-Math.PI / 4);
    ctx.beginPath(); ctx.roundRect(-s * 0.05, -s * 0.12, s * 0.1, s * 0.5, s * 0.04);
    ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.035);
    ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.13, 0, TAU); ctx.fill(); line(ctx, s * 0.035);
    ctx.beginPath(); ctx.rect(-s * 0.045, -s * 0.36, s * 0.09, s * 0.14); ctx.fillStyle = THEME.panel; ctx.fill();
    ctx.restore();
  },
  ammoEff(ctx, s) {
    ctx.save(); ctx.translate(-s * 0.06, s * 0.02); DRAW.bolts(ctx, s * 0.85); ctx.restore();
    // arrow down = less ammo per shot
    ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.34); ctx.lineTo(s * 0.28, s * 0.06);
    ctx.strokeStyle = THEME.ok; ctx.lineWidth = s * 0.08; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.14, s * 0.02); ctx.lineTo(s * 0.42, s * 0.02); ctx.lineTo(s * 0.28, s * 0.2); ctx.closePath();
    ctx.fillStyle = THEME.ok; ctx.fill();
  },
  reserve(ctx, s) {
    crate(ctx, 0, s * 0.12, s * 0.56, s * 0.34, THEME.goods.wood);
    for (const x of [-s * 0.16, 0, s * 0.16]) {
      ctx.save(); ctx.translate(x, -s * 0.16);
      ctx.beginPath(); ctx.rect(-s * 0.03, -s * 0.18, s * 0.06, s * 0.24); ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.025);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.26); ctx.lineTo(-s * 0.06, -s * 0.16); ctx.lineTo(s * 0.06, -s * 0.16); ctx.closePath();
      ctx.fillStyle = C.steel; ctx.fill();
      ctx.restore();
    }
  },
  signal(ctx, s) {
    ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.38); ctx.lineTo(0, -s * 0.12); ctx.lineTo(s * 0.16, s * 0.38);
    ctx.moveTo(-s * 0.1, s * 0.18); ctx.lineTo(s * 0.1, s * 0.18);
    ctx.strokeStyle = THEME.steelLight; ctx.lineWidth = s * 0.06; ctx.stroke();
    ctx.strokeStyle = C.fxCool; ctx.lineWidth = s * 0.05;
    for (const r of [0.14, 0.26]) {
      ctx.beginPath(); ctx.arc(0, -s * 0.16, s * r, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.06, 0, TAU); ctx.fillStyle = C.spark; ctx.fill();
  },
  masterwork(ctx, s) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.17 : s * 0.38;
      const a = (i / 10) * TAU - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + s * 0.02);
    }
    ctx.closePath(); ctx.fillStyle = THEME.gold; ctx.fill(); line(ctx, s * 0.045);
    ctx.font = `800 ${Math.round(s * 0.22)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = THEME.ink;
    ctx.fillText('3', 0, s * 0.05);
  },
  // Probe „Forschung mit Weiche“ (04.12.): the six switch nodes.
  assembly(ctx, s) {
    // conveyor belt with two crates under a gear
    ctx.beginPath(); ctx.roundRect(-s * 0.4, s * 0.12, s * 0.8, s * 0.16, s * 0.08); ctx.fillStyle = THEME.steelLight; ctx.fill(); line(ctx, s * 0.035);
    for (const x of [-s * 0.26, 0, s * 0.26]) { ctx.beginPath(); ctx.arc(x, s * 0.2, s * 0.04, 0, TAU); ctx.fillStyle = C.core; ctx.fill(); }
    crate(ctx, -s * 0.18, -s * 0.02, s * 0.2, s * 0.2, THEME.goods.wood);
    crate(ctx, s * 0.14, -s * 0.02, s * 0.2, s * 0.2, THEME.goods.wood);
    gear(ctx, 0, -s * 0.28, s * 0.14, 6, THEME.brass);
  },
  labWing(ctx, s) {
    // flask with research light and a small plus
    ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.38); ctx.lineTo(-s * 0.08, -s * 0.1); ctx.lineTo(-s * 0.3, s * 0.32);
    ctx.lineTo(s * 0.3, s * 0.32); ctx.lineTo(s * 0.08, -s * 0.1); ctx.lineTo(s * 0.08, -s * 0.38); ctx.closePath();
    ctx.fillStyle = THEME.steelLight; ctx.fill(); line(ctx, s * 0.04);
    ctx.beginPath(); ctx.moveTo(-s * 0.19, s * 0.1); ctx.lineTo(s * 0.19, s * 0.1); ctx.lineTo(s * 0.28, s * 0.3); ctx.lineTo(-s * 0.28, s * 0.3); ctx.closePath();
    ctx.fillStyle = THEME.research; ctx.fill();
    ctx.strokeStyle = THEME.ok; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.34); ctx.lineTo(s * 0.3, -s * 0.12); ctx.moveTo(s * 0.19, -s * 0.23); ctx.lineTo(s * 0.41, -s * 0.23); ctx.stroke();
  },
  fastCarts(ctx, s) {
    // a carrier dot with speed lines
    ctx.strokeStyle = THEME.brass; ctx.lineWidth = s * 0.06;
    for (const [y, l] of [[-s * 0.14, 0.34], [0, 0.44], [s * 0.14, 0.34]]) { ctx.beginPath(); ctx.moveTo(-s * 0.42, y); ctx.lineTo(-s * (0.42 - l), y); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(s * 0.16, 0, s * 0.2, 0, TAU); ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.045);
  },
  bigCarts(ctx, s) {
    // a cart with two crates on two wheels
    crate(ctx, -s * 0.13, -s * 0.12, s * 0.24, s * 0.22, THEME.goods.wood);
    crate(ctx, s * 0.13, -s * 0.12, s * 0.24, s * 0.22, THEME.goods.wood);
    ctx.beginPath(); ctx.rect(-s * 0.36, s * 0.0, s * 0.72, s * 0.12); ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.035);
    for (const x of [-s * 0.22, s * 0.22]) { ctx.beginPath(); ctx.arc(x, s * 0.22, s * 0.1, 0, TAU); ctx.fillStyle = THEME.steelLight; ctx.fill(); line(ctx, s * 0.035); }
  },
  hardCore(ctx, s) {
    // a heavy bolt with a dark core and a red tip
    ctx.save(); ctx.rotate(-Math.PI / 4);
    ctx.beginPath(); ctx.rect(-s * 0.06, -s * 0.16, s * 0.12, s * 0.5); ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.035);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.lineTo(-s * 0.13, -s * 0.16); ctx.lineTo(s * 0.13, -s * 0.16); ctx.closePath();
    ctx.fillStyle = THEME.danger; ctx.fill(); line(ctx, s * 0.035);
    ctx.restore();
    ctx.beginPath(); ctx.arc(s * 0.22, s * 0.22, s * 0.12, 0, TAU); ctx.fillStyle = C.spark; ctx.fill(); line(ctx, s * 0.03);
  },
  farSight(ctx, s) {
    // a tower dot inside a solid and a wider dashed range ring
    ctx.strokeStyle = THEME.steelLight; ctx.lineWidth = s * 0.04;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, TAU); ctx.stroke();
    ctx.strokeStyle = THEME.ok; ctx.lineWidth = s * 0.06; ctx.setLineDash([s * 0.08, s * 0.06]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.38, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(0, 0, s * 0.09, 0, TAU); ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.03);
  },
};

// SLC-018 Wiederholbare Forschung: the motif of the branch, scaled down, under a green „+“ arrow that says „again“.
function repeatMark(ctx, s) {
  ctx.strokeStyle = THEME.ok; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.arc(s * 0.26, -s * 0.26, s * 0.13, Math.PI * 0.9, Math.PI * 2.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.4, -s * 0.08); ctx.lineTo(s * 0.44, -s * 0.24); ctx.lineTo(s * 0.3, -s * 0.18); ctx.closePath();
  ctx.fillStyle = THEME.ok; ctx.fill();
}
function repeatOf(draw) {
  return (ctx, s) => {
    ctx.save(); ctx.translate(-s * 0.06, s * 0.06); ctx.scale(0.82, 0.82); draw(ctx, s); ctx.restore();
    repeatMark(ctx, s);
  };
}
TECH.output = repeatOf((ctx, s) => TECH.doubleShift(ctx, s));
TECH.haulage = repeatOf((ctx, s) => TECH.fastCarts(ctx, s));
TECH.gunnery = repeatOf((ctx, s) => TECH.hardCore(ctx, s));

// Weiche II (05.12.): the second switch of each branch.
TECH.workshop = (ctx, s) => {
  // a wrench over a tower base with a down arrow (cheaper upgrades)
  ctx.beginPath(); ctx.arc(-s * 0.08, s * 0.14, s * 0.24, 0, TAU); ctx.fillStyle = THEME.steelLight; ctx.fill(); line(ctx, s * 0.04);
  ctx.save(); ctx.translate(-s * 0.08, s * 0.14); ctx.rotate(-Math.PI / 4);
  ctx.beginPath(); ctx.roundRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.44, s * 0.03); ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.03);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.38); ctx.lineTo(s * 0.3, -s * 0.06);
  ctx.strokeStyle = THEME.ok; ctx.lineWidth = s * 0.08; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.16, -s * 0.1); ctx.lineTo(s * 0.44, -s * 0.1); ctx.lineTo(s * 0.3, s * 0.08); ctx.closePath();
  ctx.fillStyle = THEME.ok; ctx.fill();
};
TECH.piecework = (ctx, s) => {
  // two gears and a fast hand of a clock
  gear(ctx, -s * 0.16, s * 0.12, s * 0.2, 8, THEME.steelLight);
  gear(ctx, s * 0.18, s * 0.16, s * 0.14, 6, THEME.brass);
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.22, s * 0.16, 0, TAU); ctx.fillStyle = THEME.panel; ctx.fill(); line(ctx, s * 0.035);
  ctx.beginPath(); ctx.moveTo(s * 0.12, -s * 0.22); ctx.lineTo(s * 0.22, -s * 0.3); ctx.strokeStyle = C.spark; ctx.lineWidth = s * 0.05; ctx.stroke();
};
TECH.bigHall = (ctx, s) => {
  // a depot hub with three wide arrows out
  hub(ctx, s * 0.8, 2);
  ctx.strokeStyle = THEME.brass; ctx.lineWidth = s * 0.07;
  for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3); ctx.lineTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44); ctx.stroke();
  }
};
TECH.farReach = (ctx, s) => {
  // a depot dot inside a solid and a wider dashed network ring
  ctx.strokeStyle = THEME.steelLight; ctx.lineWidth = s * 0.04;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, TAU); ctx.stroke();
  ctx.strokeStyle = THEME.brass; ctx.lineWidth = s * 0.06; ctx.setLineDash([s * 0.08, s * 0.06]);
  ctx.beginPath(); ctx.arc(0, 0, s * 0.38, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  crate(ctx, 0, 0, s * 0.18, s * 0.18, THEME.goods.wood);
};
TECH.spareAmmo = (ctx, s) => {
  // a small crate with a red cross and two bolts
  crate(ctx, 0, s * 0.14, s * 0.46, s * 0.3, THEME.goods.wood);
  ctx.fillStyle = THEME.danger;
  ctx.fillRect(-s * 0.03, s * 0.04, s * 0.06, s * 0.2); ctx.fillRect(-s * 0.1, s * 0.11, s * 0.2, s * 0.06);
  for (const x of [-s * 0.1, s * 0.1]) {
    ctx.beginPath(); ctx.rect(x - s * 0.03, -s * 0.38, s * 0.06, s * 0.26); ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, s * 0.025);
  }
};
TECH.drillYard = (ctx, s) => {
  // a target: rings and a bolt in the centre
  for (const [r, c] of [[0.38, THEME.steelLight], [0.26, THEME.danger], [0.13, THEME.steelLight]]) {
    ctx.beginPath(); ctx.arc(0, 0, s * r, 0, TAU); ctx.fillStyle = c; ctx.fill(); line(ctx, s * 0.03);
  }
  ctx.save(); ctx.rotate(-Math.PI / 4);
  ctx.beginPath(); ctx.rect(-s * 0.025, -s * 0.02, s * 0.05, s * 0.42); ctx.fillStyle = THEME.brass; ctx.fill(); line(ctx, s * 0.02);
  ctx.restore();
};

DRAW.salt = (ctx, size) => drawAcidGoodIcon(ctx, 'salt', size);
DRAW.acid = (ctx, size) => drawAcidGoodIcon(ctx, 'acid', size);
TECH.chainE = (ctx, size) => drawAcidGoodIcon(ctx, 'acid', size);
// Chain F: gas = three pale blue puffs, flak = an olive shell with a brass band and a dark tip.
DRAW.gas = (ctx, size) => {
  ctx.fillStyle = THEME.goods.gas;
  for (const [px, py, pr] of [[-0.14, 0.06, 0.2], [0.14, 0.06, 0.2], [0, -0.12, 0.22]]) {
    ctx.beginPath(); ctx.arc(px * size, py * size, pr * size, 0, TAU); ctx.fill();
  }
};
DRAW.flak = (ctx, size) => {
  ctx.fillStyle = THEME.goods.flak;
  ctx.beginPath(); ctx.roundRect(-size * 0.14, -size * 0.18, size * 0.28, size * 0.5, size * 0.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-size * 0.14, -size * 0.18); ctx.quadraticCurveTo(0, -size * 0.5, size * 0.14, -size * 0.18); ctx.fill();
  ctx.fillStyle = THEME.brass;
  ctx.fillRect(-size * 0.14, size * 0.16, size * 0.28, size * 0.07);
};
TECH.chainF = (ctx, size) => DRAW.flak(ctx, size);

/** True when a research node has its own icon (test: every node in CONFIG.tech has one). */
export function hasTechIcon(id) {
  return !!TECH[id];
}

/** Draws the icon of a research node centred at (x, y) in a box of size s. */
export function drawTechIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const f = TECH[id];
  if (f) f(ctx, s);
  else { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, TAU); ctx.fillStyle = THEME.research; ctx.fill(); }
  ctx.restore();
}

/** True when a good or an effect has its own icon (test: every good in CONFIG.goods has one). */
export function hasIcon(key) {
  return !!(DRAW[key] ?? FX[key]);
}

/** Draws the icon of a good or an effect (FX keys), centred at (x, y), fitting a box of size s. Unknown keys: a plain dot. */
const BOLD_BELOW = 24;

/** Short, thick bolt for small icons: shaft ≥ 2.5 px, head ≥ 6 px wide, no thin fletching. */
function boldBolt(ctx, s) {
  const w = Math.max(2.5, s * 0.18);
  const head = Math.max(6, s * 0.42);
  ctx.save(); ctx.rotate(-Math.PI / 4);
  ctx.beginPath(); ctx.rect(-s * 0.34, -w / 2, s * 0.5, w);
  ctx.fillStyle = THEME.goods.bolts; ctx.fill(); line(ctx, Math.max(1, s * 0.05));
  ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.12, -head / 2); ctx.lineTo(s * 0.12, head / 2); ctx.closePath();
  ctx.fillStyle = C.steel; ctx.fill(); line(ctx, Math.max(1, s * 0.05));
  ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.3, -w); ctx.lineTo(-s * 0.2, 0); ctx.lineTo(-s * 0.3, w); ctx.closePath();
  ctx.fillStyle = C.fletch; ctx.fill();
  ctx.restore();
}

export function drawGoodIcon(ctx, good, x, y, s, bold) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const f = DRAW[good] ?? FX[good];
  if (f) f(ctx, s, bold);
  else { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, TAU); ctx.fillStyle = THEME.goods[good] ?? THEME.muted; ctx.fill(); }
  ctx.restore();
}

// Carrier tokens: one pre-drawn sprite per good (a round chip with the icon), drawn with drawImage on the map.
const SPRITE = 48; // px – drawn once, then scaled
const sprites = new Map();

/** Sprite canvas of a carrier token for a good (created on first use). */
export function goodToken(good) {
  let c = sprites.get(good);
  if (!c) {
    c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(SPRITE, SPRITE) : document.createElement('canvas');
    c.width = SPRITE; c.height = SPRITE;
    const ctx = c.getContext('2d');
    const r = SPRITE / 2;
    ctx.beginPath(); ctx.arc(r, r, r - 2, 0, TAU);
    ctx.fillStyle = C.token; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = THEME.goods[good] ?? THEME.muted; ctx.stroke();
    drawGoodIcon(ctx, good, r, r, SPRITE * 0.86, true); // shown at about 21 px: bold shapes (Art 2026-12-02)
    sprites.set(good, c);
  }
  return c;
}
