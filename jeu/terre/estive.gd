extends Node3D
## Deux haltes. Un seul lot par espèce et par pâture, y compris au premier plan.
const Catalogue := preload("res://terre/donnees_estive.gd")
const PACAGES := [Vector2(641, 940), Vector2(397, 96)]
const GARDES := [Vector2(4.8, 2.4), Vector2(4.7, -4.8)]
const PLACES := [
	Vector2(-5.4, -1.7), Vector2(-4.0, -2.84), Vector2(-3.29, -2.17),
	Vector2(-2.6, -0.5), Vector2(0.1, 0.6), Vector2(0.6, -0.9),
	Vector2(2.4, -3.1), Vector2(4.6, -1.7), Vector2(5.3, 0.1),
	Vector2(-5.9, 2.8), Vector2(-3.8, 3.7), Vector2(1.7, 3.6), Vector2(4.6, 4.1),
]
const ROBES := [Vector3(0.85, 0.76, 0.68), Vector3(1.08, 1.07, 1.04), Vector3(0.66, 0.58, 0.53), Vector3(0.99, 0.96, 0.91)]
const SANS := GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
const DOUBLE := GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
var bruit: Texture2D
var _catalogue: Catalogue
var _tentes: Array[MeshInstance3D] = []
var _troupeaux: Array[Node3D] = []
var _betes: Array[Lot] = []
var _matieres: Array[ShaderMaterial] = []
var _bergers: Array[CorpsAnime] = []
var _niveaux := Vector2i(-1, -1)
var _distance := 1.0
var fin_troupeau := 0.
var _camp := 0.
var _fin_camp := 0.
var _fin_berger := 0.
var _ombre := 0.0


## Sans rendu, le moteur renvoie l'identité à la relecture du MultiMesh.
## Ces poses fixes servent aussi à borner tout le lot, tête baissée comprise.
class Lot extends MultiMeshInstance3D:
	var poses: Array[Transform3D] = []
	var capsules: Array[CollisionShape3D] = []
	var transition := 0.0

	func fondre(d: float, seuil: float) -> void:
		var facteur := smoothstep(0.79 * seuil, seuil, d) if seuil > 0 else 0.0
		if transition != facteur:
			transition = facteur
			set_instance_shader_parameter(&"fondu", facteur)

	# Le hameau réutilise la même brebis avec ses propres distances de relève.
	func _process(_delta: float) -> void:
		var camera := get_viewport().get_camera_3d()
		if camera and is_visible_in_tree():
			var d := camera.global_position.distance_to(global_position)
			var seuil := 42.0 if d < 42.0 * _portee else (70.0 if d < 70.0 * _portee else 0.0)
			fondre(d, seuil * _portee)

	var _portee := 1.0

	func _ready() -> void:
		process_priority = 111
		_qualite()
		Reglages.change.connect(_qualite)

	func _qualite() -> void:
		_portee = Reglages.niveau()["distance"]

	func planter(t: Transform3D) -> void:
		multimesh.set_instance_transform(poses.size(), t)
		var boite := t * multimesh.mesh.get_aabb()
		custom_aabb = boite if poses.is_empty() else custom_aabb.merge(boite)
		poses.append(t)


func _ready() -> void:
	_angles.resize(8)
	_angles.fill(INF)
	_cibles.resize(8)
	_catalogue = load("res://terre/donnees/estive.res")
	var camp := (load("res://terre/donnees/camp.scn") as PackedScene).instantiate()
	add_child(camp)
	var toile := ShaderMaterial.new()
	toile.shader = load("res://terre/camp.gdshader")
	toile.set_shader_parameter(&"carte_bruit", bruit)
	for n: NodePath in [^"Toiles", ^"Loin"]:
		var m := camp.get_node(n) as MeshInstance3D
		m.material_override = toile
		_tentes.append(m)
	for espece in 3:
		var mat := ShaderMaterial.new()
		mat.shader = load("res://terre/estive.gdshader")
		mat.set_shader_parameter(&"espece", espece)
		_matieres.append(mat)
	for i in 2:
		_paturer(i)
	_regler()
	Reglages.change.connect(_regler)


