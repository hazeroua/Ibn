# Plus tard : idées mises de côté

Ce qu'on a décidé de ne pas faire dans cette version, avec de quoi reprendre sans tout rechercher.

## Donner une voix aux personnages

**Décision du 30 décembre 2026 :** la V1 sort sans voix. La fabrication des voix est remise à plus tard, à la demande de l'auteur. Quand elle reprendra : **en arabe d'abord**, des voix réalistes, pour donner une âme aux personnages.

**Ce qui est prêt**
- Le lecteur de voix a été retiré avec les sons calculés, le 30 décembre 2026. Il est dans Git au commit `b93aa8e` (`src/audio/voix.js` et `voix_lecture.js`) : lèvres, souffle et tête suivaient le son.
- 196 répliques, environ 11 minutes, avec les voyelles, l'intention de jeu et une fiche par voix : `outils/voix/repliques.json`. **À faire relire par un arabophone.**
- Le modèle gratuit [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (licence Apache 2.0, usage commercial permis) a été téléchargé et vérifié. Il crée une voix à partir d'une description, sans copier une vraie personne.

**Ce qu'on a appris :** sur le processeur de cet ordinateur, le modèle est trop lent, plus de trois minutes sans finir une seule phrase. **Aucune voix n'a donc encore été entendue.**

**Reprendre l'essai**
1. Prendre la version du même modèle faite pour les cartes graphiques ordinaires : [ggml-org/VoxCPM2-GGUF](https://huggingface.co/ggml-org/VoxCPM2-GGUF), fichier `Q8_0` et son compagnon `mmproj`, 3,6 Go en tout. **À demander à l'auteur avant de télécharger.**
2. Prendre le programme qui la joue : llama.cpp pour Windows, version « vulkan-x64 » (31 Mo).
3. Fabriquer trois répliques, plusieurs prises de chacune : Tamerlan qui menace à voix basse, Rachid qui se retient de rire, Hamdan qui s'emporte. Les faire écouter à l'auteur avant toute autre chose.

**Si le modèle ne convainc pas :** le service de Google (payant, une clé à créer par l'auteur) ou de vrais comédiens. Jamais la voix d'une vraie personne sans son accord, jamais de voix fabriquée pour l'appel à la prière, le Coran ou les invocations. Steam demande de déclarer les voix fabriquées.

## Réglages pour les petits ordinateurs

Décision de l'auteur, le 29 décembre 2026 : le jeu peut être un peu lourd. Les bons ordinateurs l'affichent dans sa pleine qualité ; les plus petits pourront la baisser dans les réglages. À faire après le premier chapitre : trois niveaux de qualité essayés sur de vraies machines modestes, et un choix automatique au premier lancement.

## L'histoire après la V1 : pistes, rien n'est décidé

Décision de l'auteur, le 30 décembre 2026 : la V1 contient le prologue, les missions 1 et 2 et la balade libre. La suite de l'histoire et les nouvelles animations se décident après qu'il y a joué.

Trois idées qui utilisent ce que la V1 a déjà semé, toutes inventées [F] :
- **Le cheval de bois.** Le jouet aperçu dans une ruelle, puis dans la tente de Tamerlan, n'est pas du butin : Rachid le garde depuis la nuit du serment. L'un a le cheval, l'autre a la patte. À la fin, elles s'emboîtent.
- **L'écriture de Rachid.** Il griffonne dans le Carnet depuis le début. Plus tard, une fausse lettre passe entre les mains du héros : c'est le joueur qui reconnaît l'écriture, sans qu'on la lui montre.
- **Le bateau au large.** Le frère de Bou Saïd est à bord, et on ne laisse descendre personne. C'est par lui que la peste arrive.

Après la V1, animations mises de côté : gestes rares des bêtes, fumées et poussière, mains qui tiennent les objets, objets manipulables à Fès et chez les nomades, habitants qui se souviennent d'un jour à l'autre.
