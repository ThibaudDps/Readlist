// « Pour toi » : ce que la personne a aimé dit quels styles et quels auteurs lui proposer.
import { level, liked } from '../../core/levels.js';

const weight = (e) => ({ 1: -1, 2: 1, 3: 2 })[level(e.r)] ?? 0;
function rank(lib, of) {
  const all = new Map();
  for (const e of Object.values(lib)) {
    const w = weight(e);
    if (w) for (const { id, ...x } of of(e.t)) {
      const o = all.get(id) ?? { id, ...x, pts: 0, why: [] };
      o.pts += w; if (w > 0) o.why.push(e); all.set(id, o);
    }
  }
  const order = new Map(liked(lib, 999).map((e, i) => [e.t.k, i]));
  for (const o of all.values()) o.why.sort((a, b) => order.get(a.t.k) - order.get(b.t.k));
  // Un style ou un auteur plus souvent rejeté qu'aimé disparaît.
  return [...all.values()].filter((o) => o.pts > 0).sort((a, b) => b.pts - a.pts || order.get(a.why[0].t.k) - order.get(b.why[0].t.k));
}
/** Styles aimés, du plus au moins. « Roman » est trop vague : gardé seulement s'il n'y a rien d'autre. */
export function topStyles(lib) {
  const all = rank(lib, (t) => (t.g ?? []).map((id) => ({ id }))), precise = all.filter((s) => s.id !== 'roman');
  return precise.length ? precise : all;
}
const who = (n) => n.toLowerCase();
export const topAuthors = (lib) => rank(lib, (t) => (t.au ? [{ id: who(t.au), n: t.au, i: t.ai ?? null }] : []));
