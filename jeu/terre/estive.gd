extends Node3D
## Deux haltes. Un seul lot par espèce et par pâture, y compris au premier plan.
## Comme dans faune/conduite.js : paître, veiller à l'approche du joueur, reprendre le repas.
const Catalogue := preload("res://terre/donnees_estive.gd")
const PACAGES := [Vector2(641, 940), Vector2(397, 96)]
const GARDES := [Vector2(4.8, 2.4), Vector2(4.7, -4.8)]
const PLACES := [
	Vector2(-5.4, -1.7), Vector2(-4.3, -2.6), Vector2(-3.2, -2.3),
	Vector2(-2.6, -0.5), Vector2(0.1, 0.6), Vector2(0.6, -0.9),
	Vector2(2.4, -3.1), Vector2(4.6, -1.7), Vector2(5.3, 0.1),
	Vector2(-5.9, 2.8), Vector2(-3.8, 3.7), Vector2(1.7, 3.6), Vector2(4.6, 4.1),
	Vector2(-1.6, 5.3),
]
const ROBES := [Vector3(0.85, 0.76, 0.68), Vector3(1.08, 1.07, 1.04), Vector3(0.66, 0.58, 0.53), Vector3(0.99, 0.96, 0.91)]
const SANS := GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
const DOUBLE := GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
var bruit: Texture2D
var _catalogue: Catalogue
var _tentes: Array[MeshInstance3D] = []
var _troupeaux: Array[Node3D] = []
var _betes: Array[MultiMeshInstance3D] = []
var _matieres: Array[ShaderMaterial] = []
var _bergers: Array[CorpsAnime] = []
var _niveaux := Vector2i(-1, -1)
var _distance := 1.0
var _ombre := 0.0


## Sans rendu, le moteur renvoie l'identité à la relecture du MultiMesh.
## Ces poses fixes servent aussi à borner tout le lot, tête baissée comprise.
class Lot extends MultiMeshInstance3D:
	var poses: Array[Transform3D] = []

	func planter(t: Transform3D) -> void:
		multimesh.set_instance_transform(poses.size(), t)
		var boite := t * multimesh.mesh.get_aabb()
		custom_aabb = boite if poses.is_empty() else custom_aabb.merge(boite)
		poses.append(t)


func _ready() -> void:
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
		mat.set_shader_parameter(&"carte_bruit", bruit)
		mat.set_shader_parameter(&"espece", espece)
		_matieres.append(mat)
	for i in 2:
		_paturer(i)
	_regler()
	Reglages.change.connect(_regler)


func _regler() -> void:
	_distance = float(Reglages.niveau()["distance"])
	_ombre = 41.0 * _distance
	_niveaux = Vector2i(-1, -1)


func _poser(p: Vector2) -> Vector3:
	return Vector3(p.x, Monde.hauteur(p.x, p.y), p.y)


func _paturer(i: int) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 713 + i * 143
	var groupe := Node3D.new()
	groupe.name = "Lac" if i else "Oasis"
	add_child(groupe)
	_troupeaux.append(groupe)
	groupe.position = _poser(PACAGES[i])
	var k := 0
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
		_betes.append(lot)
		for j in mm.instance_count:
			var p: Vector2 = PACAGES[i] + PLACES[k].rotated(1.22 * i)
			# Les bêtes regardent vers +Z. Plusieurs profils depuis le chemin.
			var direction := r.randf_range(-0.88, 0.88) + (-1.0 if i else 1.36)
			if j % 3 == 0:
				direction += PI
			if espece == 2:
				direction = PI - 1.22 * i
			var x := _poser(p + Vector2(0.25, 0)) - _poser(p - Vector2(0.25, 0))
			var z := _poser(p + Vector2(0, 0.25)) - _poser(p - Vector2(0, 0.25))
			var axe := Basis(Quaternion(Vector3.UP, z.cross(x).normalized())) * Basis(Vector3.UP, direction)
			var taille := r.randf_range(1.02, 1.16) if k != 2 else 0.77
			lot.planter(Transform3D(axe.scaled(Vector3.ONE * taille), _poser(p) - groupe.position))
			var ton: Vector3 = ROBES[(k + i) % 4]
			if espece == 1:
				ton *= 1.3 + j * 0.79
			mm.set_instance_custom_data(j, Color(r.randf(), ton.x, ton.y, ton.z))
			k += 1
	var berger := Corps.passant(674 + i, {"metier": &"paysan", "tenue": &"burnous", "femme": false}) as CorpsAnime
	berger.position = _poser(PACAGES[i] + GARDES[i]) - groupe.position
	berger.rotation.y = atan2(berger.position.x, berger.position.z)
	# Garder la maille des passants et ses niveaux de détail. Une copie locale
	# permet au berger de garder cette coupe au lieu de charger le portrait de cinéma.
	var corps := berger.get_node(^"Squelette/Chair") as MeshInstance3D
	corps.mesh = corps.mesh.duplicate()
	groupe.add_child(berger)
	berger.poser(&"attendre")
	_bergers.append(berger)


func suivre(oeil: Vector3, visiteur: Vector3) -> void:
	var d := oeil.distance_to(_tentes[0].global_position)
	var proche := d < 83.0 * _distance
	_tentes[0].visible = proche
	_tentes[0].cast_shadow = DOUBLE if d < _ombre + 22.0 else SANS
	_tentes[1].visible = not proche and d < 540.0 * _distance
	_tentes[1].cast_shadow = SANS
	for i in 2:
		var groupe := _troupeaux[i]
		d = oeil.distance_to(groupe.position)
		var dans_vue := d < 157.0 * _distance
		groupe.visible = dans_vue
		if not dans_vue:
			continue
		var niveau := 0 if d < 14.0 * _distance else (1 if d < 43.0 * _distance else 2)
		if _niveaux[i] != niveau:
			_niveaux[i] = niveau
			for e in 3:
				_betes[3 * i + e].multimesh.mesh = _catalogue.betes[3 * e + niveau]
		for e in 3:
			var lot := _betes[3 * i + e]
			lot.cast_shadow = DOUBLE if d < _ombre else SANS
			_matieres[e].set_shader_parameter(&"visiteur", visiteur)
		var berger := _bergers[i]
		berger.visible = d < 115.0 * _distance
		if d < 18.0:
			berger.regarder(visiteur + Vector3.UP * 1.4 if visiteur.distance_to(groupe.position) < 11.0 else groupe.position + Vector3.UP)


func _physics_process(delta: float) -> void:
	for i in 2:
		if _troupeaux[i].visible and _bergers[i].visible:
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
