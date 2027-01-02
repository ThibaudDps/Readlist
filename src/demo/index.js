// Catalogue d'exemple et groupe fictif : aucune requête réseau.
import { keyOf, kindOf, norm, peopleIn } from '../lib/books.js';
// titre | auteur | année | styles | note | résumé
const RAW = `Dune|Frank Herbert|1965|sf,classique|4.3|Sur la planète de sable Arrakis, seule source de l'Épice, le jeune Paul Atréides doit survivre à la chute de sa famille.
La Horde du Contrevent|Alain Damasio|2004|fantasy,sf|4.4|Vingt-trois hommes et femmes remontent à pied, face au vent, un monde dont personne n'a jamais vu l'extrémité.
Fondation|Isaac Asimov|1951|sf,classique|4.2|Un savant prédit la chute de l'Empire galactique et prépare en secret ce qui lui survivra.
La Main gauche de la nuit|Ursula K. Le Guin|1969|sf|4.1|Un émissaire est envoyé seul sur une planète glacée dont les habitants ne sont ni hommes ni femmes.
Les Dépossédés|Ursula K. Le Guin|1974|sf|4.2|Un physicien quitte sa lune anarchiste pour la planète riche que son peuple a fuie.
La Servante écarlate|Margaret Atwood|1985|sf,classique|4.1|Dans une république religieuse, Defred n'a plus qu'un rôle : porter les enfants des autres.
Le Nom de la rose|Umberto Eco|1980|polar,histo|4.1|En 1327, un moine enquête sur une série de morts dans une abbaye dont la bibliothèque est interdite.
Le Crime de l'Orient-Express|Agatha Christie|1934|polar,classique|4.2|Le train est bloqué par la neige, un passager est mort, et tous les autres ont un alibi.
Ils étaient dix|Agatha Christie|1939|polar,classique|4.3|Dix inconnus sont invités sur une île. Une comptine annonce comment chacun va mourir.
Pars vite et reviens tard|Fred Vargas|2001|polar|4.0|Des signes peints sur des portes et de vieux textes sur la peste inquiètent le commissaire Adamsberg.
L'Homme aux cercles bleus|Fred Vargas|1991|polar|3.8|Quelqu'un trace la nuit des cercles à la craie dans Paris, jusqu'au jour où l'un d'eux entoure un corps.
La Vérité sur l'affaire Harry Quebert|Joël Dicker|2012|polar,thriller|4.0|Un jeune écrivain en panne enquête sur son ancien maître, accusé d'un meurtre vieux de trente-trois ans.
Shining|Stephen King|1977|horreur,thriller|4.2|Un gardien, sa femme et leur fils passent l'hiver seuls dans un grand hôtel coupé du monde.
Ça|Stephen King|1986|horreur|4.2|Sept amis reviennent dans leur ville natale affronter ce qui les terrifiait enfants.
Le Hobbit|J. R. R. Tolkien|1937|fantasy,classique|4.3|Bilbo aimait son confort. Treize nains et un magicien en décident autrement.
Harry Potter à l'école des sorciers|J. K. Rowling|1997|fantasy,jeunesse|4.5|Le jour de ses onze ans, un orphelin apprend qu'il est sorcier et qu'une école l'attend.
Les Fiancés de l'hiver|Christelle Dabos|2013|fantasy,ado|4.2|Ophélie lit le passé des objets. On la fiance à un homme glacial, sur une arche lointaine.
L'Étranger|Albert Camus|1942|classique|4.0|Meursault enterre sa mère, puis tue un homme sur une plage. On le jugera pour autre chose.
La Peste|Albert Camus|1947|classique|4.0|Oran est fermée par une épidémie. Un médecin raconte comment chacun y répond.
Le Comte de Monte-Cristo|Alexandre Dumas|1844|classique,histo|4.4|Trahi et emprisonné à tort, Edmond Dantès s'évade, devient riche et prépare sa vengeance.
Orgueil et Préjugés|Jane Austen|1813|romance,classique|4.3|Elizabeth Bennet déteste Mr Darcy au premier bal. Elle a tort, et lui aussi.
Au revoir là-haut|Pierre Lemaitre|2013|histo|4.2|Deux rescapés de la Grande Guerre montent une escroquerie aux monuments aux morts.
Persepolis|Marjane Satrapi|2000|bd,bio|4.3|Une enfance à Téhéran pendant la révolution, racontée en noir et blanc par celle qui l'a vécue.
Maus|Art Spiegelman|1986|bd,bio|4.5|Un dessinateur fait raconter à son père, survivant d'Auschwitz, ce qu'il a traversé.
Une vie|Simone Veil|2007|bio,histoire|4.4|De Nice à Auschwitz, puis à la tribune de l'Assemblée : Simone Veil raconte son parcours.
Astérix le Gaulois|René Goscinny|1961|bd,jeunesse|4.4|Un petit village gaulois résiste encore à l'envahisseur grâce à une potion magique.
Blacksad|Juan Díaz Canales|2000|bd,polar|4.5|Un chat détective enquête dans une Amérique des années cinquante peuplée d'animaux.
One Piece, tome 1|Eiichirō Oda|1997|manga,fantasy|4.6|Luffy prend la mer pour devenir le roi des pirates.
Fullmetal Alchemist, tome 1|Hiromu Arakawa|2001|manga,fantasy|4.6|Deux frères alchimistes paient très cher d'avoir voulu ramener leur mère.
Sapiens|Yuval Noah Harari|2011|histoire,sciences|4.3|Comment une espèce de singe parmi d'autres a pris le contrôle de la planète.`;
const ALL = RAW.split('\n').map((l) => {
  const [ti, au, y, g, v, ov] = l.split('|');
  return { k: keyOf(ti, au), ti, au, ai: null, y: +y, p: null, g: g.split(','), gi: null, w: null, v: +v, ov };
});
const PAGES = 9, wait = (v) => new Promise((ok) => { setTimeout(() => ok(v), 120); });
export const setKeys = () => {};
export const checkKey = async () => true;
export const cover = () => [];
export const face = () => null;
export const search = async (q) => {
  const titles = ALL.filter((t) => norm(`${t.ti} ${t.au}`).includes(norm(q)));
  return wait({ titles, people: peopleIn(titles, q) });
};
const SORT = { popular: () => 0, best: (a, b) => b.v - a.v, recent: (a, b) => b.y - a.y };
export const browse = ({ style, kind = ['bd', 'manga'].includes(style) ? style : 'livre', from, to, sort = 'popular', page = 1 }) => wait(ALL.filter((t) => kindOf(t) === kind && (!style || t.g.includes(style)) && (!from || t.y >= from) && (!to || t.y <= to)).sort(SORT[sort]).slice((page - 1) * PAGES, page * PAGES));
export const fresh = async ({ kind = 'livre', style }) => ALL.filter((t) => kindOf(t) === kind && t.y > 1999 && (!style || t.g.includes(style))).sort(SORT.recent).slice(0, 6);
export const author = async ({ n }) => wait({ n, i: null, list: ALL.filter((t) => t.au === n) });
export const details = async (t) => {
  const d = ALL.find((x) => x.k === t.k);
  return wait({ ...d, en: false, authors: [d.au], pages: null, publisher: null, edition: null, isbn: null, orig: null, extract: null });
};

