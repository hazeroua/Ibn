class_name Decors
extends Node3D
## Pose étals, coins, puits et fontaines sur les repères de `ville` et de `terre`. Tout est fixe, rien ne se joue.
## Un étal : l'origine du repère est la place du vendeur, le comptoir est devant lui (-Z), de 0,4 à 1,65 m.
## Les maillages viennent de decors/outils/fabriquer_decors.gd. Un repère qui gênerait un passage est laissé vide.

const MODELES := "res://decors/modeles/"
const TOILES: Array[Color] = [Color("b5322d"), Color("e3a02b"), Color("2c3f8c"), Color("d9c7a3"), Color("7b3358"), Color("2e7355")]
## Distances d'affichage en qualité « Belle », en mètres.
const LOIN := 150.0
const LOIN_FIN := 42.0
## Au-delà, un groupe trop semblable peut revenir (m).
const REVOIR := 18.0
## Les noms de la ville, ramenés aux étals fabriqués.
const METIERS_DE_LA_VILLE: Dictionary[String, StringName] = {
	"tissus": &"etoffes", "laine": &"etoffes", "poteries": &"poterie", "eau": &"poterie", "cuivres": &"cuivre", "lanternes": &"cuivre",
	"babouches": &"cuir", "dattes": &"olives", "figues": &"olives", "menthe": &"legumes", "oranges": &"fruits", "parfums": &"epices",
}
## Ces groupes n'ont de sens qu'à leur place : la porte de la mosquée, les bancs ronds.
const GROUPES_RESERVES: Array[StringName] = [&"chaussures", &"oranger"]
## Largeur qui reste toujours devant un décor (m).
const PASSAGE := 1.4
## Écart gardé entre deux emprises : personne ne se coince entre deux objets.
const ECART := 0.02
## Passages interdits aux décors : centre, demi-tailles en x et z. Les trois portes et le départ du héros.
const RESERVES: Array[Array] = [
	[Vector3(170, 0, 0), Vector2(9.0, 1.7)], [Vector3(0, 0, 150), Vector2(1.7, 9.0)],
	[Vector3(0, 0, -150), Vector2(1.7, 9.0)], [Vector3(200, 0, 1), Vector2(6.0, 4.5)],
]
const TAILLES_NOMMEES: Dictionary[String, float] = {"petit": 1.0, "petite": 1.0, "moyen": 1.6, "moyenne": 1.6, "grand": 2.7, "grande": 2.7}


## Un décor posé : son repère, son nom, son emprise au sol (centre, demi-tailles, cap).
class Pose:
	var repere: Node3D
	var nom: String
	var centre: Vector2
	var demi: Vector2
	var cap: float
	var corps: StaticBody3D
	## Réduit au plus d'un quart, pour tenir dans une niche.
	var echelle := 1.0


var poses: Array[Pose] = []
## Repères laissés vides : [repère, raison].
var refuses: Array[Array] = []
## Ce qui bouchait le dernier passage mesuré.
var obstacle := ""
var _bouchon: Object

var _mailles: Dictionary[String, ArrayMesh] = {}
var _formes: Dictionary[Vector3, Shape3D] = {}
var _images: Array[MeshInstance3D] = []


func _ready() -> void:
	# Les points d'eau d'abord : ils ne se déplacent pas. Puis les étals, puis ce qui reste de place.
	for r in _reperes(&"fontaine"):
		if r.has_meta(&"rayon"):
			_poser_bord(r, float(r.get_meta(&"rayon")))
		else:
			_poser_eau(r, "fontaine", 1.36)
	for r in _reperes(&"puits"):
		if r.has_meta(&"rayon"):
			_poser_bord(r, float(r.get_meta(&"rayon")))
		elif absf(r.global_position.x) < 175.0 and absf(r.global_position.z) < 155.0 and get_tree().root.find_child("Ville", true, false):
			_poser_bord(r, 1.0)
		else:
			_poser_eau(r, "puits", 0.95)
	_poser_etals()
	_poser_coins()
	Reglages.change.connect(_regler_distances)
	_regler_distances()
	# Les murs ne répondent aux requêtes qu'après un pas de physique : on vérifie alors, avant que le joueur voie.
	await get_tree().physics_frame
	await get_tree().physics_frame
	_retirer_les_genants()
	print("décors : %d posés, %d repères laissés vides" % [poses.size(), refuses.size()])


