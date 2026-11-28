# CLAUDE.md — Les Chemins d'Ibn Khaldoun

Jeu d'action-aventure en monde ouvert sous **Unreal Engine 5.8** sur la vie d'Ibn Khaldoun (1332–1406). Le projet **repart de zéro** sous Unreal depuis le 27 novembre 2026 (`Docs/reboot-unreal.md`) ; la seule feuille de route active est `Docs/06-roadmap-mvp.md` (tickets U1 à U7). Le dépôt ne contient plus que la documentation (28 novembre 2026) : tout le code Godot a été retiré et reste consultable dans le tag Git `archive-godot`, sans reprise automatique. Développé par Claude Code ou Codex : **l'agent fait tout** ; le porteur du projet ne fait que télécharger certaines ressources (dont le moteur, derrière un compte Epic) et jouer. Il ne lit pas le code : rends compte en français simple.

**Machine Windows de développement = configuration minimale du jeu :** Intel Core Ultra 7, **puce graphique intégrée Intel Arc**, aucune carte graphique dédiée. macOS Apple silicon est aussi pris en charge pour développer et lancer le jeu, sans remplacer la cible ni les budgets Windows.

## ⛔ Règle absolue n° 1 : aucun raccourci
- Chaque système est écrit **directement dans sa version définitive**, avec **la meilleure optimisation possible pour le pire cas**. Interdits : version « provisoire », « pour l'instant », « on optimisera plus tard », `TODO`/`FIXME`/`HACK`, fonctions vides ou valeurs factices présentées comme terminées, solutions qui ne tiennent que le cas moyen.
- Avant de coder, **écrire les pires cas** : nombre maximal de PNJ, cavaliers et objets visibles ; puce intégrée ; partie de 100 heures ; galop à pleine vitesse en zone dense ; tous les systèmes actifs en même temps.
- Structures de données et algorithmes choisis pour leur **complexité dans le pire cas** ; **zéro allocation** dans les chemins par image.
- Chaque système a un **test de charge** qui reproduit son pire cas, avec des mesures.
- Si une contrainte empêche la meilleure solution : **le dire et s'arrêter pour demander**, jamais livrer au rabais.
- **Un ticket limite le périmètre, jamais la qualité.**

