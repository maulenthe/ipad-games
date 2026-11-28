// Drawing only – never mutates game state.
import { CONFIG } from './config.js';
import { applyCamera } from './engine/camera.js';

const COLORS = {
  bg: '#0e1116',
  ground: '#1a2030',
  grid: 'rgba(255,255,255,0.05)',
  marker: '#f2b84b',
  text: 'rgba(232,235,240,0.55)',
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;

  function resize(w, h) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function draw(state, cam /* , alpha */) {
    const T = CONFIG.world.tile;
    const W = state.world.cols * T;
    const H = state.world.rows * T;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    applyCamera(ctx, cam, dpr);
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1 / cam.zoom;
    ctx.beginPath();
    for (let c = 0; c <= state.world.cols; c++) { ctx.moveTo(c * T, 0); ctx.lineTo(c * T, H); }
    for (let r = 0; r <= state.world.rows; r++) { ctx.moveTo(0, r * T); ctx.lineTo(W, r * T); }
    ctx.stroke();

    ctx.fillStyle = COLORS.marker;
    for (const m of state.markers) {
      ctx.beginPath();
      ctx.roundRect(m.col * T + 8, m.row * T + 8, T - 16, T - 16, 8);
      ctx.fill();
    }

    ctx.fillStyle = COLORS.text;
    ctx.font = '600 28px -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fundament steht – das Spiel entsteht hier.', W / 2, H / 2 - 12);
    ctx.font = '18px -apple-system, system-ui, sans-serif';
    ctx.fillText('Tippen, ziehen und zoomen zum Testen der Steuerung.', W / 2, H / 2 + 22);
  }

  return { resize, draw };
}
