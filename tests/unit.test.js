import test from 'node:test';
import assert from 'node:assert/strict';
import { entry, guestOf, inside, namesake, others } from '../core/links.js';
import { keyOf, kindOf, ofKind, thin, tidy, relevant, ofStyle, STYLES, stylesOf, fromOL, fromGoogle, listGoogle, unique, weave, peopleIn, plain, french } from '../src/lib/books.js';
import { authorOf, reasons, seriesOf, spread, topAuthors, topStyles } from '../src/lib/taste.js';
import { level, liked } from '../core/levels.js';
import { since } from '../core/since.js';
import { CHANGELOG } from '../src/changelog.js';
import { SEED } from '../src/demo/index.js';

const ol = { key: '/works/OL893415W', title: 'Dune', author_name: ['Frank Herbert'], author_key: ['OL79034A'], first_publish_year: 1965, cover_i: 11, subject: ['Science fiction', 'Dune (Imaginary place), fiction', 'Fiction, science fiction, general'], ratings_average: 4.31, ratings_count: 900 };
const gb = { id: 'abc', volumeInfo: { title: 'Dune', subtitle: 'Le cycle', authors: ['Frank Herbert'], publishedDate: '2012-11-22', categories: ['Fiction / Science Fiction / General'], imageLinks: { thumbnail: 'x' } } };

