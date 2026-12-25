// The painter: valley, buildings and small icons as quiet gouache, drawn once into canvases.
import { CONFIG } from './config.js';
import { ROADS } from './sim/step.js';

export const INK = '#1D1B26', PAPER = '#F6F1E4', TEXTINK = '#2A2B2E';
const SAGE = [169, 183, 155], HAY = [216, 203, 160], MIST = [233, 228, 212], SHADE = [110, 127, 120];

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

/** Soft, slow noise for colour fields (three sines are enough for a calm valley). */
const field = (x, y) => (Math.sin(x * 0.0052 + y * 0.0031 + 1.3) + Math.sin(y * 0.0085 - x * 0.0024 + 0.4) + Math.sin((x + y) * 0.0041 + 4)) / 3;
const flow = (x, y) => Math.sin(x * 0.003 + 0.8) * 0.5 + Math.cos(y * 0.005) * 0.4 - 0.15;

function valleyColor(x, y) {
  const v = field(x, y);
  let c = v > 0.18 ? mix(SAGE, HAY, Math.min(1, (v - 0.18) * 5)) : v < -0.25 ? mix(SAGE, SHADE, Math.min(0.42, (-0.25 - v) * 1.6)) : SAGE;
  return mix(c, MIST, Math.max(0, 0.42 - (x * 0.25 + y) / 900)); // morning haze from the upper left
}

function stroke(g, x, y, a, len, w, c) {
  g.strokeStyle = c; g.lineWidth = w; g.beginPath();
  const cx = Math.cos(a) * len / 2, cy = Math.sin(a) * len / 2, b = (rnd() - 0.5) * len * 0.25;
  g.moveTo(x - cx, y - cy); g.quadraticCurveTo(x - Math.sin(a) * b, y + Math.cos(a) * b, x + cx, y + cy); g.stroke();
}

const roadGap = (x, y) => {
  let m = Infinity;
  for (const r of Object.values(ROADS)) for (let i = 0; i < r.xs.length; i += 2) m = Math.min(m, Math.hypot(x - r.xs[i], y - r.ys[i]));
  return m;
};
const siteGap = (x, y) => {
  let m = Math.hypot(x - CONFIG.gate.x, y - CONFIG.gate.y) - 40;
  for (const p of [...CONFIG.sites, ...CONFIG.depots]) m = Math.min(m, Math.hypot(x - p.x, y - p.y));
  return m;
};

function tree(g, x, y, r) {
  g.fillStyle = 'rgba(60,78,76,.22)'; g.beginPath(); g.ellipse(x + r * 0.6, y + r * 0.55, r * 1.15, r * 0.5, 0.2, 0, 7); g.fill();
  const base = mix([98, 118, 102], [132, 146, 112], rnd());
  for (const [dx, dy, k, m] of [[0.1, 0, 1, -0.16], [-0.12, -0.28, 0.82, 0.06], [-0.3, -0.52, 0.48, 0.3]]) {
    g.fillStyle = css(m > 0 ? mix(base, HAY, m) : mix(base, [58, 76, 74], -m)); g.beginPath();
    for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 2, q = r * k * (0.88 + rnd() * 0.22); g[i ? 'lineTo' : 'moveTo'](x + dx * r + Math.cos(a) * q, y + dy * r + Math.sin(a) * q * 0.92); }
    g.fill();
  }
}

/** A road as a worn, painted track. */
function road(g, r) {
  const line = (dx, dy, w, c) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    for (let i = 0; i < r.xs.length; i++) g[i ? 'lineTo' : 'moveTo'](r.xs[i] + dx, r.ys[i] + dy);
    g.stroke();
  };
  line(2, 4, 40, 'rgba(90,104,96,.20)');
  line(0, 0, 36, css(mix(HAY, MIST, 0.35)));
  for (let i = 1; i < r.xs.length; i++) for (let k = 0; k < 5; k++) { // ragged brush along both edges
    const a = Math.atan2(r.ys[i] - r.ys[i - 1], r.xs[i] - r.xs[i - 1]), side = (rnd() < 0.5 ? -1 : 1) * (12 + rnd() * 9);
    stroke(g, r.xs[i] - Math.sin(a) * side + (rnd() - 0.5) * 14, r.ys[i] + Math.cos(a) * side + (rnd() - 0.5) * 14, a + (rnd() - 0.5) * 0.3, 16 + rnd() * 20, 3 + rnd() * 4,
      css(rnd() < 0.5 ? mix(HAY, MIST, rnd() * 0.7) : mix(HAY, [170, 156, 120], rnd() * 0.6), 0.5));
  }
  line(0, -6, 2.5, 'rgba(160,146,112,.35)'); line(0, 7, 2.5, 'rgba(160,146,112,.35)');
}

