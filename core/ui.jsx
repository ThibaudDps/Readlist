import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { APP } from '#app';
import { cat, myLib, setEntry, open, back } from './store.js';
import { say } from './snack.jsx';
import { side } from './motion.js';
import { LEVELS, level } from './levels.js';
import { AVATARS } from './avatars.jsx';
import { letter } from './letters.js';

const W = APP.words;
const PATHS = {
  chercher: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20',
  recos: 'M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4',
  livre: 'M12 6.8C10 5.2 7 4.7 3.5 5v13c3.5-.3 6.5.2 8.5 1.8 2-1.6 5-2.1 8.5-1.8V5C17 4.7 14 5.2 12 6.8zM12 6.8v13',
  signet: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4.2L6 20V5a1 1 0 0 1 1-1z',
  carteplus: 'M19 10V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M17.5 14v7M14 17.5h7',
  dos: 'M15 5l-7 7 7 7', bas: 'M7 10l5 5 5-5', croix: 'M6 6l12 12M18 6 6 18', coche: 'M5 12.5 10 17.5 19.5 7',
  crayon: 'M4.5 19.5l1-4.2L16.3 4.5a1.8 1.8 0 0 1 2.5 0l.7.7a1.8 1.8 0 0 1 0 2.5L8.7 18.5zM14.3 6.5l3.2 3.2',
  lien: 'M8 16 17 7M9 7h8v8',
  coeur: 'M12 20S4 15.2 4 9.4A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.4C20 15.2 12 20 12 20z',
  pouce: 'M7.5 11v9H5a1.2 1.2 0 0 1-1.2-1.2v-6.6A1.2 1.2 0 0 1 5 11zM7.5 11l3.8-7.2a2.4 2.4 0 0 1 2.4 2.4V9.4h4.4a2 2 0 0 1 2 2.3l-1 6.6A2 2 0 0 1 17 20H7.5',
};
PATHS.bof = PATHS.pouce;
/** Icônes pleines de la barre du bas. */
const SOLID = {
  explorer: 'M12 3.6 3.6 10.3V19A1.4 1.4 0 0 0 5 20.4h4.3v-5.6h5.4v5.6H19a1.4 1.4 0 0 0 1.4-1.4v-8.7z',
  recos: 'M19.6 3.6 3.4 9.8l6.2 3.1zM20.6 4.6 11.2 14.4l3.1 6.2z',
  biblio: 'M4 4.5h3.4v15H4zM9.6 4.5H13v15H9.6zM15.3 5.6l3.1-.8 3 14-3.1.8z',
};
export const Solid = ({ n }) => <svg data-n={n} class="icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><path d={SOLID[n]} /></svg>;
export const Icon = ({ n, s = 24 }) => (
  <svg data-n={n} class={n === 'bof' ? 'icon flip' : 'icon'} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[n]} /></svg>
);
/** En contour au repos, pleines une fois cochées : [forme, trait par-dessus]. */
const ON = {
  livre: [PATHS.livre, 'M12 7.6v11.4'], signet: [PATHS.signet, ''],
  carteplus: ['M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8.7 12.2l2.4 2.4 4.3-5'],
  coeur: [PATHS.coeur, ''], pouce: [PATHS.pouce, 'M7.5 11.6v7.8'], bof: [PATHS.pouce, 'M7.5 11.6v7.8'],
};
export const Toggle = ({ n, on, s = 24 }) => (!on ? <Icon n={n} s={s} /> : (
  <svg data-n={n} class={n === 'bof' ? 'icon flip' : 'icon'} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={ON[n][0]} fill="currentColor" stroke="currentColor" /><path pathLength="1" d={ON[n][1]} stroke="var(--hot-ink)" stroke-width="2" /></svg>
));
const Star = ({ on }) => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" class={on ? 'star on' : 'star'} aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" /></svg>
);
const comma = (v) => String(v).replace('.', ',');
/** Note du public sur 5. */
export const Public = ({ v }) => <p class="public" role="img" aria-label={`Note du public : ${comma(v)} sur 5`}><span>{[1, 2, 3, 4, 5].map((i) => <Star key={i} />)}<i style={`width:${v * 20}%`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} on />)}</i></span>{comma(v)}</p>;
/** Mon avis : un appui le donne, un second le retire. */
export const RateInput = ({ r, onRate }) => (
  <div class="rate" role="group" aria-label="Ton avis">
    {LEVELS.map((v) => <button key={v.lv} type="button" aria-pressed={level(r) === v.lv} onClick={() => onRate(level(r) === v.lv ? 0 : v.r)}><Toggle n={v.icon} on={level(r) === v.lv} s={22} />{v.me}</button>)}
  </div>
);
/** L'avis de quelqu'un d'autre : « a adoré ». */
export const Verdict = ({ r, mine }) => { const v = LEVELS[level(r) - 1]; return <span class="verdict"><Toggle n={v.icon} on s={15} />{mine ? v.me : v.other}</span>; };

