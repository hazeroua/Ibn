class_name SemisTerre
extends Node3D
## Arbres, haies, murets et rochers : un lot par espèce et par niveau de détail, refait quand la caméra bouge ou
## tourne, avec seulement ce qui est devant elle. Le nuanceur fond les niveaux l'un dans l'autre, plante par plante.

## Côtés des trois quadrillages, du proche au lointain, et la plus grande portée servie par chacun.
const COTES: Array[float] = [16.0, 32.0, 64.0]
const PORTEE_MAX: Array[float] = [80.0, 300.0, 740.0]
## Cosinus du demi-angle gardé devant la caméra : plus large que l'image, pour tourner sans trou.
const CONE := 0.45
const FONDU := 5.0
## Avance prise sur le mouvement, pour que rien n'entre dans une portée avant d'être dans un lot.
const AVANCE := 2.75
## Portée de chaque niveau de détail, en mètres ; la dernière est celle où la plante disparaît.
const ARBRE: Array[float] = [5.0, 12.0, 30.0, 74.0, 740.0]
const PALMIER: Array[float] = [24.0, 75.0, 740.0]
const BUISSON: Array[float] = [5.0, 12.0, 30.0, 160.0]
const PIERRE: Array[float] = [12.0, 160.0]
const CAILLASSE: Array[float] = [9.0, 90.0]
const MURET: Array[float] = [5.5, 20.0, 270.0]
const FRICHE: Array[float] = [16.0, 72.0]
const ROSEAU: Array[float] = [20.0, 290.0]
const FAMILLES: Dictionary[StringName, Array] = {
	&"lentisque_a": BUISSON, &"lentisque_c": BUISSON, &"epineux_a": BUISSON, &"laurier": BUISSON, &"tamaris": BUISSON,
	&"bloc_a": PIERRE, &"bloc_c": PIERRE, &"bloc_d": PIERRE, &"pierre_a": CAILLASSE, &"pierre_b": CAILLASSE,
	&"palmier_a": PALMIER, &"palmier_b": PALMIER, &"muret": MURET, &"roseau": ROSEAU, &"asphodeles": FRICHE,
}
const OMBRE := 38.0

var flore: DonneesFlore
var semis: DonneesSemis
var matieres: Array[ShaderMaterial] = []
var feuillages_proches: Array[ShaderMaterial] = []


class Espece:
	var portees: Array[float] = []
	## Pour chaque quadrillage, les niveaux qui s'y servent.
	var etages: Array[Array] = [[], [], []]
	## Un lot par niveau, puis celui des ombres.
	var lots: Array[MultiMesh] = []
	var noeuds: Array[MultiMeshInstance3D] = []
	var tampons: Array[PackedFloat32Array] = []
	var tailles := PackedInt32Array()


	## Copier les douze valeurs sur place, sans créer de tranche temporaire.
	func copier(k: int, plantes: PackedFloat32Array, debut: int, nombre: int) -> void:
		var t := tampons[k]
		var cible := tailles[k]
		for i in nombre:
			t[cible + i] = plantes[debut + i]
		tailles[k] = cible + nombre


var _especes: Array[Espece] = []
## Par quadrillage : case vers (rang de l'espèce vers ses plantes).
var _cases: Array[Dictionary] = [{}, {}, {}]
var _faites: Dictionary[String, ShaderMaterial] = {}
var _oeil := Vector2(INF, INF)
var _regard := Vector2.RIGHT
var _oeil_loin := Vector2(INF, INF)
var _regard_loin := Vector2.RIGHT
var _facteur := 1.0
var _couleurs: TextureLayered
var _reliefs: TextureLayered


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_couleurs = load("res://terre/flore/couleurs.webp") as TextureLayered
	_reliefs = load("res://terre/flore/reliefs.webp") as TextureLayered
	# Les arbres des cours et des places viennent avec la ville.
	var ville: DonneesSemis = null
	if ResourceLoader.exists("res://fabrique/arbres.res"):
		ville = load("res://fabrique/arbres.res")
	for nom in semis.places:
		_preparer(nom, ville.places.get(nom, PackedFloat32Array()) if ville else PackedFloat32Array())
	if ville:
		for nom in ville.places:
			if not semis.places.has(nom):
				_preparer(nom, ville.places[nom])
	_regler()
	Reglages.change.connect(_regler)
	_poser_troncs()


