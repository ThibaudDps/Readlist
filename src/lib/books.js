// Lecture des réponses d'Open Library et de Google Livres. Aucun accès réseau ici.

export const norm = (s) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
const VOLUME = /\b(tome|volume|vol|t|livre|partie|n)\b\.?\s*°?\s*\d+|\d/i;

/** Le titre sans les mentions d'édition : « (Illustré et annoté) », « - Collector ». Un numéro de tome reste toujours. */
export const tidy = (ti) => ti.trim().split(/\n|\s{4,}/)[0].replace(/\s*[([]([^)\]]*)[)\]]/g, (all, x) => (VOLUME.test(x) ? all : ''))
  .replace(/\s+[-–:,]\s+([ée]dition\s+)?(collector|illustr[ée]e?|int[ée]grale|prestige|poche)\s*$/i, '').trim() || ti;
/**
 * La clé d'un livre : son titre et le nom de son auteur. Deux éditions, ou les deux catalogues, tombent ainsi
 * sur le même livre, et le groupe voit qu'il parle du même. Dans le doute, mieux vaut deux fiches qu'un mélange :
 * seules les mentions d'édition partent (voir tidy).
 * Ne jamais changer cette fonction sans reprendre les biblios : c'est la clé de ce qui est enregistré.
 */
export function keyOf(ti, au) {
  const t = norm(tidy(ti)) || norm(ti);
  const who = norm(au).split(' ').at(-1) ?? '';
  return `${t.replace(/ /g, '-').slice(0, 80)}_${who}`;
}

