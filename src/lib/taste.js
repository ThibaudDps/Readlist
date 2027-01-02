// « Pour toi » : ce que la personne a aimé dit quels styles et quels auteurs lui proposer.
import { level, liked } from '../../core/levels.js';
import { norm } from './books.js';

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

/* ---------- Ne pas proposer deux fois la même chose ---------- */
/** « Stephen King » et « King Stephen » : le même. */
export const authorOf = (t) => norm(t.au).split(' ').sort().join(' ') || t.k;
const SMALL = /^(l|le|la|les|un|une|des|du|de|d|the|a|an)$/;
/** La série, devinée au premier mot fort du titre chez un même auteur : « Harry Potter et… », « Astérix chez… ». Ne sert qu'à l'ordre : se tromper ne cache rien. */
export const seriesOf = (t) => `${authorOf(t)}|${norm(t.ti).split(' ').find((w) => !SMALL.test(w)) ?? t.k}`;
export const blankUse = () => ({ keys: new Set(), groups: new Set() });
/**
 * Répartit des listes en rangées sans répéter : chacune choisit à son tour le premier livre de sa liste qui n'est pas déjà à l'écran,
 * en laissant derrière ceux d'un groupe déjà montré (group : auteur ou série). use : ce qui est déjà à l'écran, complété au passage.
 * rows : des rangées déjà commencées. last : plus rien à lire ensuite, on complète avec les livres laissés derrière. Mêmes listes, même résultat.
 */
export function spread(lists, { group = authorOf, use = blankUse(), rows = lists.map(() => []), late = lists.map(() => []), last = true, size = 12 } = {}) {
  const turn = (from, ok) => { const at = from.map(() => 0); for (let moved = true; moved;) { moved = false; from.forEach((l, i) => {
    while (rows[i].length < size && at[i] < l.length) { const t = l[at[i]++]; if (!use.keys.has(t.k) && ok(t, i)) { use.keys.add(t.k); rows[i].push(t); moved = true; return; } }
  }); } };
  turn(lists, (t, i) => { const g = group(t); if (use.groups.has(g)) { late[i].push(t); return false; } use.groups.add(g); return true; });
  if (last) turn(late, () => true);
  return { use, rows, late };
}
/** Le livre aimé qui explique chaque rangée : un différent à chaque fois quand c'est possible. */
export function reasons(list) { const said = new Set(); return list.map(({ why }) => { const e = why.find((x) => !said.has(x.t.k)) ?? why[0]; said.add(e.t.k); return e.t; }); }
