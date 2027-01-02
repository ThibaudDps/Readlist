import { useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, unread, myLib, setEntry, goTab } from '../../core/store.js';
import { Cover, Empty, Icon, Oops, RateInput, Tabs, Tile, showTitle, useLoad } from '../../core/ui.jsx';
import { Exchanged } from '../../core/recos.jsx';
import { styleName } from '../lib/books.js';
import { topAuthors, topStyles } from '../lib/taste.js';
import { showAuthor } from './explore.jsx';

const STEP = 5;
/**
 * Son avis sur ses livres lus, au-dessus des recos. Un livre noté garde sa place jusqu'à la fermeture du bloc,
 * et les recos se mettent à jour en dessous : rien ne bouge sous le doigt.
 */
const folded = signal(null); // null : la personne n'a pas encore choisi
function MyViews({ first }) {
  const order = useRef([]), [max, setMax] = useState(STEP), [start] = useState(first);
  const lib = myLib.value, seen = Object.values(lib).filter((e) => e.s === 'seen').sort((a, b) => b.at - a.at), todo = seen.filter((e) => !e.r);
  order.current = order.current.filter((k) => lib[k]?.s === 'seen');
  for (const e of todo) if (!order.current.includes(e.t.k)) order.current.push(e.t.k); // les nouveaux à la fin
  const list = order.current.slice(0, max).map((k) => lib[k]), open = folded.value === null ? start : !folded.value;
  if (!seen.length) return null;
  const toggle = (e) => {
    const on = e.currentTarget.open;
    if (on === open) return;
    folded.value = !on;
    if (!on) { order.current = []; setMax(STEP); } // les livres notés partent une fois le bloc fermé
  };
  return <details class="fold views" open={open} onToggle={toggle}><summary><span>Ton avis{todo.length > 0 && <small class="hot">{todo.length}</small>}</span><Icon n="bas" /></summary>
    {list.length ? <ToRate list={list} /> : <p class="soft">Tu as donné ton avis sur tous tes livres lus.</p>}
    {order.current.length > max && <button class="more" onClick={() => setMax(max + STEP)}>Voir plus</button>}</details>;
}
const ToRate = ({ list }) => <ul class="to-rate">{list.map((e) => <li key={e.t.k}><button class="mini" aria-label={e.t.ti} onClick={() => showTitle(e.t)}><Cover t={e.t} w={185} /></button><div><b>{e.t.ti}</b><RateInput r={e.r ?? 0} onRate={(r) => setEntry(e.t, { r })} /></div></li>)}</ul>;

/** Une rangée : un style ou un auteur, et le livre aimé qui l'explique. */
function Row({ title, why, load, id, onOpen }) {
  // Calculé à l'ouverture : cocher « À lire » ne fait pas disparaître la carte sous le doigt.
  const [list, err, retry] = useLoad(async () => { const lib = myLib.value; return (await load()).filter((t) => !lib[t.k]).slice(0, 12); }, [id]);
  return (
    <section>
      <div class="head-row"><h2><button onClick={onOpen}>{title}</button></h2><small class="why">comme {why}</small></div>
      {err ? <Oops err={err} retry={retry} /> : list?.length === 0 ? <p class="soft">Tu as déjà tout</p>
        : <div class="rail">{(list ?? [0, 1, 2, 3]).map((t) => (t?.k ? <Tile key={t.k} t={t} /> : <span class="tile wait" key={t} />))}</div>}
    </section>
  );
}
const by = signal('style');
function ForYou() {
  const lib = myLib.value, styles = topStyles(lib), authors = topAuthors(lib), [max, setMax] = useState(4);
  const none = !styles.length && !authors.length, blank = Object.values(lib).some((e) => e.s === 'seen' && !e.r);
  const list = by.value === 'style' ? styles : authors;
  return <><MyViews first={none} />{none ? <Empty title="Dis-nous un livre que tu as aimé">{blank ? 'Ton avis juste au-dessus suffit.' : <button class="ghost" onClick={() => goTab('explorer')}>Explorer</button>}</Empty> : <>
    <div class="chips" role="group" aria-label="Idées">{[['style', 'Par style'], ['author', 'Par auteur']].map(([k, n]) => <button key={k} class="chip" aria-pressed={by.value === k} onClick={() => { by.value = k; setMax(4); }}>{n}</button>)}</div>
    {list.slice(0, max).map(({ id, n, i, why }) => (by.value === 'style'
      ? <Row key={id} id={id} title={styleName(id)} why={why[0].t.ti} load={() => cat.browse({ style: id })} onOpen={() => open({ v: 'style', id })} />
      : <Row key={id} id={id} title={n} why={why[0].t.ti} load={async () => (await cat.author({ n, i })).list} onOpen={() => showAuthor(n, i)} />))}
    {list.length > max && <button class="more" onClick={() => setMax(max + 4)}>Voir plus</button>}</>}</>;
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
