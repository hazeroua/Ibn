# Plus tard : idées mises de côté

Ce qu'on a décidé de ne pas faire dans cette version, avec de quoi reprendre sans tout rechercher.

## Donner une voix aux personnages

**Décision du 29 décembre 2026 :** pas de voix dans cette version. Les dialogues restent en texte, les lèvres bougent.

**L'idée :** des voix rares, seulement pour une vingtaine de répliques fortes. Deux voies possibles :
1. **De vrais comédiens**, en arabe sous-titré ou en français.
2. **Un modèle de voix**, si l'essai ne sonne pas « vidéo TikTok ».

**Le modèle repéré : [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2)** (informations lues sur sa fiche, rien n'a été essayé)
- Crée une voix à partir d'une description, sans copier une vraie personne. Français et arabe annoncés.
- Licence Apache 2.0, usage commercial permis. Environ 5 Go, plus ses outils Python (poids inconnu).
- Tourne sur l'ordinateur ; les phrases sont fabriquées une fois puis rangées dans le jeu, sans effet sur la fluidité.
- **Inconnu :** la qualité en français et en arabe, et la vitesse sur cette machine (la fiche demande environ 8 Go de mémoire graphique).

**Reprendre l'essai**
1. Télécharger le modèle dans un dossier à part.
2. Installer `voxcpm` avec Python 3.13 dans un environnement isolé. Avec `uv`, écarter `funasr` (reconnaissance vocale, inutile ici), sinon l'installation sans compilation échoue : une ligne `funasr ; sys_platform == 'jamais'` dans un fichier passé à `--overrides`.
3. Lancer `python -I outils/voix/essai.py <modèle> <sortie> 2`. Le script, jamais exécuté à ce jour, contient les descriptions de voix et les répliques.

| Personnage | Français | Arabe (à faire relire) |
|---|---|---|
| Rachid, 68 ans | Tu as vieilli, Abd al-Rahman. | لقد شِختَ يا عبدَ الرحمن. |
| Tamerlan | Raconte. Si ton histoire me plaît, je t'écoute. Sinon… Damas brûle. | احكِ. إن أعجبتني حكايتُكَ أصغيتُ إليك. وإلّا… احترقت دمشق. |
| Ibn Khaldoun, 69 ans | Alors… il faut commencer par les figues. | إذن… علينا أن نبدأَ بالتّين. |

**Avant de décider :** écouter la même réplique en texte seul, avec un comédien et avec le modèle, dans la vraie scène de la tente.

## Réglages pour les petits ordinateurs

Décision de l'auteur, le 29 décembre 2026 : le jeu peut être un peu lourd. Les bons ordinateurs l'affichent dans sa pleine qualité ; les plus petits pourront la baisser dans les réglages. À faire après le premier chapitre : trois niveaux de qualité essayés sur de vraies machines modestes, et un choix automatique au premier lancement.
