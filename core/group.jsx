import { useEffect, useRef, useState } from 'preact/hooks';
import { guestOf, namesake } from './links.js';
import { OtherApps } from './apps.jsx';
import { APP } from '#app';
import { DEMO, cat, group, gid, me, meId, members, addMe, saveMe, saveGroup, createGroup, join, leave, back } from './store.js';
import { say } from './snack.jsx';
import { AVATARS } from './avatars.jsx';
import { Icon, Avatar, Mark, drawing } from './ui.jsx';

const link = () => `${location.origin}${location.pathname}#g=${gid.value}`;
const invite = async () => {
  const text = `Rejoins « ${group.value.name} » sur ${APP.name} : ${link()}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(link()); say('Lien copié'); } } catch { /* annulé */ }
};

export function Welcome() {
  const [mode, setMode] = useState(null), [v, set] = useState({ name: '', code: '' }), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const on = (k) => ({ id: k, value: v[k], onInput: (e) => set({ ...v, [k]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault(); setMsg(''); setBusy(true);
    try {
      if (mode === 'join') { if (!(await join(v.code))) setMsg("Ce lien n'est pas complet. Copie-le en entier."); }
      else await createGroup({ name: v.name.trim() });
    } catch (x) { console.error(x); setMsg('Impossible de joindre le serveur. Vérifie la connexion et réessaie.'); }
    setBusy(false);
  };
  return (
    <div class="screen welcome">
      <Mark /><h1>{APP.name}</h1><p class="lead">{APP.tagline}</p>
      {!mode ? <><button class="big" onClick={() => setMode('join')}>J'ai une invitation</button><button class="ghost" onClick={() => setMode('new')}>Créer le groupe</button></>
        : <form onSubmit={submit}>
          {mode === 'join' ? <label class="field">Lien d'invitation<input {...on('code')} required autocomplete="off" placeholder="Colle le lien reçu" /></label>
            : <label class="field">Nom du groupe<input {...on('name')} required maxLength={30} placeholder={APP.groupHint} /></label>}
          {msg && <p class="error" role="alert">{msg}</p>}
          <button class="big" disabled={busy}>{busy ? 'Un instant…' : mode === 'join' ? 'Rejoindre' : 'Créer'}</button><button type="button" class="link" onClick={() => setMode(null)}>Retour</button>
        </form>}
    </div>
  );
}
export function WhoAreYou() {
  const [name, setName] = useState('');
  // Arrivée depuis une autre appli : prénom et couleur déjà connus, à confirmer.
  const [guest, setGuest] = useState(() => { const g = guestOf(location.hash); return g && { ...g, same: namesake(g.name, members.value) }; });
  if (guest) return (
    <div class="screen welcome"><Mark /><h1>{guest.same ? "C'est toi ?" : `${group.value.name} est ici aussi`}</h1><p class="lead">{guest.same ? group.value.name : APP.tagline}</p>
      <p class="guest"><Avatar m={guest.same ?? guest} s={48} /><b>{guest.same?.name ?? guest.name}</b></p>
      <button class="big" onClick={() => { if (guest.same) meId.value = guest.same.id; else addMe(guest.name, guest); }}>Entrer</button><button class="link" onClick={() => setGuest(null)}>Ce n'est pas moi</button></div>
  );
  return (
    <div class="screen welcome"><h1>Qui es-tu ?</h1><p class="lead">{group.value.name}</p>
      {members.value.length > 0 && <ul class="pick">{members.value.map((m) => <li key={m.id}><button onClick={() => { meId.value = m.id; }}><Avatar m={m} s={36} /><b>{m.name}</b></button></li>)}</ul>}
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) addMe(name.trim()); }}>
        <label class="field">{members.value.length ? 'Nouveau' : 'Ton prénom'}<input id="prenom" value={name} maxLength={20} required autocomplete="given-name" placeholder="Prénom" onInput={(e) => setName(e.target.value)} /></label>
        <button class="big">Entrer</button></form></div>
  );
}

/** Clé d'API du groupe : vérifiée avant d'être enregistrée. */
function KeyField({ k: { id, label, help } }) {
  const [v, set] = useState(group.value[id] ?? ''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setMsg('');
    try {
      if (v.trim() && !(await cat.checkKey(v.trim()))) setMsg('Clé refusée. Vérifie le copier-coller.');
      else { const old = group.value[id] ?? '', key = v.trim(); saveGroup({ [id]: key }); say('Enregistré', key !== old && (() => { saveGroup({ [id]: old }); set(old); })); }
    } catch { setMsg('Vérification impossible. Réessaie dans un instant.'); }
    setBusy(false);
  };
  return <><label class="field">{label}<input id="cle" value={v} autocomplete="off" onInput={(e) => set(e.target.value)} /><small>{help}</small></label>
    {msg && <p class="error" role="alert">{msg}</p>}
    <button class="ghost" disabled={busy} onClick={save}>Enregistrer</button></>;
}
/** Nom modifiable sur place : enregistré en quittant le champ, avec Entrée, ou en fermant l'écran. Vidé, il reprend l'ancien. pen : du texte avec un crayon, qui devient un champ au même endroit.
    Le champ est toujours là, invisible : sur iPhone, le clavier ne s'ouvre que si le doigt touche un vrai champ. */
function NameField({ id, label, value, max, save, pen }) {
  const [v, set] = useState(value), now = useRef(), el = useRef();
  now.current = () => { const t = v.trim(); if (!t) set(value); else if (t !== value) { save(t); say('Enregistré', () => save(value)); } };
  useEffect(() => { if (document.activeElement !== el.current) set(value); }, [value]); // changé par quelqu'un d'autre
  useEffect(() => () => now.current(), []);
  return <label class={pen ? 'field rename' : 'field'}>{pen ? <span><b>{v.trim() || value}</b><Icon n="crayon" s={20} /></span> : label}<input id={id} aria-label={pen && label} ref={el} value={v} maxLength={max} autocomplete="off" enterkeyhint="done" onInput={(e) => set(e.target.value)} onBlur={() => now.current()} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} /></label>;
}
export function MeView() {
  const [sure, setSure] = useState(false), [faces, setFaces] = useState(false);
  const [old] = useState(() => { const id = me.value.av, a = !APP.avatars[id] && (drawing(id) ?? AVATARS[id]); return a ? [[id, a]] : []; }); // un avatar qui n'est plus proposé le reste à qui l'avait
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const m = me.value;
  return (
    <div class="screen sheet"><header class="bar"><button class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <section class="you">
        <button class="face" aria-expanded={faces} aria-label="Changer d'avatar" onClick={() => setFaces(!faces)}><Avatar m={m} s={88} /><small>{faces ? 'Terminé' : 'Changer'}</small></button>
        {faces && <div class="faces-pick">
          <div class="swatches" role="group" aria-label="Couleur">{[0, 1, 2, 3, 4, 5].map((c) => <button key={c} class={`c${c}`} aria-label={`Couleur ${c + 1}`} aria-pressed={m.color % 6 === c} onClick={() => saveMe({ color: c })} />)}</div>
          <div class={AVATARS[m.av] ? 'backs off' : 'backs'} role="group" aria-label="Fond">{[[null, 'Fond sombre'], ['c', 'Fond en couleur']].map(([f, n]) => <button key={n} class="chip" aria-pressed={(m.fond ?? null) === f} onClick={() => saveMe({ fond: f })}>{n}</button>)}</div>
          <div class="ava" role="group" aria-label="Avatar">{[[null, ['Initiale']], ...old, ...Object.entries(APP.avatars)].map(([id, [n]]) => <button key={id} aria-label={n} aria-pressed={(m.av ?? null) === id} onClick={() => saveMe({ av: id })}><Avatar m={{ ...m, av: id }} s={56} /></button>)}</div>
        </div>}
        <NameField id="mon-prenom" label="Prénom" value={m.name} max={20} save={(name) => saveMe({ name })} />
      </section>
      <section><h2>Mon groupe</h2>
        <NameField id="nom-groupe" label="Nom du groupe" pen value={group.value.name} max={30} save={(name) => saveGroup({ name })} />
        <ul class="people">{members.value.map((x) => <li key={x.id}><Avatar m={x} /><b>{x.name}</b>{x.id === m.id && <span class="soft">toi</span>}</li>)}</ul>
        {!DEMO && <><button class="big" onClick={invite}>Inviter</button>
          {sure ? <div class="leave" role="alert"><p>Quitter sur ce téléphone ? Tes listes restent dans le groupe. Il faudra le lien d'invitation pour revenir.</p><button class="ghost" onClick={() => setSure(false)}>Rester</button><button class="ghost bad" onClick={leave}>Quitter</button></div>
            : <button class="ghost bad" onClick={() => setSure(true)}>Quitter le groupe</button>}</>}</section>
      <OtherApps />
      {!DEMO && <details class="fold"><summary>Réglages<Icon n="bas" /></summary>
        {APP.key && <KeyField k={APP.key} />}
        {!app && <p class="soft">{ios ? 'Installer : dans Safari, Partager puis « Sur l’écran d’accueil ».' : 'Installer : menu de Chrome, puis « Ajouter à l’écran d’accueil ».'}</p>}</details>}
      <footer class="soft">{DEMO ? APP.demoNote : APP.credits}</footer>
    </div>
  );
}
