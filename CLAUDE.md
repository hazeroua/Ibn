# CLAUDE.md — Ibn

Jeu en monde ouvert dans le navigateur (Three.js, modules ES, aucun build) sur la vie d'Ibn Khaldoun. Le porteur du projet joue et décide ; il ne lit pas le code : lui rendre compte en français simple.

## Repères
- `Docs/CONCEPTION.md` fait foi pour la techno, la direction artistique, la géographie et les contrats entre modules.
- Contenu (mission, dialogue, livret) : `Docs/08-synopsis.md`, `Docs/04-missions.md`, `Docs/07-philosophie.md`, `Docs/02-histoire.md`. Jouer d'abord, apprendre ensuite : une aventure pour tout le monde, jamais un cours ni de la philosophie (`Docs/CONCEPTION.md` section 9). Tout contenu porte son statut : [H] historique, [P] plausible, [F] fiction.
- `Docs/archive/` : anciennes versions (Godot, Unreal), sans valeur pour le code actuel.

## Règles
- Lancer : `Jouer.bat` ou `node serveur.mjs`. Toujours vérifier dans le jeu réel, avec des captures, avant d'annoncer qu'un travail est fini.
- Code et commentaires en français, fichiers de moins de 600 lignes, aucune allocation dans les boucles par image, répétitions instanciées. La beauté passe avant la légèreté : au moins 30 images par seconde en qualité haute sur l'ordinateur de l'auteur (Intel Arc 140V), 60 sur une bonne carte. Les petits ordinateurs auront des réglages plus bas, plus tard.
- Aucune ressource téléchargée à l'exécution.
- Avant d'ajouter ou de changer une mission, un lieu, un personnage ou une mécanique, répondre aux cinq questions de `Docs/CONCEPTION.md` section 9 (donner envie de revenir), et donner les réponses dans le compte rendu. Faire réagir l'existant passe avant ajouter du contenu.
- La prière et les mosquées rythment chaque ville, avec respect et sans jamais rien imposer au joueur (`Docs/CONCEPTION.md` section 11).
- Garde-fous (`Docs/CONCEPTION.md` section 13) : tout défaut signalé par l'auteur devient une règle générale avec son contrôle automatique, et `node outils/garde-fous.mjs` doit passer avant toute version jouable.
- Un lieu n'est fini que s'il est habité : les six couches de `Docs/CONCEPTION.md` section 10, objets oubliés et imperfections compris.

## Git
- Une branche par sujet, historique linéaire, un commit par étape logique. Pas de commit « wip » ni de correctif d'un commit pas encore poussé : on le corrige avant.
- Messages en français : `type(portée): résumé`, avec `feat`, `fix`, `docs`, `refactor`, `perf` ou `chore`. Le corps dit pourquoi.
- Ne pousser, ouvrir une PR ou fusionner que sur demande.