test('clé : les deux catalogues et les éditions tombent sur le même livre', () => {
  assert.equal(fromOL(ol).k, 'dune_herbert');
  assert.equal(fromGoogle(gb).k, 'dune_herbert');
  assert.equal(keyOf('Dune (édition collector)', 'Frank Herbert'), 'dune_herbert');
  assert.equal(keyOf("L'Étranger", 'Albert Camus'), 'l-etranger_camus');
});
test('clé : deux tomes ne se mélangent jamais', () => {
  const naruto = (n) => fromGoogle({ id: n, volumeInfo: { title: 'Naruto', subtitle: `Tome ${n}`, authors: ['Masashi Kishimoto'] } });
  assert.notEqual(naruto(1).k, naruto(2).k); assert.equal(naruto(2).ti, 'Naruto, Tome 2');
  assert.notEqual(keyOf('One Piece (Tome 1)', 'Oda'), keyOf('One Piece (Tome 2)', 'Oda'));
  assert.notEqual(keyOf('Astérix - Le Gaulois', 'Goscinny'), keyOf("Astérix - La Serpe d'or", 'Goscinny'));
  // Firestore refuse les clés vides ou entourées de __ ; un titre non latin doit quand même en donner une.
  assert.match(keyOf('1984', 'George Orwell'), /^1984_orwell$/);
});
test('Open Library : titre et couverture de l’édition française', () => {
  const t = fromOL({ ...ol, title: 'The Left Hand', editions: { docs: [{ title: 'La Main gauche', cover_i: 22, language: ['fre'] }] } });
  assert.equal(t.ti, 'La Main gauche'); assert.equal(t.p, 'o22'); assert.equal(t.v, 4.3); assert.equal(t.w, 'OL893415W');
  assert.equal(fromOL({ ...ol, editions: { docs: [{ title: 'Duna', cover_i: 9, language: ['spa'] }] } }).ti, 'Dune');
  assert.equal(fromOL({ ...ol, cover_i: -1 }).p, null);
});
test('Google Livres : notices sans auteur ni couverture écartées', () => {
  assert.deepEqual(listGoogle([gb, { id: 'z', volumeInfo: { title: 'Revue' } }]).map((t) => t.k), ['dune_herbert']);
  assert.equal(plain('<p>Un &amp; deux</p><b>Trois</b><br>fin'), 'Un & deux\nTrois\nfin');
});
test('fusion : une carte par livre, complétée par l’autre catalogue', () => {
  const [t, ...rest] = weave([fromGoogle(gb)], [fromOL(ol)]);
  assert.equal(rest.length, 0); assert.equal(t.gi, 'abc'); assert.equal(t.w, 'OL893415W'); assert.equal(t.ai, 'OL79034A'); assert.equal(t.y, 1965); assert.equal(t.p, 'gabc');
  assert.equal(unique([fromOL(ol), fromOL(ol)]).length, 1);
});
test('styles : précis d’abord, « Roman » en dernier recours', () => {
  assert.equal(stylesOf(ol.subject)[0], 'sf'); assert.deepEqual(stylesOf(['Fiction']), ['roman']); assert.deepEqual(stylesOf([]), []);
  assert.ok(stylesOf(['Comics & Graphic Novels / Manga / General']).includes('manga'));
});
test('auteurs trouvés par leur nom', () => {
  const l = [{ au: 'Fred Vargas', ai: null }, { au: 'Vargas Fred', ai: 'OL1A' }, { au: 'Mario Vargas Llosa', ai: null }, { au: 'Albert Camus', ai: null }];
  assert.deepEqual(peopleIn(l, 'vargas').map((p) => p.n), ['Fred Vargas', 'Mario Vargas Llosa']); assert.equal(peopleIn(l, 'vargas')[0].i, 'OL1A');
  assert.deepEqual(peopleIn(l, 'l’étranger'), []);
});
const e = (k, r, au, g, at = 1) => [k, { s: 'seen', r, at, d: null, t: { k, ti: k, au, g } }];
test('pour toi : adoré pèse double, un style rejeté disparaît, le livre aimé explique', () => {
  const lib = Object.fromEntries([e('a', 4, 'X', ['polar']), e('b', 5, 'Y', ['sf']), e('c', 1, 'Z', ['bio']), e('d', 4, 'X', ['polar', 'roman']), e('f', 0, 'N', ['bd'])]);
  assert.deepEqual(topStyles(lib).map((s) => s.id), ['sf', 'polar']); assert.equal(topStyles(lib)[0].why[0].t.k, 'b');
  assert.deepEqual(topAuthors(lib).map((a) => a.n), ['Y', 'X']);
  assert.deepEqual(topStyles(Object.fromEntries([e('a', 4, 'X', ['roman'])])).map((s) => s.id), ['roman']);
  assert.deepEqual(topStyles({}), []);
  assert.deepEqual(liked(lib).map((x) => x.t.k), ['b', 'a', 'd']); assert.deepEqual([0, 2, 4, 5].map(level), [0, 1, 2, 3]);
});
test('journal des versions et démo cohérents', () => {
  assert.deepEqual(since([{ v: '3', items: ['c'] }, { v: '2', items: ['b'] }, { v: '1', items: ['a'] }], '1'), ['c', 'b']);
  assert.ok(CHANGELOG.every((c) => c.v && c.items.length));
  for (const l of Object.values(SEED.libs)) for (const [k, x] of Object.entries(l)) assert.equal(k, x.t.k);
});
test('langue du résumé', () => { assert.ok(french('Le héros est dans la ville')); assert.ok(!french('The hero is in the city of his father')); });
test('vraies réponses d’Open Library : mentions d’édition, noms non latins, styles anecdotiques', () => {
  assert.equal(tidy('1984 (Illustré et Annoté)'), '1984'); assert.equal(tidy('Dune - Collector'), 'Dune'); assert.equal(tidy('Death Note - Tome 2'), 'Death Note - Tome 2');
  const t = fromOL({ ...ol, title: 'Le crime et le châtiment', author_name: ['Фёдор Достоевский'], author_alternative_name: ['Fyodor Dostoyevsky', 'Dostoevsky, Fyodor', 'Fédor Dostoïevski', 'F. Dostoïevski'] });
  assert.equal(t.au, 'Fédor Dostoïevski'); assert.match(t.k, /_dostoievski$/);
  const noisy = [...Array(9).fill('Science fiction'), 'Comic books, strips'];
  assert.deepEqual(stylesOf(noisy), ['sf']);
  const polar = STYLES.find((s) => s.id === 'polar'), bd = STYLES.find((s) => s.id === 'bd'), l = [{ k: 1, ti: 'A', g: ['sf', 'polar'] }, { k: 2, ti: 'B', g: ['polar'] }, { k: 3, ti: 'C', g: ['sf', 'bd'] }];
  assert.deepEqual(ofStyle(l, polar).map((x) => x.k), [2, 1]); assert.deepEqual(ofStyle(l, bd), []);
});
test('livres, BD, mangas : bien séparés, une carte par série', () => {
  const comics = (n, all) => stylesOf([...Array(n).fill('Graphic novels'), ...Array(all - n).fill('Voyage')]);
  assert.deepEqual(comics(3, 50), ['roman']); assert.deepEqual(comics(10, 62), ['bd']); // L'Alchimiste, Persepolis
  const l = [{ ti: 'A', g: ['sf'] }, { ti: 'B', g: ['bd', 'bio'] }, { ti: 'C', g: ['bd', 'fantasy', 'manga'] }, { ti: 'D', g: [] }];
  assert.deepEqual(l.map(kindOf), ['livre', 'bd', 'manga', 'livre']);
  assert.deepEqual(ofKind(l, 'livre').map((t) => t.ti), ['A', 'D']); assert.deepEqual(ofKind(l, 'bd').map((t) => t.g), [['bd', 'bio'], ['bd']]);
  assert.deepEqual(ofKind([l[2]], 'manga')[0].g, ['manga', 'fantasy']);
  const m = ['One Piece, tome 4', 'Naruto t.33', 'ONE PIECE 102', 'One Piece, tome 1', 'Berserk - Tome 01', 'A Silent Voice T02', 'A Silent Voice T01', 'Vinland Saga (1)', 'XIII'].map((ti) => ({ ti, au: ti }));
  assert.deepEqual(thin(m, true).map((t) => t.ti), ['One Piece, tome 1', 'Naruto t.33', 'Berserk - Tome 01', 'A Silent Voice T01', 'Vinland Saga (1)', 'XIII']);
  assert.equal(thin(m)[0].ti, 'One Piece, tome 4');
  assert.equal(thin(['La Serpe d’or', 'Astérix gladiateur', 'Le Devin'].map((ti) => ({ ti, au: 'René Goscinny' }))).length, 2);
});
test('recos variées : un livre une seule fois, un auteur ou une série ne prend pas toute la tête', () => {
  const b = (ti, au) => ({ k: ti, ti, au }), names = (r) => r.rows.map((l) => l.map((t) => t.ti));
  const ca = b('Ça', 'Stephen King'), sh = b('Shining', 'Stephen King'), mi = b('Misery', 'King Stephen'), dr = b('Dracula', 'Bram Stoker'), psy = b('La Psy', 'Freida McFadden');
  assert.deepEqual(names(spread([[ca, sh, mi, dr], [ca, sh, psy]])), [['Ça', 'Dracula', 'Shining', 'Misery'], ['La Psy']]);
  const hp = ["Harry Potter à l'école des sorciers", 'Harry Potter et la chambre des secrets', 'Une place à prendre'].map((ti) => b(ti, 'J. K. Rowling'));
  assert.deepEqual(names(spread([hp], { group: seriesOf }))[0], [hp[0].ti, hp[2].ti, hp[1].ti]);
  assert.equal(seriesOf(b('Astérix chez les Belges', 'Goscinny')), seriesOf(b('Astérix le Gaulois', 'Goscinny'))); assert.equal(authorOf(mi), authorOf(ca));
  const p = spread([[ca, sh], [psy]], { last: false }); assert.deepEqual(names(p), [['Ça'], ['La Psy']]); assert.deepEqual(names(spread([[dr], []], p)), [['Ça', 'Dracula', 'Shining'], ['La Psy']]);
  assert.deepEqual(reasons([{ why: [{ t: ca }, { t: sh }] }, { why: [{ t: ca }, { t: dr }] }, { why: [{ t: ca }] }]).map((t) => t.ti), ['Ça', 'Dracula', 'Ça']);
});
test('fiche : chaque source dès qu’elle arrive, une source muette ne bloque rien', async () => {
  const was = globalThis.fetch, json = (b, s = 200) => Promise.resolve(new Response(JSON.stringify(b), { status: s })), never = () => new Promise(() => {});
  const { details, setKeys, PATIENCE } = await import('../src/lib/catalog.js'), t = (k, w = null) => ({ k, ti: 'Dune', au: 'Frank Herbert', y: 1965, g: ['sf'], v: 4.2, p: 'o1', w });
  const volume = { ...gb, volumeInfo: { ...gb.volumeInfo, description: 'Le héros est dans le désert.', pageCount: 700 } }, run = async (x, g, search, blurb) => {
    const parts = []; globalThis.fetch = (u) => { const url = new URL(u); return url.host === 'www.googleapis.com' ? g() : url.pathname === '/search.json' ? search() : blurb(); };
    return { parts, d: await details(x, (p) => parts.push(p)).catch((err) => ({ err })) };
  };
  Object.assign(PATIENCE, { google: 150, work: 300, blurb: 4000 });
  try {
    setKeys({ gbooks: 'x' });
    const a = await run(t('dune_herbert'), () => json({ items: [volume] }), never, never); // Open Library muet
    assert.equal(a.parts[0].ov, 'Le héros est dans le désert.'); assert.deepEqual([a.d.pages, a.d.v, a.d.y, a.d.en, a.d.late], [700, 4.2, 1965, false, undefined]);
    const b = await run(t('b_herbert', 'OL893415W'), never, never, () => json({ description: 'The story of a man in the desert.' })); // Google muet, l'œuvre est connue
    assert.equal(b.d.ov, 'The story of a man in the desert.'); assert.equal(b.d.en, true); assert.equal(b.parts[0].ov, undefined);
    const c = await run(t('c_herbert'), () => json({ items: [] }), never, never); // rien n'arrive
    assert.ok(c.d.err); assert.equal(c.parts.at(-1).y, 1965);
    PATIENCE.google = 8000; PATIENCE.head = 20;
    const slow = () => new Promise((ok) => { setTimeout(ok, 5000); }).then(() => json({ items: [{ ...volume, volumeInfo: { ...volume.volumeInfo, title: 'E', subtitle: 'Le sable' } }] }));
    const e = await run({ ...t('e-le-sable_herbert', 'OL77W'), ti: 'E: Le sable' }, slow, () => json({ docs: [] }), () => json({ description: 'The story of a man in the desert.' })); // l'anglais d'abord, puis le français
    const seen = e.parts.filter((p) => p.ov).map((p) => [p.en, p.more]);
    assert.deepEqual(seen[0], [true, true]); assert.deepEqual(seen.at(-1), [false, false]); assert.equal(e.d.ov, 'Le héros est dans le désert.');
    const d = await run(t('d_herbert'), () => json({ items: [] }), () => json({ docs: [] }), never); // elles répondent, sans ce livre
    assert.ok(d.d.err || d.d.ov === '');
  } finally { globalThis.fetch = was; setKeys({}); }
});
test('recherche : les notices hors sujet partent, sauf s’il n’y a qu’elles', () => {
  const l = [{ ti: 'Pars vite et reviens tard', au: 'Fred Vargas' }, { ti: '1500 mots par heure', au: 'X' }, { ti: 'Shining', alt: 'The Shining', au: 'Stephen King' }];
  assert.equal(relevant(l, 'pars vite').length, 1); assert.equal(relevant(l, 'the shining king')[0].ti, 'Shining'); assert.equal(relevant(l, 'zzz').length, 3);
});
test('avatars : la série de l’appli ne croise jamais la première', async () => {
  const fs = await import('node:fs'), { SERIES, KEPT } = await import('../src/avatars.js'), { letter } = await import('../core/letters.js'), all = [...Object.keys(SERIES), ...Object.keys(KEPT)];
  const first = [...fs.readFileSync('core/avatars.jsx', 'utf8').matchAll(/^ {2}(\w+): \['/gm)].map((m) => m[1]);
  assert.equal(first.length, 12); assert.equal(Object.keys(SERIES).length, 6); assert.equal(new Set(all).size, 12);
  assert.deepEqual(all.filter((id) => first.includes(id)), []);
  assert.equal(letter('Élodie'), letter('eva')); assert.ok(letter(' thibaud')); assert.equal(letter('🦊'), undefined); assert.equal(letter(''), undefined);
});
test('liens entre applis : code, prénom et couleur, lisibles par une ancienne version', () => {
  const g = 'A'.repeat(22), h = entry(g, { name: 'Zoé & Léo', color: 3, fond: 'c' });
  assert.equal(h.match(/(?:g=|^)([A-Za-z0-9]{22})(?![A-Za-z0-9])/)[1], g); // la lecture du code dans store.js depuis la première version
  assert.deepEqual(guestOf(h), { name: 'Zoé & Léo', color: 3, fond: 'c' });
  assert.equal(guestOf(`#g=${g}`), null); assert.deepEqual(guestOf('#n=Ana&c=99'), { name: 'Ana', color: 0 });
  assert.equal(inside({ g }), null); assert.equal(inside({ g, me: 'u1' }), g); assert.equal(inside(null), null);
  assert.equal(namesake('ANA', [{ id: 'x', name: 'Ana ' }]).id, 'x'); assert.equal(others('readlist').length, 2);
});
