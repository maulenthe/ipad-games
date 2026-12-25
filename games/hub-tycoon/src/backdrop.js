// The poster behind the network: sea, sun, land and mountains as flat colour areas. Drawn once per size and level.
import { LAND, WATER } from './mapdata.js';
import { project } from './sim/geo.js';
import { THEME } from './theme.js';

const HILLS = [ // lon, lat, width km, height km
  [7.4, 45.6, 170, 120], [9.4, 45.9, 200, 160], [11.9, 46.2, 190, 135], [13.9, 46.4, 150, 95], // Alps
  [0.2, 42.1, 170, 95], [1.7, 42.0, 120, 65], // Pyrenees
  [20.2, 48.6, 170, 90], [22.0, 48.2, 150, 70], // Carpathians
  [7.6, 60.2, 230, 150], [9.6, 61.2, 200, 120], [14.5, 62.6, 220, 120], // Scandinavia
  [32.6, 38.2, 260, 130], [35.0, 38.8, 240, 110], [-3.6, 36.9, 130, 70], [-4.0, 32.6, 320, 170], [-1.2, 33.2, 260, 120],
  [-4.4, 56.4, 120, 80],
];

// Big rivers, schematic: they give the wide land its places.
const RIVERS = [
  [[9.5, 47.5], [7.6, 47.6], [7.9, 49.0], [8.3, 50.0], [6.9, 51.0], [6.0, 51.9], [4.2, 52.0]], // Rhine
  [[8.6, 48.1], [10.2, 48.5], [12.2, 49.0], [14.4, 48.4], [17.2, 48.1], [19.0, 47.7], [19.0, 45.6], [21.6, 44.7], [25.0, 43.8], [28.0, 45.2], [29.5, 45.2]], // Danube
  [[15.6, 50.6], [14.4, 50.6], [13.0, 51.6], [11.7, 52.5], [10.0, 53.5], [8.8, 53.9]], // Elbe
  [[4.8, 47.6], [3.6, 48.5], [2.3, 48.7], [1.1, 49.4], [0.2, 49.5]], // Seine
  [[4.2, 45.0], [3.0, 47.0], [1.9, 47.9], [0.0, 47.3], [-2.0, 47.3]], // Loire
  [[19.0, 49.8], [21.2, 51.4], [21.0, 52.2], [18.9, 53.0], [18.8, 54.3]], // Vistula
  [[7.6, 45.0], [10.0, 45.1], [12.4, 44.9]], // Po
  [[-3.0, 42.9], [-0.9, 41.7], [0.7, 40.8]], // Ebro
  [[-2.4, 40.5], [-4.8, 39.9], [-7.4, 39.5], [-9.0, 38.8]], // Tagus
];
// Wide fields in a second land tone: lon, lat, radius in degrees of longitude, height share.
const FIELDS = [[10.6, 51.6, 3.6, 0.5], [18.6, 52.0, 4.2, 0.42], [1.0, 47.0, 3.2, 0.6], [5.2, 49.6, 2.2, 0.55], [20.5, 46.6, 3.4, 0.5], [-4.6, 39.4, 3.2, 0.6],
  [30.5, 39.6, 4.0, 0.4], [28.0, 49.5, 5, 0.6], [15.0, 58.2, 1.9, 0.9], [-1.5, 52.6, 1.3, 1.1], [5.0, 34.0, 6, 0.35], [14.6, 50.0, 1.7, 0.6]];

function trace(ctx, polygon, k, ox, oy) {
  ctx.beginPath();
  for (const [lon, lat] of polygon) {
    const p = project(lon, lat);
    ctx.lineTo(p.x * k + ox, p.y * k + oy);
  }
  ctx.closePath();
}

export function drawBackdrop(ctx, look, { w, h, k, ox, oy }, swell = true) {
  const L = THEME.looks[look];
  ctx.fillStyle = L.sea;
  ctx.fillRect(0, 0, w, h);

  // A low sun with two calm halos.
  const [sx, sy, sr] = L.sunAt;
  for (const [r, alpha] of [[2.1, 0.22], [1.5, 0.35], [1, 1]]) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = L.sun;
    ctx.beginPath(); ctx.arc(sx * w, sy * h, sr * w * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Long swells, flat like cut paper.
  ctx.strokeStyle = L.seaBand;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, h * 0.012);
  for (let row = 0; swell && row < 9; row++) {
    const y = h * (0.06 + row * 0.115);
    const shift = (row * 0.37) % 1;
    for (let i = -1; i < 3; i++) {
      const x = (i * 0.52 + shift * 0.5) * w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * (0.16 + 0.05 * (row % 3)), y); ctx.stroke();
    }
  }

  // Land: one flat area with a darker edge below, corners rounded by a wide stroke.
  ctx.lineJoin = 'round';
  const round = Math.max(4, 34 * k);
  const drop = Math.max(3, h * 0.012);
  for (const [color, dy] of [[L.edge, drop], [L.land, 0]]) {
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = round;
    for (const polygon of LAND) { trace(ctx, polygon, k, ox, oy + dy); ctx.fill(); ctx.stroke(); }
  }
  ctx.fillStyle = L.sea;
  for (const polygon of WATER) { trace(ctx, polygon, k, ox, oy); ctx.fill(); }

  ctx.fillStyle = L.field;
  for (const [lon, lat, r, flat] of FIELDS) {
    const p = project(lon, lat);
    ctx.beginPath(); ctx.ellipse(p.x * k + ox, p.y * k + oy, r * 71 * k, r * 71 * k * flat, -0.12, 0, Math.PI * 2); ctx.fill();
  }
  // Quiet: a river must never look like a route.
  ctx.strokeStyle = L.sea;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = Math.max(2.5, 9 * k);
  for (const river of RIVERS) {
    ctx.beginPath();
    river.forEach(([lon, lat], i) => {
      const p = project(lon, lat); const x = p.x * k + ox; const y = p.y * k + oy;
      if (!i) { ctx.moveTo(x, y); return; }
      const n = river[i + 1] && project(...river[i + 1]);
      if (n) ctx.quadraticCurveTo(x, y, (x + n.x * k + ox) / 2, (y + n.y * k + oy) / 2); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  for (const [lon, lat, width, height] of HILLS) {
    const p = project(lon, lat);
    const x = p.x * k + ox; const y = p.y * k + oy; const a = width * k * 0.62; const b = height * k * 1.15;
    ctx.fillStyle = L.hill;
    ctx.beginPath(); ctx.moveTo(x - a, y); ctx.lineTo(x, y - b); ctx.lineTo(x + a, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = L.snow;
    ctx.beginPath(); ctx.moveTo(x, y - b); ctx.lineTo(x + a * 0.32, y - b * 0.68); ctx.lineTo(x + a * 0.08, y - b * 0.76);
    ctx.lineTo(x - a * 0.1, y - b * 0.62); ctx.lineTo(x - a * 0.32, y - b * 0.68); ctx.closePath(); ctx.fill();
  }
}
