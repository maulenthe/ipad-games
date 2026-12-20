// The battle: enemy figures (sprites when loaded, painted silhouettes otherwise), missiles, fire and effects.
// Draws only, never changes state.
import { CONFIG } from './config.js';
import { stepPose } from './motion.js';
import { drawSprite, loadSprite, enemySpriteName } from './sprites.js';
import { oval, softLight, strikeLines, drawPool, lightPool } from './drawing.js';
import { THEME, alpha } from './theme.js';

const A = THEME.accent;
const TAU = Math.PI * 2;
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const bearers = [];
const pose = { lift: 0, tilt: 0 };
const FLAP = THEME.motion.flap;

/** NK-131: the enemies that carry a torch – every `T.every`-th by id of the kinds in `T.carry`, every boss of those kinds;
 * at most `T.max`, fleeing ones too (their light fades with them). Fills and returns `out`. */
export function torchBearers(enemies, T, out) {
  out.length = 0;
  for (const e of enemies) {
    if (out.length >= T.max) break;
    if (T.carry.includes(e.type) && (e.id % T.every === 0 || CONFIG.enemies[e.type].boss)) out.push(e);
  }
  return out;
}

/** look: { P (live palette), shadow(x, y, rx, ry), hpBar(x, y, w, frac) }. */
export function createBattlePainter(ctx, { P, shadow, hpBar }) {
  const enemySprites = Object.fromEntries(Object.keys(THEME.enemySpriteSize).map(type =>
    [type, loadSprite(enemySpriteName(type))]));

  /** `enemies`: the figures as shown this frame (motion.js `shownEnemies`: between sim steps, with `walk`). */
  function drawEnemies(state, enemies, blend, now) {
    const T = THEME.enemyTorch;
    const cold = blend > 0.05 ? lightPool(T.color) : null;
    if (cold) torchBearers(enemies, T, bearers);
    // NK-131: the torch light falls on the road first, so the figures stand in it.
    if (cold) for (const e of bearers) drawPool(ctx, e.x, e.y + T.drop, T.rx * torchScale(e), T.ry * torchScale(e), T.pool * blend * fadeOf(e) * torchFlicker(e, now), cold);
    for (const e of enemies) {
      const def = CONFIG.enemies[e.type];
      // A fleeing vanguard fades out as it runs (QA 09.12.).
      const fade = fadeOf(e);
      ctx.globalAlpha = fade;
      const body = CONFIG.map.slotRadius * (def.boss ? 1.55 : e.type === 'ogre' || e.type === 'ram' ? 1.2
        : e.type === 'wolf' || e.type === 'bat' ? 0.7 : 1);
      if (def.boss) {
        ctx.strokeStyle = alpha(A.eye, 0.8);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, body * 1.3, 0, TAU); ctx.stroke();
      }
      shadow(e.x + 2, e.y + 10, body * 0.75, 5);
      const sprite = enemySprites[e.type];
      const size = THEME.enemySpriteSize[e.type];
      const light = THEME.battleLight;
      const radius = (size ?? body * 2) * light.enemyRadius;
      // NK-131: the soft light under each enemy is cold violet (amber belongs to the village).
      if (cold) drawPool(ctx, e.x, e.y + light.enemyOffset, radius, radius * 0.7, light.enemyOpacity * blend * fade, cold);
      if (sprite?.complete && sprite.naturalWidth > 0) {
        ctx.save();
        // The step follows the distance walked (no sliding feet); the shadow stays on the ground. Flyers flap instead.
        if (def.flying) ctx.translate(e.x, e.y + (calm ? 0 : Math.sin(now * FLAP[0] + e.id) * FLAP[1]));
        else {
          stepPose(calm ? 0 : e.walk ?? 0, body, pose);
          ctx.translate(e.x, e.y - pose.lift);
          ctx.rotate(pose.tilt);
        }
        // The supplied silhouettes look left. Mirror horizontally as they travel right.
        if (e.ux > 0) ctx.scale(-1, 1);
        drawSprite(ctx, sprite, 0, -6, size);
        ctx.restore();
        if (e.hit > 0) strikeLines(ctx, e.x, e.y, e.hit, CONFIG.fx.hitFlash, A.fire);
        hpBar(e.x, e.y - size / 2 - 8, body, e.hp / e.maxHp);
        if (e.loot) drawSack(e.x + body * 0.6, e.y - body * 0.2, body * 0.45);
        continue;
      }
      ctx.fillStyle = e.hit > 0 ? A.flash : P.enemy;
      ctx.strokeStyle = alpha(A.hostileOutline, 0.3 + 0.6 * blend);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (def.flying) {
        ctx.moveTo(e.x, e.y + body * 0.5);
        ctx.lineTo(e.x - body * 1.4, e.y - body);
        ctx.quadraticCurveTo(e.x - body * 0.5, e.y - body * 0.55, e.x, e.y - body * 0.13);
        ctx.quadraticCurveTo(e.x + body * 0.5, e.y - body * 0.55, e.x + body * 1.4, e.y - body);
        ctx.closePath();
      } else if (e.type === 'hydra') {
        ctx.ellipse(e.x, e.y + body * 0.25, body * 1.13, body * 0.65, 0, 0, TAU);
      } else if (e.type === 'ram') {
        ctx.roundRect(e.x - body, e.y - body * 0.45, body * 2, body * 1.1, body * 0.2);
      } else if (e.type === 'wolf') {
        ctx.ellipse(e.x, e.y, body, body * 0.55, Math.atan2(e.uy, e.ux), 0, TAU);
      } else {
        ctx.moveTo(e.x, e.y - body * 0.7);
        ctx.quadraticCurveTo(e.x - body, e.y - body * 0.5, e.x - body, e.y + body * 0.65);
        ctx.quadraticCurveTo(e.x, e.y + body * 1.15, e.x + body, e.y + body * 0.65);
        ctx.quadraticCurveTo(e.x + body, e.y - body * 0.5, e.x, e.y - body * 0.7);
        ctx.closePath();
      }
      ctx.fill(); ctx.stroke();
      if (e.type === 'ram') {
        oval(ctx, e.x - body * 0.65, e.y + body * 0.65, body * 0.28, body * 0.25, A.woodDark);
        oval(ctx, e.x + body * 0.65, e.y + body * 0.65, body * 0.28, body * 0.25, A.woodDark);
        drawEnemyTool(e.x, e.y + body * 0.12, body, A.wood, A.towerTop);
        hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
        continue;
      }
      if (e.type === 'hydra') {
        drawHydraHeads(e.x, e.y, body);
        hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
        continue;
      }
      ctx.fillStyle = e.hit > 0 ? A.flash : THEME.painted.enemyCowl;
      ctx.beginPath(); ctx.arc(e.x, e.y - body * 0.67, body * 0.64, 0, TAU);
      ctx.fill(); ctx.stroke();
      const ex = e.x + e.ux * 5; const ey = e.y - body * 0.67 + e.uy * 5;
      ctx.fillStyle = A.eye;
      ctx.beginPath();
      ctx.arc(ex - e.uy * 4, ey + e.ux * 4, 2.5, 0, TAU);
      ctx.arc(ex + e.uy * 4, ey - e.ux * 4, 2.5, 0, TAU);
      ctx.fill();
      if (e.type === 'wolf') {
        ctx.fillStyle = P.enemy;
        for (let side = -1; side <= 1; side += 2) {
          ctx.beginPath();
          ctx.moveTo(e.x + side * body * 0.2, e.y - body * 0.85);
          ctx.lineTo(e.x + side * body * 0.72, e.y - body * 1.55);
          ctx.lineTo(e.x + side * body * 0.82, e.y - body * 0.62);
          ctx.closePath(); ctx.fill();
        }
      }
      if (e.type === 'raider') drawEnemyTool(e.x + body * 0.76, e.y, body * 0.7, A.arrowShaft, A.wood);
      else if (e.type === 'ogre') drawEnemyTool(e.x + body * 0.72, e.y, body, A.woodDark, P.stone);
      else if (def.support) drawEnemyTool(e.x + body * 0.82, e.y - body * 0.27, body, A.wood, A.eye);
      else if (e.type === 'king') drawEnemyCrown(e.x, e.y - body * 1.1, body);
      else if (e.type === 'darkness') softHalo(e.x, e.y - body * 0.45, body * 0.8);
      if (def.arrowDamageFactor !== undefined) drawShield(e, body);
      hpBar(e.x, e.y - body * 1.75, body, e.hp / e.maxHp);
      if (e.loot) drawSack(e.x - body * 0.8, e.y - body * 0.1, body * 0.45);
    }
    ctx.globalAlpha = 1;
    if (cold) for (const e of bearers) drawTorch(e, blend, now);
  }

  function fadeOf(e) {
    if (e.flee != null) return Math.max(0, e.flee / CONFIG.nights.vanguardFlee);
    // Out of the fog: the first steps on the road fade in.
    return e.d < THEME.fog.emerge ? Math.max(0.05, e.d / THEME.fog.emerge) : 1;
  }

  function torchScale(e) {
    return (THEME.enemySpriteSize[e.type] ?? THEME.enemyTorch.base) / THEME.enemyTorch.base;
  }

  function torchFlicker(e, now) {
    return calm ? 1 : 1 + THEME.enemyTorch.flicker * Math.sin(now * 9 + e.id * 1.7) * Math.sin(now * 5.3 + e.id);
  }

  /** NK-131: a torch held up in the trailing hand – dark stick, violet flame with a pale core. */
  function drawTorch(e, blend, now) {
    const T = THEME.enemyTorch;
    const k = torchScale(e);
    const size = T.base * k;
    const side = e.ux > 0 ? -1 : 1; // the pictures look left; the torch stays in the hand away from the way
    const hx = e.x + side * size * T.hand;
    const hy = e.y - 6 + size * T.grip;
    const tx = hx + side * 3 * k;
    const ty = hy - T.pole * k;
    const f = torchFlicker(e, now);
    const r = T.flame * k * f;
    ctx.globalAlpha = blend * fadeOf(e);
    ctx.strokeStyle = T.stick;
    ctx.lineWidth = 2.5 * k;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    drawPool(ctx, tx, ty - r, r * 3.2, r * 3.2, 0.9 * blend * fadeOf(e), lightPool(T.color));
    flame(tx, ty, r, T.color);
    flame(tx, ty, r * 0.5, T.core);
    ctx.globalAlpha = 1;
  }

  function flame(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2);
    ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.6, x, y);
    ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.6, x, y - r * 2.2);
    ctx.fill();
  }

  /** QA 10.12.: a plunderer runs off with a sack of gold. */
  function drawSack(x, y, r) {
    ctx.fillStyle = A.gold;
    ctx.strokeStyle = A.woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.35, y - r * 0.8);
    ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.2, x - r * 0.6, y + r * 0.8);
    ctx.lineTo(x + r * 0.6, y + r * 0.8);
    ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.2, x + r * 0.35, y - r * 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.45, y - r * 0.55); ctx.lineTo(x + r * 0.45, y - r * 0.55); ctx.stroke();
  }

  function drawHydraHeads(x, y, body) {
    ctx.lineCap = 'round';
    ctx.lineWidth = body * 0.4;
    ctx.strokeStyle = P.enemy;
    for (let side = -1; side <= 1; side++) {
      const headX = x + body * 0.6 * side;
      const headY = y - body * (1.17 - Math.abs(side) * 0.28);
      ctx.beginPath();
      ctx.moveTo(x, y + body * 0.3);
      ctx.quadraticCurveTo(headX, y - body * 0.15, headX, headY);
      ctx.stroke();
      oval(ctx, headX, headY, body * 0.23, body * 0.3, THEME.painted.enemyCowl);
      oval(ctx, headX, headY - body * 0.08, body * 0.07, body * 0.12, A.eye);
    }
  }

  function softHalo(x, y, radius) {
    oval(ctx, x, y, radius, radius, softLight(ctx, x, y, radius, alpha(A.eye, 0.42)));
  }

  function drawEnemyTool(x, y, body, shaft, head) {
    ctx.strokeStyle = shaft;
    ctx.lineWidth = Math.max(2.5, body * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - body * 0.3, y + body * 0.66);
    ctx.lineTo(x + body * 0.35, y - body * 0.72);
    ctx.stroke();
    oval(ctx, x + body * 0.35, y - body * 0.72, body * 0.24, body * 0.29, head);
  }

  function drawEnemyCrown(x, y, body) {
    ctx.fillStyle = A.gold;
    ctx.beginPath();
    ctx.moveTo(x - body * 0.5, y - body * 0.4);
    ctx.lineTo(x - body * 0.2, y - body * 0.17);
    ctx.lineTo(x, y - body * 0.45);
    ctx.lineTo(x + body * 0.2, y - body * 0.17);
    ctx.lineTo(x + body * 0.5, y - body * 0.4);
    ctx.lineTo(x + body * 0.33, y + body * 0.08);
    ctx.lineTo(x - body * 0.33, y + body * 0.08);
    ctx.closePath();
    ctx.fill();
  }

  function drawShield(enemy, body) {
    const x = enemy.x + enemy.ux * body * 0.46;
    const y = enemy.y + enemy.uy * body * 0.38 + body * 0.12;
    ctx.fillStyle = A.towerTop;
    ctx.strokeStyle = A.arrowShaft;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - body * 0.56, y - body * 0.5);
    ctx.lineTo(x + body * 0.56, y - body * 0.5);
    ctx.quadraticCurveTo(x + body * 0.5, y + body * 0.52, x, y + body * 0.82);
    ctx.quadraticCurveTo(x - body * 0.5, y + body * 0.52, x - body * 0.56, y - body * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    oval(ctx, x, y, body * 0.15, body * 0.15, A.gold);
  }
  /** Arrows fly between sim steps too: `alpha` (0..1) of the last step is shown. */
  function drawProjectiles(state, blend, alpha = 1, dt = 0) {
    const back = (1 - alpha) * dt;
    ctx.strokeStyle = blend > 0.5 ? A.arrowShaft : THEME.ui.text;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of state.projectiles) {
      const dx = p.tx - p.x; const dy = p.ty - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const x = p.x - (dx / d) * p.speed * back; const y = p.y - (dy / d) * p.speed * back;
      ctx.moveTo(x, y);
      ctx.lineTo(x - (dx / d) * 12, y - (dy / d) * 12);
    }
    ctx.stroke();
  }

  function drawStrikes(state, z) {
    for (const s of state.strikes) {
      const k = 1 - s.t / s.max;
      ctx.strokeStyle = alpha(A.fire, 0.85);
      ctx.lineWidth = 3 / z;
      ctx.setLineDash([10 / z, 8 / z]);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      // A few glowing embers fall softly into the circle.
      ctx.fillStyle = A.fire;
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + s.x * 0.01;
        const r = s.radius * (0.2 + ((i * 37) % 70) / 100);
        const tx = s.x + Math.cos(a) * r; const ty = s.y + Math.sin(a) * r;
        const h = (1 - k) * 160;
        ctx.globalAlpha = 0.4 + 0.6 * k;
        ctx.beginPath(); ctx.arc(tx - h * 0.3, ty - h, 4.5, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawFx(state) {
    for (const f of state.fx) {
      const k = f.t / f.max;
      if (f.kind === 'blast' || f.kind === 'magic' || f.kind === 'frost') {
        const color = f.kind === 'frost' ? A.towerTop : f.kind === 'magic' ? A.grove : A.light;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, alpha(color, 0.75 * k));
        g.addColorStop(1, alpha(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.1 - 0.1 * k), 0, TAU); ctx.fill();
      } else if (f.kind === 'death') {
        ctx.fillStyle = alpha(THEME.day.enemy, 0.45 * k);
        ctx.beginPath(); ctx.arc(f.x, f.y, 8 + (1 - k) * 12, 0, TAU); ctx.fill();
      } else if (f.kind === 'collapse') {
        ctx.fillStyle = alpha(THEME.day.fog, 0.6 * k);
        ctx.beginPath(); ctx.arc(f.x, f.y, 20 + (1 - k) * 30, 0, TAU); ctx.fill();
      } else if (f.kind === 'loot') {
        // "−5" in gold rises from the plundered building; "+5" flies from a fallen raider back to it.
        const x = f.back ? f.tx + (f.x - f.tx) * k : f.x;
        const y = f.back ? f.ty + (f.y - f.ty) * k - CONFIG.map.slotRadius * 1.6 * (1 - k) : f.y - CONFIG.map.slotRadius * 1.6 - (1 - k) * 34;
        const text = (f.back ? '+' : '−') + f.gold;
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.font = `800 20px ${THEME.font}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = A.woodDark;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = A.gold;
        ctx.fillText(text, x, y);
        ctx.globalAlpha = 1;
      }
    }
  }

  return { drawEnemies, drawProjectiles, drawStrikes, drawFx };
}