const by = (ti) => { const t = ALL.find((x) => x.ti === ti); return { k: t.k, ti, au: t.au, ai: null, y: t.y, p: null, g: t.g, gi: null, w: null }; };
const day = 864e5, now = Date.now(), iso = (d) => new Date(now - d * day).toISOString().slice(0, 10);
const lib = (...l) => Object.fromEntries(l.map(([ti, s, r = 0, d = 1]) => [by(ti).k, { s, r, d: s === 'seen' ? iso(d) : null, at: now - d * day, t: by(ti) }]));
export const SEED = {
  group: { name: 'Le club', members: {
    a: { name: 'Toi', color: 0, at: 1 }, b: { name: 'Camille', color: 1, av: 'chat', at: 2 }, c: { name: 'Inès', color: 2, av: 'sorciere', at: 3 },
    d: { name: 'Jade', color: 3, av: 'robot', at: 4 }, e: { name: 'Malik', color: 5, av: 'astronaute', at: 5 } } },
  libs: {
    a: lib(['Dune', 'seen', 5, 20], ['Pars vite et reviens tard', 'seen', 4, 60], ["L'Étranger", 'seen', 1, 90], ['Persepolis', 'seen', 0, 8], ['La Horde du Contrevent', 'doing', 0, 3], ['Le Nom de la rose', 'todo', 0, 5], ['Les Dépossédés', 'todo', 0, 9], ['Maus', 'todo', 0, 12]),
    b: lib(['Dune', 'seen', 4, 200], ['Le Nom de la rose', 'seen', 5, 30], ['Orgueil et Préjugés', 'seen', 5, 50], ['Une vie', 'todo']),
    c: lib(['La Horde du Contrevent', 'seen', 5, 14], ['Les Fiancés de l\'hiver', 'seen', 5, 40], ['Dune', 'todo']),
    d: lib(['Ils étaient dix', 'seen', 5, 9], ['Shining', 'doing']),
    e: lib(['Sapiens', 'seen', 4, 15], ['Le Nom de la rose', 'doing']),
  },
  recos: [
    { id: 'r1', from: 'c', to: ['a', 'b'], t: by("Les Fiancés de l'hiver"), msg: 'Les cent premières pages sont lentes. Accroche-toi.', at: now - 0.1 * day, open: {} },
    { id: 'r2', from: 'd', to: ['a'], t: by('Ils étaient dix'), msg: 'Ne lis surtout pas la fin avant.', at: now - 2 * day, open: { a: true } },
    { id: 'r3', from: 'a', to: ['b', 'c', 'e'], t: by('Dune'), msg: 'Commence par là.', at: now - 210 * day, open: { b: true } },
  ],
};