func _regler() -> void:
	_facteur = clampf(float(Reglages.niveau()["distance"]), 0.6, 1.3)
	for cle in _faites:
		var bornes := cle.split_floats(" ")
		_faites[cle].set_shader_parameter(&"portee", Vector4(bornes[0] * _facteur - FONDU, bornes[0] * _facteur, bornes[1] * _facteur - FONDU, bornes[1] * _facteur) if bornes[0] > 0.0
			else Vector4(-2.0, -1.0, bornes[1] * _facteur - FONDU, bornes[1] * _facteur))
	_oeil = Vector2(INF, INF)
	_oeil_loin = _oeil


static func matiere_dattier() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://terre/palme.gdshader")
	m.set_shader_parameter(&"pennon", load("res://terre/palme_feuille.res"))
	m.set_shader_parameter(&"ecorce", load("res://terre/palme_bois.res"))
	m.set_shader_parameter(&"regimes", load("res://terre/palme_dattes.res"))
	m.set_shader_parameter(&"silhouettes", load("res://terre/palme_vues.res"))
	return m


func _matiere(de: float, a: float, dattier := false) -> ShaderMaterial:
	var cle := "%.0f %.0f %d" % [de, a, int(dattier)]
	if not _faites.has(cle):
		var m := matiere_dattier() if dattier else ShaderMaterial.new()
		if not dattier:
			m.shader = load("res://terre/flore.gdshader")
			m.set_shader_parameter(&"couleurs", _couleurs)
			m.set_shader_parameter(&"reliefs", _reliefs)
		_faites[cle] = m
		matieres.append(m)
		if de < 30.0 and a != OMBRE:
			feuillages_proches.append(m)
	return _faites[cle]


func _preparer(nom: StringName, en_plus: PackedFloat32Array) -> void:
	var formes: Array = [_friche(true), _friche(false)] if nom == &"asphodeles" else flore.formes[nom]
	var places: PackedFloat32Array = semis.places.get(nom, PackedFloat32Array())
	places = places + en_plus
	var dattier := nom in [&"palmier_a", &"palmier_b"]
	if dattier:
		# Au chargement seulement. Respecter l'azimut et la taille tirés au semis.
		for i in range(0, places.size(), 12):
			var b := Basis(Vector3(places[i], places[i+4], places[i+8]), Vector3(places[i+1], places[i+5], places[i+9]), Vector3(places[i+2], places[i+6], places[i+10]))
			var tirage := sin(places[i+3]*6.47 + places[i+11]*9.21)
			var h := 9.35 if nom == &"palmier_a" else 8.55
			var taille := b.y.length()
			b = b.orthonormalized() * Basis(Vector3.BACK, tirage*0.047)
			var largeur := clampf(taille, 0.94, 1.04)
			b = b * Basis.from_scale(Vector3(largeur, clampf(taille+0.045*tirage,7.1/h,10.9/h), largeur))
			for j in 3:
				for k in 3:
					places[i+j*4+k] = b[k][j]
	var e := Espece.new()
	var rang := _especes.size()
	e.portees.assign(FAMILLES.get(nom, ARBRE))
	for k in e.portees.size():
		var g := 0 if e.portees[k] <= PORTEE_MAX[0] else (1 if e.portees[k] <= PORTEE_MAX[1] else 2)
		e.etages[g].append(k)
		_lot(e, formes[k], _matiere(e.portees[k - 1] if k else 0.0, e.portees[k], dattier), false)
	_lot(e, formes[1 if dattier else mini(3, formes.size() - 1)], _matiere(0.0, OMBRE, dattier), true)
	e.tailles.resize(e.lots.size())
	for k in e.lots.size():
		var rayon := OMBRE if k == e.portees.size() else e.portees[k]
		var g := 0 if rayon <= PORTEE_MAX[0] else (1 if rayon <= PORTEE_MAX[1] else 2)
		# Même les cases prises en entier entrent dans ce disque majoré.
		var marge := (16.0 if g == 2 else AVANCE) + 1.42 * COTES[g]
		var capacite := _capacite(places, rayon * 1.3 + marge)
		e.lots[k].instance_count = capacite
		e.tampons[k].resize(capacite * 12)
	_especes.append(e)
	for g in 3:
		# Le premier quadrillage sert toujours : c'est celui des ombres.
		if g and e.etages[g].is_empty():
			continue
		for i in range(0, places.size(), 12):
			var c := Vector2i(floori(places[i + 3] / COTES[g]), floori(places[i + 11] / COTES[g]))
			var ici: Dictionary = _cases[g].get_or_add(c, {})
			if not ici.has(rang):
				ici[rang] = PackedFloat32Array()
			ici[rang].append_array(places.slice(i, i + 12))


