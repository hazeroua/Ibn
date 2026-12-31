extends SceneTree
## Les chemins et les places de la ville Three.js, après importer_three.gd :
## node outils/godot.mjs script res://ville/outils/three/importer_reperes.gd
##
## Le marché seul, navigation incluse, écrit uniquement dans ville/ :
## node outils/godot.mjs script res://ville/outils/three/importer_reperes.gd -- --marche
## Les chemins se calculent sur les solides de Three.js. Une place (banc, fontaine, tapis de prière) qui tombe dans un mur est
## ramenée au bord, ou retirée si le bord est trop loin. Les vendeurs gardent la place exacte
## que Three.js donne à chacun.

const VERS := "res://fabrique/"
const JARDIN := preload("res://ville/tunis_fontaines.gd")
## Plante de Three.js : modèles scannés possibles, taille (src/monde/batiments/arbres.js).
const PLANTES: Dictionary[String, Array] = {
	"olivier": [["olivier_a"], 1.18], "oranger": [["pistachier"], 0.88], "cypres": [["cypres"], 1.0], "palmier": [["palmier_a", "palmier_b"], 0.95],
	"touffe": [["lentisque_a", "lentisque_c"], 1.05], "laurier": [["laurier"], 1.0],
}
const SOL := 12.0
const DEMI := Vector2(174.6, 154.6)
## Plus loin que cela du premier endroit où l'on marche, la place n'existe pas.
const RAMENER := 1.8

var _dit: Dictionary
var _bin: FileAccess
var _cartes: Array[RID] = []
## Pentes invisibles devant les marches, un peu élargies : un marchand posé dessus flotterait.
var _pentes: Array[AABB] = []


func _init() -> void:
	var dossier := ProjectSettings.globalize_path("res://").path_join("../.moteur/export/").simplify_path() + "/"
	_dit = JSON.parse_string(FileAccess.get_file_as_string(dossier + "tunis.json"))
	_bin = FileAccess.open(dossier + "tunis.bin", FileAccess.READ)
	var racine := Node3D.new()
	if "--marche" in OS.get_cmdline_user_args():
		racine.name = "Marche"
		preload("res://ville/outils/marche.gd").new().monter(racine, _dit.solides)
		_naviguer(racine, false)
		for n in racine.find_children("*", "", true, false):
			n.owner = racine
		var marche := PackedScene.new()
		var erreur := marche.pack(racine)
		if erreur == OK:
			erreur = ResourceSaver.save(marche, "res://ville/marche.scn", ResourceSaver.FLAG_COMPRESS)
		print("Marché ", error_string(erreur))
		racine.free()
		quit(erreur)
		return
	racine.name = "Reperes"
	_naviguer(racine)
	# Les chemins ne répondent qu'après un tour du moteur.
	await physics_frame
	await physics_frame
	_places(racine)
	_vendeurs(racine)
	await _lampes(racine)
	_minaret(racine)
	_arbres()
	for n in racine.find_children("*", "", true, false):
		n.owner = racine
	var s := PackedScene.new()
	s.pack(racine)
	print("reperes : ", error_string(ResourceSaver.save(s, VERS + "reperes.scn", ResourceSaver.FLAG_COMPRESS)))
	racine.free()
	quit()


func _faces() -> PackedVector3Array:
	var f := PackedVector3Array()
	var a := Vector3(-DEMI.x, SOL, -DEMI.y)
	var b := Vector3(DEMI.x, SOL, -DEMI.y)
	var c := Vector3(DEMI.x, SOL, DEMI.y)
	var d := Vector3(-DEMI.x, SOL, DEMI.y)
	f.append_array([a, b, c, a, c, d])
	for s: Array in _dit["solides"]:
		var t := Transform3D(Basis(Vector3.UP, float(s[6])), Vector3(s[0], float(s[1]) + float(s[4]) * 0.5, s[2]))
		_boite(f, t, Vector3(s[3], s[4], s[5]))
		# Une maison est pleine : sans ces planchers trop bas pour un homme, le calcul y trouve des chambres où se perdre.
		if minf(s[3], s[5]) > 0.8:
			var h := Vector3(s[3], 0.0, s[5]) * 0.5
			for y in range(1, floori(float(s[4]))):
				var o := Vector3(0.0, y - float(s[4]) * 0.5, 0.0)
				var q: Array = [t * (o + Vector3(-h.x, 0, -h.z)), t * (o + Vector3(h.x, 0, -h.z)), t * (o + Vector3(h.x, 0, h.z)), t * (o + Vector3(-h.x, 0, h.z))]
				f.append_array([q[0], q[1], q[2], q[0], q[2], q[3]])
	for s: Array in _dit["cylindres"]:
		_boite(f, Transform3D(Basis.IDENTITY, Vector3(s[0], float(s[1]) + float(s[4]) * 0.5, s[2])), Vector3(float(s[3]) * 1.8, s[4], float(s[3]) * 1.8))
	var rampes: Array[PackedVector3Array] = load("res://ville/outils/three/rampes.gd").new().calculer(_dit["solides"], SOL)
	for r in rampes:
		var emprise := AABB(r[0], Vector3.ZERO)
		for p in r:
			emprise = emprise.expand(p)
		_pentes.append(emprise.grow(0.35))
		# La pente seule, vue du dessus
		var n := (r[1] - r[0]).cross(r[2] - r[0])
		f.append_array([r[0], r[2], r[1], r[1], r[2], r[3]] if n.y > 0.0 else [r[0], r[1], r[2], r[1], r[3], r[2]])
	return f


