import { hush, say } from './snack.jsx';
import { signal, computed, effect, batch } from '@preact/signals';
import { APP } from '#app';
import * as real from '#catalog';
import { move, side } from './motion.js';

export const DEMO = import.meta.env.MODE === 'demo' || (!APP.firebase?.projectId && !import.meta.env.VITE_EMULATOR);
export const cat = DEMO ? (await import('#demo')) : real;
const backend = () => (DEMO ? import('./backend-demo.js') : import('./backend.js'));

const read = () => { try { return JSON.parse(localStorage.getItem(APP.id)) ?? {}; } catch { return {}; } };
const save = (v) => { try { localStorage.setItem(APP.id, JSON.stringify(v)); } catch { /* stockage privé */ } };
const rnd = (n) => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 224 && s.length < n) s += abc[b % 56];
  return s;
};
export const codeOf = (s) => (s.match(/(?:g=|^)([A-Za-z0-9]{22})(?![A-Za-z0-9])/) ?? [])[1] ?? null;

const boot = DEMO ? {} : read();
export const gid = signal(DEMO ? 'demo' : codeOf(location.hash.slice(1)) ?? boot.g ?? null);
export const meId = signal(DEMO ? 'a' : boot.g === gid.value ? boot.me ?? null : null);
export const group = signal(null);
export const libs = signal({});
export const recos = signal([]);
export const error = signal(null);
export const online = signal(navigator.onLine);

export const members = computed(() => Object.entries(group.value?.members ?? {}).map(([id, m]) => ({ id, ...m })).sort((a, b) => a.at - b.at));
export const me = computed(() => members.value.find((m) => m.id === meId.value) ?? null);
export const others = computed(() => members.value.filter((m) => m.id !== meId.value));
export const myLib = computed(() => libs.value[meId.value] ?? {});
export const who = (id) => members.value.find((m) => m.id === id) ?? { id, name: '?', color: 0 };
export const inbox = computed(() => recos.value.filter((r) => r.to.includes(meId.value) && !r.hide?.[meId.value]));
export const sent = computed(() => recos.value.filter((r) => r.from === meId.value && !r.hide?.[meId.value]));
export const unread = computed(() => inbox.value.filter((r) => !r.open?.[meId.value]).length);

let api = null;
addEventListener('online', () => { online.value = true; });
addEventListener('offline', () => { online.value = false; });

export async function start() {
  if (!gid.value) return;
  const b = await backend();
  api?.stop();
  api = b.connect(gid.value, (kind, data) => batch(() => {
    if (kind === 'group') { real.setKeys(data); group.value = data; error.value = null; }
    else if (kind === 'missing') { error.value = 'missing'; }
    else if (kind === 'error') { console.error(data); error.value ??= 'sync'; }
    else ({ libs, recos })[kind].value = data;
  }));
}
effect(() => {
  if (DEMO || !gid.value) return;
  save({ g: gid.value, me: meId.value });
  // Le code reste dans l'adresse : c'est elle que l'iPhone garde en ajoutant l'appli à l'écran d'accueil.
  if (codeOf(location.hash.slice(1)) !== gid.value) history.replaceState(history.state, '', `#g=${gid.value}`);
});

// Lien reçu alors que l'appli est déjà ouverte sur l'accueil : sans ça, seule l'adresse changerait.
addEventListener('hashchange', () => { const c = codeOf(location.hash.slice(1)); if (!DEMO && c && c !== gid.value && !meId.value) location.reload(); });

export async function createGroup(data) {
  const g = rnd(22);
  await (await backend()).createGroup(g, { ...data, members: {}, at: Date.now() });
  gid.value = g;
  await start();
}
export async function join(text) {
  const g = codeOf(text.trim());
  if (!g) return false;
  error.value = null; group.value = null; gid.value = g;
  await start();
  return true;
}
export function leave() {
  api?.stop();
  batch(() => { gid.value = null; meId.value = null; group.value = null; error.value = null; libs.value = {}; recos.value = []; stack.value = []; tab.value = APP.home; });
  save({}); history.replaceState(null, '', location.pathname); }
/** from : ce que la personne porte dans une autre appli. Sa couleur est gardée si personne ne l'a ici. */
export function addMe(name, from) {
  const id = `u${rnd(8)}`, used = members.value.map((m) => m.color);
  const color = [from?.color, 0, 1, 2, 3, 4, 5].find((c) => c != null && !used.includes(c)) ?? 0;
  api.group({ members: { [id]: { name, color, ...(from?.fond && { fond: from.fond }), at: Date.now() } } });
  meId.value = id;
}
export const saveMe = (patch) => api.group({ members: { [meId.value]: patch } });
export const saveGroup = (patch) => api.group(patch);

