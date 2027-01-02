import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, back, jump, trail } from '../../core/store.js';
import { Icon, Tile, Slide, Tabs, Filters, Waiting, Empty, Oops, useLoad, usePages } from '../../core/ui.jsx';
import { KINDS, STYLES, styleName, thin } from '../lib/books.js';

/* ---------- Recherche : le champ en haut d'Explorer ---------- */
const query = signal('');
const searching = () => Boolean(trail.value.at(-1)?.search);
function SearchField() {
  const box = useRef(), on = searching();
  // Première lettre : les résultats remplacent la page, le retour d'Android la ramène. Champ vidé : pareil.
  const type = (q) => { query.value = q; if (q && !on) jump('explorer', null, () => {}, true); else if (!q && on) back(); };
  return (
    <form class="search" role="search" onSubmit={(e) => { e.preventDefault(); box.current.blur(); }}>
      <label><Icon n="chercher" s={20} /><input ref={box} id="recherche" type="search" enterkeyhint="search" autocomplete="off" placeholder="On lit quoi ?" aria-label="Chercher un titre ou un auteur" value={on ? query.value : ''} onInput={(e) => type(e.target.value)} /></label>
      {on && <button type="button" aria-label="Effacer la recherche" onClick={() => type('')}><Icon n="croix" s={18} /></button>}
    </form>
  );
}
export const showAuthor = (n, i) => open({ v: 'author', id: n, n, i });
function Results() {
  const q = query.value, [term, setTerm] = useState(q.trim());
  // On attend une vraie pause : chaque recherche compte dans le quota du groupe.
  useEffect(() => { const id = setTimeout(() => setTerm(q.trim()), 600); return () => clearTimeout(id); }, [q]);
  const [list, err, retry] = useLoad(() => (term.length > 2 ? cat.search(term) : Promise.resolve(null)), [term]);
  if (err) return <Oops err={err} retry={retry} />;
  if (!list) return term.length > 2 ? <Waiting /> : null;
  if (!list.titles.length) return <Empty title="Aucun résultat" />;
  return <>
    {list.people.length > 0 && <p class="chips">{list.people.map((p) => <button class="chip" key={p.n} onClick={() => showAuthor(p.n, p.i)}>{p.n}</button>)}</p>}
    <div class="grid">{list.titles.map((t) => <Tile key={t.k} t={t} />)}</div>
  </>;
}

/* ---------- Explorer ---------- */
const Y = new Date().getFullYear();
const YEARS = [{ n: 'Toutes' }, { n: `Depuis ${Y - 1}`, from: Y - 1 }, { n: `${Y - 5} à ${Y - 2}`, from: Y - 5, to: Y - 2 }, { n: 'Années 2010', from: 2010, to: 2019 }, { n: 'Années 2000', from: 2000, to: 2009 }, { n: '1950 à 1999', from: 1950, to: 1999 }, { n: 'Avant 1950', to: 1949 }];
const SORTS = [['popular', 'Les plus lus'], ['best', 'Mieux notés'], ['recent', 'Récents']];
const x = signal({ k: 'livre', g: null, y: 0, s: 'popular' });
const set = (p) => { x.value = { ...x.value, ...p }; };
const kind = () => KINDS.find((k) => k.id === x.value.k);
const DEFS = {
  s: ['Trier', () => SORTS.map(([v, n]) => [n, x.value.s === v, () => set({ s: v })])],
  g: ['Style', () => [['Tous', !x.value.g, () => set({ g: null })], ...STYLES.filter((s) => (kind().styles ? kind().styles.includes(s.id) : !KINDS.some((k) => k.id === s.id))).map((s) => [s.n, x.value.g === s.id, () => set({ g: s.id })])]],
  y: ['Année', () => YEARS.map((v, i) => [v.n, x.value.y === i, () => set({ y: i })])],
};
const Wall = ({ p, clear }) => (p.err && !p.list ? <Oops err={p.err} retry={p.next} /> : p.list?.length === 0 ? <Empty title="Rien ici">{clear && <button class="ghost" onClick={clear}>Effacer les filtres</button>}</Empty> : !p.list ? <Waiting n={9} /> : <>
  <div class="grid">{p.list.map((t) => <Tile key={t.k} t={t} />)}</div>
  {!p.end && <button class="more" disabled={p.busy} onClick={p.next}>{p.busy ? '…' : 'Voir plus'}</button>}</>);

/** D'une page à l'autre, une même série de BD ou de mangas ne revient pas. */
function pages(load, key, drawn) { const p = usePages(load, key); return drawn && p.list ? { ...p, list: thin(p.list) } : p; }
function Browse() {
  const v = x.value, y = YEARS[v.y], plain = !v.y && v.s === 'popular';
  const [top] = useLoad(() => (plain ? cat.fresh({ kind: v.k, style: v.g }) : Promise.resolve([])), [v.k, v.g, plain]);
  const p = pages((page) => cat.browse({ kind: v.k, style: v.g, from: y.from, to: y.to, sort: v.s, page }), JSON.stringify(v), v.k !== 'livre');
  return <>
    <Tabs items={KINDS.map((k) => [k.id, k.n])} value={v.k} onChange={(k) => set({ k, g: null })} />
    {plain && !(top?.length < 3) && <section><h2>Nouveautés</h2><div class="slides" key={v.k + v.g}>{(top ?? [null, null]).map((t, i) => (t ? <Slide key={t.k} t={t} eager={i < 2} /> : <span class="slide wait" key={i} />))}</div></section>}
    <section key={v.k}><h2>{kind().n}</h2>
      <Filters defs={DEFS} chips={[['s', v.s !== 'popular' && SORTS.find(([k]) => k === v.s)[1]], ['g', v.g && styleName(v.g)], ['y', v.y > 0 && y.n]]} />
      <Wall p={p} clear={() => set({ g: null, y: 0 })} /></section>
  </>;
}
export const Explore = () => (
  <main><div><h1 class="sr">On lit quoi ?</h1><SearchField /></div>{searching() ? <Results /> : <Browse />}</main>
);

/** Un style, ouvert depuis une fiche ou depuis « Pour toi » : le retour ramène où on était. */
export function StyleView({ id }) {
  const [sort, setSort] = useState('popular'), p = pages((page) => cat.browse({ style: id, sort, page }), id + sort, id === 'bd' || id === 'manga');
  return (
    <div class="screen">
      <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header>
      <h1>{styleName(id)}</h1>
      <Tabs items={SORTS} value={sort} onChange={setSort} />
      <section key={sort}><Wall p={p} /></section>
    </div>
  );
}