## ⛔ Règle absolue n° 2 : le porteur du projet ne manipule rien
- Ne jamais lui demander d'ouvrir l'éditeur Unreal, de cliquer, de régler une valeur ou de créer un fichier. Seule exception : installer Unreal Engine 5.8 par l'Epic Games Launcher (compte obligatoire, `Docs/00-installation.md`).
- **Le texte versionné est la source de vérité** : C++, scripts Python de l'éditeur, `.ini`, données JSON. Tout `.uasset` ou `.umap` est **produit par un constructeur Python** lancé sans fenêtre, jamais réglé à la main dans l'éditeur.
- **Aucune logique en Blueprint** (binaire, illisible par l'agent, impossible à fusionner).
- Ressources libres téléchargées par script ; seules celles derrière un compte (Fab, Megascans, achats) vont dans `Docs/ressources-a-telecharger.md`, puis `Import/`.
- **Vérifie toi-même** : tests automatisés, mesures sur version empaquetée, captures relues avec Read.

## Commandes actives

| Besoin | Commande |
|---|---|
| Installer / vérifier les outils | `Tools/installer.ps1` (versions figées : `Tools/versions.json`, chemins : `Tools/outils.json`) — à créer par le ticket U1 |
| Porte technique U1 | `Reboot/UnrealValidation/` (créé par U1, protocole dans `Docs/06-roadmap-mvp.md`) |
| **Tout valider** (outils, ressources, compilation C++, constructeurs Python, tests automatisés, empaquetage Windows, mesure de chaque niveau, captures, budgets) | `Jeu/valider.bat` ou `Jeu/Outils/valider.ps1 [-Niveau <id>] [-Profil <profil>] [-DurationSeconds 30] [-SansMesure]` — créé par U2 |
| Lancer la dernière version empaquetée | `Jeu/lancer.bat` — créé par U2 |

Windows : `powershell -NoProfile -ExecutionPolicy Bypass -File <script>`. macOS : `pwsh -NoProfile -File <script>`. Les scripts Windows et macOS coexistent ; ne jamais supprimer l'un pour adapter l'autre.

Rapports : `Jeu/Rapports/<date>-<profil>/<niveau>/` ; compte rendu de la dernière validation : `Jeu/Rapports/derniere-validation.txt`.

Aucune de ces commandes n'existe encore : le dépôt ne contient que la documentation. Les anciennes commandes Godot (tag `archive-godot`) ne valident aucun ticket.

## Où se trouvent les choses
- `Docs/` : sources de vérité ; `Docs/archive/` (dont `archive/godot/`) : anciens projets, non contractuels.
- `Docs/06-roadmap-mvp.md` : **ne travailler que sur le premier ticket non bloqué**.
- `Jeu/` : **le jeu Unreal** (créé par U2) — `Source/` (modules C++ jeu, éditeur, tests), `Config/`, `Data/` (toutes les données JSON, dont `Data/budgets/<niveau>.json`), `Constructeurs/` (Python de l'éditeur), `Content/` (produit par les constructeurs), `Outils/` (pipeline). Architecture : `Docs/05-technologies.md`.
- `Tools/` : installation, versions figées, outils transverses (inspection des archives 3D) — à créer par U1.
- `Import/` : dépôt des ressources téléchargées à la main (non versionnées).
- Code Godot : retiré du dépôt, consultable seulement dans le tag Git `archive-godot`.

## Documents à lire selon la tâche
- Toujours : `Docs/README.md`, `Docs/reboot-unreal.md` et le ticket actif de `Docs/06-roadmap-mvp.md`.
- Technique : `Docs/05-technologies.md`.
- Vision ou contenu futur : `Docs/01-vision-et-attentes.md`, puis les documents de conception concernés.
- Contenu (mission, dialogue, Codex, livret) : `Docs/08-synopsis.md`, `Docs/04-missions.md`, `Docs/03-game-design.md`, `Docs/07-philosophie.md` (chaque mission sert au moins une des 20 idées), `Docs/02-histoire.md` (faits). **Jouer d'abord, apprendre ensuite** : jamais de texte explicatif imposé.

## Skills et agents du projet
- Skills : `nouvelle-fonctionnalite` (méthode obligatoire de chaque tâche), `valider`, `unreal-cpp`, `nouvelle-carte`, `ressource-libre`, `nouvelle-mission`, `fin-de-mvp` (manuelle).
- Claude Code charge les skills depuis `.claude/skills/` ; Codex charge leurs équivalents depuis `.agents/skills/` et les règles de `AGENTS.md`. Maintenir les deux variantes.
- Agents : `verificateur` (**obligatoire avant d'annoncer qu'un travail est fini**), `garant-performance` (avant tout système par image ou à grand nombre d'objets), `historien` (tout contenu historique), `directeur-artistique` (tout visuel), `concepteur-gameplay` (missions et systèmes de jeu).
- Les hooks de `.claude/hooks/` (refus des marqueurs interdits, contrôle du code) ont été retirés avec le code Godot ; le ticket U2 les recrée pour le C++ et le Python, avec `.claude/settings.json`.

## Code
- **C++** pour toute la logique, selon la convention d'Epic (préfixes `A`/`U`/`F`/`E`/`I`) ; avertissements traités comme des erreurs ; `Tick` désactivé par défaut.
- **Python de l'éditeur** pour construire assets et niveaux (constructeurs déterministes, sans fenêtre).
- Données en JSON dans `Jeu/Data/`, lues et validées par le C++ (erreur explicite, jamais de valeur par défaut silencieuse).
- Aucune allocation par image (`Reserve`, `TInlineAllocator`, tampons réutilisés) ; répétitions instanciées ; lointain en niveaux de détail et imposteurs ; matériaux partagés par instances.
- Noms de code en anglais ; commentaires et textes du jeu en français, traduisibles (`FText`).
- Toute ligne de journal `Error:`, tout `Fatal error`, tout échec de `check` ou d'`ensure` fait échouer le pipeline : corriger la cause, ne jamais filtrer le message.
- Version du moteur et des dépendances **figées** (`Tools/versions.json`) : ne rien changer sans le demander.

## Performance (non négociable)
**60 i/s en 1080p sur la puce Intel Arc intégrée, dans le pire cas, sur version empaquetée.** Le profil de rendu (Lumen, Nanite, ombres, mise à l'échelle) est choisi par la porte U1 ; budgets par niveau dans `Jeu/Data/budgets/`. Ne jamais assouplir un budget sans l'accord du porteur du projet ; signaler immédiatement tout dépassement.

## Fin de chaque tâche
Rapport en français simple : ce qui a changé ; pires cas traités et mesures ; **la commande unique pour essayer** ; ressources à télécharger éventuelles. Un ticket = une branche Git = un ou plusieurs commits clairs.

## Histoire
Ne jamais contredire `Docs/02-histoire.md` ; tout contenu inventé porte `"statut_historique": "F"` (fiction) ou `"P"` (plausible) ; peuples, religions et cultures représentés avec respect et nuance.
