// Avis en trois niveaux, enregistrés sur 5 comme dans Watchlist : 1-2 = pas pour moi, 3-4 = aimé, 5 = adoré.
export const LEVELS = [
  { lv: 1, r: 1, icon: 'bof', me: 'Pas pour moi', other: "n'a pas aimé" },
  { lv: 2, r: 4, icon: 'pouce', me: "J'ai aimé", other: 'a aimé' },
  { lv: 3, r: 5, icon: 'coeur', me: "J'ai adoré", other: 'a adoré' },
];
export const level = (r) => (!r ? 0 : r <= 2 ? 1 : r <= 4 ? 2 : 3);
/** Titres aimés, les adorés puis les plus récents d'abord. */
export const liked = (lib, max = 30) => Object.values(lib).filter((e) => level(e.r) > 1)
  .sort((a, b) => level(b.r) - level(a.r) || (b.d ?? '').localeCompare(a.d ?? '') || b.at - a.at).slice(0, max);
