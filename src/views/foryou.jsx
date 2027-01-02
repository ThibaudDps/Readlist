import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, unread, myLib, goTab } from '../../core/store.js';
import { Empty, Oops, Tabs, Tile } from '../../core/ui.jsx';
import { Review } from '../../core/review.jsx';
import { Exchanged } from '../../core/recos.jsx';
import { styleName } from '../lib/books.js';
import { authorOf, blankUse, reasons, seriesOf, spread, topAuthors, topStyles } from '../lib/taste.js';
import { showAuthor } from './explore.jsx';

/** Une rangée : un style ou un auteur, et le livre aimé qui l'explique. */
function Row({ title, why, row, retry, onOpen }) {
  return (
    <section>
      <div class="head-row"><h2><button onClick={onOpen}>{title}</button></h2><small class="why">comme {why}</small></div>
      {row?.err ? <Oops err={row.err} retry={retry} /> : row?.list?.length === 0 ? <p class="soft">{row.all ? 'Déjà dans les autres rangées' : 'Tu as déjà tout'}</p>
        : <div class="rail">{(row?.list ?? [0, 1, 2, 3]).map((t) => (t?.k ? <Tile key={t.k} t={t} /> : <span class="tile wait" key={t} />))}</div>}
    </section>
  );
}
/**
 * Les rangées affichées, réparties ensemble pour qu'un livre n'y soit qu'une fois. Une rangée affichée ne change plus : on n'y ajoute qu'au bout.
 * Calculé à l'ouverture : cocher « À lire » ne fait pas disparaître la carte sous le doigt. load(rangée, page) ; pages : combien en lire au plus.
 */
function useRows(wanted, load, pages, group) {
  const st = useRef({ rows: {}, use: blankUse(), queue: Promise.resolve(), on: true }).current, [, draw] = useState(0);
  const todo = wanted.filter((w) => !st.rows[w.id]);
  const read = (l, page) => { const lib = myLib.value; return Promise.all(l.map((w) => load(w, page).then((v) => ({ v: v.filter((t) => !lib[t.k]), all: v.length }), (err) => ({ err })))); };
  const show = (l, rows, got) => { l.forEach((w, i) => { st.rows[w.id] = got?.[i].err ? { err: got[i].err } : { list: [...rows[i]], all: got ? got[i].v.length : st.rows[w.id].all }; }); if (st.on) draw((n) => n + 1); };
  useEffect(() => () => { st.on = false; }, []);
  useEffect(() => {
    if (!todo.length) return;
    todo.forEach((w) => { st.rows[w.id] = {}; });
    const first = read(todo, 1);
    st.queue = st.queue.then(async () => {
      const got = await first, out = spread(got.map((g) => g.v ?? []), { use: st.use, last: pages === 1, group });
      const short = pages > 1 && out.rows.some((r, i) => r.length < 12 && got[i].all);
      if (!short) { spread(out.rows.map(() => []), { ...out, group }); show(todo, out.rows, got); return; }
      if (out.rows.every((r, i) => r.length > 3 || got[i].err)) show(todo, out.rows, got); // de quoi remplir l'écran : la suite arrive au bout
      const next = await Promise.all(todo.map(async (w, i) => (out.rows[i].length < 12 && got[i].all ? (await read([w], 2))[0].v ?? [] : [])));
      spread(next, { ...out, group }); show(todo, out.rows, got);
    });
  }, [todo.map((w) => w.id).join()]);
  return [st.rows, (id) => { delete st.rows[id]; draw((n) => n + 1); }];
}
const by = signal('style');
const LOAD = { style: ({ id }, page) => cat.browse({ style: id, page }), author: async ({ n, i }) => (await cat.author({ n, i })).list };
function Rows({ kind, list }) {
  const style = kind === 'style', [max, setMax] = useState(4), shown = list.slice(0, max), [rows, retry] = useRows(shown, LOAD[kind], style ? 2 : 1, style ? authorOf : seriesOf), why = reasons(shown);
  return <>{shown.map(({ id, n, i }, x) => <Row key={id} title={n ?? styleName(id)} why={why[x].ti} row={rows[id]} retry={() => retry(id)} onOpen={() => (style ? open({ v: 'style', id }) : showAuthor(n, i))} />)}
    {list.length > max && <button class="more" onClick={() => setMax(max + 4)}>Voir plus</button>}</>;
}
function ForYou() {
  const lib = myLib.value, styles = topStyles(lib), authors = topAuthors(lib);
  const none = !styles.length && !authors.length, blank = Object.values(lib).some((e) => e.s === 'seen' && !e.r);
  const list = by.value === 'style' ? styles : authors;
  return <><Review first={none} />{none ? <Empty title="Dis-nous un livre que tu as aimé">{blank ? 'Ton avis juste au-dessus suffit.' : <button class="ghost" onClick={() => goTab('explorer')}>Explorer</button>}</Empty> : <>
    <div class="chips" role="group" aria-label="Idées">{[['style', 'Par style'], ['author', 'Par auteur']].map(([k, n]) => <button key={k} class="chip" aria-pressed={by.value === k} onClick={() => { by.value = k; }}>{n}</button>)}</div>
    <Rows key={by.value} kind={by.value} list={list} /></>}</>;
}
const last = signal('you');
export function Recos() {
  // Une reco pas encore ouverte passe avant : on arrive directement dessus.
  const [side, setSide] = useState(() => (unread.value ? 'in' : last.value));
  return (
    <main>
      <h1>Recos</h1>
      <Tabs items={[['you', 'Pour toi'], ['in', 'Reçues', unread.value || null, true], ['out', 'Envoyées']]} value={side} onChange={(k) => { last.value = k; setSide(k); }} />
      {side === 'you' ? <ForYou /> : <Exchanged key={side} side={side} />}
    </main>
  );
}
