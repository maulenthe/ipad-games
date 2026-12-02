import { THEME, alpha } from './theme.js';
import { loadSprite, drawSprite } from './sprites.js';

export function menuArt(outcome, { castleName = 'keep-castle', showRealm = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'home-art';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 880;
  canvas.height = 360;
  const castle = outcome === 'lost' ? null : loadSprite(castleName);
  const diorama = showRealm && castle ? loadSprite('menu-diorama') : null;
  const paint = () => paintMenu(canvas, outcome, castle, diorama);
  for (const image of [castle, diorama]) {
    if (image && !image.naturalWidth) image.addEventListener('load', paint, { once: true });
  }
  paint();
  return canvas;
}

function paintMenu(canvas, outcome, castle, diorama) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const { night, day, accent } = THEME;
  const dawn = outcome === 'won';
  const landscape = dawn ? day : night;
  const sky = ctx.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, dawn ? day.road : night.bg);
  sky.addColorStop(1, dawn ? accent.light : night.nightHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 440, 180);

  ctx.fillStyle = accent.light;
  ctx.beginPath(); ctx.arc(333, 42, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = alpha(day.slot, 0.65);
  for (let i = 0; i < (dawn ? 0 : 24); i++) {
    const x = 16 + (i * 89) % 405;
    const y = 9 + (i * 23) % 65;
    if (Math.hypot(x - 333, y - 42) > 25) ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = landscape.grassLight;
  ctx.beginPath();
  ctx.moveTo(0, 114);
  ctx.bezierCurveTo(90, 33, 142, 108, 218, 108);
  ctx.bezierCurveTo(285, 108, 347, 61, 440, 104);
  ctx.lineTo(440, 180); ctx.lineTo(0, 180); ctx.fill();
  ctx.fillStyle = landscape.grassEdge;
  ctx.beginPath();
  ctx.moveTo(0, 146);
  ctx.bezierCurveTo(63, 95, 170, 117, 222, 137);
  ctx.bezierCurveTo(303, 165, 365, 106, 440, 111);
  ctx.lineTo(440, 180); ctx.lineTo(0, 180); ctx.fill();

  ctx.strokeStyle = landscape.road;
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(219, 143); ctx.quadraticCurveTo(222, 162, 270, 183); ctx.stroke();

  for (const [x, y, h] of [[54, 148, 31], [83, 143, 23], [119, 151, 19], [357, 146, 27], [380, 143, 34], [405, 150, 23]]) {
    ctx.fillStyle = night.shadow;
    ctx.fillRect(x - 2, y - 9, 4, 10);
    ctx.fillStyle = dawn ? accent.forest : accent.nightTree;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.4, y - 7);
    ctx.lineTo(x - h * 0.4, y - 7); ctx.closePath(); ctx.fill();
  }

  if (diorama?.naturalWidth) {
    const height = 162;
    const width = height * diorama.naturalWidth / diorama.naturalHeight;
    ctx.drawImage(diorama, (440 - width) / 2, (180 - height) / 2, width, height);
    return;
  }
  if (castle && drawSprite(ctx, castle, 216, 86, 178)) return;
  ctx.fillStyle = night.stone;
  ctx.fillRect(173, 94, 88, 51);
  for (const [x, y, w] of [[174, 82, 25], [260, 82, 25], [217, 66, 34]]) {
    ctx.fillStyle = day.stone;
    ctx.fillRect(x - w / 2, y, w, 142 - y);
    ctx.fillStyle = day.roof;
    ctx.beginPath(); ctx.moveTo(x - w * 0.62, y + 3);
    ctx.lineTo(x, y - w); ctx.lineTo(x + w * 0.62, y + 3); ctx.fill();
    ctx.fillStyle = outcome === 'lost' ? night.shadow : accent.light;
    ctx.beginPath(); ctx.roundRect(x - 3, y + 12, 6, 12, 3); ctx.fill();
  }
  ctx.fillStyle = accent.woodDark;
  ctx.beginPath(); ctx.roundRect(207, 122, 20, 23, [10, 10, 0, 0]); ctx.fill();
}
