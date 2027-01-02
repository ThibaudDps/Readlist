# Suivi

## État
v0.10.0 : Explorer (Livres, BD, Mangas), Recos (Pour toi, Reçues, Envoyées), Biblio, fiche, page auteur, page style.

## Décisions
- Trois applis reliées, jamais fusionnées (Thibaud, 2027-01-02, v0.9.0) : bloc « Mes autres applis » en bas du profil, juste avant les réglages (place voulue par Thibaud), `core/apps.jsx` et `core/links.js`, les mêmes dans les trois dépôts : reporter toute correction. Ouvrir (déjà dedans), Rejoindre (le groupe y est relié), Découvrir (sinon). Relier est volontaire (`links` du groupe), car tout le groupe voit alors le code. Le prénom, la couleur et le fond passent dans l'adresse, pas l'avatar, propre à chaque appli.
- iPhone : une appli installée ne peut ni savoir où la personne est déjà, ni ouvrir une autre appli installée. Après « Rejoindre », on y lit « Sur ton écran d'accueil ». À vérifier sur de vrais téléphones, Android compris.
- Pas de Match : réservé à Gamelist.
- Comme Watchlist : pas de compte, un prénom et un lien d'invitation qui vaut mot de passe, avis en trois niveaux, même style.
- « Pour toi » en deux vues, par style et par auteur, dès un livre aimé. Chaque rangée dit quel livre l'explique.
- Logo choisi par Thibaud (2027-01-02), en série : télé W (Watchlist), livre R (Readlist), joystick G (Gamelist). Une seule couleur, celle de l'appli, sur #131318 ; lettre en négatif, Archivo italique 800, largeur 112 ; toujours quelque chose qui dépasse en haut. Écartés : popcorn, manette, Game Boy, cartouche.
- En-tête : le nom s'aligne sur la lettre du logo (corps de l'objet), pas sur ce qui dépasse en haut.
- Une couleur par appli : Watchlist jaune, Readlist vert doux (`--hot` dans `src/style.css`), Gamelist violet plus tard.
- Style validé par Thibaud sur maquette, comme Watchlist (v0.3.0) : police Archivo (large, plus étroite au-delà de 20 caractères sur la fiche), trois écarts seulement (8, 16, 32), un geste par icône, repère d'onglet qui glisse, couverture touchée qui devient la fiche.
- Mouvements coupés si le téléphone demande moins d'animations, et pas d'animation en double quand le téléphone anime déjà le retour.
- Tout membre peut renommer le groupe, avec le crayon à côté du nom dans le profil (demandé par Thibaud, v0.4.0). Le nom change chez tous, le lien d'invitation reste le même.
- « Pour toi » (demandé par Thibaud, v0.5.0) : « Ton avis » en haut, repliable, avec le nombre de livres à noter ; les recos se mettent à jour en direct juste en dessous. Noter à la chaîne (demandé par Thibaud, v0.6.0) : la carte notée glisse dessous et la suivante prend sa place, cinq à la fois, hauteur fixe avec un fondu en bas. « Annuler » est un choix de Claude. Ouvert d'office tant qu'il n'y a aucune reco.
- Livres / BD / Mangas (validé par Thibaud, v0.5.0) : séparés par l'éditeur français autant que par le sujet (`KINDS` dans `src/lib/books.js`), car Open Library classe en BD des romans adaptés. Pas d'onglet Jeunesse ni Essais : la source y mélange romans adultes et jeunesse, ils restent des styles.
- Avatars propres aux livres (demandé par Thibaud, style validé, v0.7.0) : `src/avatars.js`, silhouette dans la couleur du membre sur fond sombre. La première série reste dans `core/` pour qui en a déjà un, mais n'est plus proposée aux autres. Six dessins proposés sur douze (`KEPT` : les autres), initiale en relief par défaut et fond sombre ou en couleur (champ `fond` du membre), demandés par Thibaud (v0.8.0).
- Recos sans répétition (demandé par Thibaud pour Gamelist, repris ici, v0.9.2) : un livre une seule fois à l'écran, un auteur une fois en tête des rangées par style, une série une fois en tête des rangées par auteur ; le reste passe derrière, rien n'est retiré. `spread` dans `src/lib/taste.js`.
- Fiche sans attente (v0.9.3, choix de Claude, comme Gamelist 0.8.7) : ce que la liste sait s'affiche tout de suite, chaque source a une durée limite (`PATIENCE` dans `src/lib/catalog.js` : Google 12 s, Open Library 10 s) et sa réponse tardive sert à la prochaine ouverture. Tout ce qui est sous le résumé l'attend, pour que rien ne glisse sous le doigt. Sans clé Google, le résumé passe en premier dans la file d'Open Library.
- Résumé anglais d'abord, puis français (demandé par Thibaud, v0.9.4) : Google a 0,7 s d'avance, ensuite l'anglais d'Open Library s'affiche, et le français de Google le remplace s'il arrive, sans déplacer la suite. Google est cherché dans plus d'éditions (sous-titres, deuxième recherche). Wikipédia écarté : peu de livres trouvés par leur numéro Open Library, et son début parle de la parution, pas de l'histoire.
- Projet Firebase séparé de celui de Watchlist.
- Commun extrait dans `core/`, ici. Watchlist n'est pas touchée : elle est utilisée, et la convertir n'apporterait rien de visible.
- Deux catalogues : Open Library (sans clé : styles, auteurs, popularité) et Google Livres (clé du groupe, facultative : résumés français, parutions récentes).
- « Annuler » (demandé par Thibaud, v0.10.0) : `core/snack.jsx` et `snack.css`, les mêmes dans les trois dépôts, reporter toute correction. Message en bas, liseré de la couleur de l'appli. Toute action qui peut se défaire appelle `say(texte, defaire)` : avis, listes, recos supprimées ou envoyées, noms, clé. Pas pour un simple choix (couleur, filtre), ni le Match, qui a son bouton. Avis à la chaîne : 0,13 s pour voir son choix puis 0,18 s de glissement (0,87 s en tout avant).

## Contraintes
- Google Livres : 1 000 demandes par jour pour la clé. Les fiches sont gardées 30 jours sur le téléphone.
- Open Library est lent (2 à 10 s) : premières listes livrées dans `public/depart.json`, et ce qui est gardé sur le téléphone s'affiche d'abord, puis se rafraîchit.
- Open Library : une demande par seconde, respectée dans `src/lib/catalog.js`.
- Il n'existe pas de liste gratuite des nouveautés françaises : « Nouveautés » = paru depuis moins de trois ans, traduit ou écrit en français, et déjà lu sur Open Library.

- Mangas : trop peu de parutions récentes avec couverture, donc « Nouveautés » n'y apparaît que s'il y en a au moins trois.

## Prochaine étape
Vérifier sur un vrai téléphone la fluidité des mouvements, avec de vraies couvertures.

Créer le groupe et essayer sur de vrais téléphones. Ajouter la clé Google Livres, puis vérifier ses vraies réponses : seul Open Library a été testé en réel.