## Un carré de côté deux rayons tient dans quatre cases de ce côté.
## Compter à la pose la plus peuplée de ces fenêtres, une fois pour toutes.
func _capacite(places: PackedFloat32Array, rayon: float) -> int:
	var comptes: Dictionary[Vector2i, int] = {}
	var maximum := 1
	for i in range(0, places.size(), 12):
		var c := Vector2i(floori(places[i + 3] / (2.0 * rayon)), floori(places[i + 11] / (2.0 * rayon)))
		for j in 4:
			var coin := c - Vector2i(j % 2, j / 2)
			var n := int(comptes.get(coin, 0)) + 1
			comptes[coin] = n
			maximum = maxi(maximum, n)
	return maximum


func _lot(e: Espece, forme: Mesh, matiere: Material, ombre: bool) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = forme
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	n.material_override = matiere
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	e.lots.append(mm)
	e.noeuds.append(n)
	e.tampons.append(PackedFloat32Array())


func suivre(p: Vector3, avant: Vector3) -> void:
	var ici := Vector2(p.x, p.z)
	var regard := Vector2(avant.x, avant.z).normalized()
	var pres := ici.distance_to(_oeil) > 2.5 or regard.dot(_regard) < 0.985
	# Les lointains débordent largement de leur portée : ils attendent qu'on ait fait du chemin ou tourné.
	var chemin := ici.distance_to(_oeil_loin)
	var tour := regard.dot(_regard_loin)
	var loin := chemin > 12.0 or tour < 0.985
	# Jamais les deux dans la même image, sauf quand la vue saute : le travail se partage.
	if pres and loin and chemin < 16.0 and tour > 0.96:
		loin = false
	if pres:
		_oeil = ici
		_regard = regard
		_refaire(false, ici, regard)
	if loin:
		_oeil_loin = ici
		_regard_loin = regard
		_refaire(true, ici, regard)


## Refait les lots proches, ou les lointains.
func _refaire(lointains: bool, oeil: Vector2, regard: Vector2) -> void:
	for e in _especes:
		for k in e.tampons.size():
			if (k in e.etages[2]) == lointains:
				e.tailles[k] = 0
	if lointains:
		_ramasser(2, oeil, regard)
	else:
		_ramasser(0, oeil, regard)
		_ramasser(1, oeil, regard)
	for e in _especes:
		for k in e.lots.size():
			if (k in e.etages[2]) == lointains:
				_remplir(e.lots[k], e.noeuds[k], e.tampons[k], e.tailles[k] / 12, (OMBRE if k == e.portees.size() else e.portees[k] * _facteur) + COTES[2], oeil)


