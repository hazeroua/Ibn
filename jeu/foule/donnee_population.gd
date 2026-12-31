extends Resource
## Les points sont en mètres (x, z) par rapport à la géographie du lieu.
## Un poste peut accueillir plusieurs personnes avec des profils différents.
@export var geographie: Resource
## Pour chaque période : heure de début, minimum et maximum dehors.
@export var heures: PackedVector3Array
## poste : nom, places, profils, horaires et, au besoin, travail ou promenade.
@export var postes: Array[Dictionary]
## Points discrets d'entrée et de sortie derrière le décor.
@export var seuils: PackedVector2Array
## Dégagement devant l'oratoire, pour rejoindre le seuil dans l'axe de la porte.
@export var approche_priere := Vector2.INF
## Abri fixe du poste de repos : x, z, largeur, profondeur.
@export var abris: PackedVector4Array
## Bord de piste : début et fin en mètres parcourus, effectif et profils.
@export var route: Dictionary
