// Sound: short tones made with Web Audio – nothing is loaded. Silent until the first touch (iOS only lets audio start
// inside a gesture); the mute switch is remembered per device. The mixer decides which tone may sound (voices at once,
// gap per kind, quieter when many come at once) and has no Web Audio in it, so the tests can run it.
import { CONFIG } from './config.js';

const S = CONFIG.sound, W = CONFIG.field.w, OPEN = 18000;

/** Seconds a tone sounds (its last note fades out). */
export function toneLength(T) {
  let end = 0;
  for (const n of T.notes) end = Math.max(end, n[0] + n[4] + n[5]);
  return end;
}

/** Voice budget. `admit(kind, t)` returns the gain the tone may start with at time `t` (s), or 0 = stays silent. */
export function createMixer(cfg = S) {
  const n = cfg.voices, ends = new Float64Array(n), kinds = new Array(n).fill('');
  const last = {}, rate = {}, seen = {};
  return {
    admit(kind, t) {
      const T = cfg.tones[kind];
      if (!T) return 0;
      // Density: every request counts (also the silent ones) and fades with `rate` seconds.
      rate[kind] = (rate[kind] || 0) * Math.exp(-(t - (seen[kind] ?? t)) / cfg.rate) + 1;
      seen[kind] = t;
      if (t - (last[kind] ?? -Infinity) < T.gap) return 0;
      let mine = 0, free = -1, old = -1;
      for (let i = 0; i < n; i++) {
        if (ends[i] <= t) { if (free < 0) free = i; continue; }
        if (kinds[i] === kind) mine++;
        if (old < 0 || ends[i] < ends[old]) old = i;
      }
      if (mine >= T.max) return 0;
      if (free < 0) { if (!T.prio) return 0; free = old; } // an important tone takes the voice that ends first
      ends[free] = t + toneLength(T); kinds[free] = kind; last[kind] = t;
      return T.gain / Math.sqrt(rate[kind]);
    },
    /** Voices sounding at time t. */
    busy(t) { let k = 0; for (let i = 0; i < n; i++) if (ends[i] > t) k++; return k; },
  };
}

/**
 * `storage`: where the mute switch lives (localStorage), `makeContext`: makes the AudioContext (called on the first
 * touch only). Returns { unlock, on, play, frame, setMuted, muted, suspend }.
 */
export function createSound({ storage = null, makeContext = null, key = `${CONFIG.save.slug}:mute` } = {}) {
  let muted = false;
  try { muted = storage?.getItem(key) === '1'; } catch { /* no storage: sound on */ }
  const mixer = createMixer();
  let ctx = null, out = null, sfx = null, cut = null, droneGain = null, holdGain = null, noise = null;
  let drone = -1, held = false;

  function build() {
    const comp = ctx.createDynamicsCompressor(); // a soft ceiling: many tones at once never clip
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
    comp.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = muted ? 0 : S.master; out.connect(comp);
    cut = ctx.createBiquadFilter(); cut.type = 'lowpass'; cut.frequency.value = OPEN; cut.Q.value = 0.7; cut.connect(out);
    sfx = ctx.createGain(); sfx.connect(cut);
    // Ground: two low sines under a closed filter, always running, silent until a wave lets it swell.
    const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = S.drone.cut;
    droneGain = ctx.createGain(); droneGain.gain.value = 0; dl.connect(droneGain); droneGain.connect(out);
    for (const f of S.drone.notes) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(dl); o.start(); }
    // Slow motion: a soft held note, and every other tone sounds through a closed filter.
    const hl = ctx.createBiquadFilter(); hl.type = 'lowpass'; hl.frequency.value = S.hold.cut;
    holdGain = ctx.createGain(); holdGain.gain.value = 0; hl.connect(holdGain); holdGain.connect(out);
    const h = ctx.createOscillator(); h.type = 'triangle'; h.frequency.value = S.hold.f; h.connect(hl); h.start();
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function voice(T, gain, mul, pan) {
    const t0 = ctx.currentTime + 0.004;
    const vg = ctx.createGain(); vg.gain.value = gain;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; vg.connect(p); p.connect(sfx); } else vg.connect(sfx);
    for (const [d, wave, f0, f1, a, dec, share] of T.notes) {
      const s = t0 + d, e = s + a + dec;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, s); env.gain.linearRampToValueAtTime(share, s + a); env.gain.exponentialRampToValueAtTime(0.0001, e);
      env.connect(vg);
      let src;
      if (wave === 'noise') {
        src = ctx.createBufferSource(); src.buffer = noise;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
        f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(f1, e);
        src.connect(f); f.connect(env);
      } else {
        src = ctx.createOscillator(); src.type = wave;
        src.frequency.setValueAtTime(f0 * mul, s);
        if (f1 !== f0) src.frequency.exponentialRampToValueAtTime(f1 * mul, e);
        src.connect(env);
      }
      src.start(s); src.stop(e + 0.02);
    }
  }

  const api = {
    get muted() { return muted; },
    get ready() { return !!ctx; },
    /** Call inside a touch: makes (or wakes) the audio. Before this, nothing sounds. */
    unlock() {
      if (!ctx) {
        try { ctx = makeContext?.() ?? null; } catch { ctx = null; }
        if (!ctx) return false;
        build();
      }
      if (ctx.state === 'suspended') ctx.resume?.();
      return true;
    },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend?.(); },
    setMuted(m) {
      muted = !!m;
      try { storage?.setItem(key, muted ? '1' : '0'); } catch { /* the switch still works for this visit */ }
      if (out) out.gain.setTargetAtTime(muted ? 0 : S.master, ctx.currentTime, 0.03);
    },
    /** One tone. `x` = where on the field (left/right), `note` = slot of the unit (tones with `rel`). */
    play(kind, x = W / 2, note = 0) {
      if (!ctx || muted) return false;
      const T = S.tones[kind], g = mixer.admit(kind, ctx.currentTime);
      if (!g) return false;
      voice(T, g, T.rel ? S.scale[(note >>> 0) % S.scale.length] : 1, (x / W - 0.5) * 0.6);
      return true;
    },
    /** Listener for sim/events.js (numbers only). */
    on(kind, x, y, a, b) {
      switch (kind) {
        case 'bounce': api.play('bounce', x, b); break;
        case 'shielded': api.play('block', x); break;
        case 'bossStop': api.play('big', x); break;
        case 'hit': case 'kill': case 'big': case 'block': case 'coreHit': case 'corePulse': case 'flick':
        case 'waveStart': case 'bossWarn': case 'bossDown': case 'lost': case 'won':
          api.play(kind, x); break;
      }
    },
    /** Every frame: `level` = loudness of the ground (0 = off), `slow` = the finger holds a unit. */
    frame(level, slow) {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (Math.abs(level - drone) > 0.001) { drone = level; droneGain.gain.setTargetAtTime(level, t, 0.4); }
      if (slow !== held) {
        held = slow;
        cut.frequency.setTargetAtTime(slow ? S.slowCut : OPEN, t, 0.06);
        holdGain.gain.setTargetAtTime(slow ? S.hold.gain : 0, t, slow ? 0.08 : 0.15);
      }
    },
  };
  return api;
}