func _regler() -> void:
	var vue := Reglages.vision
	_distance = vue.projection.z
	fin_troupeau = 0.
	for e in _matieres.size():
		var h := 0.
		for k in 3: h = maxf(h,_catalogue.betes[3*e+k].get_aabb().size.y)
		h *= 1.2
		_matieres[e].set_shader_parameter(&"hauteur_bete",h)
		fin_troupeau = maxf(fin_troupeau,vue.limite(h)*vue.BORD+24.)
	var b := _tentes[1].get_aabb()
	_camp = b.size.y*14.*_distance
	_fin_camp = vue.limite(b.size.y)*vue.BORD+b.size.length()
	_fin_berger = vue.limite(2.)*vue.BORD
	fin_troupeau = maxf(fin_troupeau,_fin_berger)
	for berger in _bergers:
		for n: GeometryInstance3D in berger.find_children("*","GeometryInstance3D",true,false):
			n.visibility_range_end = _fin_berger-16.
			n.visibility_range_end_margin = n.visibility_range_end*(1.-1./vue.BORD)
			n.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	_ombre = 41.0 * _distance
	_niveaux = Vector2i(-1, -1)


func _poser(p: Vector2) -> Vector3:
	return Vector3(p.x, Monde.hauteur(p.x, p.y), p.y)


## Même repère que le poitrail, avec l'axe long tourné vers +Z.
func _volume(parent: Node3D, t: Transform3D, espece: int) -> CollisionShape3D:
	var forme := CapsuleShape3D.new()
	forme.radius = [0.26, 0.21, 0.175][espece]
	forme.height = [1.12, 1.0, 0.94][espece]
	var c := CollisionShape3D.new()
	c.shape = forme
	c.transform = t * Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, 0.53 if espece != 2 else 0.39, 0.035))
	parent.add_child(c)
	return c


func _paturer(i: int) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 713 + i * 143
	var groupe := Node3D.new()
	groupe.name = "Lac" if i else "Oasis"
	add_child(groupe)
	_troupeaux.append(groupe)
	groupe.position = _poser(PACAGES[i])
	var k := 0
	var enclos := StaticBody3D.new()
	enclos.collision_layer = Monde.COUCHE_DECOR
	enclos.collision_mask = 0
	groupe.add_child(enclos)
	var mere := 0.0
	for espece in 3:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_custom_data = true
		mm.instance_count = [9, 4, 1][espece]
		mm.mesh = _catalogue.betes[espece * 3 + 2]
		var lot := Lot.new()
		lot.material_override = _matieres[espece]
		lot.multimesh = mm
		lot.extra_cull_margin = 0.6
		groupe.add_child(lot)
		lot.set_process(false)
		_betes.append(lot)
		if espece == 2:
			# Un seul chien : déplacer le lot lui-même pour conserver une boîte serrée.
			lot.planter(Transform3D.IDENTITY)
			mm.set_instance_custom_data(0, Color(r.randf(), 2.0, 2.0, 0.92))
			var chien := AnimatableBody3D.new()
			chien.collision_layer = Monde.COUCHE_DECOR
			chien.collision_mask = 0
			chien.sync_to_physics = false
			lot.add_child(chien)
			_volume(chien, Transform3D.IDENTITY, espece)
			_ronde(i, 6.7 * i)
			continue
		for j in mm.instance_count:
			var p: Vector2 = PACAGES[i] + PLACES[k].rotated(1.22 * i)
			# Les bêtes regardent vers +Z. Plusieurs profils depuis le chemin.
			var direction := r.randf_range(-0.88, 0.88) + (-1.0 if i else 1.36)
			if j % 3 == 0:
				direction += PI
			if k == 1:
				mere = direction
			elif k == 2:
				direction = mere + 0.23
			var x := _poser(p + Vector2(0.25, 0)) - _poser(p - Vector2(0.25, 0))
			var z := _poser(p + Vector2(0, 0.25)) - _poser(p - Vector2(0, 0.25))
			var axe := Basis(Quaternion(Vector3.UP, z.cross(x).normalized())) * Basis(Vector3.UP, direction)
			var taille := r.randf_range(0.95, 1.14) if k != 2 else 0.73
			var pose := Transform3D(axe.scaled(Vector3.ONE * taille), _poser(p))
			lot.planter(Transform3D(pose.basis, pose.origin - groupe.position))
			lot.capsules.append(_volume(enclos, lot.poses.back(), espece))
			var graine := r.randf()
			var ton := r.randf_range(0.12, 1.0)
			if espece == 1:
				ton = fmod(0.27 * j + 0.09 + 0.51 * i, 1.0)
			mm.set_instance_custom_data(j, Color(graine, _corrections(pose, true, espece == 1), _corrections(pose, false, espece == 1), ton))
			k += 1
	var berger := preload("res://corps/couture/personne.gd").passant(674 + i, {"metier": &"paysan", "tenue": &"burnous", "femme": false}) as CorpsAnime
	berger.position = _poser(PACAGES[i] + GARDES[i]) - groupe.position
	berger.rotation.y = atan2(berger.position.x, berger.position.z)
	# Garder la maille des passants et ses niveaux de détail. Une copie locale
	# permet au berger de garder cette coupe au lieu de charger le portrait de cinéma.
	var corps := berger.get_node(^"Squelette/Chair") as MeshInstance3D
	corps.mesh = corps.mesh.duplicate()
	groupe.add_child(berger)
	berger.poser(&"attendre")
	_bergers.append(berger)