/** Ce qu'on stocke et synchronise d'un titre : sa clé, son titre et les champs choisis par l'appli. */
export const slim = (t) => Object.fromEntries(['k', 'ti', ...APP.fields].map((f) => [f, t[f] ?? null]));
export function setEntry(t, patch) {
  const old = myLib.value[t.k];
  api.entry(meId.value, t.k, patch && { ...old, ...patch, t: slim(t), at: old?.at ?? patch?.at ?? Date.now() });
}
/** back : ce que l'écran remet en place si on annule l'envoi. */
export function sendReco(t, to, msg, back) {
  const id = rnd(12), r = { from: meId.value, to, t: slim(t), msg, at: Date.now(), open: {} };
  api.reco(id, r); say('Reco envoyée', () => { hideReco(recos.value.find((x) => x.id === id) ?? { id, ...r })(true); back?.(); });
}
export const openReco = (r) => r.open?.[meId.value] || api.reco(r.id, { open: { [meId.value]: true } });
/** Retire une reco de ma liste. Si je l'ai envoyée, ceux qui ne l'ont pas encore ouverte ne la verront plus. */
function hideReco(r) {
  const ids = [meId.value, ...(r.from === meId.value ? r.to.filter((m) => !r.open?.[m] && !r.hide?.[m]) : [])];
  return (on) => api.reco(r.id, { hide: Object.fromEntries(ids.map((m) => [m, on])) });
}
export function dropReco(r) { const set = hideReco(r); set(true); say('Reco supprimée', () => set(false)); }

// Navigation : le bouton retour d'Android ferme l'écran du dessus.
export const tab = signal(APP.home);
export const stack = signal([]);
/** Sauts vers un onglet depuis un écran : de quoi revenir exactement où on était. */
export const trail = signal([]);
const push = () => { try { history.pushState({ d: stack.value.length, j: trail.value.length, i: (history.state?.i ?? 0) + 1 }, ''); } catch { /* cadre restreint */ } };
const KIND = { title: 'title', filter: 'sheet' };
const kindOf = (v) => KIND[v?.v] ?? 'push';
/** Retour : animé seulement si un écran s'ouvre ou se ferme. still : le téléphone anime déjà le geste lui-même. */
function land(d, j, still) {
  const was = stack.value.length, will = Math.min(d, (trail.value[j]?.stack ?? stack.value).length);
  if (still || was === will) settle(d, j);
  else if (will > was) move(`${kindOf(trail.value[j].stack.at(-1))}-in`, () => settle(d, j), true);
  else move(`${kindOf(stack.value.at(-1))}-out`, () => settle(d, j), true);
}
const settle = (d, j) => {
  const from = trail.value[j];
  if (from) { trail.value = trail.value.slice(0, j); from.undo(); tab.value = from.tab; }
  stack.value = (from?.stack ?? stack.value).slice(0, d);
};
export function open(view) { hush(); move(`${kindOf(view)}-in`, () => { stack.value = [...stack.value, view]; push(); }); }
/** Va sur un onglet en gardant l'écran courant derrière. undo : remet les filtres d'avant au retour. search : on entre dans la recherche. */
export function jump(to, label, undo, search = false) {
  trail.value = [...trail.value, { tab: tab.value, stack: stack.value, label, undo, search }];
  tab.value = to; stack.value = []; push(); scrollTo(0, 0);
}
export function back() {
  if (history.state?.d || (history.state?.j && trail.value.length)) history.back();
  else if (stack.value.length) land(stack.value.length - 1, trail.value.length);
  else if (trail.value.length) land(trail.value.at(-1).stack.length, trail.value.length - 1);
}
/** Barre du bas : on repart de zéro, sans laisser d'étapes à remonter derrière. */
export const tabOrder = []; // rempli au lancement
export function goTab(id) {
  side('dir', tabOrder.indexOf(tab.value), tabOrder.indexOf(id));
  tab.value = id; scrollTo(0, 0);
  if (trail.value.length) { trail.value = []; if (history.state?.i) history.go(-history.state.i); }
}
addEventListener('popstate', (e) => land(e.state?.d ?? 0, e.state?.j ?? 0, e.hasUAVisualTransition));
export function replaceTop(view) { stack.value = [...stack.value.slice(0, -1), view]; }
