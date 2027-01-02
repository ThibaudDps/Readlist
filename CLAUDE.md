# Readlist
Petite appli installable (Android, iPhone) pour partager ses lectures entre proches. Lire `SUIVI.md` au début, le mettre à jour après chaque changement.

## Organisation
- `core/` : le commun (groupe, synchro, recos, mise à jour, navigation, style), sans un mot sur les livres. Voir `core/README.md`. Gamelist le reprendra.
- `src/` : ce qui est propre aux livres. `src/app.js` donne nom, mots et réglages à `core/`.

## Commandes
- `npm run dev` : développer. `npm run demo` : version avec données d'exemple, dans `dist-demo`.
- `npm test` : tests unitaires. `node tests/demo.mjs` : parcours de la démo.
- `node tests/e2e.mjs` : deux téléphones, avec l'émulateur Firestore lancé sur le port 8085 et `firestore.rules`.
- `npm run depart` : refaire `public/depart.json`, les listes affichées à la première ouverture. À relancer si une requête de `listing` change (la clé change avec).
- `CHROME` : chemin du navigateur pour ces deux parcours.

## Règles
- Publier = ajouter une version en haut de `src/changelog.js` (lignes courtes, sans jargon), puis pousser sur `main`.
- Une mise à jour n'efface jamais les données, et une ancienne version doit pouvoir lire les nouvelles.
- Ne pas changer `keyOf` (`src/lib/books.js`) : c'est la clé de tous les livres enregistrés.
- Watchlist vit sur la même adresse web : tout stockage local porte `APP.id`.
- Jamais de clé Google Livres ni de code de groupe dans le dépôt : il est public.
- Toute fonction de `src/lib/catalog.js` appelée par un écran existe aussi dans `src/demo/index.js`.
- Interface sobre : fond sombre, accent vert doux, peu de texte, échelle unique en haut de `core/base.css`, trois écarts seulement (8, 16, 32), mouvements dans `core/motion.css`. Rien ne bouge sous le doigt.
