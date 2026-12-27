// Autosave in localStorage with a backup slot, and the small memory of the player (intro done, tips seen).
// Private mode or a full store must never break the game.
import { serialize, deserialize } from '../sim/migrate.js';

export function createSaver(slug) {
  const key = `${slug}:save`, backup = `${slug}:save-backup`, metaKey = `${slug}:meta`, crashKey = `${slug}:crashes`;
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* the game goes on without a save */ } };
  const saver = {
    /** True after load() found a save it could not use: the player is told once. */
    broken: false,
    save(state) {
      let json;
      try { json = serialize(state); } catch { return; }
      const prev = get(key);
      if (prev && prev !== json) put(backup, prev);
      put(key, json);
    },
    /** The save, or its backup, or null. A slot that cannot be loaded is thrown away, so it cannot fail again. */
    load() {
      for (const k of [key, backup]) {
        const raw = get(k);
        if (!raw) continue;
        try { return deserialize(raw); } catch { saver.broken = true; put(k, null); }
      }
      return null;
    },
    clear() { put(key, null); put(backup, null); },
    /** The game broke. The second time in a row the saved game is dropped, so nobody hangs in the error. Returns true then. */
    crashed() {
      const n = (Number(get(crashKey)) || 0) + 1;
      if (n < 2) { put(crashKey, String(n)); return false; }
      saver.clear(); put(crashKey, null);
      return true;
    },
    /** The game runs: forget earlier crashes. */
    healthy() { if (get(crashKey)) put(crashKey, null); },
    meta() {
      const m = { guided: false, tips: {}, speed: 1 };
      try { const o = JSON.parse(get(metaKey) || '{}'); if (o && typeof o === 'object') { m.guided = o.guided === true; if (o.speed === 2) m.speed = 2; if (o.tips && typeof o.tips === 'object') for (const k in o.tips) m.tips[k] = true; } } catch { /* a fresh memory */ }
      return m;
    },
    keep(meta) { put(metaKey, JSON.stringify(meta)); },
  };
  return saver;
}
