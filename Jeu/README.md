# Jeu Unreal — ticket U2

`IbnKhaldoun.uproject` est le socle C++ du jeu. Les données sources sont dans `Data/`, les cartes sont générées par `Constructeurs/construire_socle.py` et les sorties locales sont ignorées par Git. Aucune ressource tierce n'est requise pour `terrain_test`.

## Cas extrêmes retenus

- Le catalogue refuse JSON invalide, ID dupliqué, chemin de carte extérieur à `/Game/Maps/` et niveau par défaut absent.
- La sonde de mesure préalloue au plus 65 536 échantillons ; une saturation échoue explicitement. Aucun ajout de tableau ni création de chaîne n'a lieu dans le chemin par image.
- Les données du jeu sont copiées seulement si leur empreinte change. Le constructeur de cartes ne reconstruit pas si ses entrées sont identiques et que les cartes existent.
- La mesure de la machine Intel Arc actuelle est diagnostique. Un dépassement de fréquence d'images est rapporté séparément ; toute collision manquée, erreur ou crash reste un échec fonctionnel.
- Le vrai monde ouvert 4 × 4 km et son streaming arrivent dans U3. Le socle ne présume pas que ce niveau de test donne la charge maximale du jeu.

## Commandes

Sous Windows :

```powershell
Jeu\valider.bat
Jeu\lancer.bat
```

Sous macOS :

```sh
Jeu/valider.command
Jeu/lancer.command
```

La même chaîne empaquette pour Mac (`Build/Mac/IbnKhaldoun.app`) et mesure sans forcer DirectX. Ce chemin n'a pas encore été exécuté sur un Mac.

La sonde mesure en plein écran sans bordure, à la taille native de l'écran ; le plein écran exclusif est abandonné parce que Windows le retire à chaque perte de focus. Le jeu démarre en fenêtre (les réglages d'écran enregistrés ne faussent donc pas la mesure), puis la sonde règle le pourcentage de rendu pour rendre 1080 lignes, quelle que soit la définition de l'écran. `rapport.json` donne la taille d'écran, le pourcentage de rendu et la résolution réellement rendue ; une image rendue hors de ce mode invalide la mesure au lieu de la fausser. Le code de sortie du jeu ne reflète que le fonctionnement ; un dépassement de budget est lu dans le rapport.

`-SourceOnly` vérifie les JSON sans Unreal. `-SansMesure` exécute la chaîne fonctionnelle et empaquette sans diagnostic de fréquence d'images. `-SansEmpaquetage` s'arrête après les tests C++. Les résultats sont dans `Rapports/derniere-validation.txt` et sous `Rapports/<date>-<profil>/<niveau>/`.

## Limites en cours de vérification

Le dépôt doit intégrer U1 (#109, PR #116) pour figer l'installation des outils et le choix final du profil de rendu. Le profil C est utilisé par défaut pour ce premier niveau sans asset tiers. La CI Unreal a besoin d'un runner Windows disposant d'Unreal 5.8 ; le contrôle des sources tourne sur les runners GitHub ordinaires.