## Derrière la caméra, rien à dessiner ; l'ombre, elle, peut entrer dans l'image.
func _ramasser(g: int, oeil: Vector2, regard: Vector2) -> void:
	var cote := COTES[g]
	var coin := cote * 0.71
	var avance := 16.0 if g == 2 else AVANCE
	var porte := Vector2.ONE * (PORTEE_MAX[g] * _facteur + avance)
	var a := Vector2i(((oeil - porte) / cote).floor())
	var large := Vector2i(((oeil + porte) / cote).floor()) - a + Vector2i.ONE
	for rang_case in large.x * large.y:
		var c := a + Vector2i(rang_case % large.x, rang_case / large.x)
		if not _cases[g].has(c):
			continue
		var v := (Vector2(c) + Vector2(0.5, 0.5)) * cote - oeil
		var d := v.length()
		if d > PORTEE_MAX[g] * _facteur + coin + avance:
			continue
		var vue := v.dot(regard) > d * CONE - coin
		var ombre := g == 0 and d < OMBRE * _facteur + coin + AVANCE
		if not vue and not ombre:
			continue
		var ici: Dictionary = _cases[g][c]
		for rang: int in ici:
			var e := _especes[rang]
			var plantes: PackedFloat32Array = ici[rang]
			if ombre:
				var ombres := e.portees.size()
				var limite := OMBRE * _facteur + AVANCE
				if d + coin <= limite:
					e.copier(ombres, plantes, 0, plantes.size())
				elif d - coin < limite:
					for i in range(0, plantes.size(), 12):
						var pied := Vector2(plantes[i + 3], plantes[i + 11])
						if pied.distance_squared_to(oeil) <= limite * limite:
							e.copier(ombres, plantes, i, 12)
			if not vue:
				continue
			for k: int in e.etages[g]:
				var bas := (e.portees[k - 1] * _facteur - FONDU if k else 0.0) - avance
				var haut := e.portees[k] * _facteur + avance
				if d - coin > haut or d + coin < bas:
					continue
				if g == 2 or (d + coin < haut and d - coin > bas):
					e.copier(k, plantes, 0, plantes.size())
					continue
				for q in range(0, plantes.size(), 12):
					var vers := Vector2(plantes[q + 3], plantes[q + 11]) - oeil
					var l := vers.length()
					if l > bas and l < haut and (l < 9.0 or vers.dot(regard) > l * CONE):
						e.copier(k, plantes, q, 12)


## La capacité ne varie pas quand la caméra tourne.
func _remplir(mm: MultiMesh, n: MultiMeshInstance3D, t: PackedFloat32Array, nombre: int, rayon: float, oeil: Vector2) -> void:
	n.visible = nombre > 0
	if nombre == 0:
		return
	mm.visible_instance_count = nombre
	mm.buffer = t
	n.custom_aabb = AABB(Vector3(oeil.x - rayon, -30.0, oeil.y - rayon), Vector3(rayon * 2.0, 400.0, rayon * 2.0))


## Le lot de rendu et le corps reprennent la même pose, pente et échelle comprises.
static func pose(v: PackedFloat32Array, i: int) -> Transform3D:
	var b := Basis(Vector3(v[i], v[i+4], v[i+8]), Vector3(v[i+1], v[i+5], v[i+9]), Vector3(v[i+2], v[i+6], v[i+10]))
	return Transform3D(b, Vector3(v[i+3], v[i+7], v[i+11]))


func _poser_troncs() -> void:
	var formes: Dictionary[int, CylinderShape3D] = {}
	var corps: Dictionary[Vector2i, StaticBody3D] = {}
	var rochers: Dictionary[Vector3, bool] = {}
	for nom: StringName in [&"muret", &"bloc_a", &"bloc_c", &"bloc_d"]:
		if not semis.places.has(nom):
			continue
		var v: PackedFloat32Array = semis.places[nom]
		var modele: Mesh = flore.formes[nom][0]
		var forme := modele.create_convex_shape(true, true)
		_garder.append(forme)
		for i in range(0, v.size(), 12):
			var t := pose(v, i)
			if nom != &"muret":
				rochers[t.origin] = true
				# Les cailloux plus bas qu'une marche restent dans le sol.
				if (t * modele.get_aabb()).end.y - t.origin.y < 0.3:
					continue
			var s := _corps(corps, t.origin)
			PhysicsServer3D.body_add_shape(s.get_rid(), forme.get_rid(), t)
	for t in semis.troncs:
		if not rochers.has(Vector3(t.x, t.y, t.z)):
			_ajouter(corps, formes, t)
	for c in corps:
		add_child(corps[c])


## Les formes partagées doivent vivre aussi longtemps que les corps.
var _garder: Array[Shape3D] = []


func _ajouter(corps: Dictionary[Vector2i, StaticBody3D], formes: Dictionary[int, CylinderShape3D], t: Vector4) -> void:
	var cran := clampi(roundi(t.w * 10.0), 2, 24)
	if not formes.has(cran):
		var f := CylinderShape3D.new()
		f.radius = cran / 10.0
		f.height = 3.0
		formes[cran] = f
		_garder.append(f)
	var forme := formes[cran]
	var ou := Vector3(t.x, t.y + forme.height * 0.5 - 0.3, t.z)
	PhysicsServer3D.body_add_shape(_corps(corps, ou).get_rid(), forme.get_rid(), Transform3D(Basis.IDENTITY, ou))