func _boite(f: PackedVector3Array, t: Transform3D, taille: Vector3) -> void:
	var h := taille * 0.5
	for axe in 3:
		for sens: float in [-1.0, 1.0]:
			var n := Vector3.ZERO
			var u := Vector3.ZERO
			var v := Vector3.ZERO
			n[axe] = h[axe] * sens
			u[(axe + 1) % 3] = h[(axe + 1) % 3] * sens
			v[(axe + 2) % 3] = h[(axe + 2) % 3]
			# Faces vues du dehors dans le sens des aiguilles d'une montre, comme partout dans Godot
			f.append_array([t * (n - u - v), t * (n + u + v), t * (n + u - v), t * (n - u - v), t * (n - u + v), t * (n + u + v)])


func _naviguer(racine: Node3D, preparer_places := true) -> void:
	var source := NavigationMeshSourceGeometryData3D.new()
	source.add_faces(_faces(), Transform3D.IDENTITY)
	# Les gens (couche 1), puis les bêtes (couche 2), qui veulent plus de place et ne prennent pas les ruelles.
	# Avec les étals adossés aux façades, réserver une seule marge autour des
	# capsules (0,30 m à pied, 1,10 m pour tourner à cheval), arrondie à la maille.
	for q: Array in [["gens", 1, 0.5, 2.0], ["betes", 2, 1.25, 3.0]]:
		var n := NavigationMesh.new()
		n.cell_size = 0.25
		n.cell_height = 0.25
		n.agent_radius = q[2]
		n.agent_height = q[3]
		n.agent_max_climb = 0.25
		n.agent_max_slope = 45.0
		n.region_min_size = 12.0
		n.edge_max_error = 1.0
		n.detail_sample_max_error = 6.0
		# Partir de 9,88 et non de 10 : le sol tombe au milieu d'un cran, un banc de quarante centimètres n'est plus une marche.
		n.filter_baking_aabb = AABB(Vector3(-178, 9.88, -158), Vector3(356, 22, 316))
		NavigationServer3D.bake_from_source_geometry_data(n, source)
		_elaguer(n, q[1] == 2)
		var r := NavigationRegion3D.new()
		r.name = "Navigation_" + str(q[0])
		r.navigation_layers = q[1]
		r.navigation_mesh = n
		racine.add_child(r)
		print("chemins %s : %d polygones" % [q[0], n.get_polygon_count()])
		if not preparer_places:
			continue
		var carte := NavigationServer3D.map_create()
		NavigationServer3D.map_set_cell_size(carte, 0.25)
		NavigationServer3D.map_set_cell_height(carte, 0.25)
		NavigationServer3D.map_set_use_async_iterations(carte, false)
		var region := NavigationServer3D.region_create()
		NavigationServer3D.region_set_use_async_iterations(region, false)
		NavigationServer3D.region_set_map(region, carte)
		NavigationServer3D.region_set_navigation_mesh(region, n)
		NavigationServer3D.map_set_active(carte, true)
		_cartes.append(carte)


## Ne garde que ce qui tient à la place d'un seul morceau : ni toits, ni bancs, ni intérieurs fermés. Les trajets se
## cherchent dans bien moins de morceaux.
func _elaguer(n: NavigationMesh, betes: bool) -> void:
	var points := n.get_vertices()
	var chef := PackedInt32Array()
	var bords := {}
	var depart := -1
	var pres := INF
	for i in n.get_polygon_count():
		chef.append(i)
		var p := n.get_polygon(i)
		# Barq ne monte ni sur le parvis de la mosquée ni sur les estrades ; la rampe de la Kasbah, oui.
		if betes and points[p[0]].y > SOL + 0.8 and points[p[0]].x > -100.0:
			continue
		var milieu := Vector3.ZERO
		for k in p.size():
			milieu += points[p[k]] / p.size()
			var a := Vector3i((points[p[k]] * 20.0).round())
			var b := Vector3i((points[p[(k + 1) % p.size()]] * 20.0).round())
			var cle := [a, b] if a < b else [b, a]
			if bords.has(cle):
				chef[_tete(chef, i)] = _tete(chef, bords[cle])
			else:
				bords[cle] = i
		if milieu.distance_to(Monde.DEPART) < pres:
			pres = milieu.distance_to(Monde.DEPART)
			depart = i
	var gardes: Array[PackedInt32Array] = []
	for i in chef.size():
		if _tete(chef, i) == _tete(chef, depart):
			gardes.append(n.get_polygon(i))
	var place := {}
	var utiles := PackedVector3Array()
	n.clear_polygons()
	for p in gardes:
		for k in p.size():
			if not place.has(p[k]):
				place[p[k]] = utiles.size()
				utiles.append(points[p[k]])
			p[k] = place[p[k]]
	n.vertices = utiles
	for p in gardes:
		n.add_polygon(p)