## Un petit groupe qui entre dans un mur ou serre une ruelle s'en va. Un étal ne part que s'il traverse un mur.
func _retirer_les_genants() -> void:
	# Un groupe posé devant un étal lui prend ses acheteurs : c'est le groupe qui part.
	for p: Pose in poses.duplicate():
		if p.nom.begins_with("coin"):
			continue
		if p.nom.begins_with("comptoir") and touche_un_mur(p):
			_retirer(p, "ne tient pas dans son échoppe")
			continue
		if libre_devant(p) < PASSAGE:
			for q: Pose in poses.duplicate():
				if q.corps == _bouchon and q.nom.begins_with("coin") and q.nom != "coin_oranger":
					_retirer(q, "serrait " + p.nom)
	for p: Pose in poses.duplicate():
		if not p.nom.begins_with("coin") or p.nom == "coin_oranger":
			continue
		if touche_un_mur(p):
			_retirer(p, "entrait dans un mur")
		elif libre_devant(p) < PASSAGE:
			_retirer(p, "serrait le passage")


func _retirer(p: Pose, raison: String) -> void:
	refuses.append([p.repere, p.nom + " " + raison])
	poses.erase(p)
	for i in p.corps.find_children("*", "MeshInstance3D", false, false):
		_images.erase(i)
	p.corps.free()


## Une des boîtes du décor touche-t-elle autre chose que lui ? Un peu relevée, pour passer au-dessus du sol.
func touche_un_mur(p: Pose) -> bool:
	for c in p.corps.find_children("*", "CollisionShape3D", false, false):
		var q := PhysicsShapeQueryParameters3D.new()
		q.shape = (c as CollisionShape3D).shape
		q.transform = (c as CollisionShape3D).global_transform.translated(Vector3.UP * 0.12)
		q.collision_mask = Monde.COUCHE_DECOR
		q.exclude = [p.corps.get_rid()]
		if not get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty():
			return true
	return false


## Place libre devant un décor jusqu'au prochain obstacle, en mètres, douze au plus.
func libre_devant(p: Pose) -> float:
	var avant := -p.corps.global_basis.z
	var cote := p.corps.global_basis.x
	var bord := Vector3(p.centre.x, p.corps.global_position.y + 0.5, p.centre.y)
	var libre := 12.0
	for k: float in [-0.9, -0.45, 0.0, 0.45, 0.9]:
		var a := bord + cote * p.demi.x * k
		var q := PhysicsRayQueryParameters3D.create(a, a + avant * 12.0, Monde.COUCHE_DECOR, [p.corps.get_rid()])
		var r := get_world_3d().direct_space_state.intersect_ray(q)
		if r:
			var d := a.distance_to(r["position"]) - p.demi.y
			if d < libre:
				libre = d
				_bouchon = r["collider"]
				obstacle = "%s en %s" % [(r["collider"] as Node).name, (r["position"] as Vector3).snappedf(0.1)]
	return libre


func _reperes(groupe: StringName) -> Array[Node3D]:
	var l: Array[Node3D] = []
	for n in get_tree().get_nodes_in_group(groupe):
		if n is Node3D:
			l.append(n as Node3D)
	return l


func _poser_eau(r: Node3D, nom: String, rayon: float) -> void:
	var p := _essayer(r, nom, Vector3.ZERO, Vector2(rayon, rayon))
	if p == null:
		return
	_montrer(p, nom, LOIN)
	_montrer(p, nom + "_fin", LOIN_FIN, false)
	_montrer(p, nom + "_eau", 90.0, false)
	var c := CylinderShape3D.new()
	c.radius = rayon if nom == "fontaine" else 0.78
	c.height = 1.6
	_heurter(p, c, Vector3(0, 0.8, 0))


## La ville a bâti le bassin ou le puits : on ne pose que ce que les porteuses d'eau laissent au bord.
func _poser_bord(r: Node3D, rayon: float) -> void:
	for n in _reperes(&"ablution"):
		if n.global_position.distance_to(r.global_position) < rayon + 3.0:
			return
	var an := 0.82
	var bord := Marker3D.new()
	add_child(bord)
	bord.global_position = r.global_position + Vector3(sin(an), 0, cos(an)) * (rayon + 0.62)
	bord.rotation.y = an + PI
	_poser_groupe(bord, &"corvee_d_eau" if rayon < 1.2 else &"porteuse_d_eau", 1.0)


