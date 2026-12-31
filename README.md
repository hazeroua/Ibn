# Ibn — Les Chemins d'Ibn Khaldoun

Jeu d'aventure en monde ouvert dans le Maghreb du XIVe siècle, qui suit la vie d'Ibn Khaldoun (1332–1406), de Tunis à Damas.

> **Damas, 1401.** Encerclé par l'armée de Tamerlan, un vieil historien se fait descendre par une corde le long des remparts pour affronter le conquérant. Pour sauver la ville, il va lui raconter sa vie.

## Jouer

Sous Windows, avec [Node.js](https://nodejs.org) installé : double-cliquer sur `Jouer.bat`. Le jeu s'ouvre dans le navigateur.
Sur un autre système : `node serveur.mjs`.

### Version Godot (en cours)

`Jouer-Godot.bat`, avec Node.js et le moteur [Godot 4.8](https://godotengine.org) (version Windows standard) rangé dans `.moteur/`.
Au premier lancement, Tunis est reconstruite à partir de la version Three.js, en une à deux minutes. Pour la refaire à la main : `node outils/fabriquer_ville.mjs`.

## Le projet

- [`Docs/CONCEPTION.md`](Docs/CONCEPTION.md) : le premier jeu jouable (techno, direction artistique, géographie, architecture, missions).
- [`Docs/`](Docs/README.md) : la vision complète (histoire, synopsis, missions, philosophie).
- [`CLAUDE.md`](CLAUDE.md) : règles de travail.

Three.js, modules JavaScript, aucune étape de build, aucune ressource téléchargée : décors, personnages, animations et sons sont générés par le code.