/**
 * Avatar de l'appli, ou l'initiale en relief (en texte si son alphabet n'est pas dessiné).
 * fond 'c' : couleur du membre derrière ; absent : fond sombre, la couleur est dans le dessin. La première série garde son fond en couleur.
 */
export const drawing = (id) => APP.avatars[id] ?? APP.avatarsKept?.[id];
export function Avatar({ m, s = 36 }) {
  const first = !drawing(m.av) && AVATARS[m.av], d = drawing(m.av)?.[1] ?? letter(m.name);
  return <span class={`avatar c${m.color % 6}${first ? '' : m.fond === 'c' ? ' drawn full' : ' drawn'}`} style={`width:${s}px;height:${s}px;font-size:${s * 0.45}px`} aria-hidden="true">
    {first ? <svg viewBox="0 0 48 48" width="100%" height="100%">{first[1]}</svg> : d ? <svg viewBox="0 0 48 48" width="100%" height="100%" fill="currentColor"><path d={d} /></svg> : ([...m.name][0] ?? '?').toUpperCase()}</span>;
}

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** La meilleure image disponible, sinon la suivante, sinon une couverture dessinée. */
export function Cover({ t, w = 342, eager }) {
  const list = cat.cover(t, w), key = list.join();
  const [bad, setBad] = useState(0);
  useEffect(() => setBad(0), [key]);
  const next = () => setBad((n) => n + 1);
  // Open Library répond parfois par une image d'un pixel quand la couverture manque.
  // En grand, la petite image déjà chargée attend derrière : la couverture ne passe jamais par du vide.
  const small = w > 400 && !bad ? cat.cover(t)[0] : null;
  if (list[bad]) return <img class="cover" style={small && small !== list[bad] ? `background-image:url("${small}")` : undefined} src={list[bad]} alt={t.ti} loading={eager ? 'eager' : 'lazy'} draggable={false} onError={next} onLoad={(e) => e.target.naturalWidth < 10 && next()} />;
  const h = hash(t.k), long = t.ti.length > 20 || t.ti.split(' ').some((x) => x.length > 8);
  return <span class={`cover typo p${h % 6} s${(h >> 4) % 4}${long ? ' long' : ''}`} role="img" aria-label={t.ti}><i /><b>{t.ti}</b></span>;
}
/** Coche ou décoche un état. Toujours annulable : un avis peut être en jeu, et le titre peut quitter la liste. */
export function mark(t, s) {
  navigator.vibrate?.(15);
  const e = myLib.value[t.k], off = e?.s === s;
  setEntry(t, off ? null : { s, d: s === 'seen' ? e?.d ?? today() : null });
  say(off ? 'Retiré' : W.moved[s], () => setEntry(t, e ?? null));
}
/** Donne ou retire mon avis depuis la fiche : le titre devient terminé. */
export function opine(t, r) {
  const e = myLib.value[t.k];
  setEntry(t, !e || e.s === 'todo' ? { s: 'seen', d: today(), r } : { r });
  say(r ? 'Avis enregistré' : 'Avis retiré', () => setEntry(t, e ? { s: e.s, d: e.d ?? null, r: e.r ?? 0 } : null));
}
const label = (t) => `${t.ti}${t.au ? `, ${t.au}` : ''}`;
export const showTitle = (t) => open({ v: 'title', t });
/** Carte des listes : la couverture et deux boutons. Ni nom ni note. */
export function Tile({ t, onClick = () => showTitle(t), mark: marks = true }) {
  const e = myLib.value[t.k];
  return (
    <div class="tile">
      <button class="open" aria-label={label(t)} onClick={onClick}><Cover t={t} /></button>
      {marks && <div class="marks">{['seen', 'todo'].map((s) => (
        <button key={s} aria-label={`${W.s[s]} : ${t.ti}`} aria-pressed={e?.s === s} onClick={() => mark(t, s)}><Toggle n={W.icon[s]} on={e?.s === s} s={21} /></button>))}</div>}
    </div>
  );
}
/** Grande carte de l'accueil : note et nom posés sur l'image. */
export const Slide = ({ t, eager }) => (
  <div class="slide">
    <button class="open" aria-label={label(t)} onClick={() => showTitle(t)}><Cover t={t} w={500} eager={eager} /><b class="name">{t.ti}</b></button>
    {t.v && <span class="vote" role="img" aria-label={`Note du public : ${comma(t.v)} sur 5`}><Star on />{comma(t.v)}</span>}
  </div>
);
/** Onglets soulignés, le même sélecteur partout. items : [valeur, libellé, compteur?, compteur en jaune?] */
export const Tabs = ({ items, value, onChange }) => (
  <div class="kinds">{items.map(([k, n, c, hot]) => <button key={k} aria-pressed={value === k} onClick={() => { const at = (v) => items.findIndex((i) => i[0] === v); side('sub', at(value), at(k)); onChange(k); }}>{n}{c != null && <span class={hot ? 'hot' : ''}>{c}</span>}</button>)}<Ink at={value} /></div>
);
/** Le trait sous l'onglet actif. Suit aussi les compteurs et l'arrivée de la police, qui changent les largeurs. */
function Ink({ at }) {
  const el = useRef();
  const place = () => { const b = el.current?.parentNode.querySelector('[aria-pressed=true]'); if (b) { el.current.style.width = `${b.offsetWidth}px`; el.current.style.translate = `${b.offsetLeft}px`; } };
  useLayoutEffect(place, [at]);
  useEffect(() => { const ro = new ResizeObserver(place); for (const c of el.current.parentNode.children) if (c !== el.current) ro.observe(c); return () => ro.disconnect(); }, []);
  return <em class="ink" ref={el} />;
}
export const Waiting = ({ n = 6 }) => <div class="grid">{Array(n).fill(0).map((_, i) => <span class="tile wait" key={i} />)}</div>;
export const Mark = () => <span class="logo-app" dangerouslySetInnerHTML={{ __html: APP.logo }} />;
export const Empty = ({ title, children }) => <div class="empty"><h2>{title}</h2>{children}</div>;
export const Oops = ({ err, retry }) => <Empty title={navigator.onLine ? err?.status === 429 ? 'Trop de demandes, attends un instant' : 'Le catalogue ne répond pas' : 'Hors ligne'}><button class="ghost" onClick={retry}>Réessayer</button></Empty>;