# Les deux poses du pied d'un herbivore tiennent dans douze bits.
# Forward+ garde les quatre flottants des données d'instance en pleine précision.
func _corrections(pose: Transform3D, avant: bool, chevre: bool) -> float:
	var code := 0
	for i in 4:
		var cote := -1.0 if i < 2 else 1.0
		var z := (0.28 if avant else -0.276) - cote * (0.034 if avant else 0.039)
		var p := pose * Vector3(cote * (0.096 if chevre else 0.117), 0, z + 0.125 * (i % 2))
		var ecart := (Monde.hauteur(p.x, p.z) - p.y) / pose.basis.y.y
		code |= clampi(roundi(ecart * 1000) + 32, 0, 63) << (6 * i)
	return float(code)


# Le chien tourne à la lisière des chèvres, face à la tangente. La tête guette
# le troupeau au repos. Une foulée contient deux appuis diagonaux alternés.
const RAYON := 7.5
const FOULEES := 54.0
const PERIODE := 0.46
const REPOS := 15.0
const PATTES := [&"avant_g", &"avant_d", &"arriere_g", &"arriere_d"]
const EMPREINTES := [Vector3(-0.091, 0, 0.282), Vector3(0.091, 0, 0.214),
	Vector3(-0.091, 0, -0.240), Vector3(0.091, 0, -0.318)]
var _temps := 0.0
var _au_repos := Vector2i.ZERO
# Pendant l'appui, la cible mondiale et la hauteur du sol restent fixes.
var _angles := PackedFloat64Array()
var _cibles := PackedVector3Array()
var _visiteur := Vector3.INF


func _process(delta: float) -> void:
	_temps = fmod(_temps + delta, REPOS + FOULEES * PERIODE)
	for i in 2:
		if _troupeaux[i].visible and _niveaux[i]<2:
			_ronde(i, fmod(_temps + 6.7 * i, REPOS + FOULEES * PERIODE))


func _tour(origine: Vector3, angle: float) -> Transform3D:
	var centre := Vector2(origine.x, origine.z) + Vector2(sin(angle), cos(angle)) * RAYON
	return Transform3D(Basis(Vector3.UP, angle + PI * 0.5), _poser(centre))


func _ronde(i: int, temps: float) -> void:
	var lot := _betes[3 * i + 2] as Lot
	var fixe := int(temps > 1.17 and temps < REPOS - 1.24)
	if fixe == 1 and _au_repos[i] == 1:
		return
	_au_repos[i] = fixe
	var origine := _troupeaux[i].position
	var depart := -0.21 + 1.22 * i
	var assis := smoothstep(0.24, 1.17, temps) - smoothstep(REPOS - 1.24, REPOS - 0.27, temps)
	var course := clampf((temps - REPOS) / PERIODE, 0.0, FOULEES)
	# Départ et freinage sans à-coup sur une foulée.
	if course < 1.0:
		course = course * course * (2.0 - course)
	elif course > FOULEES - 1.0:
		var reste := FOULEES - course
		course = FOULEES - reste * reste * (2.0 - reste)
	var a := depart + course * TAU / FOULEES
	var pose := _tour(origine, a)
	var inverse := pose.basis.transposed()
	var bond := 0.0
	var ramene := smoothstep(0.04, 0.54, temps) - smoothstep(REPOS - 0.67, REPOS - 0.1, temps)
	# Deux phases pour les quatre pattes. Une diagonale partage son angle.
	for diagonale in 2:
		var retard := diagonale * 0.5
		var phase := course + retard
		var appui := floorf(phase) + 0.25 - retard
		var lever := smoothstep(0.5, 1.0, fposmod(phase, 1.0))
		var de := 0.0 if appui < 0.3 else minf(appui, FOULEES)
		var vers := FOULEES if appui + 1.0 > FOULEES - 0.3 else appui + 1.0
		var angle := depart + lerpf(de, vers, lever) * TAU / FOULEES
		var en_vol := 4.0 * lever * (1.0 - lever)
		bond += en_vol * 0.018
		var s := sin(angle)
		var c := cos(angle)
		for membre in 2:
			var j := diagonale if membre == 0 else 3 - diagonale
			var pied: Vector3 = EMPREINTES[j]
			# Composer l'empreinte dans le repère radial et tangent de la ronde.
			var lever_arriere := ramene if j >= 2 else 0.0
			var indice := i * 4 + j
			var cible := _cibles[indice]
			if angle != _angles[indice] or lever_arriere > 0.0:
				var rayon := RAYON - pied.x
				var avance := pied.z + 0.177 * lever_arriere
				cible = origine + Vector3(rayon * s + avance * c, 0, rayon * c - avance * s)
				cible.y = Monde.hauteur(cible.x, cible.z)
				_angles[indice] = angle if lever_arriere == 0.0 else INF
				_cibles[indice] = cible
			var correction := inverse * (cible - pose.origin) - pied
			correction.y += 0.094 * en_vol + 0.17 * lever_arriere * (1.0 - lever_arriere)
			lot.set_instance_shader_parameter(PATTES[j], Vector4(correction.x, correction.y, correction.z, a - angle))
	lot.set_instance_shader_parameter(&"garde", Vector3(assis, bond, -0.66 * assis))
	pose.origin -= origine
	lot.transform = pose


