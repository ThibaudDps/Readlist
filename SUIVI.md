# Suivi

## État
v0.1.0 prête, pas encore en ligne : Explorer, Recos (Pour toi, Reçues, Envoyées), Biblio, fiche, page auteur, page style.

## Décisions
- Pas de Match : réservé à Gamelist.
- Comme Watchlist : pas de compte, un prénom et un lien d'invitation qui vaut mot de passe, avis en trois niveaux, même style.
- « Pour toi » en deux vues, par style et par auteur, dès un livre aimé. Chaque rangée dit quel livre l'explique.
- Projet Firebase séparé de celui de Watchlist.
- Commun extrait dans `core/`, ici. Watchlist n'est pas touchée : elle est utilisée, et la convertir n'apporterait rien de visible.
- Deux catalogues : Open Library (sans clé : styles, auteurs, popularité) et Google Livres (clé du groupe, facultative : résumés français, parutions récentes).

## Contraintes
- Google Livres : 1 000 demandes par jour pour la clé. Les fiches sont gardées 30 jours sur le téléphone.
- Open Library : une demande par seconde, respectée dans `src/lib/catalog.js`.
- Il n'existe pas de liste gratuite des nouveautés françaises : « Nouveautés » = paru depuis moins de trois ans, traduit ou écrit en français, et déjà lu sur Open Library.

## Prochaine étape
Vérifier les deux catalogues avec de vraies réponses (testés seulement avec des réponses simulées), mettre en ligne, créer le groupe.
