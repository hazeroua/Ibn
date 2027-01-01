extends Resource
## Les emprises sont locales au lieu de Monde.LIEUX, au niveau de son sol.
@export var cle: StringName
## x0, x1, z0, z1, plafond, étalonnage, poussière et amincissement.
@export var ambiances: Array[Array]
## Du nu intérieur des portes au mur de prière.
@export var salle: AABB
@export var nefs: int
@export var largeur_axiale: float
## Demi-emprise du reflet urbain et distance de raccord à la lune.
@export var reflet: Vector3
