// Recos entre membres : reçues, envoyées, et l'écran d'envoi.
import { useState } from 'preact/hooks';
import { APP } from '#app';
import { inbox, sent, dropReco, meId, me, who, libs, openReco, others, sendReco, back, replaceTop } from './store.js';
import { Icon, Tile, Cover, Avatar, Verdict, Empty, showTitle, ago } from './ui.jsx';

const W = APP.words;
function Status({ r, m }) {
  const e = libs.value[m]?.[r.t.k], n = who(m).name;
  if (!e) return <li>{n} {r.open?.[m] ? "l'a ouverte" : "ne l'a pas encore ouverte"}</li>;
  return <li><b>{n}</b> {e.r ? <Verdict r={e.r} /> : W.does[e.s]}</li>;
}
function Reco({ r }) {
  const mine = r.from === meId.value;
  const go = () => { if (!mine) openReco(r); showTitle(r.t); };
  return (
    <li class={!mine && !r.open?.[meId.value] ? 'reco new' : 'reco'}>
      <Tile t={r.t} onClick={go} mark={!mine} />
      <div>
        <p class="from">{mine ? <>À {names(r.to)}</> : <><Avatar m={who(r.from)} s={26} />{who(r.from).name}</>}<span class="soft">{ago(r.at)}</span></p>
        <button class="drop" aria-label={`Supprimer la reco : ${r.t.ti}`} onClick={() => dropReco(r)}><Icon n="croix" s={18} /></button>
        <h3><button onClick={go}>{r.t.ti}</button></h3>
        {r.t.au && <p class="soft">{r.t.au}</p>}
        {r.msg && <blockquote>{r.msg}</blockquote>}
        {mine && <ul class="status">{r.to.map((m) => <Status key={m} r={r} m={m} />)}</ul>}
      </div>
    </li>
  );
}
const names = (ids) => new Intl.ListFormat('fr').format(ids.map((i) => who(i).name));
export function Exchanged({ side }) {
  const list = side === 'in' ? inbox.value : sent.value;
  return list.length ? <ul class="recos">{list.map((r) => <Reco key={r.id} r={r} />)}</ul> : <Empty title={side === 'in' ? 'Aucune reco reçue' : 'Rien envoyé'} />;
}

export function RecoView({ t }) {
  const [to, setTo] = useState([]), [msg, setMsg] = useState(''), [done, setDone] = useState(false);
  const flip = (id) => setTo(to.includes(id) ? to.filter((x) => x !== id) : [...to, id]);
  const text = `${me.value.name} te recommande « ${t.ti} »${t.au ? ` de ${t.au}` : ''}.${msg.trim() ? ` ${msg.trim()}` : ''} Regarde dans ${APP.name}.`;
  if (done) return (
    <div class="screen sheet done"><Cover t={t} /><h1>Envoyé à {names(to)}</h1>
      {navigator.share && <button class="big" onClick={() => navigator.share({ text }).catch(() => {})}><Icon n="recos" />Prévenir par message</button>}
      <button class="ghost" onClick={back}>Terminé</button></div>
  );
  return (
    <form class="screen sheet" onSubmit={(e) => { e.preventDefault(); setDone(true); sendReco(t, to, msg.trim(), () => setDone(false)); }}>
      <header class="bar"><button type="button" class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <div class="hero small"><Cover t={t} /><div><h1>Recommander</h1><p class="soft">{t.ti}</p></div></div>
      {others.value.length === 0 ? <div class="empty"><h2>Tu es seul ici</h2><button type="button" class="ghost" onClick={() => replaceTop({ v: 'me' })}>Inviter</button></div> : <>
        <ul class="pick">{others.value.map((m) => {
          const e = libs.value[m.id]?.[t.k];
          return <li key={m.id}><button type="button" aria-pressed={to.includes(m.id)} onClick={() => flip(m.id)}><Avatar m={m} s={36} /><b>{m.name}</b><span>{e ? W.already[e.s] : ''}</span><i>{to.includes(m.id) && <Icon n="coche" s={18} />}</i></button></li>;
        })}</ul>
        <label class="field">Un mot<textarea id="mot" rows="3" maxLength={280} value={msg} placeholder="Facultatif" onInput={(e) => setMsg(e.target.value)} /></label>
        <button class="big" disabled={!to.length}>Envoyer</button></>}
    </form>
  );
}
