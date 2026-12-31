extends Resource
## Coordonnées métriques dans le repère du lieu. Chaque segment donne quatre
## points de Bézier. Le village et les poses de travail restent relatifs.
@export var origine: Vector2i
@export var cle: StringName
@export var nom: String
@export var centre: Vector2
## Demi-passage utile entre piédroits, fin de la porte, fin de l'évasement.
@export var seuil: Vector3
## Largeur de la zone de raccord et abscisses où elle rejoint les cultures.
@export var raccord: Vector3
@export var rempart: Vector3
@export var butte: Vector3
@export var dos: Vector3
@export var aire: Vector2
@export var cour: Vector2
@export var figuiers: PackedVector2Array
@export var bosquet: PackedVector3Array
@export var charrette: Vector2
@export var borne: Vector2
@export var pli: Vector3
@export var tour: Vector3
@export var visite: float
@export var courbes: PackedVector2Array
@export var profil: PackedVector2Array
@export var emprise: float
@export var replat: float
@export var qibla: float
## X, Z, lacet, largeur, hauteur, profondeur, enduit, menuiserie, dépendance.
@export var maisons: Array
@export var oratoire: Vector2
@export var puits: Vector2
@export var moulin: Vector2
@export var four: Vector2
@export var oliviers: PackedVector2Array
@export var betes: PackedVector3Array
@export var etals: Dictionary
@export var postes: Dictionary
@export var rangs: PackedVector2Array
## Début, fin, déport signé de la limite, culture × 32 + direction des rangs.
@export var champs: PackedVector4Array
@export var muret: Vector3
@export var oued: float
@export var solitaire: Vector2
## Heure, abscisse, déport, cible (abscisse ou point), inclinaison.
## À pied, heure, position et cible relatives au village, inclinaison.
@export var vues: Array
@export var cadres: PackedStringArray

func lieu() -> Vector3:
	var p := Vector2(origine) + centre
	return Vector3(p.x, p.y, visite)


func priere() -> Transform3D:
	var p := Vector2(origine) + centre + oratoire
	return Transform3D(Basis(Vector3.UP, -deg_to_rad(qibla)), Vector3(p.x, 0, p.y))
