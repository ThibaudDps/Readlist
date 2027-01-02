// Catalogue réel. Open Library (sans clé) : styles, auteurs, popularité, une fiche par œuvre.
// Google Livres (clé du groupe, 1 000 demandes par jour) : résumés français et parutions récentes.
import { cached, peek } from '../../core/cache.js';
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
// Google répond parfois 503 sans raison : on redemande une fois.
const google = (path, params, k = key, tries = 1) => json(`https://www.googleapis.com/books/v1/volumes${path}?${new URLSearchParams({ ...params, key: k })}`)
  .catch((e) => { if (!tries || !(e.status >= 500)) throw e; return new Promise((r) => setTimeout(r, 800)).then(() => google(path, params, k, tries - 1)); });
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

const told = (v) => plain(v?.volumeInfo.description);
/**
 * Le livre chez Google, de préférence une édition au résumé français. Son sous-titre est à part chez Google, pas chez Open Library.
 * g1 : ce qui a été gardé avant la 0.9.4, quand une fiche anglaise suffisait ; repris s'il est en français, ou si le réseau manque.
 */
const googleOf = (t) => {
  if (!key) return null;
  const was = peek(`g1:${t.k}`);
  return cached(`g2:${t.k}`, 30 * D, async () => {
    const same = (v) => [fromGoogle(v).ti, `${v.volumeInfo.title} ${v.volumeInfo.subtitle ?? ''}`].some((ti) => keyOf(ti, t.au) === t.k) && norm((v.volumeInfo.authors ?? []).join(' ')).includes(norm(t.au).split(' ').at(-1));
    const rank = (v) => (told(v) ? (french(told(v)) ? 1e6 : 0) + told(v).length : -1);
    let best = t.gi ? await google(`/${t.gi}`, {}) : null;
    for (const q of [`intitle:${quote(t.ti)} inauthor:${quote(t.au)}`, `${norm(t.ti)} ${norm(t.au)}`]) {
      if (best && french(told(best))) break;
      for (const v of (await volumes(q, 20)).filter(same)) if (!best || rank(v) > rank(best)) best = v;
    }
    return best;
  }, was.then((v) => (v && french(told(v)) ? v : null))).catch(async (e) => { const old = await was; if (old) return old; throw e; });
};
const openOf = (t) => cached(`o1:${t.k}`, 30 * D, async () => {
  const docs = await works(t.w ? `key:"/works/${t.w}"` : `title:${quote(t.ti)} author:${quote(t.au)}`, { limit: 5 });
  return t.w ? docs[0] ?? null : docs.find((d) => listOL([d])[0]?.k === t.k) ?? null;
});
const blurb = (w) => cached(`t1:${w}`, 30 * D, async () => { const d = (await ol(`/works/${w}.json`)).description; return (d?.value ?? d ?? '').split(/\n-{3,}|\n\(\[source/i)[0].trim(); });

/** Attente au plus, en ms ; head : l'avance laissée à Google avant de demander aussi le résumé anglais. Une réponse tardive, gardée sur le téléphone, servira à la prochaine ouverture. */
export const PATIENCE = { head: 700, google: 12000, work: 10000, blurb: 10000 };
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
 * Un résumé anglais s'affiche s'il arrive avant le français, qui le remplace ensuite ; more : le français peut encore venir.
 * late : une source n'a pas répondu à temps. Échoue seulement si aucune n'a répondu.
 */
export async function details(t, onPart) {
  let vol = null, work = null, text = {}, more = Boolean(key);
  const give = (x) => { text = { ...text, ...x }; const d = { ...sheet(t, vol, work), ...text, more }; onPart?.(d); return d; };
  const say = (ov) => (ov && (!text.ov || (text.en && french(ov))) ? give({ ov, en: !french(ov) }) : give());
  const read = (w) => within(blurb(w), PATIENCE.blurb).then((r) => { if (r.v) say(r.v); return r; });
  // Sans clé Google, le résumé passe devant dans la file d'Open Library (une demande par seconde) : c'est lui qu'on attend à l'écran.
  const soon = !key && t.w ? read(t.w) : null;
  const first = within(googleOf(t), PATIENCE.google).then((r) => { vol = r.v ?? null; more = false; say(told(vol)); return r; });
  const other = within(openOf(t), PATIENCE.work).then((r) => { work = r.v ?? null; give(); return r; });
  const blurbed = soon ?? Promise.race([first, new Promise((ok) => { setTimeout(ok, PATIENCE.head); })]).then(async () => {
    if (text.ov) return {};
    const w = t.w ?? ((await other).v ? sheet(t, null, work).w : null);
    return w && !text.ov ? read(w) : {};
  });
  const [a, b, c] = await Promise.all([first, other, blurbed]);
  if (!text.ov && !c.v && !vol && !work) throw a.err ?? b.err ?? c.err ?? new Error('trop long');
  return text.ov ? give() : give({ late: [a, b, c].some((r) => r.late || r.err), ov: '', en: false });
}