func suivre(oeil: Vector3, visiteur: Vector3) -> void:
	var d := oeil.distance_to(_tentes[0].global_position)
	for mat in _matieres: Reglages.vision.transmettre(mat)
	var proche := d<_camp
	var part := smoothstep(.83*_camp,_camp,d)
	_tentes[0].set_instance_shader_parameter(&"part_camp",1.-part)
	_tentes[1].set_instance_shader_parameter(&"part_camp",-part*(1.-smoothstep(_fin_camp/Reglages.vision.BORD,_fin_camp,d)))
	_tentes[0].visible = proche
	_tentes[0].cast_shadow = DOUBLE if d < _ombre + 22.0 else SANS
	_tentes[1].visible = part>0. and d<_fin_camp
	_tentes[1].cast_shadow = SANS
	for i in 2:
		var groupe := _troupeaux[i]
		d = oeil.distance_to(groupe.position)
		var dans_vue := d<fin_troupeau
		groupe.visible = dans_vue
		if not dans_vue:
			continue
		if visiteur != _visiteur:
			_visiteur = visiteur
			for mat in _matieres:
				mat.set_shader_parameter(&"visiteur", visiteur)
		var niveau := 0 if d < 14.0 * _distance else (1 if d < 43.0 * _distance else 2)
		if _niveaux[i] != niveau:
			_niveaux[i] = niveau
			for e in 3:
				_betes[3 * i + e].multimesh.mesh = _catalogue.betes[3 * e + niveau]
		var seuil := (14.0 if niveau == 0 else (43.0 if niveau == 1 else 0.0)) * _distance
		for e in 3:
			var lot := _betes[3 * i + e]
			lot.fondre(d, seuil)
			lot.cast_shadow = DOUBLE if d < _ombre else SANS
		var berger := _bergers[i]
		berger.visible = d<_fin_berger
		if d < 18.0:
			berger.regarder(visiteur + Vector3.UP * 1.4 if visiteur.distance_to(groupe.position) < 11.0 else groupe.position + Vector3.UP)


func _physics_process(delta: float) -> void:
	for i in 2:
		if _troupeaux[i].visible and _bergers[i].visible and _niveaux[i]<2:
			_bergers[i].animer(Vector3.ZERO, true, delta)


## Décompte prudent, y compris une soumission des ombres proches.
func compter(vue: Callable) -> Vector2i:
	var cout := Vector2i.ZERO
	for t in _tentes:
		if t.visible:
			cout += _poids(t, t.mesh, vue, 1)
	for b in _betes:
		if b.is_visible_in_tree():
			cout += _poids(b, b.multimesh.mesh, vue, b.multimesh.instance_count)
	for berger in _bergers:
		if berger.is_visible_in_tree():
			for n in berger.find_children("*", "MeshInstance3D", true, false):
				var m := n as MeshInstance3D
				if m.visible and m.mesh:
					cout += _poids(m, m.mesh, vue, 1)
	return cout


func _poids(n: GeometryInstance3D, maille: Mesh, vue: Callable, nombre: int) -> Vector2i:
	var limites := n.custom_aabb if n is Lot else n.get_aabb()
	var boite := n.global_transform * limites.grow(n.extra_cull_margin)
	var passages := int(vue.call(boite)) + int(n.cast_shadow != SANS)
	var total := Vector2i.ZERO
	for k in maille.get_surface_count():
		total += Vector2i(maille.surface_get_array_index_len(k) / 3 * nombre, 1) * passages
	return total

