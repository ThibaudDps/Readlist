// Ce qui fait de ce code « Readlist » : nom, mots, icônes, réglages. Le reste du commun est dans core/.
import { CHANGELOG } from './changelog.js';
import { LOGO } from './logo.js';
import { KEPT, SERIES } from './avatars.js';
import { firebaseConfig } from './config.js';

export const APP = {
  id: 'readlist', // préfixe de tout ce qui est gardé sur le téléphone : ne jamais le changer
  name: 'Readlist',
  tagline: 'Vos livres, ensemble',
  groupHint: 'Le club',
  home: 'explorer',
  firebase: firebaseConfig,
  changelog: CHANGELOG,
  logo: LOGO,
  avatars: SERIES,
  avatarsKept: KEPT,
  // Auteur, sa clé Open Library, année, couverture, styles, identifiants Google Livres et Open Library.
  fields: ['au', 'ai', 'y', 'p', 'g', 'gi', 'w'],
  words: {
    s: { seen: 'Lu', doing: 'En cours', todo: 'À lire' },
    icon: { seen: 'livre', doing: 'signet', todo: 'carteplus' },
    moved: { seen: 'Dans tes livres lus', doing: 'En cours', todo: 'Dans À lire' },
    does: { seen: "l'a lu", doing: 'le lit en ce moment', todo: 'veut le lire' },
    already: { seen: 'déjà lu', doing: 'en cours', todo: 'dans ses envies' },
  },
  key: { id: 'gbooks', label: 'Clé Google Livres', help: 'Gratuite. Ajoute les résumés en français et les parutions récentes, pour tout le groupe.' },
  demoNote: 'Démo : les livres sont réels, les avis et les membres sont des exemples.',
  credits: 'Livres : Open Library et Google Livres.',
};
