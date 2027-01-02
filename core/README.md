# Cœur commun

Tout ce qui ne parle ni de livres ni de films : groupe par lien, membres, synchro et hors ligne, envoi de recos, avis, mise à jour dans l'appli, navigation, style. Readlist l'utilise, Gamelist pourra reprendre ce dossier tel quel.

L'appli fournit trois modules, déclarés dans `imports` de son `package.json` :
- `#app` : nom, mots, logo, journal des versions, config Firebase, avatars `{ id: [nom, tracé 48 x 48] }` et `avatarsKept`, ceux qu'on ne propose plus (`src/app.js`) ;
- `#catalog` : les fiches, `cover(ref, largeur)` renvoie les images possibles, de la meilleure à la plus sûre ;
- `#demo` : le même catalogue avec des exemples, plus `SEED`, le groupe fictif.

Une référence (`ref`) est ce qu'on stocke : `k` (clé), `ti` (titre), et les champs de `APP.fields`.

Style : `base.css` (tailles, trois écarts `--s`, `--m`, `--l`) et `motion.css` (tous les mouvements), à importer dans cet ordre, puis la couleur `--hot` dans l'appli. `motion.js` déclenche les mouvements : tout changement d'écran passe par `open` et `back` de `store.js`, et une nouvelle icône reçoit son geste dans `motion.css` par son nom.

Autres applis : `<OtherApps />` (`apps.jsx`, `links.js`, `logos/`), dans le profil. Seule exception à la règle du dessous : ces fichiers nomment les trois applis, et sont les mêmes partout, Watchlist comprise.

Avis : `<Review first={…} />` (`review.jsx`), au-dessus des recos, fait noter à la chaîne ce qui est terminé. `first` : ouvert d'office tant qu'il n'y a rien à proposer.

Message du bas : `say('Reco supprimée', () => remettre())` (`snack.jsx`, `snack.css`), avec « Annuler » dès qu'on passe de quoi défaire. À utiliser pour toute action annulable. `<Snack />` est posé par `launch`.

Ne rien mettre ici qui ne serve qu'à une appli. Toutes les applis vivent sur la même adresse (`thibauddps.github.io`) : tout stockage local doit porter `APP.id`.