/** The whole valley. `view` = { w, h, k, ox, oy, dpr }; `img` = painted picture, if there is one. */
export function paintValley(c, view, img) {
  c.width = view.w * view.dpr; c.height = view.h * view.dpr;
  const g = c.getContext('2d');
  seed = 7;
  const x0 = -view.ox / view.k, y0 = -view.oy / view.k, x1 = x0 + view.w / view.k, y1 = y0 + view.h / view.k;
  const world = () => g.setTransform(view.k * view.dpr, 0, 0, view.k * view.dpr, view.ox * view.dpr, view.oy * view.dpr);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (img) {
    const s = Math.max(c.width / img.width, c.height / img.height);
    g.drawImage(img, (c.width - img.width * s) / 2, (c.height - img.height * s) / 2, img.width * s, img.height * s);
    world();
    for (const r of Object.values(ROADS)) road(g, r);
    return;
  }
  world();
  g.fillStyle = css(SAGE); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Colour fields: broad, nearly opaque strokes first, then smaller and lighter ones.
  for (const [step, len, w, a] of [[34, 95, 46, 0.9], [26, 60, 20, 0.42], [22, 44, 7, 0.3]]) {
    for (let y = y0 - 20; y < y1 + 30; y += step) for (let x = x0 - 20; x < x1 + 30; x += step) {
      const px = x + (rnd() - 0.5) * step * 1.4, py = y + (rnd() - 0.5) * step * 1.4;
      const c0 = valleyColor(px, py), j = (rnd() - 0.5) * (w > 30 ? 0.05 : 0.2);
      stroke(g, px, py, flow(px, py) + (rnd() - 0.5) * 0.35, len * (0.6 + rnd() * 0.7), w * (0.6 + rnd() * 0.6), css(j > 0 ? mix(c0, MIST, j) : mix(c0, SHADE, -j), a));
    }
  }
  // Fields: parcels with furrows, tilted with the land.
  for (const [fx, fy, fw, fh, a, tone] of [[90, 215, 120, 74, -0.2, 0.5], [120, 600, 150, 84, 0.16, 0.3], [905, 640, 170, 80, -0.12, 0.6], [1100, 215, 110, 72, 0.2, 0.35], [430, 335, 104, 66, 0.12, 0.45], [745, 335, 96, 60, -0.14, 0.4], [640, 40, 150, 62, 0.08, 0.5], [95, 40, 170, 70, -0.1, 0.4], [1090, 30, 130, 60, 0.12, 0.5]]) {
    g.save(); g.translate(fx, fy); g.rotate(a);
    g.fillStyle = css(mix(HAY, [196, 180, 128], tone), 0.75); g.beginPath();
    g.moveTo(-fw / 2 + 8, -fh / 2); g.lineTo(fw / 2, -fh / 2 + 5); g.lineTo(fw / 2 - 7, fh / 2); g.lineTo(-fw / 2, fh / 2 - 4); g.fill();
    for (let y = -fh / 2 + 7; y < fh / 2 - 3; y += 7) stroke(g, 0, y, 0.02, fw - 16 - rnd() * 14, 2.4, css(mix(HAY, tone > 0.42 ? [150, 146, 108] : MIST, 0.6), 0.5));
    g.restore();
  }
  for (const r of Object.values(ROADS)) road(g, r);
  // Woods: clumps that leave roads, building sites and depots free; painted from back to front.
  const trees = [];
  for (let i = 0; i < 46; i++) {
    const cx = x0 + rnd() * (x1 - x0), cy = y0 + rnd() * (y1 - y0), n = 3 + rnd() * 8;
    if (field(cx, cy) > 0.3) continue;
    for (let k = 0; k < n; k++) {
      const x = cx + (rnd() - 0.5) * 95, y = cy + (rnd() - 0.5) * 60;
      if (roadGap(x, y) > 36 && siteGap(x, y) > 58) trees.push([x, y, 8 + rnd() * 9]);
    }
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const t of trees) tree(g, ...t);
  // Light: warm from the upper left, a quiet shade at the lower right.
  g.setTransform(1, 0, 0, 1, 0, 0);
  const l = g.createLinearGradient(0, 0, c.width, c.height);
  l.addColorStop(0, 'rgba(255,240,205,.30)'); l.addColorStop(0.5, 'rgba(255,240,205,0)'); l.addColorStop(1, 'rgba(70,88,98,.20)');
  g.fillStyle = l; g.fillRect(0, 0, c.width, c.height);
}

