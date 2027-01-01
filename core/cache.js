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
const flying = new Map();
/** Renvoie la valeur fraîche si possible, sinon la dernière version gardée en local. Une même demande en cours n'est faite qu'une fois. */
export function cached(key, maxAgeMs, load) {
  if (!flying.has(key)) flying.set(key, get(key, maxAgeMs, load).finally(() => flying.delete(key)));
  return flying.get(key);
}
async function get(key, maxAgeMs, load) {
  const hit = await run('readonly', (s) => s.get(key)).catch(() => null);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.v;
  try {
    const v = await load();
    run('readwrite', (s) => s.put({ v, at: Date.now() }, key)).catch(() => {});
    return v;
  } catch (e) {
    if (hit) return hit.v;
    throw e;
  }
}
