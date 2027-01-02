// Catalogue réel. Open Library (sans clé) : styles, auteurs, popularité, une fiche par œuvre.
// Google Livres (clé du groupe, 1 000 demandes par jour) : résumés français et parutions récentes.
import { cached } from '../../core/cache.js';
import { KINDS, STYLES, french, fromGoogle, keyOf, listGoogle, listOL, norm, ofKind, ofStyle, thin, peopleIn, plain, relevant, unique, weave } from './books.js';

const D = 864e5, LIMIT = 24;
let key = null;
export const setKeys = (group) => { key = group.gbooks || null; };

async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  return r.json();
}
// Open Library demande de ne pas dépasser une requête par seconde.
let turn = Promise.resolve(), last = 0;
const ol = (path, params, tries = 2) => {
  const go = turn.then(async () => { const wait = last + 1000 - Date.now(); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); last = Date.now(); });
  turn = go;
  // Il répond parfois 503 quand il est chargé : on insiste deux fois avant d'abandonner.
  return go.then(() => json(`https://openlibrary.org${path}${params ? `?${new URLSearchParams(params)}` : ''}`))
    .catch((e) => { if (!tries || !(e.status === 429 || e.status >= 500)) throw e; return new Promise((r) => setTimeout(r, 1500)).then(() => ol(path, params, tries - 1)); });
};
const FIELDS = 'key,title,author_name,author_key,author_alternative_name,first_publish_year,cover_i,subject,ratings_average,ratings_count,editions,editions.key,editions.title,editions.cover_i,editions.language';
const works = async (q, opt) => (await ol('/search.json', { q, lang: 'fr', fields: FIELDS, limit: LIMIT, ...opt })).docs;
const google = (path, params, k = key) => json(`https://www.googleapis.com/books/v1/volumes${path}?${new URLSearchParams({ ...params, key: k })}`);
const volumes = async (q, max = 20) => (await google('', { q, langRestrict: 'fr', printType: 'books', maxResults: max })).items ?? [];
const quote = (s) => `"${s.replace(/["\\]/g, ' ').trim()}"`;

export const checkKey = (k) => google('', { q: 'zola', maxResults: 1 }, k).then(() => true, (e) => { if ([400, 403].includes(e.status)) return false; throw e; });

/** Images possibles, de la plus belle à la plus sûre. */
export function cover(t, w = 342) {
  if (!t.p) return [];
  const id = t.p.slice(1);
  if (t.p[0] === 'o') return [`https://covers.openlibrary.org/b/id/${id}-${w > 200 ? 'L' : 'M'}.jpg?default=false`];
  const g = `https://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&source=gbs_api`;
  return [`${g}&zoom=1&fife=w${w > 400 ? 800 : 400}`, `${g}&zoom=1`];
}
export const face = (i) => (i ? `https://covers.openlibrary.org/a/olid/${i}-M.jpg?default=false` : null);

