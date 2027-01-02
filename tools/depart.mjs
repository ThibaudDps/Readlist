// Prépare public/depart.json : les listes vues à la première ouverture, demandées une fois à Open Library.
import fs from 'node:fs';
import { listing } from '../src/lib/catalog.js';
import { KINDS, STYLES } from '../src/lib/books.js';
const year = new Date().getFullYear(), file = new URL('../public/depart.json', import.meta.url);
const wanted = [...KINDS.flatMap((k) => [{ kind: k.id }, { kind: k.id, from: year - 2 }]), ...STYLES.filter((s) => s.id !== 'bd' && s.id !== 'manga').map((s) => ({ style: s.id }))].map(listing);
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, out = {};
await Promise.all(wanted.map(async ({ key, load }) => {
  try { out[key] = (await load()).map(({ alt, fr, gi, ...t }) => t); } catch (e) { console.log('raté :', key, e.message); if (old[key]) out[key] = old[key]; }
}));
fs.writeFileSync(file, JSON.stringify(out));
console.log(Object.values(out).map((l) => l.length).join(' '), `${Math.round(fs.statSync(file).size / 1024)} Ko`);
