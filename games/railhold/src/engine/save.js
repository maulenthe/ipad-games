// Autosave in localStorage with a backup slot. Private mode or a full store must never break the game.
import { serialize, deserialize } from '../sim/migrate.js';

export function createSaver(slug) {
  const key = `${slug}:save`, backup = `${slug}:save-backup`;
  return {
    save(state) {
      try {
        const json = serialize(state), prev = localStorage.getItem(key);
        if (prev && prev !== json) localStorage.setItem(backup, prev);
        localStorage.setItem(key, json);
      } catch { /* the game goes on without a save */ }
    },
    load() {
      for (const k of [key, backup]) {
        try { const raw = localStorage.getItem(k); if (raw) return deserialize(raw); } catch (e) { console.warn('Spielstand unlesbar', k, e); }
      }
      return null;
    },
    clear() { try { localStorage.removeItem(key); localStorage.removeItem(backup); } catch { /* ignore */ } },
  };
}