func _tete(chef: PackedInt32Array, i: int) -> int:
	while chef[i] != i:
		chef[i] = chef[chef[i]]
		i = chef[i]
	return i


## Le bord où l'on marche, au plus près. INF si c'est trop loin.
func _ramener(p: Vector3, loin := RAMENER) -> Vector3:
	var q := NavigationServer3D.map_get_closest_point(_cartes[0], p)
	return q if Vector2(q.x - p.x, q.z - p.z).length() < loin and absf(q.y - p.y) < 1.0 else Vector3.INF


## Assez large pour qu'un groupe s'arrête sans barrer la rue ?
func _large(p: Vector3) -> bool:
	var libres := 0
	for k in 8:
		var q := p + Vector3.RIGHT.rotated(Vector3.UP, TAU * k / 8.0) * 1.6
		if NavigationServer3D.map_get_closest_point(_cartes[0], q).distance_to(q) < 0.3:
			libres += 1
	return libres >= 5


func _marquer(racine: Node3D, groupe: StringName, p: Vector3, angle: float, metas := {}) -> void:
	var m := Marker3D.new()
	m.name = "%s_%d" % [groupe, racine.get_child_count()]
	m.position = p
	m.rotation.y = angle
	m.add_to_group(groupe, true)
	for k: StringName in metas:
		m.set_meta(k, metas[k])
	racine.add_child(m)


func _places(racine: Node3D) -> void:
	var anciennes := (load("res://ville/reperes.scn") as PackedScene).instantiate()
	var gardees: Dictionary[StringName, int] = {}
	var perdues: Dictionary[StringName, int] = {}
	for n in anciennes.find_children("*", "Marker3D", true, false):
		var r := n as Marker3D
		var groupe := r.get_groups()[0]
		# Les terrasses d'avant n'existent pas chez Three.js ; seule la Kasbah est en hauteur.
		if groupe in [&"etal", &"lampe"] or (r.position.y > SOL + 1.6 and r.position.x > -110.0):
			continue
		var p := r.position
		# Une fontaine ou un puits a une margelle : on vérifie seulement qu'on peut s'en approcher.
		var fixe: bool = groupe in [&"fontaine", &"puits", &"coin"]
		var q := _ramener(p, 3.0 if fixe else RAMENER)
		if q == Vector3.INF or (groupe == &"flanerie" and not _large(q)):
			perdues[groupe] = perdues.get(groupe, 0) + 1
			continue
		if not fixe:
			p = Vector3(q.x, p.y if absf(p.y - q.y) < 0.3 else q.y, q.z)
		var metas := {}
		for k in r.get_meta_list():
			metas[k] = r.get_meta(k)
		_marquer(racine, groupe, p, r.rotation.y, metas)
		gardees[groupe] = gardees.get(groupe, 0) + 1
	anciennes.free()
	print("places gardées ", gardees, " perdues ", perdues)


func _vendeurs(racine: Node3D) -> void:
	var loin := 0
	for v: Dictionary in _dit["vendeurs"]:
		var p := Vector3(v["x"], SOL, v["z"])
		p = _degager(p)
		if _ramener(p, 1.5) == Vector3.INF:
			loin += 1
		# Three.js regarde vers +z, Godot vers -z.
		_marquer(racine, &"etal", p, float(v["a"]) + PI, {&"metier": StringName(v["metier"]), &"large": 2.2})
	print("vendeurs : %d, loin d'un chemin : %d" % [get_nodes(racine, &"etal"), loin])


