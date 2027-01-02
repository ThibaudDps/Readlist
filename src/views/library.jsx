import { signal } from '@preact/signals';
import { meId, libs, others, me, who } from '../../core/store.js';
import { level } from '../../core/levels.js';
import { Empty, Filters, Tabs, Tile } from '../../core/ui.jsx';
import { styleName, STYLES } from '../lib/books.js';

const ORDERS = [['date', 'Récents'], ['note', 'Préférés'], ['titre', 'Titre'], ['auteur', 'Auteur']];
const f = signal({ s: 'todo', m: null, g: null, sort: 'date' });
const set = (p) => { f.value = { ...f.value, ...p }; };
const owner = () => (f.value.m && who(f.value.m).name !== '?' ? f.value.m : meId.value);
const books = () => Object.values(libs.value[owner()] ?? {});
const DEFS = {
  s: ['Trier', () => ORDERS.map(([k, n]) => [n, f.value.sort === k, () => set({ sort: k })])],
  // Seulement les styles présents dans cette biblio.
  g: ['Style', () => [['Tous', !f.value.g, () => set({ g: null })], ...STYLES.filter((s) => s.id === f.value.g || books().some((e) => e.t.g?.includes(s.id))).map((s) => [s.n, f.value.g === s.id, () => set({ g: s.id })])]],
  m: ['De qui', () => [me.value, ...others.value].map((m) => [m.id === meId.value ? 'Toi' : m.name, owner() === m.id, () => set({ m: m.id })])],
};
const surname = (t) => (t.au ?? '').split(' ').at(-1);
const SORT = {
  date: (a, b) => (b.d ?? '').localeCompare(a.d ?? '') || b.at - a.at,
  note: (a, b) => level(b.r) - level(a.r) || b.at - a.at,
  titre: (a, b) => a.t.ti.localeCompare(b.t.ti, 'fr'),
  auteur: (a, b) => surname(a.t).localeCompare(surname(b.t), 'fr') || (a.t.y ?? 0) - (b.t.y ?? 0),
};
export function Library() {
  const v = f.value, id = owner(), all = books(), n = (s) => all.filter((e) => e.s === s).length;
  const list = all.filter((e) => e.s === v.s && (!v.g || e.t.g?.includes(v.g))).sort(SORT[v.sort]);
  return (
    <main>
      <h1>Biblio</h1>
      <Tabs items={[['todo', 'À lire', n('todo')], ['doing', 'En cours', n('doing')], ['seen', 'Lu', n('seen')]]} value={v.s} onChange={(s) => set({ s })} />
      <section key={v.s}><Filters defs={DEFS} chips={[['s', v.sort !== 'date' && ORDERS.find(([k]) => k === v.sort)[1]], ['g', v.g && styleName(v.g)], ...(others.value.length ? [['m', id !== meId.value && who(id).name]] : [])]} />
        {list.length ? <div class="grid">{list.map((e) => <Tile key={e.t.k} t={e.t} />)}</div> : <Empty title={n(v.s) ? 'Aucun résultat' : 'Rien ici'} />}</section>
    </main>
  );
}
