import { useState } from 'preact/hooks';
import { APP } from '#app';
import { DEMO, cat, group, gid, me, meId, members, addMe, saveMe, saveGroup, createGroup, join, leave, back, say } from './store.js';
import { AVATARS } from './avatars.jsx';
import { Icon, Avatar, Mark } from './ui.jsx';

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
      else { saveGroup({ [id]: v.trim() }); say('Enregistré'); }
    } catch { setMsg('Vérification impossible. Réessaie dans un instant.'); }
    setBusy(false);
  };
  return <><label class="field">{label}<input id="cle" value={v} autocomplete="off" onInput={(e) => set(e.target.value)} /><small>{help}</small></label>
    {msg && <p class="error" role="alert">{msg}</p>}
    <button class="ghost" disabled={busy} onClick={save}>Enregistrer</button></>;
}
export function MeView() {
  const [name, setName] = useState(me.value.name), [sure, setSure] = useState(false), [faces, setFaces] = useState(false);
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const m = me.value;
  return (
    <div class="screen sheet"><header class="bar"><button class="round" onClick={back} aria-label="Fermer"><Icon n="croix" /></button></header>
      <section class="you">
        <button class="face" aria-expanded={faces} aria-label="Changer d'avatar" onClick={() => setFaces(!faces)}><Avatar m={m} s={88} /><small>{faces ? 'Terminé' : 'Changer'}</small></button>
        {faces && <div class="faces-pick">
          <div class="swatches" role="group" aria-label="Couleur">{[0, 1, 2, 3, 4, 5].map((c) => <button key={c} class={`c${c}`} aria-label={`Couleur ${c + 1}`} aria-pressed={m.color % 6 === c} onClick={() => saveMe({ color: c })} />)}</div>
          <div class="ava" role="group" aria-label="Avatar">{[[null, ['Initiale']], ...Object.entries(AVATARS)].map(([id, [n]]) => <button key={n} aria-label={n} aria-pressed={(m.av ?? null) === id} onClick={() => saveMe({ av: id })}><Avatar m={{ ...m, av: id }} s={56} /></button>)}</div>
        </div>}
        <label class="field">Prénom<input id="mon-prenom" value={name} maxLength={20} onInput={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== m.name && saveMe({ name: name.trim() })} /></label>
      </section>
      <section><h2>Mon groupe</h2>
        <p class="soft">{group.value.name}</p>
        <ul class="people">{members.value.map((x) => <li key={x.id}><Avatar m={x} /><b>{x.name}</b>{x.id === m.id && <span class="soft">toi</span>}</li>)}</ul>
        {!DEMO && <><button class="big" onClick={invite}>Inviter</button>
          {sure ? <div class="leave" role="alert"><p>Quitter sur ce téléphone ? Tes listes restent dans le groupe. Il faudra le lien d'invitation pour revenir.</p><button class="ghost" onClick={() => setSure(false)}>Rester</button><button class="ghost bad" onClick={leave}>Quitter</button></div>
            : <button class="ghost bad" onClick={() => setSure(true)}>Quitter le groupe</button>}</>}</section>
      {!DEMO && <details class="fold"><summary>Réglages<Icon n="bas" /></summary>
        {APP.key && <KeyField k={APP.key} />}
        {!app && <p class="soft">{ios ? 'Installer : dans Safari, Partager puis « Sur l’écran d’accueil ».' : 'Installer : menu de Chrome, puis « Ajouter à l’écran d’accueil ».'}</p>}</details>}
      <footer class="soft">{DEMO ? APP.demoNote : APP.credits}</footer>
    </div>
  );
}
