# Les voix : où on en est, comment reprendre

**État au 30 décembre 2026.** La V1 sort sans voix : l'auteur a remis leur fabrication à plus tard. Tout se passe par écrit, et les réglages « Voix » restent cachés.

## Ce qui est prêt
- `repliques.json` : 196 répliques (prologue, missions 1 et 2, tente), environ 11 minutes de voix (durée estimée). On y trouve aussi une fiche de voix par personnage, 10 rires et souffles à enregistrer à part, et 6 mots tunisiens proposés.
- `preparer.mjs` (avec `mesures.mjs`) : transforme les prises en fichiers du jeu.
- Le lecteur de voix (`src/audio/voix.js` et `voix_lecture.js`) a été retiré du jeu avec les sons calculés. Pour reprendre, le remettre depuis le commit Git `b93aa8e` et le rebrancher dans `src/audio/son.js`. Il jouait la prise depuis la bouche du personnage ; le sous-titre, les lèvres, la tête, la main et la caméra la suivaient.

**Essayé seulement avec des sons fabriqués, hors du jeu.** Aucune voix n'a encore été entendue dans le vrai jeu : c'est la première chose à vérifier.

## Reprendre
1. **Le modèle.** L'auteur a choisi VoxCPM2, sur son ordinateur. Il a été téléchargé et vérifié, mais il est trop lent sur le processeur : plus de 3 minutes sans finir une phrase. Il faudra une version pour carte graphique. `essai.py` est le script de cet essai.
2. **Trois répliques d'abord**, à faire écouter à l'auteur avant tout le reste : `m1-tamerlan-raconte`, `m1-rachid-barbe`, `m1-hamdan-vieux`.
3. **Enregistrer** en wav mono 48 kHz. On fait dire `vocalise` avec le ton de `ton` (`jeu` dit la même intention en français).
4. **Préparer**, depuis le dossier du jeu, avec ffmpeg installé :
   `node outils/voix/preparer.mjs <dossier des prises> --ffmpeg <chemin de ffmpeg>`
   Ajouter `--essai` pour voir le résultat sans rien écrire, `--tout` pour tout refaire.
5. **Lancer le jeu** : les voix et leurs réglages apparaissent d'eux-mêmes. Une réplique sans prise reste écrite.

## Les noms de fichiers
| Fichier | Rôle |
|---|---|
| `m1-hamdan-vieux.wav` | la prise, nommée comme l'`id` de la réplique |
| `m1-hamdan-vieux_1.wav`, `_2.wav` | plusieurs prises : la dernière est gardée |
| `m1-hamdan-vieux_ok.wav` | celle qu'on choisit : elle passe avant les autres |
| `m1-hamdan-vieux.mots.json` | facultatif, le moment des mots : `[["mot", début, fin], …]` en secondes |
| `ressources/voix/ar/<id>.opus` et `index.json` | écrits par l'outil, à ne pas modifier à la main |

La phrase française (`fr`) sert de clé. Si elle change dans le jeu, il faut la changer aussi dans `repliques.json`, puis relancer l'outil ; sinon la réplique redevient muette.

Les rires et les souffles (`prises_a_part`, noms en `x-`) ne sont pas encore branchés dans le jeu : l'outil les signale comme inconnus.

## À faire relire par un arabophone, avant d'enregistrer
- **Les voyelles de `vocalise`**, dans les 196 répliques : elles ont été posées sans relecture humaine, et une voyelle fausse s'entend. Les fins de phrase s'arrêtent exprès sans voyelle, comme on parle.
- **L'année 1401**, écrite en toutes lettres dans `p-recit-damas`.
- **Les six mots tunisiens** de `mots_tunisiens_proposes` : justes, et naturels dans la bouche de ces personnages ? Ils ne sont pas appliqués.
- **La pastèque ou le melon de Hamdan** : le mot dépend des fruits montrés à l'étal.
- **Le ton** : une phrase correcte peut sonner comme un livre.

## Ce qui manque à la liste
Les deux questions du sac, les réponses du joueur et la suite avec al-Abili.

## Règles
- Jamais la voix d'une vraie personne sans son accord.
- Jamais de voix de synthèse pour l'appel à la prière, le Coran ou une invocation : une telle réplique reste muette. Il n'y en a aucune dans la liste aujourd'hui ; si on en ajoute une, lui mettre `"muette": true` et l'outil la refusera.