func _corps(corps: Dictionary[Vector2i, StaticBody3D], ou: Vector3) -> StaticBody3D:
	var c := Vector2i(floori(ou.x / 128.0), floori(ou.z / 128.0))
	if not corps.has(c):
		var s := StaticBody3D.new()
		s.collision_layer = Monde.COUCHE_DECOR
		s.collision_mask = 0
		corps[c] = s
	return corps[c]


## Triangles et lots, pour l'essai : ce que la caméra demanderait ici.
func compter(vue: Callable, ombres := false) -> Vector2i:
	var r := Vector2i.ZERO
	for n: Node in get_children():
		var m := n as MultiMeshInstance3D
		if m == null or not m.visible or ombres != (m.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY):
			continue
		var boite := m.custom_aabb if m.custom_aabb.has_volume() else m.multimesh.get_aabb()
		if m.visibility_range_end > 0.0 and boite.get_center().distance_to(Vector3(_oeil.x, boite.get_center().y, _oeil.y)) > m.visibility_range_end:
			continue
		if vue.call(boite):
			var q := m.multimesh.visible_instance_count
			r += Vector2i((q if q >= 0 else m.multimesh.instance_count) * m.multimesh.mesh.surface_get_array_index_len(0) / 3, 1)
	return r


## Les lots les plus lourds du moment, pour savoir où alléger.
func plus_lourds(combien: int) -> String:
	var t: Array = []
	for r in _especes.size():
		for k in _especes[r].portees.size():
			var mm := _especes[r].lots[k]
			if _especes[r].noeuds[k].visible:
				t.append([mm.visible_instance_count * mm.mesh.surface_get_array_index_len(0) / 3, "%s niveau %d : %d plantes" % [semis.places.keys()[r], k, mm.visible_instance_count]])
	t.sort_custom(func(a: Array, b: Array) -> bool: return a[0] > b[0])
	return str(t.slice(0, combien))



## Feuilles en rubans, hampes crème et graminées sèches partagent le même lot.
func _friche(proche: bool) -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 472
	for j in 9:
		var pied := Vector3(r.randfn(0, 0.49), 0, r.randfn(0, 0.31)) if j else Vector3.ZERO
		for i in (10 if proche else 3):
			var axe := Vector3.RIGHT.rotated(Vector3.UP, r.randf() * TAU)
			var haut := r.randf_range(0.17, 0.46)
			var pointe := pied + axe * r.randf_range(0.06, 0.35) + Vector3.UP * haut
			_ruban(s, pied, pointe, axe.cross(Vector3.UP), 0.023 if proche else 0.062, 0, 4 if j == 0 else 3, r.randf())
	for i in (3 if proche else 1):
		var axe := Vector3.RIGHT.rotated(Vector3.UP, i * 2.4)
		var haut := Vector3.UP * (0.85 - i * 0.11) + axe * (0.05 + i * 0.09)
		for sens: Vector3 in [axe, axe.cross(Vector3.UP)]:
			_ruban(s, Vector3.ZERO, haut, sens, 0.008, 0.005, 6, 0.6)
			_ruban(s, haut * 0.78, haut, sens, 0.026, 0.009, 5, 0.5)
		if proche:
			for j in 12:
				var p := haut * (0.76 + 0.019 * j)
				var d := axe.rotated(Vector3.UP, j * 2.4)
				_ruban(s, p, p + d * 0.045 + Vector3.UP * 0.022, d.cross(Vector3.UP), 0.005, 0.019, 5, r.randf())
	s.index()
	return s.commit()


func _ruban(s: SurfaceTool, bas: Vector3, haut: Vector3, axe: Vector3, a: float, b: float, genre: int, ton: float) -> void:
	for i: int in ([0, 1, 2, 2, 1, 3] if b > 0 else [0, 1, 2]):
		var p := (bas if i < 2 else haut) + axe * (a if i < 2 else b) * (-1 if i % 2 else 1)
		s.set_color(Color(genre * 16.0 / 255.0, p.y * 0.09, 0.78 + p.y * 0.2, ton))
		s.set_uv(Vector2(0, float(i / 2)))
		s.set_normal((Vector3.UP + axe * 0.35).normalized())
		s.add_vertex(p)
