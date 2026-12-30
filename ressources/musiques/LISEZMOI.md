# Mettre une vraie musique dans le jeu

1. Prenez un fichier mp3, ogg, m4a ou flac.
2. Donnez-lui le nom du moment, par exemple `serment.mp3`.
3. Déposez-le dans ce dossier et relancez le jeu. C'est tout.

| Nom du fichier | Quand on l'entend | Durée conseillée |
|---|---|---|
| `titre` | Écran titre | 1 à 2 min |
| `serment` | Le toit, le coucher de soleil, les figues | 60 à 90 s |
| `premiere_sortie` | L'horizon s'ouvre après Bab Jedid, une seule fois | 30 à 40 s |
| `idee` | L'idée naît au tableau | 20 à 30 s |
| `armee` | L'armée apparaît | 40 à 60 s |
| `separation` | « Je veux être de ce côté-là. » | 30 à 45 s |
| `generique` | Fin du premier chapitre | 2 à 3 min |

Sans fichier, rien ne le remplace : on entend le monde. La musique entre et sort en douceur, et baisse quand quelqu'un parle.

**Pour écouter sans jouer** : lancez le jeu, puis ouvrez `banc-son.html` à la même adresse. Les sept moments y sont, vides ou remplis.

**Pour régler** (facultatif) : ouvrez `index.json` avec le Bloc-notes. Pour chaque moment :

- `volume` : de 0 à 1 ;
- `debut` : à quelle seconde du morceau commencer ;
- `entree` et `sortie` : durée des fondus, en secondes ;
- `fichier` : seulement si le fichier porte un autre nom ;
- `credit` : titre, auteur et licence.

**Droits** : n'utilisez qu'un morceau que vous avez le droit de publier, et ajoutez sa ligne dans `ressources/LICENCES.md`.
