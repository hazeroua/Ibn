# Première rue

**Hors cible.** Sur le portable testé, la ville s'installe beaucoup plus vite. Le premier dessin des surfaces 3D bloque encore le livre. Les mesures portent sur le processus du jeu, une fois les données fabriquées. Elles excluent la construction de l'édition et l'import de l'éditeur.

## Choix

[Modern Warfare II](https://support.activision.com/modern-warfare-ii/articles/modern-warfare-ii-pc-troubleshooting) prépare les nuanceurs dans le menu principal. [The Last of Us Part I](https://feedback.naughtydog.com/hc/en-us/articles/14855044836884-The-Last-of-Us-Part-I-v1-0-3-0-Patch-Notes-for-PC) a corrigé l'affichage irrégulier de la progression. Ici le vrai titre s'ouvre tout de suite après l'initialisation du moteur. Le joueur peut régler le jeu, quitter ou choisir son départ. Le dernier choix de partie attend la fin de la préparation. Un second clic sur le même choix l'annule.

Le filet compte des étapes, sans prédire les secondes restantes. Les lectures avancent par demandes envoyées puis ressources reçues. Le dernier segment attend le peuplement et le rendu avec la caméra du héros. La barre ne progresse pas pendant un blocage du moteur. Le récit reste chargé sur demande.

Les [pipelines de Godot 4.8](https://docs.godotengine.org/en/4.8/tutorials/performance/pipeline_compilations.html) expliquent pourquoi la première image coûte encore cher. Le Shader Baker à l'export traduit les nuanceurs vers un format intermédiaire. Le pilote fabrique ensuite ses pipelines natifs. Les ubershaders servent pendant la compilation des variantes spécialisées. Les compteurs MESH, SURFACE, DRAW et SPECIALIZATION distinguent ces cas. Un DRAW en cours de jeu serait un signal d'alerte. Un zéro ne suffit pas à prouver la fluidité.

Les [caches de Godot](https://docs.godotengine.org/en/4.8/classes/class_projectsettings.html#class-projectsettings-property-rendering-rendering-device-pipeline-cache-enable) restent actifs. Le cache du pilote est indépendant. Le [fil de rendu séparé](https://docs.godotengine.org/en/4.8/classes/class_projectsettings.html#class-projectsettings-property-rendering-driver-threads-thread-model) présente des risques de plantage documentés. Les lectures utilisent les tâches de ResourceLoader par lots. Lancer tous les lots à la fois a bloqué une copie d'essai.

## Ce qui a changé

1. **Ville.** Le montage à froid passait 888 s dans la ville. La lecture des tampons de milliers de MultiMesh imposait des allers-retours entre processeur et carte. Les limites et rayons de 5 896 lots et les matrices de 3 189 groupes de petits objets sont calculés hors jeu. L'outil relit le fichier et compare toutes les valeurs. Les empreintes des scènes conditionnent la réutilisation.
2. **Passants.** La réserve de 48 passants est conservée. La coupe et les coefficients de teinture sont préparés avec les recettes existantes. La première fabrication a produit 182 poses assises et 84 en tailleur. La nouvelle version de la foule utilise les plis intégrés aux habits. La ressource refaite avec cette version ne contient que les 19 paires de coefficients de teinture, soit 1 792 octets au lieu de 14,86 Mo. L'outil sait encore préparer les maillages pour les modèles qui le demandent. Une tâche contrôle les empreintes des modèles. Les matières sont reprises sur les maillages originaux. Une recette ou un modèle modifié retrouve le calcul normal.
3. **Lecture et dessin.** Les ressources communes restent en mémoire pendant le montage. Le livre couvre le peuplement. Les premiers dessins utilisent la résolution et les réglages réels. Deux intervalles consécutifs sans nouveau SURFACE ni DRAW sont attendus, dans une limite de douze dessins. Cette limite évite une attente infinie lorsque la scène change en permanence.
4. **Édition Windows.** L'[exporteur officiel](https://github.com/godotengine/godot/blob/4.8-stable/editor/export/shader_baker/shader_baker_export_plugin.cpp) reçoit une matière par nuanceur dans un projet temporaire, y compris pour les matières créées par script. Les 60 fichiers de nuanceurs du jeu avaient 60 contenus distincts. Aucune variante visuelle n'a été supprimée. Les fichiers Vulkan intermédiaires sont livrés avec la copie. Le premier échantillon couvrait 173 des 188 fichiers de nuanceurs apparus chez le témoin. Aucun cache de pipelines natifs n'est livré.

Seule adaptation hors des dossiers prévus, dans `ville/ville.gd` et `ville/debris.gd` — désactivation de l'interpolation des trois lots immobiles, appel facultatif des limites préparées et lecture des matrices déjà disponibles. Sans ces données, la ville reprend son calcul habituel.

## Reproduire sous Windows

Depuis la racine, avec Node 24, le moteur 4.8 dans `.moteur` et les ressources du projet déjà importées.

```powershell
node jeu/principal/outils/mesurer_demarrage.mjs --revoir
node jeu/principal/outils/mesurer_demarrage.mjs
node jeu/outils/preparer_windows.mjs
```

La première commande relit `mesures.json`. La deuxième réutilise la colonne initiale archivée et mesure la version courante. L'option `--avant=chemin/vers/jeu` rejoue aussi la version initiale sur la machine locale, avec le même protocole. L'option `--sans-cuisson` mesure la version source sans les fichiers Vulkan livrés. Les journaux, les copies et le JSON de chaque essai restent dans le dossier temporaire annoncé.

La troisième commande fabrique un dossier Windows autonome avec son propre `Jouer.bat`. Lancer ce fichier évite l'import à chaque départ. Le lanceur source `Jouer-Godot.bat` n'a pas changé. Il lance encore un import avant le jeu. Ouvrir directement le projet dans l'éditeur ne fournit pas les fichiers du Shader Baker de l'édition.

Chaque version part d'une copie neuve avec son propre moteur, son dossier utilisateur unique et des variables APPDATA et LOCALAPPDATA isolées. Seuls les imports, l'index des classes et les identifiants de ressources sont repris du répertoire interne. À froid, aucun cache utilisateur de nuanceurs ou de pipelines n'existe. À chaud, le processus redémarre dans cette même copie après fermeture du premier. Ni le cache de l'auteur ni celui du pilote ne sont supprimés.

Pour refaire les deux ressources après modification des scènes ou des patrons, dans une copie de fabrication, lancer Godot avec ces arguments.

```text
--headless --path jeu -s res://principal/outils/fabriquer_series.gd
--headless --path jeu res://principal/outils/fabriquer_poses.tscn
```

## Lire les chiffres

Intel Arc 140V, Vulkan Forward+, qualité Belle, 2 880 × 1 800 réellement affichés. Plusieurs processus Godot partageaient la machine. Les deux minutes rapportées n'ont pas été reproduites. La commande de mesure automatise la balade libre avec un pilote audio muet. La fenêtre observée commence à la première image de rue sans pause. Elle inclut l'image qui franchit 30 secondes, même si celle-ci est très longue. Il s'agit d'un départ immobile. Le parcours du récit est testé séparément sans fenêtre.

La colonne « livre » mesure le premier dessin du livre. Dans l'ancienne version, l'option de départ automatique sautait le titre interactif. Les durées de montage comprennent les méthodes de démarrage et l'instanciation des sous-scènes. La réserve est approchée entre l'entrée du premier passant et le signal ready du dernier nœud, juste avant sa personnalisation. Le premier dessin avec des pipelines est mesuré de bout en bout, avec les éventuels autres travaux de la même image. La navigation et la physique en jeu sont les derniers échantillons des moniteurs du moteur.

La lecture des fichiers binaires et la décompression Zstd sont chronométrées séparément sur les chemins observés en mode détaillé. Ce ne sont pas des temps à additionner au démarrage. Le cache disque du système reste actif. Les temps de lecture et de décompression figurant sous le tableau sont mesurés sur la paire sans rendu. Sans carte, le compteur de `essais/poids.gd` estime les triangles et les appels dans le champ de la caméra après 90 images. Les textures comptées sont les douze planches de ville en mémoire source, hors textures de rendu et autres modules. Le CPU est la durée moyenne de 300 images sans rendu à pas fixe de 30 i/s. Les passants mobiles et la charge concurrente font varier les résultats. Ces chiffres ne prédisent ni 60 i/s sur carte moyenne ni 30 i/s sur puce intégrée.

### Lecture des deux séries

Pour isoler l'effet du code, la comparaison détaillée conserve les mêmes données de départ. Le premier livre est le dessin de chargement dans le témoin et le titre utilisable dans la version modifiée. À froid, le montage de la ville passe de 888,46 à 4,73 s et celui de la foule de 41,78 à 1,69 s. Le premier intervalle avec des pipelines de surfaces reste à 98,17 s. Les trois spécialisations après l'ouverture n'établissent aucun lien de cause à effet avec les gels.

Un contrôle sur une copie plus récente a pris 197,84 s à froid et 129,70 s à chaud. Le premier dessin a bloqué le livre jusqu'à 83,61 s à froid. Les deux intervalles qui suivent la rue ont dépassé à eux seuls les 30 s prévues. La pire image est donc aussi la seule observée dans chaque fenêtre. Ce second essai a utilisé 190 fichiers Vulkan. Entre les séries, des données et du code ont changé dans plusieurs modules, notamment l'éclairage, la foule et le terrain. Les compteurs de la première image indiquent 1 269 646 primitives et 725 appels lors de la première série modifiée, puis 1 307 359 primitives et 755 appels. Ces compteurs incluent plusieurs passes. Les deux séries restent hors cible.

Les chiffres sans rendu viennent d'une paire de lancements consécutifs du même contenu avec la graine 1347, après le dernier changement de lecture sans fenêtre. La mémoire des 12 planches est identique, à 132 158 485 octets. La moyenne par image baisse sur cet échantillon, mais le signal de départ sans rendu arrive 7,26 s plus tard. Ni ce ralentissement ni le gain par image ne sont attribuables avec certitude à une seule modification sur cette machine partagée.

```text
Dernière couture sans rendu · 745782 triangles, 272 appels, 126.0 Mio de planches, 19.53 ms CPU/image

Contrôle sur une copie plus récente, modules modifiés entre les essais
Secondes          Titre        Rue    Pire image   Images   SURFACE/DRAW
froid             14,70     197,84      85,55        1           0/0
chaud              5,49     129,70      68,19        1           0/0

Comparaison à contenu constant
Vulkan Intel(R) Arc(TM) 140V GPU (16GB) (2880, 1800) qualité 2 · SPIR-V livrés 0 → 189
Durées en secondes                    Avant froid   Après froid   Avant chaud   Après chaud
Lancement → sonde                           19,23         11,93          5,50          5,50
Lancement → livre                           19,51         12,17          5,61          5,57
Lancement → titre interactif                    —         12,17             —          5,57
Attente des lectures des modules             4,70         15,64          2,87          4,29
Instanciation des racines                  0,0020        0,0027        0,0024        0,0025
Montage de lumiere                          1,342         0,302         1,167         0,257
Montage de terre                            6,425         2,937         3,798         2,888
Montage de ville                          888,461         4,725       751,592         4,659
Montage de cheval                           0,066         0,109         0,109         0,102
Montage de foule                           41,785         1,688        39,513         1,938
Montage de faune                            0,001         0,002         0,002         0,002
Montage de sons                             0,403         0,026         0,368         0,022
  dont réserve des passants                 22,06          1,47         19,92          1,61
Montage du héros                            11,85          9,40          3,15          0,77
Deux pas physiques, rendu inclus           86,461         0,074         2,054         0,061
Entre étapes avant Monde.pret¹               1,03          3,41          1,15          3,53
Lancement → signal Monde.pret             1062,04         50,48        811,38         24,08
Signal → rue, rendu compris                 25,24        135,83          6,31          8,73
Peuplement complet si terminé                   —          6,04             —          2,98
Image avec premiers pipelines 3D            98,72         98,17          5,47          2,88
Pire image du livre                       888,491        98,170       751,611         4,712
Lancement → rue jouable                   1087,28        186,31        817,69         32,82
Trois images suivantes                     44,581        25,338             —         3,743
Pire image sur les 30 s                    21,401        14,597        60,392        30,339
Images observées                                3            13             1            18
MESH / SURFACE / DRAW au départ          20/232/0      20/229/0      20/232/0      20/229/0
SURFACE / DRAW / SPÉC. en jeu              0/0/11         0/0/3         0/0/4         0/0/3
Physique en jeu, ms²                        8,633         8,955       588,950         3,508
Navigation en jeu, ms²                      0,226         0,223         0,157         0,098
¹ Inclut les changements de page et les attentes entre modules. Plusieurs lignes se recouvrent.
² Dernier échantillon du moteur. Le temps de compilation seul reste inconnu.
Sans carte graphique                        Avant         Après
Lecture isolée des .res/.scn, ms              402           347
Décompression Zstd isolée, ms                2858          2368
Ressources compressées                        241           243
Carte de navigation prête, s                 7,75          9,97
Signal Monde.pret, s                        13,52         20,79
Triangles estimés                          726441        726441
Appels estimés                                265           265
Planches de ville, Mio                      126,0         126,0
CPU par image sur 300, ms                   18,02         14,23
VERDICT HORS CIBLE — titre à froid, rue à froid, fluidité du livre à froid, image de plus de 33 ms à froid, titre à chaud, rue à chaud, fluidité du livre à chaud, image de plus de 33 ms à chaud
```

### Dernière intégration de la foule

La foule a changé de système de vêtements pendant les essais. Les anciennes poses ne sont plus demandées. Après actualisation, deux fabrications produisent le même fichier de 1 792 octets avec 19 teintures validées. La balade, le récit et les gestes passent sur cette copie. La mesure graphique du tableau précède cette dernière actualisation. Aucun nouveau chronométrage graphique n'est attribué à ce fichier. Sur la toute dernière copie, le passage sans carte donne 745 782 triangles, 272 appels estimés, 126 Mio pour les planches et 19,53 ms de CPU par image. Le signal Monde.pret arrive en 25,74 s. Le contenu a changé entre ces deux mesures.

La limite de temps du lanceur externe a interrompu le second banc après l'écriture des trois journaux, pendant la fermeture. L'option `--journaux=dossier` a permis de les relire et de vérifier le verdict, y compris avec une version de Node qui décompresse le premier bloc Zstd seulement.

### Contrôles

- Les [captures du livre](../.banc/livre.jpg) et de [la rue](../.banc/rue.jpg) proviennent d'une exécution de contrôle séparée du chronométrage. Elles restent locales. Elles montrent la scène de départ, sans valider tous les trajets et changements de qualité.
- La balade et `essai_recit` terminent chacun avec zéro défaut. L'essai de 60 s indique que tout passe. Un essai pendant la préparation ouvre les réglages, demande Histoire puis Balade libre et vérifie que seule la balade démarre.
- L'essai d'écran passe de quatre échecs à deux. Le premier bouton et Échap fonctionnent désormais aussi sans fenêtre. Un arrêt de 2,2 s dépasse les 2 s admises par ce test. Les portées d'ombres Normale et Belle restent différentes des valeurs de référence.
- Le vérificateur de Godot indique 992 fichiers et zéro erreur de ressource dans la copie de contrôle, qui inclut deux scripts de mesure temporaires. Les commandes Node de vérification et de l’essai de 60 s renvoient néanmoins 1. Windows signale des erreurs de dossiers système et de certificats. Deux corps Jolt restent alloués à la fermeture du vérificateur, comme dans la version initiale. Le contrôle initial détaillé identifie deux CharacterBody3D.
- Une expérience avec une vue de préparation réduite a rencontré une erreur FSR après le basculement de Vulkan vers Direct3D. Cette variante a été abandonnée et ses mesures exclues.



## Contrôle de l’image au démarrage

La fin du chargement remettait l’arbre en pause même après le départ donné par un abonné à `Monde.pret`. La caméra documentaire avançait alors que `Terre._process` ne pouvait plus mettre à jour les tuiles, les semis et les cultures. La pause de fin du placement précède maintenant le signal. Le livre garde la main après cette transmission. À la fin de la préparation du titre, il relit le signet pour tenir compte du fichier associé à la nouvelle scène.

- `node jeu/principal/outils/controler_demarrage.mjs` produit deux copies isolées. L’une utilise les cinq fichiers du démarrage enregistré avant ce chantier, l’autre ceux de la copie de travail. Le reste du jeu est identique. Pour changer de référence, passer `--reference=` suivi de l’empreinte du commit.
- Les tournées 3, 1 et 4 utilisent Forward+, le même pilote, la qualité Belle, une fenêtre de 1 600 × 900 et un pas fixe de 30 images/s. Le banc exige les verdicts de la tournée et les mêmes cadrages. Les contrôles de présence des personnes, des maillages, du décor et des plantes restent ceux de la tournée.
- Pour les 34 planches de jeu, le script relit les vrais JPEG. Il compare les zones à 400 × 225 et les masses de couleur à 80 × 45 pour atténuer les variations de vent et d’anticrénelage. Il refuse un décalage uniforme moyen de couleur supérieur à 6 %. Une fois ce décalage soustrait, il refuse un écart absolu moyen supérieur à 2,5 % sur toute la planche ou un écart de couleur moyenne supérieur à 14 % sur une zone de 64 × 60 pixels d’origine. Pour le vent, seul le contrôle local tolère un déplacement d’une demi-zone dans les deux sens. Un détail plus petit peut lui échapper. Les quatre pages du livre ont leurs propres vérifications dans la tournée.
- `--titre` lance seulement le parcours des boutons dans la scène principale. La caméra de la tente est indépendante de celle de la ville. Le test vérifie les deux, revient au titre puis démarre une balade. Les images et journaux restent dans le dossier temporaire annoncé au départ. `--vues=chemin` relit uniquement les séries de tournées déjà produites par le banc.

### Résultats de la reprise du démarrage

La trace de la version refusée montre une partie déjà lancée à l’image 79, au moment de la remise en pause. À l’image 82, la caméra est active et le sol ne peut plus suivre. Cette trace est partielle, le périphérique Direct3D 12 a ensuite été perdu. Les six tournées retenues utilisent Godot 4.8 stable, Vulkan, Forward+ et la puce Intel Arc 140V. Les cinq fichiers restaurés dans la copie témoin sont `principal/principal.gd`, `principal/menu.gd`, `ecrans/livre.gd`, `ville/ville.gd` et `ville/debris.gd` à la révision `801b9de`.

| Tournée | Bons avant | Bons après | Ratés avant / après | Durée avant / après en ms |
| --- | ---: | ---: | ---: | ---: |
| 1 · personnes | 165 | 165 | 0 / 0 | 37 955 / 26 707 |
| 3 · ville et puits | 70 | 70 | 0 / 0 | 49 476 / 13 572 |
| 4 · livre et campagne | 82 | 82 | 0 / 0 | 37 533 / 106 986 |

Chaque durée va du début de la tournée à son dernier contrôle, avant déchargement. Les premiers essais corrigés ont dépassé les 159 s après huit vues pour la partie 1 et après une à six vues pour la partie 3. Un diagnostic distinct, poursuivi hors délai, a rendu les 14 vues en 283 544 ms. Les résultats du tableau viennent des relances officielles avec la limite inchangée. Cette dispersion interdit de déduire un gain de vitesse du tableau.

Les 38 cadrages concordent. Les 34 planches du monde passent la comparaison. Sur les six vues fournies, le contrôle rejette les vues 10, 12 et 13 de la version refusée et accepte les six vues corrigées. La [contre-épreuve](.vues/contre-epreuve.txt) remplace ces trois images dans une copie des tirages et renvoie le code 1. La relecture des bons tirages renvoie le code 0. Le parcours du livre choisit Histoire pendant la préparation, vérifie la tente puis la terrasse, abandonne, contrôle le signet et lance Balade libre. Zéro défaut sur ce parcours et sur les essais de balade, de récit et de retour. L’essai des gestes passe aussi. Le contrôle des silhouettes rapporte 317 210 vérifications et aucune absence.

Les [vues de la ville](.vues/demarrage-ville.jpg), [la campagne](.vues/demarrage-campagne.jpg), [le parcours](.vues/demarrage-parcours.jpg) et [le détail des écarts](.vues/comparaison.txt) sont locaux et exclus de Git. Depuis la racine, `node jeu/principal/outils/controler_demarrage.mjs --vues=jeu/principal/outils/.vues` relit ces séries. Les tournées ont été rendues séparément avant relecture. Le [parcours du titre](.vues/parcours.txt) a été exécuté dans une autre copie avec le même script de contrôle. Dans cette exécution, la capture du livre est arrivée à 23 039 ms, celle de la tente à 72 580 ms et la nouvelle balade à 92 826 ms, abandon et retour compris.

**Blocage restant.** Dans une nouvelle copie avec son propre dossier utilisateur vierge, le [premier dessin](.vues/premier-dessin.txt) est passé de 0 à 221 compilations de surfaces en une image de 83 776 ms. La rue est apparue à 116 086 ms. Le compteur DRAW est resté à zéro pendant les 30 s suivantes. Le processus témoin a été arrêté après la mesure, à la fermeture. Le manque de mémoire disponible pendant le second essai ne permet pas de comparer les durées des deux lancements. Le prototype qui répartissait les instances par matière dans la scène a quitté brutalement avec le code 3221225477 avant le premier relevé de groupe. Il est exclu du jeu. Le livre peut encore se figer, y compris pendant le montage des modules.

## Points à transmettre aux autres dossiers

- `corps/distances.gd`, ligne `var donnees := modele.surface_get_arrays(0)`. Enregistrer la largeur calculée lors de la fabrication du modèle, puis lire `largeurs.append(modele.get_meta(&"largeur_epaules"))` si la donnée existe. Conserver le calcul actuel sinon.
- `foule/ouverture.gd`, ligne `const BUDGET := 450`. Étudier un budget plus long seulement sous le livre, en conservant le budget de jeu. Le premier échantillon consacre 37 ms de CPU au peuplement, réparties sur six secondes réelles.
- `lumiere/lumiere.gd`, ligne `portee = minf(portee, 60.0 + 12.0 * Reglages.qualite)`. Les niveaux Normale et Belle plafonnent les ombres sous la valeur annoncée par Reglages. Harmoniser le contrat de portée avec le test d'écran avant toute modification du rendu.

**Données de lieu rencontrées** — départ, sol et demi-monde dans Monde, étendue des rues dans ville.tscn, bassins dans tunis_fontaines.gd, SANS_COMPTOIR dans foule.gd, SOUK dans sons.gd, LIMITE et RALENTIR dans terre.gd et points fixes de poids.gd. Aucune nouvelle coordonnée dans le code ou les nuanceurs.