/** Deux catalogues en parallèle : l'un peut manquer, pas les deux. */
async function both(a, b) {
  const r = await Promise.allSettled([a, b]);
  if (r[1].status === 'rejected' && !r[0].value?.length) throw r[1].reason;
  return r.map((x) => x.value ?? []);
}
export const search = (q) => cached(`q:${Boolean(key)}:${norm(q)}`, D, async () => {
  const [g, o] = await both(key ? volumes(q).then(listGoogle) : [], works(q.replace(/[:"()[\]{}^~*?\\/]/g, ' ')).then(listOL));
  // Open Library compte une traduction anglaise comme une œuvre à part : les éditions françaises passent devant.
  const titles = weave(g, relevant([...o.filter((t) => t.fr), ...o.filter((t) => !t.fr)], q));
  return { titles, people: peopleIn(titles, q) };
});

const SORT = { popular: 'readinglog', best: 'rating', recent: 'new' };
const any = (f, l) => `${f}:(${l.map(quote).join(' OR ')})`;
/** Livres, BD ou mangas qui existent en français, par style et par année : la clé de la liste et de quoi la charger. */
export function listing({ kind, style, from, to, sort = 'popular', page = 1 }) {
  const k = KINDS.find((x) => x.id === (kind ?? style)) ?? KINDS[0], s = STYLES.find((x) => x.id === style && x.id !== k.id), year = new Date().getFullYear();
  const drawn = k.sure && STYLES.find((x) => x.id === k.id);
  const q = ['language:fre',
    drawn && `(${any('publisher', k.sure)} OR (${any('subject', drawn.q)} AND ${any('publisher', k.mixed)}))${k.id === 'bd' ? ' NOT subject:"manga"' : ''}`,
    s && `subject:(${s.q.map(quote).join(' OR ')})${s.no ? ` NOT subject:(${s.no.map(quote).join(' OR ')})` : ''}`,
    (from || to || sort === 'recent') && `first_publish_year:[${from ?? '*'} TO ${Math.min(to ?? year, year)}]`,
    sort === 'recent' && 'readinglog_count:[3 TO *]'].filter(Boolean).join(' ');
  return {
    key: `b2:${q}:${sort}:${page}`,
    load: async () => {
      const list = listOL(await works(q, { sort: SORT[sort], page, ...((s || drawn) && { limit: drawn ? 100 : 50 }) }));
      if (drawn) return thin(ofKind(list, k.id), true);
      return ofKind(s ? ofStyle(list, s) : list, 'livre');
    },
  };
}
// Open Library met jusqu'à dix secondes à répondre : les premières listes sont livrées avec l'appli (npm run depart).
let first;
const starter = () => (first ??= fetch('depart.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
export const browse = (opt) => { const { key: k, load } = listing(opt); return cached(k, 7 * D, load, starter().then((l) => l[k])); };
/** Parus depuis moins de trois ans et déjà très lus. */
export const fresh = async ({ kind, style }) => (await browse({ kind, style, from: new Date().getFullYear() - 2 })).filter((t) => t.p).slice(0, 10);

/** Un auteur et ses livres, les plus lus d'abord. */
export const author = ({ n, i }) => cached(`a1:${Boolean(key)}:${norm(n)}`, 7 * D, async () => {
  const who = i ? `author_key:${i}` : `author:${quote(n)}`;
  const french = works(`${who} language:fre`, { sort: 'readinglog', limit: 60 }).then(async (d) => (d.length ? d : works(who, { sort: 'readinglog', limit: 60 })));
  const same = (t) => norm(t.au).split(' ').sort().join() === norm(n).split(' ').sort().join();
  const [g, o] = await both(key ? volumes(`inauthor:${quote(n)}`, 40).then((v) => listGoogle(v).filter(same)) : [], french.then(listOL));
  return { n, i: i ?? o.find(same)?.ai ?? null, list: unique([...o, ...g]) };
});

const googleOf = (t) => (!key ? null : cached(`g1:${t.k}`, 30 * D, async () => {
  const own = t.gi ? await google(`/${t.gi}`, {}) : null;
  if (own?.volumeInfo.description) return own;
  const all = await volumes(`intitle:${quote(t.ti)} inauthor:${quote(t.au)}`, 10);
  const same = all.filter((v) => keyOf(fromGoogle(v).ti, t.au) === t.k);
  return [...same].sort((a, b) => (b.volumeInfo.description?.length ?? 0) - (a.volumeInfo.description?.length ?? 0))[0] ?? own;
}));
const openOf = (t) => cached(`o1:${t.k}`, 30 * D, async () => {
  const docs = await works(t.w ? `key:"/works/${t.w}"` : `title:${quote(t.ti)} author:${quote(t.au)}`, { limit: 5 });
  return t.w ? docs[0] ?? null : docs.find((d) => listOL([d])[0]?.k === t.k) ?? null;
});
const blurb = (w) => cached(`t1:${w}`, 30 * D, async () => { const d = (await ol(`/works/${w}.json`)).description; return (d?.value ?? d ?? '').split(/\n-{3,}|\n\(\[source/i)[0].trim(); });

/** Attente au plus, en ms. Passé ce temps on fait sans ; la réponse, gardée sur le téléphone, servira à la prochaine ouverture. */
export const PATIENCE = { google: 4000, work: 10000, blurb: 10000 };
const within = (p, ms) => { let id; return Promise.race([Promise.resolve(p).then((v) => ({ v }), (err) => ({ err })), new Promise((ok) => { id = setTimeout(ok, ms, { late: true }); })]).finally(() => clearTimeout(id)); };
/** La fiche avec ce qui est arrivé : t, le livre touché ; vol, sa réponse de Google ; work, celle d'Open Library. */
function sheet(t, vol, work) {
  const i = vol?.volumeInfo ?? {}, base = work ? listOL([work])[0] : null, g = vol ? fromGoogle(vol) : null;
  return {
    ...t, // le titre et la clé restent ceux de la carte touchée
    ai: t.ai ?? base?.ai ?? null, y: base?.y ?? t.y ?? g?.y ?? null, p: t.p ?? base?.p ?? g?.p ?? null,
    g: t.g?.length ? t.g : base?.g?.length ? base.g : g?.g ?? [], w: t.w ?? base?.w ?? null, gi: t.gi ?? vol?.id ?? null,
    v: base?.v ?? t.v ?? g?.v ?? null,
    authors: i.authors ?? work?.author_name?.slice(0, 4) ?? [t.au], pages: i.pageCount || null,
    publisher: i.publisher ?? null, edition: i.publishedDate ?? null, isbn: i.industryIdentifiers?.find((x) => x.type === 'ISBN_13')?.identifier ?? null,
    orig: work && norm(work.title) !== norm(t.ti) ? work.title : null,
    extract: vol && ['PARTIAL', 'ALL_PAGES'].includes(vol.accessInfo?.viewability) ? i.previewLink?.replace(/^http:/, 'https:') ?? null : null,
  };
}
/**
 * La fiche, chaque source à son rythme : onPart reçoit ce qui est connu, dès que c'est connu. ov absent : le résumé n'est pas encore là.
 * late : une source n'a pas répondu à temps. Échoue seulement si aucune n'a répondu.
 */
export async function details(t, onPart) {
  let vol = null, work = null, text = {};
  const give = (more) => { text = { ...text, ...more }; const d = { ...sheet(t, vol, work), ...text }; onPart?.(d); return d; };
  const say = (ov) => give({ ov, en: Boolean(ov) && !french(ov) });
  // Sans clé Google, le résumé passe devant dans la file d'Open Library (une demande par seconde) : c'est lui qu'on attend à l'écran.
  const soon = !key && t.w ? within(blurb(t.w), PATIENCE.blurb) : null;
  const first = within(googleOf(t), PATIENCE.google).then((r) => { vol = r.v ?? null; const ov = plain(vol?.volumeInfo.description); if (ov) say(ov); else give(); return r; });
  const other = within(openOf(t), PATIENCE.work).then((r) => { work = r.v ?? null; give(); return r; });
  // Google n'a pas de résumé : celui d'Open Library, sans attendre sa fiche quand la carte donne déjà l'œuvre.
  const blurbed = first.then(async () => {
    if (text.ov) return {};
    if (soon) return soon;
    const w = t.w ?? ((await other).v ? sheet(t, null, work).w : null);
    return w ? within(blurb(w), PATIENCE.blurb) : {};
  }).then((r) => { if (r.v) say(r.v); return r; });
  const [a, b, c] = await Promise.all([first, other, blurbed]);
  if (!text.ov && !c.v && !vol && !work) throw a.err ?? b.err ?? c.err ?? new Error('trop long');
  const late = !text.ov && !c.v && [a, b, c].some((r) => r.late || r.err);
  return text.ov ? give() : give({ late, ov: c.v ?? '', en: Boolean(c.v) && !french(c.v) });
}
