# Readlist

Des livres à partager en petit groupe : sa bibliothèque, des idées par style et par auteur, des recommandations entre proches. Web app installable sur Android et iPhone, utilisable hors ligne.

## Mise en route
1. **Firebase** (offre gratuite) : base Firestore en mode production, coller `firestore.rules` dans l'onglet Règles et publier. Configuration dans `src/config.js`.
2. **GitHub Pages** : Settings > Pages > Source : GitHub Actions. Chaque push sur `main` met en ligne.
3. **Dans l'appli** : « Créer le groupe », puis envoyer le lien d'invitation. Il vaut mot de passe.
4. Facultatif : une clé Google Livres dans Profil > Réglages, pour les résumés en français. Elle reste dans le groupe, jamais dans ce dépôt.

Sans configuration Firebase, l'appli s'ouvre en mode démo.

## Sources
Open Library (styles, auteurs, popularité, couvertures) et Google Livres (résumés, éditions).
