// Où trouver un livre : des recherches chez les libraires, par ISBN si on l'a, sinon par titre et auteur.
const q = (d) => encodeURIComponent(`${d.ti} ${d.au ?? ''}`.trim());
export const shops = (d) => [
  ['Place des Libraires', `https://www.placedeslibraires.fr/listeliv.php?base=paper&mots_recherche=${d.isbn ?? q(d)}`],
  ['Fnac', `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q(d)}`],
  ['Kobo', `https://www.kobo.com/fr/fr/search?query=${q(d)}`],
  ['Amazon', `https://www.amazon.fr/s?k=${q(d)}&i=stripbooks`],
];