## L'endroit libre le plus proche, sans panier, ni poteau, ni pente. On glisse le long de la rue plutôt que vers son milieu.
func _degager(p: Vector3) -> Vector3:
	var essais: Array[Vector3] = []
	for a in range(-5, 6):
		for b in range(-12, 13):
			essais.append(Vector3(a, 0.0, b) * 0.2)
	essais.sort_custom(func(u: Vector3, v: Vector3) -> bool: return absf(u.x) * 4.0 + absf(u.z) < absf(v.x) * 4.0 + absf(v.z))
	for e in essais:
		var q := p + e
		if _pentes.any(func(b: AABB) -> bool: return b.has_point(q)) or _dit["solides"].any(func(s: Array) -> bool: return _touche(s, q)):
			continue
		if _dit["cylindres"].all(func(c: Array) -> bool: return Vector2(q.x - c[0], q.z - c[2]).length() > c[3] + 0.36):
			return q
	return p


func _touche(s: Array, p: Vector3) -> bool:
	if s[1] > SOL + 1.8 or s[1] + s[4] < SOL + 0.2:
		return false
	var q := Vector2(p.x - s[0], p.z - s[2]).rotated(float(s[6]))
	return Vector2(maxf(absf(q.x) - s[3] * 0.5, 0.0), maxf(absf(q.y) - s[5] * 0.5, 0.0)).length() < 0.36


func get_nodes(racine: Node3D, groupe: StringName) -> int:
	return racine.get_children().filter(func(n: Node) -> bool: return n.is_in_group(groupe)).size()


## Le minaret de la Zitouna, d'où part l'appel : huit mètres de côté, vingt-sept de haut, le seul (src/monde/batiments/zitouna.js).
func _minaret(racine: Node3D) -> void:
	for s: Array in _dit["solides"]:
		if s[3] == 8.0 and s[5] == 8.0 and s[4] == 27.0:
			_marquer(racine, &"minaret", Vector3(s[0], float(s[1]) + 29.0, s[2]), 0.0)
			print("minaret en ", Vector3(s[0], float(s[1]) + 29.0, s[2]))


## Les lampes de Three.js, décollées des murs, avec la distance que chacune éclaire sans traverser une cloison.
func _lampes(racine: Node3D) -> void:
	var pris := PackedVector3Array()
	for l: Array in _dit["lampes"]:
		var p := Vector3(l[0], l[1], l[2])
		var deja := false
		for q in pris:
			deja = deja or q.distance_to(p) < 2.5
		if not deja:
			pris.append(p)
	var essai := Node3D.new()
	root.add_child(essai)
	essai.add_child((load(VERS + "solides.scn") as PackedScene).instantiate())
	for p in pris:
		var m := Marker3D.new()
		m.position = p
		m.add_to_group(&"lampe")
		m.set_meta(&"suspendue", true)
		essai.add_child(m)
	var lumiere := (load("res://lumiere/lumiere.tscn") as PackedScene).instantiate()
	# Sans type : le jeu n'est pas encore prêt quand ce fichier est lu.
	var lampes: Variant = lumiere.get_node("Lampes")
	lumiere.remove_child(lampes)
	lumiere.free()
	essai.add_child(lampes)
	await physics_frame
	await physics_frame
	lampes.recenser()
	for i in lampes.nombre():
		if lampes._plein(lampes.point(i)):
			continue
		_marquer(racine, &"lampe", lampes.point(i), 0.0, {&"suspendue": true, &"portee": lampes.portee(i)})
	print("lampes : %d sur %d" % [pris.size(), (_dit["lampes"] as Array).size()])
	essai.free()


## Orangers des cours, palmiers, cyprès : rangés comme les plantes de la campagne, le module `terre` les montre.
func _arbres() -> void:
	var flore := load("res://terre/donnees/flore.res") as DonneesFlore
	var d := DonneesSemis.new()
	var sans := {}
	for e: Dictionary in _dit["arbres"]:
		var genre: String = e["genre"]
		if not PLANTES.has(genre):
			sans[genre] = (e["l"] as Array).size()
			continue
		var noms: Array = PLANTES[genre][0].filter(func(n: String) -> bool: return flore.formes.has(StringName(n)))
		if noms.is_empty():
			sans[genre] = "modèle absent"
			continue
		var k: float = PLANTES[genre][1]
		for i in (e["l"] as Array).size():
			var m: Array = e["l"][i]["m"]
			if genre == "cypres":
				var origine := Vector3(m[12], m[13], m[14])
				var place: Vector3 = JARDIN.CYPRES.get(origine, origine)
				m[12] = place.x
				m[14] = place.z
			var nom := StringName(noms[i % noms.size()])
			if not d.places.has(nom):
				d.places[nom] = PackedFloat32Array()
			for l in 3:
				d.places[nom].append_array([float(m[l]) * k, float(m[4 + l]) * k, float(m[8 + l]) * k, float(m[12 + l])])
	print("arbres ", d.places.keys().map(func(n: StringName) -> String: return "%s %d" % [n, d.places[n].size() / 12]), " sans modèle ", sans)
	ResourceSaver.save(d, VERS + "arbres.res", ResourceSaver.FLAG_COMPRESS)