func _poser_etals() -> void:
	var comptes: Dictionary[StringName, int] = {}
	for r in _reperes(&"etal"):
		var metier := _metier(r)
		var variante := int(comptes.get(metier, 0)) % 2
		# Une échoppe de la ville a déjà son toit : le comptoir seul, à sa largeur.
		var niche := r.has_meta(&"large")
		var k := clampf((float(r.get_meta(&"large")) - 0.12) / 2.4, 0.74, 1.0) if niche else 1.0
		var nom := "comptoir_%s_%d" % [metier, variante] if niche else "etal_" + metier
		var p := _essayer(r, nom, EtalsDecor.EMPRISE_CENTRE * k, Vector2(EtalsDecor.EMPRISE_TAILLE.x, EtalsDecor.EMPRISE_TAILLE.z) * 0.5 * k)
		if p == null:
			continue
		p.echelle = k
		comptes[metier] = comptes.get(metier, 0) + 1
		var image := _montrer(p, nom, LOIN)
		_montrer(p, nom + "_fin", LOIN_FIN, false)
		if image and not niche:
			image.set_instance_shader_parameter(&"toile", _toile(p))
		_heurter(p, _boite(EtalsDecor.EMPRISE_TAILLE * k), EtalsDecor.EMPRISE_CENTRE * k)


func _poser_coins() -> void:
	var comptes: Dictionary[StringName, int] = {}
	for r in _reperes(&"coin"):
		if r.has_meta(&"arbre"):
			_poser_groupe(r, &"oranger", 1.0)
			continue
		if r.has_meta(&"chaussures"):
			_poser_groupe(r, &"chaussures", 1.0)
			continue
		var place := _taille(r)
		var choix := &""
		var note := INF
		for nom: StringName in CoinsDecor.GROUPES:
			var d: float = CoinsDecor.GROUPES[nom][0]
			# On accepte de réduire un groupe d'un dixième pour qu'il tienne.
			if d * 0.9 > place or nom in GROUPES_RESERVES:
				continue
			# Le groupe le moins vu, assez grand pour la place, et jamais deux fois le même dans le même regard.
			var n: float = comptes.get(nom, 0) * 2.0 + (place - d) * 1.5 + _hasard(r, nom)
			if _pres(r.global_position, "coin_" + nom, REVOIR):
				n += 100.0
			if n < note:
				note = n
				choix = nom
		if choix == &"" or note >= 100.0:
			refuses.append([r, "trop petit" if choix == &"" else "déjà le même tout près"])
		elif _poser_groupe(r, choix, minf(1.0, place / float(CoinsDecor.GROUPES[choix][0]))):
			comptes[choix] = comptes.get(choix, 0) + 1


func _poser_groupe(r: Node3D, groupe: StringName, k: float) -> bool:
	var demi := float(CoinsDecor.GROUPES[groupe][0]) * 0.5 * k
	var p := _essayer(r, "coin_" + groupe, Vector3.ZERO, Vector2(demi, demi))
	if p == null:
		return false
	p.echelle = k
	_montrer(p, p.nom, LOIN if groupe == &"oranger" else 90.0)
	_montrer(p, p.nom + "_fin", 32.0, false)
	var boites: Array = CoinsDecor.GROUPES[groupe][1]
	for i in range(0, boites.size(), 2):
		_heurter(p, _boite((boites[i + 1] as Vector3) * k), (boites[i] as Vector3) * k)
	return true


func _metier(r: Node3D) -> StringName:
	var m := str(r.get_meta(&"metier", "")).to_lower().replace("é", "e").replace("è", "e")
	if METIERS_DE_LA_VILLE.has(m):
		return METIERS_DE_LA_VILLE[m]
	for connu in EtalsDecor.METIERS:
		if m == String(connu) or (m.length() > 2 and String(connu).begins_with(m.trim_suffix("s"))):
			return connu
	# Métier inconnu ou absent : un étal quand même, toujours le même à cet endroit.
	return EtalsDecor.METIERS[int(_hasard(r, &"metier") * EtalsDecor.METIERS.size()) % EtalsDecor.METIERS.size()]


## Diamètre libre autour d'un repère `coin`.
func _taille(r: Node3D) -> float:
	var t: Variant = r.get_meta(&"taille", 1.6)
	if t is Vector2:
		return minf((t as Vector2).x, (t as Vector2).y)
	if t is Vector3:
		return minf((t as Vector3).x, (t as Vector3).z)
	if t is String or t is StringName:
		return TAILLES_NOMMEES.get(str(t), 1.6)
	return float(t)


