// Keep the last known good snapshot even when a write runs out of space.
export function storage(key, legacyKey, migrate, validate, getStore = () => window.localStorage) {
  function read(slot) {
    try {
      const parsed = JSON.parse(getStore().getItem(slot))
      if (parsed && validate(parsed)) return parsed
    } catch { /* Missing access or corrupted data. Try the other slot. */ }
    return null
  }

  function load() {
    const current = read(key)
    if (current) return { state: current, message: '' }
    const backup = read(key + '.backup')
    if (backup) return { state: backup, message: 'Letzte Sicherung geladen.' }
    try {
      const old = JSON.parse(getStore().getItem(legacyKey) || getStore().getItem('land-v1'))
      if (old) {
        const state = migrate(old)
        if (validate(state)) return { state, message: 'Fortschritt aus Land & Luft übernommen.' }
      }
    } catch { /* Leave legacy data intact. */ }
    return { state: null, message: '' }
  }

  function save(state) {
    try {
      if (!validate(state)) return false
      const next = JSON.stringify(state)
      const store = getStore()
      if (store.getItem(key) === next) return true
      const last = read(key)
      if (last) store.setItem(key + '.backup', JSON.stringify(last))
      store.setItem(key, next)
      return true
    } catch { return false }
  }
  return { load, save, backup: () => read(key + '.backup') }
}