/** Styles. q : ce qu'on demande à Open Library ; no : ce qu'on y refuse ; only : le style doit être le premier du livre ; re : ce qui y ressemble dans les sujets des deux catalogues. */
export const STYLES = [
  { id: 'polar', n: 'Policier', q: ['detective and mystery stories', 'crime fiction', 'mystery fiction'], re: /myster|detective|crime|polici|polar/ },
  { id: 'thriller', n: 'Thriller', q: ['thriller', 'suspense fiction'], re: /thriller|suspense|espionage|spy stor/ },
  { id: 'fantasy', n: 'Fantasy', q: ['fantasy fiction', 'fantasy'], re: /fantasy|fantastique|magic|wizard/ },
  { id: 'sf', n: 'Science-fiction', q: ['science fiction'], re: /science fiction|dystopi|space opera/ },
  { id: 'romance', n: 'Romance', q: ['love stories', 'romance fiction'], re: /romance|love stor|man woman relationship/ },
  { id: 'histo', n: 'Roman historique', q: ['historical fiction'], re: /historical fiction|fiction historical|roman historique/ },
  { id: 'horreur', n: 'Horreur', q: ['horror tales', 'horror fiction'], re: /horror|horreur|ghost stor/ },
  { id: 'classique', n: 'Classiques', q: ['classic literature', 'classics'], re: /\bclassic/ },
  { id: 'bd', n: 'BD', q: ['bandes dessinées', 'comic books, strips', 'graphic novels'], no: ['classic literature', 'classics', 'english literature', 'love stories', 'manga'], only: true, re: /comic|graphic novel|bande(s)? dessinee/ },
  { id: 'manga', n: 'Manga', q: ['manga'], re: /manga/ },
  { id: 'ado', n: 'Young adult', q: ['young adult fiction'], re: /young adult/ },
  { id: 'jeunesse', n: 'Jeunesse', q: ['juvenile fiction', "children's stories"], re: /juvenile|children|jeunesse/ },
  { id: 'bio', n: 'Biographie', q: ['biography', 'autobiography'], re: /biograph|memoir/ },
  { id: 'histoire', n: 'Histoire', q: ['world history', 'history, general', 'france, history', 'world war, 1939-1945', 'civilization'], no: ['fiction'], only: true, re: /^history$|^histoire$|^world war|civilization/ },
  { id: 'societe', n: 'Société', q: ['social science', 'sociology', 'politics and government'], re: /social science|sociolog|political science|feminis/ },
  { id: 'psycho', n: 'Psycho et bien-être', q: ['self-help', 'psychology'], re: /self help|psycholog|personal growth|developpement personnel/ },
  { id: 'sciences', n: 'Sciences', q: ['popular science', 'science'], no: ['fiction'], re: /^science$|popular science|^physics|^biology|astronomy/ },
  { id: 'cuisine', n: 'Cuisine', q: ['cooking', 'cookery', 'cookbooks'], no: ['fiction'], only: true, re: /cook|cuisine/ },
  { id: 'poesie', n: 'Poésie', q: ['poetry', 'french poetry'], only: true, re: /poetry|poesie/ },
  { id: 'theatre', n: 'Théâtre', q: ['french drama', 'drama, general', 'tragedies', 'comedies', 'plays'], only: true, re: /^drama$|theater|theatre|plays/ },
  { id: 'roman', n: 'Roman', q: ['fiction'], re: /fiction|roman\b|novel/ },
];
/* ---------- Livres, BD, mangas ---------- */
// Open Library classe en BD tout roman adapté un jour en BD : l'éditeur français tranche.
// styles : ceux qui ramènent assez de titres, vérifié le 2027-01-02.
// sure : n'éditent que ça, même sans sujet renseigné. mixed : éditent aussi des romans, le sujet doit alors le confirmer.
export const KINDS = [
  { id: 'livre', n: 'Livres' },
  { id: 'bd', n: 'BD', sure: ['Dargaud', 'Dupuis', 'Lombard', 'Albert René', 'Urban Comics', 'Bamboo', 'Fluide glacial', 'Rue de Sèvres', 'Futuropolis', "L'Association"],
    mixed: ['Glénat', 'Delcourt', 'Soleil', 'Panini', 'Casterman', 'Flammarion', 'Denoël', 'Gallimard', 'Humanoïdes Associés', 'Ankama', 'Cornélius', 'Vertige graphic', 'Audie'],
    styles: ['jeunesse', 'fantasy', 'sf', 'bio'] },
  { id: 'manga', n: 'Mangas', sure: ['Kana', 'Pika', 'Ki-oon', 'Kurokawa', 'Glénat Manga'], mixed: ['Glénat', 'Delcourt', 'Tonkam', 'Soleil', 'Panini', 'Kazé', 'Crunchyroll', 'Nobi nobi', 'Doki-doki', 'Akata'], styles: ['fantasy', 'sf'] },
];
export const kindOf = (t) => (t.g?.includes('manga') ? 'manga' : t.g?.[0] === 'bd' ? 'bd' : 'livre');
/** Garde ce qui est bien du type demandé. Un livre sans sujet ne vient que d'un éditeur sûr : il en est. */
export function ofKind(list, kind) {
  if (kind === 'livre') return list.filter((t) => kindOf(t) === 'livre');
  const ok = (t) => !t.g.length || kindOf(t) === kind || (kind === 'manga' && t.g[0] === 'bd');
  return list.filter(ok).map((t) => ({ ...t, g: [kind, ...t.g.filter((g) => g !== 'bd' && g !== 'manga')] }));
}
const TOME = /[\s,:.–-]*[([]?\s*(?:\b(?:tome|volume|vol|t)\b\.?\s*|\bt(?=\d)|(?<=[\s,(]))(\d+)\b.*$/i;
const series = (t) => { const s = norm(t.ti.replace(TOME, '')); return s || norm(t.ti); };
const tome = (t) => +(t.ti.match(TOME)?.[1] ?? 0);
/** Une carte par série et deux par auteur : sans ça, One Piece remplit la page. first : montre le premier tome trouvé. */
export function thin(list, first) {
  const all = new Map(), by = new Map();
  for (const t of list) {
    const s = series(t), a = norm(t.au).split(' ').at(-1), old = all.get(s);
    if (old) { if (first && tome(t) < tome(old)) all.set(s, t); continue; }
    if ((by.get(a) ?? 0) >= 2) continue;
    by.set(a, (by.get(a) ?? 0) + 1); all.set(s, t);
  }
  return [...all.values()];
}
/** Ce qu'Open Library a trouvé pour un style, sans les livres où il n'est qu'anecdotique ; ceux dont c'est le style principal d'abord. */
export function ofStyle(list, s) {
  if (s.id === 'roman') return list; // trop vague pour trier
  const main = list.filter((t) => t.g[0] === s.id);
  return (s.only ? main : [...main, ...list.filter((t) => t.g.indexOf(s.id) > 0)]).filter((t) => !/mein kampf/i.test(t.ti));
}
export const styleName = (id) => STYLES.find((s) => s.id === id)?.n ?? id;
/**
 * Trois styles au plus, les plus cités d'abord. Open Library accumule des centaines de sujets par livre célèbre :
 * un style cité trois fois moins que le premier est du bruit. « Roman » ne sert que si rien de plus précis ne ressort.
 */
export function stylesOf(subjects = []) {
  const all = subjects.map(norm);
  const hits = STYLES.map((s) => [s.id, all.filter((x) => s.re.test(x)).length]).filter(([id, n]) => n && !(id === 'bd' && n * 10 < all.length)); // une BD a au moins un sujet sur dix qui le dit ; en dessous, c'est un roman adapté
  const precise = hits.filter(([id]) => id !== 'roman').sort((a, b) => b[1] - a[1]).filter(([, n], _, l) => n * 3 > l[0][1]).slice(0, 3).map(([id]) => id);
  return precise.length ? precise : hits.map(([id]) => id);
}

/* ---------- Open Library ---------- */
const latin = (s) => /[a-z]/i.test(norm(s));
/** Certains noms arrivent en cyrillique ou en japonais : on prend leur forme en lettres latines, à la française si elle existe. */
function writer(d) {
  const n = d.author_name?.[0] ?? '';
  if (latin(n)) return n;
  const alt = (d.author_alternative_name ?? []).filter((a) => latin(a) && a.includes(' ') && !/[,(]/.test(a));
  // Plusieurs orthographes circulent : le nom de famille le plus cité l'emporte, avec ses accents français.
  const last = (a) => norm(a).split(' ').at(-1), score = (a) => alt.filter((o) => last(o) === last(a)).length + (/[éèê]/.test(a) ? 1.5 : 0) + (/^\p{Lu}\p{Ll}/u.test(a) ? 0.5 : 0);
  return alt.length ? alt.reduce((best, a) => (score(a) > score(best) ? a : best)) : n;
}
/** Une œuvre, avec le titre et la couverture de son édition française quand il y en a une. */
export function fromOL(d) {
  const ed = d.editions?.docs?.[0], fr = ed?.language?.includes('fre') ? ed : null;
  const ti = tidy(fr?.title ?? d.title), au = writer(d);
  const cover = [fr?.cover_i, d.cover_i].find((c) => c > 0);
  return {
    k: keyOf(ti, au), ti, au, ai: d.author_key?.[0] ?? null, y: d.first_publish_year ?? null, p: cover ? `o${cover}` : null,
    fr: Boolean(fr), alt: d.title, g: stylesOf(d.subject), gi: null, w: d.key.split('/').pop(), v: d.ratings_count >= 5 ? Math.round(d.ratings_average * 10) / 10 : null,
  };
}
/** Les sujets d'Open Library disent le style, pas « lu en français » : on garde ce qui a un auteur. */
export const listOL = (docs = []) => unique(docs.filter((d) => d.author_name?.length && d.title).map(fromOL));

/* ---------- Google Livres ---------- */
const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
export const plain = (html) => (html ?? '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => entities[e]).replace(/\n{3,}/g, '\n\n').trim();
export function fromGoogle({ id, volumeInfo: i }) {
  // « Naruto », sous-titre « Tome 5 » : le numéro fait partie du titre. Les autres sous-titres sont du commentaire.
  const ti = i.subtitle && VOLUME.test(i.subtitle) && !/^\d{4}/.test(i.subtitle) && i.subtitle.length < 40 ? `${i.title}, ${i.subtitle}` : tidy(i.title);
  const au = i.authors?.[0] ?? '';
  return {
    k: keyOf(ti, au), ti, au, ai: null, y: +(i.publishedDate ?? '').slice(0, 4) || null, p: i.imageLinks ? `g${id}` : null,
    g: stylesOf(i.categories?.flatMap((c) => [c, ...c.split('/')])), gi: id, w: null, v: i.ratingsCount >= 5 ? i.averageRating : null,
  };
}
/** Sans auteur ni couverture, c'est presque toujours une notice de bibliothèque ou une revue. */
export const listGoogle = (items = []) => unique(items.filter((x) => x.volumeInfo?.authors?.length && x.volumeInfo.title && x.volumeInfo.imageLinks).map(fromGoogle));

/** Une seule carte par livre : la première garde sa place, les suivantes complètent ce qui lui manque. */
export function unique(list) {
  const all = new Map();
  for (const t of list) {
    const old = all.get(t.k);
    if (!old) { all.set(t.k, { ...t }); continue; }
    for (const f of ['ai', 'p', 'gi', 'w', 'v']) old[f] ??= t[f];
    if (!old.g.length || (old.g[0] === 'roman' && t.g.length)) old.g = t.g;
    if (t.w && t.y) old.y = Math.min(old.y ?? t.y, t.y); // Open Library donne la première parution, Google celle de l'édition
  }
  return [...all.values()];
}
/** Open Library cherche aussi dans le texte des notices : on garde ce dont le titre ou l'auteur porte les mots cherchés, s'il y en a. */
export function relevant(list, q) {
  const words = norm(q).split(' ').filter((w) => w.length > 1);
  const good = list.filter((t) => { const s = norm(`${t.ti} ${t.alt ?? ''} ${t.au}`).split(' '); return words.every((w) => s.some((x) => x.startsWith(w))); });
  return good.length ? good : list;
}
/** Alterne deux listes, pour que le meilleur de chaque catalogue soit en haut. */
export const weave = (a, b) => unique(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean));

/** Les auteurs dont le nom contient ce qui est cherché. */
export function peopleIn(list, q) {
  const words = norm(q).split(' ').filter((w) => w.length > 1), all = new Map();
  if (!words.length) return [];
  for (const t of list) {
    const n = norm(t.au).split(' ');
    if (!words.every((w) => n.some((x) => x.startsWith(w)))) continue;
    const k = [...n].sort().join(' '), old = all.get(k);
    if (old) old.i ??= t.ai; else all.set(k, { n: t.au, i: t.ai });
  }
  return [...all.values()].slice(0, 6);
}
export const french = (s) => (s.match(/\b(le|la|les|des|une|est|et|dans|qui|pour)\b/gi) ?? []).length > (s.match(/\b(the|and|of|is|in|to|with|his|her)\b/gi) ?? []).length;