/** Charge une donnée asynchrone : [valeur, erreur, recharger]. */
export function useLoad(fn, deps) {
  const [s, set] = useState({}), [n, again] = useState(0);
  useEffect(() => {
    let live = true;
    set({});
    fn().then((v) => live && set({ v }), (e) => live && set({ e }));
    return () => { live = false; };
  }, [...deps, n]);
  return [s.v, s.e, () => again(n + 1)];
}
/** Charge une liste page par page ; « Voir plus » ajoute la suite. */
export function usePages(load, key) {
  const [s, set] = useState({ key: null, list: null, page: 0, end: false, err: null, busy: false }), run = useRef(0);
  const more = async (page, old) => {
    const id = ++run.current;
    set({ key, list: old, page: page - 1, end: false, err: null, busy: true });
    try {
      const got = await load(page), known = new Set((old ?? []).map((t) => t.k)), add = got.filter((t) => !known.has(t.k));
      if (id === run.current) set({ key, list: [...(old ?? []), ...add], page, end: !add.length, err: null, busy: false });
    } catch (err) { if (id === run.current) set({ key, list: old, page: page - 1, end: false, err, busy: false }); }
  };
  useEffect(() => { more(1, null); }, [key]);
  return { ...s, list: s.key === key ? s.list : null, next: () => more(s.page + 1, s.list) };
}

/** Filtres : defs = { clé: [nom, () => [[choix, actif, appliquer]]] }, chips = [[clé, valeur active ou faux]]. */
export const Filters = ({ defs, chips }) => (
  <div class="chips scroll">{chips.map(([k, on]) => <button key={k} class="chip" aria-pressed={Boolean(on)} aria-label={`${defs[k][0]} ${on || ''}`} onClick={() => open({ v: 'filter', id: k, def: defs[k] })}>{on || defs[k][0]}<Icon n="bas" s={18} /></button>)}</div>
);
export const FilterView = ({ def: [name, choices] }) => (
  <div class="low" onClick={(e) => e.target === e.currentTarget && back()}>
    <div class="panel" role="dialog" aria-label={name}><h2>{name}</h2><div class="chips">{choices().map(([n, on, go]) => <button class="chip" key={n} aria-pressed={on} onClick={() => { go(); back(); }}>{n}</button>)}</div></div>
  </div>
);
export const ago = (ms) => {
  const d = Math.round((Date.now() - ms) / 864e5);
  return d < 1 ? "aujourd'hui" : d === 1 ? 'hier' : d < 7 ? `il y a ${d} jours` : new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
