import { useState } from 'preact/hooks';
import { APP } from '#app';
import { cat, myLib, libs, others, setEntry, open, back } from '../../core/store.js';
import { Icon, Toggle, Cover, Tile, Public, RateInput, Verdict, Avatar, Empty, Oops, Waiting, mark, useLoad, today } from '../../core/ui.jsx';
import { styleName } from '../lib/books.js';
import { authorOf, seriesOf, spread } from '../lib/taste.js';
import { shops } from '../lib/shops.js';
import { showAuthor } from './explore.jsx';
import { useDetails } from './details.js';

const W = APP.words;
function Actions({ t, onSeen }) {
  const e = myLib.value[t.k];
  return (
    <div class="acts">
      {['seen', 'doing', 'todo'].map((s) => <button key={s} aria-pressed={e?.s === s} onClick={() => { if (s === 'seen' && e?.s !== 'seen') onSeen(); mark(t, s); }}><Toggle n={W.icon[s]} on={e?.s === s} />{W.s[s]}</button>)}
      <button onClick={() => open({ v: 'reco', t })}><Icon n="recos" />Recommander</button>
    </div>
  );
}
/** Mon avis : s'ouvre sur place et ne bouge plus. Donner un avis marque le livre comme lu. */
function Review({ t, open: shown, onToggle }) {
  const e = myLib.value[t.k];
  const rate = (r) => setEntry(t, !e || e.s === 'todo' ? { s: 'seen', d: today(), r } : { r });
  return (
    <div class="mine">
      <button class="head" aria-expanded={shown} onClick={onToggle}>Mon avis{!shown && e?.r > 0 && <Verdict r={e.r} mine />}<Icon n="bas" s={20} /></button>
      {shown && <RateInput r={e?.r ?? 0} onRate={rate} />}
    </div>
  );
}
function Circle({ t }) {
  const rows = others.value.map((m) => [m, libs.value[m.id]?.[t.k]]).filter(([, e]) => e);
  return rows.length > 0 && <section><h2>Le groupe</h2><ul class="people">{rows.map(([m, e]) => <li key={m.id}><Avatar m={m} /><div><b>{m.name}</b>{e.r ? <Verdict r={e.r} /> : <span>{W.does[e.s]}</span>}</div></li>)}</ul></section>;
}
/** Le résumé à venir : la place qu'il prendra. */
const Lines = () => <section><h2>Résumé</h2><div class="bones lines" role="status" aria-label="Chargement">{Array(7).fill(0).map((_, i) => <i key={i} />)}</div></section>;
function Summary({ d }) {
  const [all, setAll] = useState(false), [room, setRoom] = useState(false), long = d.ov.length > 420;
  if (d.en && d.more && !room) setRoom(true); // le français va peut-être remplacer l'anglais : sa place est gardée, la suite ne bouge pas
  return (
    <section class={room ? 'room' : ''}><h2>Résumé{d.en && <small class="soft"> en anglais{d.more && ', recherche du français'}</small>}</h2>
      {d.ov ? <><p key={d.en ? 'en' : 'fr'} class={long && !all ? 'text clamp' : 'text'}>{d.ov}</p>{long && !all && <button class="link" onClick={() => setAll(true)}>Lire la suite</button>}</> : <p class="soft">{d.late ? 'Le résumé met trop de temps à arriver. Rouvre la fiche dans un moment.' : 'Pas de résumé pour ce livre'}</p>}</section>
  );
}
const date = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? new Date(`${d}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : d.slice(0, 4));
function Facts({ d, wait }) {
  const rows = [['Auteurs', d.authors?.length > 1 && d.authors.join(', ')], ['Première parution', d.y], ['Titre original', d.orig], ['Éditeur', d.publisher], ['Cette édition', d.edition && date(d.edition)], ['Pages', d.pages], ['ISBN', d.isbn]].filter(([, v]) => v);
  return (rows.length > 0 || wait) && <details class="fold"><summary>Détails<Icon n="bas" /></summary><dl>{rows.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl></details>;
}
const free = (o) => (myLib.value[o.k]?.s ?? 'todo') === 'todo';
/**
 * Une rangée d'idées, sans ce qui est déjà lu, variée en tête. Sa place est gardée pendant le chargement : elle ne pousse pas ce qu'on regarde en dessous.
 * Rien n'apparaît si rien n'est trouvé.
 */
function More({ title, t, load, id, group }) {
  const [list, err] = useLoad(async () => spread([(await load()).filter((o) => o.k !== t.k && free(o))], { group }).rows[0], [id]), rest = list?.filter(free);
  return !err && rest?.length !== 0 && <section><h2>{title}</h2><div class="rail">{rest ? rest.map((r) => <Tile key={r.k} t={r} mark={false} />) : [0, 1, 2, 3].map((n) => <span class="tile wait" key={n} />)}</div></section>;
}
export function TitleView({ t }) {
  const [d, done, err, retry] = useDetails(t), [review, setReview] = useState(false);
  // Ce que la liste savait s'affiche tout de suite. Ce qui manque a sa place gardée : rien ne pousse les boutons.
  // Sous le résumé, tout l'attend : sa hauteur n'est pas connue et les liens glisseraient sous le doigt.
  const x = d ?? t, told = d?.ov != null;
  return (
    <div class="film">
      <article class="screen title">
        <header class="float"><button onClick={back} aria-label="Fermer"><Icon n="croix" s={20} /></button></header>
        <div class="first">
          <div class="art"><Cover t={x} w={780} eager /></div>
          <div class="txt"><h1 class={t.ti.length > 20 ? 'long' : ''}>{t.ti}</h1>
          <p class="soft"><button class="name-link" onClick={() => showAuthor(t.au, x.ai)}>{t.au}</button></p>
          <div class="len"><span>{[x.y, x.pages && `${x.pages} pages`].filter(Boolean).join(' · ')}</span>{x.v && <Public v={x.v} />}</div>
          {!x.g?.length ? <div class="tags bones" aria-hidden="true">{!done && <><i /><i /></>}</div> : <ul class="tags">{x.g.map((g) => <li key={g}><button aria-label={`Explorer : ${styleName(g)}`} onClick={() => open({ v: 'style', id: g })}>{styleName(g)}</button></li>)}</ul>}
          <Actions t={x} onSeen={() => setReview(true)} />
          <Review t={x} open={review} onToggle={() => setReview(!review)} /></div>
        </div>
        <div class="rest">
          {err && <Oops err={err} retry={retry} />}
          <Circle t={t} />
          {told || err ? <>
            {!err && <Summary d={d} />}
            <section><h2>Où le trouver</h2><p class="chips">{[['Lire un extrait', x.extract], ...shops(x)].filter(([, u]) => u).map(([n, u]) => <a class="chip" key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p></section>
            <Facts d={x} wait={!done} />
            <More title="Du même auteur" t={t} id={t.au} group={seriesOf} load={async () => (await cat.author({ n: t.au, i: x.ai })).list} />
            {x.g?.[0] && <More title="Dans le même style" t={t} id={x.g[0]} group={authorOf} load={async () => (await cat.browse({ style: x.g[0] })).filter((o) => authorOf(o) !== authorOf(t))} />}
          </> : <Lines />}
        </div>
      </article>
    </div>
  );
}

export function AuthorView({ n, i }) {
  const [d, err, retry] = useLoad(() => cat.author({ n, i }), [n]), [max, setMax] = useState(30), [bad, setBad] = useState(false);
  const src = cat.face(d?.i ?? i);
  return (
    <div class="screen">
      <header class="bar"><button class="round" onClick={back} aria-label="Retour"><Icon n="dos" /></button></header>
      <div class="who">{src && !bad ? <img src={src} alt="" onError={() => setBad(true)} /> : <i>{n[0]}</i>}<h1>{n}</h1></div>
      {err ? <Oops err={err} retry={retry} /> : !d ? <Waiting /> : d.list.length ? <section><div class="grid">{d.list.slice(0, max).map((t) => <Tile key={t.k} t={t} />)}</div>
        {d.list.length > max && <button class="more" onClick={() => setMax(max + 30)}>Voir plus</button>}</section> : <Empty title="Rien ici" />}
    </div>
  );
}
