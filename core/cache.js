// Petit cache clé/valeur dans IndexedDB : les fiches déjà ouvertes restent lisibles hors ligne.
import { APP } from '#app';
let dbp;
const db = () => (dbp ??= new Promise((ok, ko) => {
  const r = indexedDB.open(`${APP.id}-cache`, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
}));
const run = async (mode, fn) => {
  const store = (await db()).transaction('kv', mode).objectStore('kv');
  return new Promise((ok, ko) => {
    const r = fn(store);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
};
/** Lire une valeur gardée, sans regarder son âge. */
export const peek = (key) => run('readonly', (s) => s.get(key)).then((h) => h?.v, () => null);
const flying = new Map();
/**
 * Ce qui est déjà sur le téléphone s'affiche tout de suite. S'il est périmé, on le rafraîchit derrière, pour la fois d'après.
 * seed : de quoi remplir l'écran la toute première fois (valeur ou promesse), rafraîchi de la même façon.
 */
export async function cached(key, maxAgeMs, load, seed) {
  const hit = await run('readonly', (s) => s.get(key)).catch(() => null);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.v;
  const old = hit ? hit.v : await seed;
  if (!flying.has(key)) flying.set(key, load().then((v) => { run('readwrite', (s) => s.put({ v, at: Date.now() }, key)).catch(() => {}); return v; }).finally(() => flying.delete(key)));
  const now = flying.get(key);
  if (old == null) return now;
  now.catch(() => {});
  return old;
}
