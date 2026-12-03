// The single synchronous storage boundary; replace the provider for a native app later.
export function createStorage(provider = () => globalThis.window?.localStorage ?? globalThis.localStorage) {
  return {
    getItem(key) { return provider()?.getItem(key) ?? null; },
    setItem(key, value) {
      const store = provider();
      if (!store) return false;
      store.setItem(key, value);
      return true;
    },
    removeItem(key) {
      const store = provider();
      if (!store) return false;
      store.removeItem(key);
      return true;
    },
  };
}

export const persistentStorage = createStorage();