## De 0 à 1, toujours pareil pour un même lieu et un même nom.
func _hasard(r: Node3D, nom: StringName) -> float:
	var p := r.global_position
	return float(hash("%s %d %d" % [nom, roundi(p.x * 10.0), roundi(p.z * 10.0)]) % 1000) / 1000.0


func _pres(ou: Vector3, nom: String, distance: float) -> bool:
	for p in poses:
		if p.nom == nom and p.repere.global_position.distance_to(ou) < distance:
			return true
	return false


## La première couleur de toile qu'aucun voisin ne porte.
func _toile(p: Pose) -> Color:
	var prises: Array[Color] = []
	for q in poses:
		if q != p and q.corps.has_meta(&"toile") and q.centre.distance_to(p.centre) < 7.0:
			prises.append(q.corps.get_meta(&"toile"))
	var depart := int(_hasard(p.repere, &"toile") * TOILES.size())
	var c := TOILES[depart % TOILES.size()]
	for i in TOILES.size():
		if not prises.has(TOILES[(depart + i) % TOILES.size()]):
			c = TOILES[(depart + i) % TOILES.size()]
			break
	p.corps.set_meta(&"toile", c)
	return c


func _essayer(r: Node3D, nom: String, decal: Vector3, demi: Vector2) -> Pose:
	var p := Pose.new()
	var c := r.global_transform.orthonormalized() * decal
	p.repere = r
	p.nom = nom
	p.centre = Vector2(c.x, c.z)
	p.demi = demi
	p.cap = r.global_rotation.y
	for z in RESERVES:
		var g := Pose.new()
		g.centre = Vector2((z[0] as Vector3).x, (z[0] as Vector3).z)
		g.demi = z[1]
		if chevauche(p, g, 0.0):
			refuses.append([r, "gênerait une porte ou le départ"])
			return null
	for q in poses:
		if absf(q.repere.global_position.y - r.global_position.y) < 3.0 and chevauche(p, q, ECART):
			refuses.append([r, "chevauche " + q.nom])
			return null
	p.corps = StaticBody3D.new()
	p.corps.collision_layer = Monde.COUCHE_DECOR
	p.corps.collision_mask = 0
	p.corps.name = nom
	add_child(p.corps, true)
	p.corps.global_transform = r.global_transform.orthonormalized()
	poses.append(p)
	return p


## Deux rectangles tournés se touchent-ils ? (axes séparateurs, au sol)
static func chevauche(a: Pose, b: Pose, ecart: float) -> bool:
	var d := b.centre - a.centre
	var axes: Array[Vector2] = []
	for cap: float in [a.cap, b.cap]:
		axes.append(Vector2(cos(cap), -sin(cap)))
		axes.append(Vector2(sin(cap), cos(cap)))
	for i in 4:
		var n := axes[i]
		var portee := 0.0
		portee += a.demi.x * absf(axes[0].dot(n)) + a.demi.y * absf(axes[1].dot(n))
		portee += b.demi.x * absf(axes[2].dot(n)) + b.demi.y * absf(axes[3].dot(n))
		if absf(d.dot(n)) >= portee + ecart:
			return false
	return true


func _montrer(p: Pose, nom: String, distance: float, ombre := true) -> MeshInstance3D:
	if not _mailles.has(nom):
		var chemin := MODELES + nom + ".res"
		_mailles[nom] = load(chemin) as ArrayMesh if ResourceLoader.exists(chemin) else null
	if _mailles[nom] == null:
		return null
	var i := MeshInstance3D.new()
	i.mesh = _mailles[nom]
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	i.set_meta(&"distance", distance)
	i.scale = Vector3.ONE * p.echelle
	p.corps.add_child(i)
	_images.append(i)
	return i


func _boite(taille: Vector3) -> Shape3D:
	if not _formes.has(taille):
		var b := BoxShape3D.new()
		b.size = taille
		_formes[taille] = b
	return _formes[taille]


func _heurter(p: Pose, forme: Shape3D, centre: Vector3) -> void:
	var c := CollisionShape3D.new()
	c.shape = forme
	c.position = centre
	p.corps.add_child(c)


func _regler_distances() -> void:
	var k: float = Reglages.niveau()["distance"]
	for i in _images:
		var d: float = i.get_meta(&"distance") * k
		i.visibility_range_end = d
		i.visibility_range_end_margin = d * 0.12
