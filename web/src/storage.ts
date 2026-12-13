/** localStorage/sessionStorage com try/catch: alguns navegadores (aba privada, iframe) recusam ou lançam erro. */
function wrap(get: () => Storage): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  const mem = new Map<string, string>();
  return {
    getItem: (k) => { try { return get().getItem(k); } catch { return mem.get(k) ?? null; } },
    setItem: (k, v) => { try { get().setItem(k, v); } catch { mem.set(k, v); } },
    removeItem: (k) => { try { get().removeItem(k); } catch { mem.delete(k); } },
  };
}
export const local = wrap(() => localStorage);
export const session = wrap(() => sessionStorage);
/** Versão de demonstração (página única, sem servidor): entra direto sem conta. */
export const DEMO = import.meta.env.VITE_DEMO === '1';