const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.fill(); };

/** Buildings: origin = middle of the foot, light from the left. */
const BUILD = {
  bolt(g) { // timber watch-tower
    poly(g, '#C9BCA0', [[-13, 0], [-11, -20], [2, -20], [2, 3]]); poly(g, '#8E8576', [[2, 3], [2, -20], [12, -20], [13, 0]]);
    poly(g, '#A97F52', [[-15, -19], [-15, -34], [2, -33], [2, -17]]); poly(g, '#75563A', [[2, -17], [2, -33], [16, -34], [16, -19]]);
    for (const x of [-11, -6, -1]) poly(g, 'rgba(90,64,40,.35)', [[x, -18], [x, -33], [x + 1.2, -33], [x + 1.2, -18]]);
    poly(g, '#F4D88A', [[-9, -23], [-9, -30], [-4, -30], [-4, -23]]); poly(g, '#D9B25C', [[7, -23], [7, -29], [11, -29], [11, -23]]);
    poly(g, '#D8A53A', [[-19, -33], [-1, -53], [3, -31]]); poly(g, '#9C6D1E', [[3, -31], [-1, -53], [19, -33]]);
    poly(g, 'rgba(255,236,180,.5)', [[-15, -34], [-2, -50], [-7, -34]]);
  },
  shell(g) { // squat stone fort with a mortar
    poly(g, '#CFC4AF', [[-20, 0], [-18, -22], [3, -21], [3, 4]]); poly(g, '#8D8479', [[3, 4], [3, -21], [19, -22], [20, 0]]);
    for (const x of [-18, -9, 0, 8, 14]) poly(g, x < 3 ? '#DDD3BF' : '#9C9387', [[x, -21], [x, -28], [x + 5, -28], [x + 5, -21]]);
    poly(g, '#F4D88A', [[-12, -7], [-12, -15], [-6, -15], [-6, -7]]);
    poly(g, '#3E3C46', [[-7, -23], [0, -45], [13, -41], [8, -22]]); poly(g, '#5C5964', [[-7, -23], [0, -45], [4, -44], [-1, -23]]);
    g.fillStyle = '#23212B'; g.beginPath(); g.ellipse(6.5, -43, 7, 3, 0.3, 0, 7); g.fill();
    poly(g, '#C9573E', [[-20, -3], [-20, -7], [3, -4], [3, 0]]); poly(g, '#8F3C2A', [[3, 0], [3, -4], [20, -7], [20, -3]]);
  },
  depot(g, color, dark) { // long barn, the ware colour is its roof
    poly(g, '#D9CDB4', [[-27, 2], [-27, -17], [4, -15], [4, 8]]); poly(g, '#9A9080', [[4, 8], [4, -15], [27, -20], [27, -2]]);
    poly(g, '#6B5540', [[-17, 4], [-17, -11], [-5, -10], [-5, 6]]);
    poly(g, color, [[-31, -15], [-17, -37], [13, -36], [5, -12]]); poly(g, dark, [[5, -12], [13, -36], [31, -19]]);
    poly(g, 'rgba(255,245,215,.35)', [[-28, -16], [-16, -35], [-8, -35], [-17, -15]]);
    poly(g, '#8A7F70', [[-3, -34], [-3, -48], [4, -48], [4, -33]]); poly(g, '#B9AE9C', [[-3, -34], [-3, -48], [0, -48], [0, -34]]);
  },
  gate(g) { // small walled town
    const house = (x, y, w, h, roof, side) => {
      poly(g, '#E4D9C2', [[x, y], [x, y - h], [x + w * 0.6, y - h], [x + w * 0.6, y + 2]]); poly(g, '#A79C8A', [[x + w * 0.6, y + 2], [x + w * 0.6, y - h], [x + w, y - h], [x + w, y]]);
      poly(g, roof, [[x - 3, y - h], [x + w * 0.35, y - h - w * 0.75], [x + w * 0.62, y - h + 1]]); poly(g, side, [[x + w * 0.62, y - h + 1], [x + w * 0.35, y - h - w * 0.75], [x + w + 3, y - h]]);
    };
    house(-14, -20, 24, 20, '#8FA3A0', '#5F7474'); house(-33, -10, 20, 14, '#B4826A', '#80584A'); house(12, -12, 20, 15, '#B4826A', '#80584A');
    poly(g, '#D8CDB8', [[-38, 10], [-38, -10], [0, -6], [0, 16]]); poly(g, '#A1978A', [[0, 16], [0, -6], [38, -10], [38, 10]]);
    for (let i = 0; i < 5; i++) { poly(g, '#D8CDB8', [[-38 + i * 8, -9 + i], [-38 + i * 8, -15 + i], [-33 + i * 8, -14 + i], [-33 + i * 8, -8 + i]]); poly(g, '#A1978A', [[2 + i * 8, -6 - i], [2 + i * 8, -12 - i], [7 + i * 8, -13 - i], [7 + i * 8, -7 - i]]); }
    house(-11, 18, 22, 36, '#6E8C90', '#47636A');
    g.fillStyle = '#4A3A2E'; g.beginPath(); g.moveTo(-8, 19); g.lineTo(-8, 5); g.arc(-3, 5, 5, Math.PI, 0); g.lineTo(2, 20); g.fill();
    poly(g, '#F4D88A', [[-7, -7], [-7, -13], [-3, -13], [-3, -7]]);
  },
};

