import { THEME } from './theme.js';
import { loadSprite, spriteReady } from './sprites.js';

export function menuArt() {
  const canvas = document.createElement('canvas');
  canvas.className = 'home-art';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 880;
  canvas.height = 360;
  const name = 'menu-diorama-v2';
  const image = loadSprite(name);
  drawMenuArt(canvas, image);
  if (!image.naturalWidth) {
    spriteReady(name).then(() => { if (canvas.isConnected) drawMenuArt(canvas, image); });
  }
  return canvas;
}

function drawMenuArt(canvas, illustration) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  const { color, routes } = THEME;
  ctx.fillStyle = color.paper;
  ctx.fillRect(0, 0, 440, 180);
  ctx.strokeStyle = color.inkFaint;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 20; y < 180; y += 20) { ctx.moveTo(0, y); ctx.lineTo(440, y); }
  for (let x = 20; x < 440; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, 180); }
  ctx.stroke();

  ctx.fillStyle = color.land;
  ctx.strokeStyle = color.coast;
  ctx.beginPath();
  ctx.moveTo(440, 27); ctx.lineTo(300, 28); ctx.lineTo(278, 53); ctx.lineTo(236, 64);
  ctx.lineTo(232, 85); ctx.lineTo(184, 89); ctx.lineTo(159, 109); ctx.lineTo(116, 119);
  ctx.lineTo(96, 148); ctx.lineTo(121, 180); ctx.lineTo(440, 180); ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = color.land;
  ctx.beginPath(); ctx.moveTo(106, 27); ctx.lineTo(88, 41); ctx.lineTo(92, 62);
  ctx.lineTo(70, 78); ctx.lineTo(116, 86); ctx.lineTo(123, 57); ctx.closePath(); ctx.fill(); ctx.stroke();

  const paris = [183, 117], berlin = [327, 64], london = [106, 64], rome = [306, 153];
  ctx.lineCap = 'round';
  function route(from, control, to, stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(...from); ctx.quadraticCurveTo(...control, ...to); ctx.stroke();
  }
  route(paris, [238, 50], berlin, routes[1]);
  route(london, [162, 63], paris, routes[0]);
  route(paris, [247, 117], rome, routes[5]);

  if (illustration.naturalWidth) {
    const width = 242;
    const height = width * illustration.naturalHeight / illustration.naturalWidth;
    ctx.drawImage(illustration, 440 - width, 180 - height, width, height);
  }

  ctx.textBaseline = 'middle';
  ctx.font = '600 14px ' + THEME.font;
  for (const [[x, y], label, dx, dy] of [
    [paris, 'Paris', -20, 24], [berlin, 'Berlin', 14, -1],
    [london, 'London', -23, -18], [rome, 'Rom', 14, 0],
  ]) {
    ctx.fillStyle = color.white;
    ctx.strokeStyle = color.ink;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = color.paper;
    ctx.lineWidth = 4;
    ctx.strokeText(label, x + dx, y + dy);
    ctx.fillStyle = color.ink;
    ctx.fillText(label, x + dx, y + dy);
  }
}
