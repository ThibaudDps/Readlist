# Cœur commun

Tout ce qui ne parle ni de livres ni de films : groupe par lien, membres, synchro et hors ligne, envoi de recos, avis, mise à jour dans l'appli, navigation, style. Readlist l'utilise, Gamelist pourra reprendre ce dossier tel quel.

L'appli fournit trois modules, déclarés dans `imports` de son `package.json` :
- `#app` : nom, mots, logo, journal des versions, config Firebase (`src/app.js`) ;
- `#catalog` : les fiches, `cover(ref, largeur)` renvoie les images possibles, de la meilleure à la plus sûre ;
- `#demo` : le même catalogue avec des exemples, plus `SEED`, le groupe fictif.

Une référence (`ref`) est ce qu'on stocke : `k` (clé), `ti` (titre), et les champs de `APP.fields`.

Ne rien mettre ici qui ne serve qu'à une appli. Toutes les applis vivent sur la même adresse (`thibauddps.github.io`) : tout stockage local doit porter `APP.id`.
