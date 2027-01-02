import { useEffect, useState } from 'preact/hooks';
import { cat } from '../../core/store.js';
/** La fiche d'un livre, morceau par morceau : [ce qui est arrivé, tout est arrivé, erreur, recharger]. */
export function useDetails(t) {
  const [s, set] = useState({}), [n, again] = useState(0);
  useEffect(() => {
    let live = true;
    const put = (d, done) => live && set({ d, done });
    set({});
    cat.details(t, (d) => put(d, false)).then((d) => put(d, true), (err) => live && set((o) => ({ ...o, err, done: true })));
    return () => { live = false; };
  }, [t.k, n]);
  return [s.d, s.done, s.err, () => again(n + 1)];
}
