// Lecture des réponses d'Open Library et de Google Livres. Aucun accès réseau ici.

export const norm = (s) => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
const VOLUME = /\b(tome|volume|vol|t|livre|partie|n)\b\.?\s*°?\s*\d+|\d/i;

/**
 * La clé d'un livre : son titre et le nom de son auteur. Deux éditions, ou les deux catalogues, tombent ainsi
 * sur le même livre, et le groupe voit qu'il parle du même. Dans le doute, mieux vaut deux fiches qu'un mélange :
 * on n'enlève que les parenthèses sans numéro de tome.
 * Ne jamais changer cette fonction sans reprendre les biblios : c'est la clé de ce qui est enregistré.
 */
export function keyOf(ti, au) {
  const t = norm(ti.replace(/\s*[([]([^)\]]*)[)\]]/g, (all, x) => (VOLUME.test(x) ? all : ''))) || norm(ti);
  const who = norm(au).split(' ').at(-1) ?? '';
  return `${t.replace(/ /g, '-').slice(0, 80)}_${who}`;
}

/** Styles. q : ce qu'on demande à Open Library ; re : ce qui y ressemble dans les sujets des deux catalogues. */
export const STYLES = [
  { id: 'polar', n: 'Policier', q: ['detective and mystery stories', 'crime fiction', 'mystery fiction'], re: /myster|detective|crime|polici|polar/ },
  { id: 'thriller', n: 'Thriller', q: ['thriller', 'suspense fiction'], re: /thriller|suspense|espionage|spy stor/ },
  { id: 'fantasy', n: 'Fantasy', q: ['fantasy fiction', 'fantasy'], re: /fantasy|fantastique|magic|wizard/ },
  { id: 'sf', n: 'Science-fiction', q: ['science fiction'], re: /science fiction|dystopi|space opera/ },
  { id: 'romance', n: 'Romance', q: ['love stories', 'romance fiction'], re: /romance|love stor|man woman relationship/ },
  { id: 'histo', n: 'Roman historique', q: ['historical fiction'], re: /historical fiction|fiction historical|roman historique/ },
  { id: 'horreur', n: 'Horreur', q: ['horror tales', 'horror fiction'], re: /horror|horreur|ghost stor/ },
  { id: 'classique', n: 'Classiques', q: ['classic literature', 'classics'], re: /\bclassic/ },
  { id: 'bd', n: 'BD', q: ['comic books, strips', 'graphic novels'], re: /comic|graphic novel|bande(s)? dessinee/ },
  { id: 'manga', n: 'Manga', q: ['manga'], re: /manga/ },
  { id: 'ado', n: 'Young adult', q: ['young adult fiction'], re: /young adult/ },
  { id: 'jeunesse', n: 'Jeunesse', q: ['juvenile fiction', "children's stories"], re: /juvenile|children|jeunesse/ },
  { id: 'bio', n: 'Biographie', q: ['biography', 'autobiography'], re: /biograph|memoir/ },
  { id: 'histoire', n: 'Histoire', q: ['history'], re: /^history$|^histoire$|^world war|civilization/ },
  { id: 'societe', n: 'Société', q: ['social science', 'sociology', 'politics and government'], re: /social science|sociolog|political science|feminis/ },
  { id: 'psycho', n: 'Psycho et bien-être', q: ['self-help', 'psychology'], re: /self help|psycholog|personal growth|developpement personnel/ },
  { id: 'sciences', n: 'Sciences', q: ['popular science', 'science'], re: /^science$|popular science|^physics|^biology|astronomy/ },
  { id: 'cuisine', n: 'Cuisine', q: ['cooking'], re: /cook|cuisine/ },
  { id: 'poesie', n: 'Poésie', q: ['poetry'], re: /poetry|poesie/ },
  { id: 'theatre', n: 'Théâtre', q: ['drama', 'theater'], re: /^drama$|theater|theatre|plays/ },
  { id: 'roman', n: 'Roman', q: ['fiction'], re: /fiction|roman\b|novel/ },
];
export const styleName = (id) => STYLES.find((s) => s.id === id)?.n ?? id;
/** Trois styles au plus, les plus cités d'abord. « Roman » ne sert que si rien de plus précis ne ressort. */
export function stylesOf(subjects = []) {
  const all = subjects.map(norm);
  const hits = STYLES.map((s) => [s.id, all.filter((x) => s.re.test(x)).length]).filter(([, n]) => n);
  const precise = hits.filter(([id]) => id !== 'roman').sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
  return precise.length ? precise : hits.map(([id]) => id);
}

/* ---------- Open Library ---------- */
/** Une œuvre, avec le titre et la couverture de son édition française quand il y en a une. */
export function fromOL(d) {
  const ed = d.editions?.docs?.[0], fr = ed?.language?.includes('fre') ? ed : null;
  const ti = fr?.title ?? d.title, au = d.author_name?.[0] ?? '';
  const cover = [fr?.cover_i, d.cover_i].find((c) => c > 0);
  return {
    k: keyOf(ti, au), ti, au, ai: d.author_key?.[0] ?? null, y: d.first_publish_year ?? null, p: cover ? `o${cover}` : null,
    g: stylesOf(d.subject), gi: null, w: d.key.split('/').pop(), v: d.ratings_count >= 5 ? Math.round(d.ratings_average * 10) / 10 : null,
  };
}
/** Les sujets d'Open Library disent le style, pas « lu en français » : on garde ce qui a un auteur. */
export const listOL = (docs = []) => unique(docs.filter((d) => d.author_name?.length && d.title).map(fromOL));

/* ---------- Google Livres ---------- */
const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
export const plain = (html) => (html ?? '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => entities[e]).replace(/\n{3,}/g, '\n\n').trim();
export function fromGoogle({ id, volumeInfo: i }) {
  // « Naruto », sous-titre « Tome 5 » : le numéro fait partie du titre. Les autres sous-titres sont du commentaire.
  const ti = i.subtitle && VOLUME.test(i.subtitle) && !/^\d{4}/.test(i.subtitle) && i.subtitle.length < 40 ? `${i.title}, ${i.subtitle}` : i.title;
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
