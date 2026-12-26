// The pictures of "So spielst du": small scenes put together from the game's own pictures and colours.
import { THEME, alpha } from './theme.js';
import { drawSprite, enemySpriteName, keepSpriteName, loadSprite, spriteReady, towerSpriteName } from './sprites.js';

const W = 480, H = 300;

function ground(c, night) {
  const P = night ? THEME.night : THEME.day;
  c.fillStyle = P.grass; c.fillRect(0, 0, W, H);
  c.fillStyle = P.grassLight;
  for (const [x, y, rx, ry] of [[90, 70, 120, 46], [400, 230, 150, 60], [250, 150, 180, 40]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
  return P;
}

function road(c, P, pts, width = 26) {
  c.strokeStyle = P.road; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}

/** The red side: a cone along the road, as on the map in the morning. */
function redSide(c, x, y, toX, toY) {
  const a = Math.atan2(toY - y, toX - x), n = a + Math.PI / 2, far = Math.hypot(toX - x, toY - y);
  const cone = c.createLinearGradient(x, y, toX, toY);
  cone.addColorStop(0, alpha(THEME.ui.danger, 0.55)); cone.addColorStop(1, alpha(THEME.ui.danger, 0));
  c.fillStyle = cone;
  c.beginPath(); c.moveTo(x + Math.cos(n) * 70, y + Math.sin(n) * 70); c.lineTo(x - Math.cos(n) * 70, y - Math.sin(n) * 70);
  c.lineTo(toX - Math.cos(n) * 16, toY - Math.sin(n) * 16); c.lineTo(toX + Math.cos(n) * 16, toY + Math.sin(n) * 16); c.fill();
  c.strokeStyle = THEME.ui.panel; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let d = 0.2; d < 0.8; d += 0.2) {
    const px = x + (toX - x) * d, py = y + (toY - y) * d;
    c.beginPath(); c.moveTo(px - Math.cos(a - 0.8) * 13, py - Math.sin(a - 0.8) * 13); c.lineTo(px, py); c.lineTo(px - Math.cos(a + 0.8) * 13, py - Math.sin(a + 0.8) * 13); c.stroke();
  }
  return far;
}

function sign(c, x, y, text, fill = THEME.ui.danger, ink = THEME.ui.panel) {
  c.font = `800 19px ${THEME.font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 26;
  c.fillStyle = fill; c.beginPath(); c.roundRect(x - w / 2, y - 17, w, 34, 17); c.fill();
  c.strokeStyle = ink; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = ink; c.fillText(text, x, y + 1);
}

// The hand of the introduction (the same drawing as in style.css), its finger tip at (22, 0).
const HAND = 'M17 5a5 5 0 0 1 10 0v19l12 3a6 6 0 0 1 5 6v9a15 15 0 0 1-15 15h-5a15 15 0 0 1-12-7L4 36a4.5 4.5 0 0 1 7.5-5l5.5 6z';

/** The finger: where the player touches. */
function finger(c, x, y) {
  c.save();
  c.translate(x - 22 * 0.9, y - 2);
  c.scale(0.9, 0.9);
  const hand = new Path2D(HAND);
  c.fillStyle = THEME.ui.panel; c.strokeStyle = THEME.ui.text; c.lineWidth = 3.5; c.lineJoin = 'round';
  c.fill(hand); c.stroke(hand);
  c.restore();
}

function wall(c, x1, y1, x2, y2) {
  c.strokeStyle = THEME.ui.text; c.lineWidth = 17; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = THEME.day.stone; c.lineWidth = 12;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

const img = (name) => loadSprite(name);
const SCENES = {
  goal: { sprites: [keepSpriteName(2), enemySpriteName('raider')], paint(c, side) {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, THEME.night.bg); sky.addColorStop(1, THEME.night.nightHorizon);
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = THEME.night.grassLight; c.beginPath(); c.ellipse(W / 2, H + 40, 340, 130, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = THEME.accent.light; c.beginPath(); c.arc(396, 62, 26, 0, Math.PI * 2); c.fill();
    drawSprite(c, img(keepSpriteName(2)), W / 2 - 20, 168, 210);
    for (const [x, y] of [[70, 238], [112, 256], [42, 262]]) drawSprite(c, img(enemySpriteName('raider')), x, y, 58);
  } },
  touch: { sprites: ['village-house', 'wall-segment'], paint(c, side) {
    const P = ground(c, false);
    road(c, P, [[500, 60], [330, 150], [200, 300]]);
    // A house on its marked spot, with the tick that builds it.
    c.setLineDash([8, 7]); c.strokeStyle = THEME.ui.accentText; c.lineWidth = 3; c.beginPath(); c.arc(120, 150, 46, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.75; drawSprite(c, img('village-house'), 120, 140, 96); c.globalAlpha = 1;
    sign(c, 120, 222, '✓', THEME.ui.accent, THEME.ui.accentText);
    finger(c, 152, 176);
    // A wall drawn across the road.
    wall(c, 272, 96, 352, 186);
    c.setLineDash([8, 7]); c.strokeStyle = THEME.ui.text; c.lineWidth = 3; c.beginPath(); c.moveTo(352, 186); c.lineTo(400, 240); c.stroke(); c.setLineDash([]);
    finger(c, 400, 240);
  } },
  gold: { sprites: ['village-house', ...[0, 2, 4].map(keepSpriteName)], paint(c, side) {
    ground(c, false);
    drawSprite(c, img('village-house'), 86, 92, 104);
    sign(c, 86, 164, '+ Gold', THEME.ui.accent, THEME.ui.accentText);
    [[0, 210, 84], [2, 310, 104], [4, 408, 128]].forEach(([stage, x, size]) => drawSprite(c, img(keepSpriteName(stage)), x, 232 - size / 2, size));
    c.strokeStyle = THEME.ui.text; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const x of [254, 356]) { c.beginPath(); c.moveTo(x - 10, 250); c.lineTo(x + 6, 250); c.moveTo(x, 243); c.lineTo(x + 7, 250); c.lineTo(x, 257); c.stroke(); }
  } },
  danger: { sprites: [towerSpriteName(0), enemySpriteName('raider'), enemySpriteName('wolf')], paint(c, side) {
    const P = ground(c, false);
    road(c, P, [[0, 210], [200, 190], [480, 120]]);
    redSide(c, 480, 120, 220, 186);
    drawSprite(c, img(towerSpriteName(0)), 150, 110, 120);
    for (const [name, x, y] of [['raider', 420, 150], ['wolf', 372, 178], ['raider', 452, 108]]) drawSprite(c, img(enemySpriteName(name)), x, y, 56);
    sign(c, 380, 60, side);
  } },
  tips: { sprites: [towerSpriteName(2), 'troop-soldier', enemySpriteName('raider')], paint(c, side) {
    const P = ground(c, false);
    road(c, P, [[0, 170], [480, 150]]);
    redSide(c, 480, 150, 300, 158);
    wall(c, 262, 76, 282, 244);
    drawSprite(c, img(towerSpriteName(2)), 196, 80, 112); drawSprite(c, img(towerSpriteName(2)), 204, 222, 112);
    for (const [x, y] of [[236, 150], [222, 172]]) drawSprite(c, img('troop-soldier'), x, y, 40);
    for (const [x, y] of [[352, 148], [398, 166]]) drawSprite(c, img(enemySpriteName('raider')), x, y, 54);
  } },
};

/** A canvas with the scene of a manual card. `side` = the word on the red sign (a compass side). */
export function manualArt(id, side) {
  const canvas = document.createElement('canvas');
  canvas.className = 'manual-art';
  canvas.width = W; canvas.height = H;
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d');
  const scene = SCENES[id];
  const paint = () => { c.clearRect(0, 0, W, H); scene.paint(c, side); };
  for (const name of scene.sprites) spriteReady(name).then(paint);
  paint();
  return canvas;
}
