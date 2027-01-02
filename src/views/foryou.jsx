import { useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { cat, open, unread, myLib, goTab } from '../../core/store.js';
import { Empty, Oops, Tabs, Tile, useLoad } from '../../core/ui.jsx';
import { Review } from '../../core/review.jsx';
import { Exchanged } from '../../core/recos.jsx';
import { styleName } from '../lib/books.js';
import { topAuthors, topStyles } from '../lib/taste.js';
import { showAuthor } from './explore.jsx';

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
  return <><Review first={none} />{none ? <Empty title="Dis-nous un livre que tu as aimé">{blank ? 'Ton avis juste au-dessus suffit.' : <button class="ghost" onClick={() => goTab('explorer')}>Explorer</button>}</Empty> : <>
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