function grey(c) {
  const out = canvas(c.width, c.height), g = out.getContext('2d', { willReadFrequently: true });
  g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) * 0.62 + 34;
    p[i] = l * 0.98; p[i + 1] = l * 1.02; p[i + 2] = l * 1.03;
  }
  g.putImageData(d, 0, 0);
  return out;
}

/** All building sprites at the current scale. `sheets` = cut picture sheets or null. A sprite is { c, w, h } in world px, foot at 78 % height. */
export function paintSprites(scale, sheets) {
  
  const make = (fn, size, pic, high) => {
    const c = canvas(size * scale, size * scale), g = c.getContext('2d');
    g.scale(scale, scale); g.translate(size / 2, size * 0.78);
    if (pic) { const w = high * pic.width / pic.height; g.imageSmoothingQuality = 'high'; g.drawImage(pic, -w / 2, 6 - high, w, high); } else fn(g);
    return { c, size, sleep: grey(c) };
  };
  const { bolt, shell } = CONFIG.wares, t = sheets?.towers, d = sheets?.depots;
  return {
    bolt: make(BUILD.bolt, 84, t?.[0], 62), shell: make(BUILD.shell, 84, t?.[1], 48),
    depotbolt: make((g) => BUILD.depot(g, bolt.color, bolt.dark), 96, d?.[0], 46), depotshell: make((g) => BUILD.depot(g, shell.color, shell.dark), 96, d?.[1], 46),
    gate: make(BUILD.gate, 120, d?.[3], 66),
  };
}

/** Outline of a ware shape around 0,0: circle or rounded square of "radius" r. */
export function warePath(g, ware, x, y, r) {
  g.beginPath();
  if (CONFIG.wares[ware].shape === 'circle') g.arc(x, y, r, 0, Math.PI * 2);
  else g.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.24);
}

/** Small train seen from above, drawn along +x. `fill` = 0..1 cargo. */
export function trainCar(g, x, y, a, ware, loco, fill, k = 1) {
  const w = CONFIG.wares[ware], l = (loco ? 14 : 11) * k, h = 7.5 * k;
  g.fillStyle = 'rgba(42,43,46,.28)'; g.save(); g.translate(x + 2 * k, y + 3.5 * k); g.rotate(a); g.beginPath(); g.roundRect(-l, -h, l * 2, h * 2, 4 * k); g.fill(); g.restore();
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = PAPER; g.beginPath(); g.roundRect(-l, -h, l * 2, h * 2, (loco ? 5 : 3.5) * k); g.fill();
  g.fillStyle = loco ? w.dark : 'rgba(42,43,46,.22)'; g.beginPath(); g.roundRect(-l + 2 * k, -h + 2 * k, l * 2 - 4 * k, h * 2 - 4 * k, (loco ? 3.5 : 2) * k); g.fill();
  if (loco) { g.fillStyle = PAPER; g.beginPath(); g.arc(7 * k, 0, 2.6 * k, 0, 7); g.fill(); g.fillRect(-9 * k, -3.2 * k, 6 * k, 6.4 * k); }
  else for (let i = 0; i < 3; i++) if (fill * 3 > i + 0.15) { g.fillStyle = w.color; warePath(g, ware, (-6 + i * 6) * k, 0, 3.1 * k); g.fill(); }
  g.restore();
}
