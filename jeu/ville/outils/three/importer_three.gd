extends SceneTree
## Range la ville sortie par exporter.mjs dans des scènes que Godot ouvre d'un bloc :
## node outils/godot.mjs script res://ville/outils/three/importer_three.gd
##
## Trois niveaux par morceau, comme dans Three.js : tout de près, objets simples et murs plus loin, murs seuls à l'horizon.
## Une maille à part, faite des murs seuls, porte l'ombre à toutes les distances.

const OU := "res://fabrique/"
const PRES := 34.0
const MOYEN := 66.0
const DRAPEAUX := Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
## Un écran reste à cette distance des façades : niches et portes creusent le mur.
const RETRAIT := 0.8

var _groupes := {}
var _erreur := false
var _bin: FileAccess
var _hauts: Dictionary[Vector2i, float] = {}
var _dit: Dictionary


func _init() -> void:
	if "--grille" in OS.get_cmdline_user_args():
		var carte := preload("res://ville/assemblage.gd").new()
		var base := "res://ville/.banc/"
		carte.grille = PackedFloat32Array(JSON.parse_string(FileAccess.get_file_as_string(base+"grille.json")))
		carte.retours = FileAccess.get_file_as_bytes(base+"retours.bin")
		if carte.retours.size()!=int(carte.grille[2])*int(carte.grille[3])*4:
			quit(1)
			return
		print("Plan de retour ",carte.grille)
		quit(ResourceSaver.save(carte,"res://ville/assemblage.res",ResourceSaver.FLAG_COMPRESS))
		return
	if "--assembler" in OS.get_cmdline_user_args():
		_assembler()
		return
	var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://ville/lieux/tunis.json"))
	_ouvrir(lieu.source)
	DirAccess.make_dir_recursive_absolute(OU)
	_garder(_quartiers(), "quartiers")
	_garder(_series(), "series")
	_garder(_decors(), "decors")
	_garder(_mosquees(), "mosquees")
	_garder(_solides(), "solides")
	_garder(_ecrans(), "ecrans")
	quit()


func _ouvrir(source: String) -> void:
	var base := ProjectSettings.globalize_path("res://").path_join("..").path_join(source).simplify_path()
	_bin = FileAccess.open(base+".bin", FileAccess.READ)
	_dit = JSON.parse_string(FileAccess.get_file_as_string(base+".json"))


func _assembler() -> void:
	var dossier := "res://ville/.banc/"
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(dossier+"liaisons.json"))
	if d:
		_ouvrir(d.source)
	if not d or not _dit or d.nombre != _dit.solides.size():
		push_error("Supports périmés")
		quit(1)
		return
	var plan := preload("res://ville/assemblage.gd").new()
	for chemin: String in d.changements:
		plan.changements[chemin] = {}
		for j: String in d.changements[chemin]:
			var f: Dictionary = d.changements[chemin][j]
			plan.changements[chemin][j] = {"n":int(f.n),"copies":PackedInt32Array(f.get("copies",[])),"indices":PackedInt32Array(f.get("indices",[])),"modifs":PackedFloat32Array(f.modifs),"blocs":PackedFloat32Array(f.blocs)}
	for id: String in d.partages:
		plan.partages[id] = PackedFloat32Array(d.partages[id])
	for chemin: String in d.affectations:
		plan.affectations[chemin] = str(int(d.affectations[chemin]))
	for chemin: String in d.poses:
		plan.poses[chemin] = PackedFloat32Array(d.poses[chemin])
	# Cuisiner une fois. Le joueur ne décompresse et ne reconstruit aucun sommet.
	var atelier := Node3D.new()
	var quartiers := _quartiers()
	var decors := _decors()
	quartiers.name = "Quartiers"
	decors.name = "Decors"
	atelier.add_child(quartiers)
	atelier.add_child(decors)
	plan.poser(atelier)
	_relier_decors(_groupes)
	atelier.remove_child(quartiers)
	atelier.remove_child(decors)
	atelier.free()
	_garder(quartiers,"quartiers","res://ville/quartiers_lies.scn")
	_garder(decors,"decors","res://ville/decors_lies.scn")
	_garder(_series(),"series","res://ville/series_liees.scn")
	plan.changements.clear()
	plan.poses.clear()
	plan.partages.clear()
	plan.affectations.clear()
	_dit.solides = d.solides
	_degres = d.degres
	if not ResourceLoader.exists("res://ville/assemblage.res") and ResourceSaver.save(plan,"res://ville/assemblage.res",ResourceSaver.FLAG_COMPRESS)!=OK:
		quit(1)
		return
	_garder(_solides(),"solides","res://ville/assises.scn")
	var inventaire := preload("res://ville/outils/integrite/effectifs.gd").new()
	quit(1 if _erreur or not inventaire.verifier(_dit) or not _empreintes() else 0)


func _empreintes() -> bool:
	var journal := []
	var chemin := ProjectSettings.globalize_path("res://")
	var code := OS.execute(OS.get_executable_path(),["--headless","--path",chemin,
		"--log-file",chemin.path_join("ville/.banc/series.log"),"-s","res://principal/outils/fabriquer_series.gd"],journal,true,false)
	if code != 0:
		push_error("Échec des limites de séries "+str(journal))
		return false
	return verifier_series()


static func verifier_series() -> bool:
	const Calcul := preload("res://principal/series.gd")
	var r := ResourceLoader.load(Calcul.FICHIER,"",ResourceLoader.CACHE_MODE_IGNORE)
	if not r or r.get_meta(&"version",0)!=Calcul.VERSION or \
			r.get_meta(&"source","")!=FileAccess.get_sha256("res://ville/series_liees.scn") or \
			r.get_meta(&"decors","")!=FileAccess.get_sha256("res://ville/decors_lies.scn"):
		push_error("Empreintes du démarrage rapide périmées")
		return false
	print("Empreintes des séries et du décor vérifiées")
	return true


var _degres: Dictionary = {}


func _garder(racine: Node3D, nom: String, cible := "") -> void:
	racine.name = nom.capitalize()
	for n in racine.find_children("*", "", true, false):
		n.owner = racine
	var s := PackedScene.new()
	if s.pack(racine)!=OK:
		_erreur = true
		racine.free()
		return
	if cible.is_empty():
		cible = OU + nom + ".scn"
	var erreur := ResourceSaver.save(s, cible, ResourceSaver.FLAG_COMPRESS)
	_erreur = _erreur or erreur != OK
	print("%s : %d nœuds, %.1f Mo, erreur %d" % [nom, racine.get_child_count(), FileAccess.get_file_as_bytes(cible).size() / 1e6, erreur])
	racine.free()


func _lire(r: Array) -> PackedByteArray:
	_bin.seek(int(r[0]))
	return _bin.get_buffer(int(r[1]))


## `f` : une forme rangée par exporter.mjs. Le nom de la surface est celui de sa matière.
func _maille(f: Dictionary, genre: String, vers: ArrayMesh = null, intermediaires := false, poterie := false) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = _lire(f["pos"]).to_vector3_array()
	a[Mesh.ARRAY_NORMAL] = _lire(f["nor"]).to_vector3_array()
	a[Mesh.ARRAY_INDEX] = _lire(f["ind"]).to_int32_array()
	var forme := DRAPEAUX
	if f.has("cou"):
		a[Mesh.ARRAY_COLOR] = _lire(f["cou"]).to_color_array()
	else:
		# Les séries gardent leur couleur à part : celle du sommet est prise par la teinte de l'objet.
		a[Mesh.ARRAY_CUSTOM0] = _lire(f["propre"]).to_float32_array()
		forme |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	if f.has("uv"):
		a[Mesh.ARRAY_TEX_UV] = _lire(f["uv"]).to_vector2_array()
	if f.has("extra"):
		a[Mesh.ARRAY_CUSTOM0] = _lire(f["extra"])
		forme |= Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	var m := vers if vers else ArrayMesh.new()
	var niveaux := _simplifier(a, poterie) if intermediaires else {}
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], niveaux, forme)
	m.surface_set_name(m.get_surface_count() - 1, genre)
	return m


## Les deux index intermédiaires réemploient les sommets et la matière de
## la pièce. La grande relève par lot à 18 m reste celle de la ville.
func _simplifier(a: Array, poterie: bool) -> Dictionary:
	var brut := a.duplicate()
	brut[Mesh.ARRAY_CUSTOM0] = null
	var modele := ImporterMesh.new()
	modele.add_surface(Mesh.PRIMITIVE_TRIANGLES, brut)
	modele.generate_lods(60.0, 60.0, [])
	var niveaux := {}
	var complet: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var precedent := complet.size()
	# La jarre garde sa lèvre en gros plan. À mi-distance le nombre de
	# triangles rejoint celui du profil antérieur à 24 côtés.
	var paliers := {0.003:0.50,0.008:0.24}
	if poterie:
		paliers = {0.0038:0.31,0.006:0.15,0.009:0.074}
	for seuil: float in paliers:
		var but := complet.size() * float(paliers[seuil])
		var choix := complet
		for i in modele.get_surface_lod_count(0):
			var indices := modele.get_surface_lod_indices(0, i)
			if not indices.is_empty() and absf(indices.size()-but) < absf(choix.size()-but):
				choix = indices
		if choix.size() < precedent:
			niveaux[seuil] = choix
			precedent = choix.size()
	return niveaux


func _montrer(racine: Node3D, maille: Mesh, nom: String, p: Vector3, de: float, a: float, ombre: GeometryInstance3D.ShadowCastingSetting) -> void:
	var i := MeshInstance3D.new()
	i.mesh = maille
	i.name = nom
	i.position = p
	i.visibility_range_begin = de
	i.visibility_range_end = a
	i.visibility_range_begin_margin = 1.5 if de > 0.0 else 0.0
	i.visibility_range_end_margin = 1.5 if a > 0.0 else 0.0
	i.cast_shadow = ombre
	racine.add_child(i)


func _quartiers() -> Node3D:
	var racine := Node3D.new()
	var k := 0
	for e: Dictionary in _dit["morceaux"]:
		var genre: String = e["genre"]
		var p := Vector3(e["x"], _dit["sol"], e["z"])
		k += 1
		if genre != "bati":
			# Toiles et lueurs : entières de près, effacées au loin (les lueurs restent, elles font la ville de nuit).
			if e["pres"]:
				var sombre := GeometryInstance3D.SHADOW_CASTING_SETTING_ON if genre == "toile" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				_montrer(racine, _maille(e["pres"], genre), "%s_%d" % [genre, k], p, 0.0, 110.0 if genre == "toile" else 320.0, sombre)
			continue
		if e["pres"]:
			_montrer(racine, _maille(e["pres"], genre), "pres_%d" % k, p, 0.0, PRES, GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
		var murs: ArrayMesh = _maille(e["murs"], genre) if e["murs"] else null
		if e["objets"]:
			var moyen := _maille(e["objets"], genre)
			_montrer(racine, _maille(e["murs"], genre, moyen) if murs else moyen, "moyen_%d" % k, p, PRES, MOYEN, GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
		if murs:
			for v in _lire(e["murs"]["pos"]).to_vector3_array():
				var ici := Vector2i(roundi(v.x + p.x), roundi(v.z + p.z))
				_hauts[ici] = maxf(_hauts.get(ici, 0.0), v.y + p.y)
			_montrer(racine, murs, "loin_%d" % k, p, MOYEN if e["objets"] else PRES, 0.0, GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
			_montrer(racine, murs, "ombre_%d" % k, p, 0.0, 0.0, GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY)
	return racine


func _lot(maille: Mesh, d: Dictionary, donnees: bool) -> MultiMesh:
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.use_colors = true
	m.use_custom_data = donnees
	m.mesh = maille
	m.instance_count = int(d["n"])
	m.buffer = d["tranche"] if d.has("tranche") else _lire(d["places"]).to_float32_array()
	return m


func _semer(racine: Node3D, maille: Mesh, d: Dictionary, nom: String, donnees: bool, portee: Vector2, ombre: bool) -> void:
	var i := MultiMeshInstance3D.new()
	i.multimesh = _lot(maille, d, donnees)
	i.name = nom
	i.position = Vector3(d["x"], _dit["sol"], d["z"])
	i.visibility_range_begin = portee.x
	i.visibility_range_end = portee.y
	i.visibility_range_begin_margin = 1.5 if portee.x > 0.0 else 0.0
	i.visibility_range_end_margin = 1.5
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	racine.add_child(i)


## Les niveaux de détail sont choisis pour toute la boîte du lot. Une
## jarre sur un toit ne doit pas faire détailler les étages du dessous.
func _etages(d: Dictionary) -> Array:
	if int(d.n) < 5:
		return [d]
	var poses := _lire(d.places).to_float32_array()
	var hauteurs := PackedFloat32Array()
	for i in range(7, poses.size(), 20):
		hauteurs.append(poses[i])
	hauteurs.sort()
	if hauteurs[-1] - hauteurs[0] < 8.0:
		return [d]
	var ecart := 0.0
	var coupe := 0.0
	for i in range(1, hauteurs.size()):
		if hauteurs[i] - hauteurs[i-1] > ecart:
			ecart = hauteurs[i] - hauteurs[i-1]
			coupe = hauteurs[i]
	var etages: Array[PackedFloat32Array] = [PackedFloat32Array(),PackedFloat32Array()]
	for i in range(0, poses.size(), 20):
		etages[int(poses[i+7]>=coupe)].append_array(poses.slice(i,i+20))
	var lots := []
	for tranche in etages:
		var lot := d.duplicate()
		lot.n = tranche.size()/20
		lot.tranche = tranche
		lots.append(lot)
	return lots


func _series() -> Node3D:
	var racine := Node3D.new()
	var k := 0
	for s: Dictionary in _dit["series"]:
		var famille := String(s.nom).get_slice("|", 0).get_slice(" ", 0)
		var fin := not bool(s.loin) and famille in ["jarre", "pot", "lanterne", "panier", "sac", "porte", "tapis"]
		var maille := _maille(s["forme"], "serie", null, fin, String(s.nom).begins_with("jarre grande"))
		for d: Dictionary in s["lots"]:
			k += 1
			var groupes := _etages(d) if fin and String(s.nom).begins_with("jarre grande") else [d]
			var portee := Vector2(36.0, 66.0) if s.loin else Vector2(0.0, 36.0)
			for j in groupes.size():
				var nom := "s%d" % k + ("_haut" if j else "")
				_semer(racine, maille, groupes[j], nom, true, portee, not s.loin)
	return racine


# Un lot de marchandises a plusieurs matières et deux résolutions. Toutes
# ses pièces partagent le même centre de tri. Comme pour les quartiers,
# seul le parent lointain arbitre la bascule, y compris au premier affichage.
func _relier_decors(lots: Dictionary) -> void:
	for liste: Array in lots.values():
		var parent: GeometryInstance3D
		var boite := AABB()
		var fin := 0.0
		for i: GeometryInstance3D in liste:
			if i.visibility_range_begin > 0.0:
				parent = i
				fin = maxf(fin,i.visibility_range_end)
			if i is MeshInstance3D:
				var b := i.get_aabb()
				boite = boite.merge(b) if boite.has_volume() else b
			elif i is MultiMeshInstance3D:
				var m := (i as MultiMeshInstance3D).multimesh
				var forme := m.mesh.get_aabb()
				# Le serveur sans affichage renvoie l'identité pour get_instance_transform
				# après écriture en bloc. Lire les trois lignes du tampon final.
				var a := m.buffer
				for k in range(0,a.size(),16):
					var t := Transform3D(Vector3(a[k],a[k+4],a[k+8]),Vector3(a[k+1],a[k+5],a[k+9]),
						Vector3(a[k+2],a[k+6],a[k+10]),Vector3(a[k+3],a[k+7],a[k+11]))
					var b := t * forme
					boite = boite.merge(b) if boite.has_volume() else b
		if not parent:
			continue
		for i: GeometryInstance3D in liste:
			if boite.has_volume():
				i.custom_aabb = boite
			if i.visibility_range_begin == 0.0:
				i.visibility_parent = i.get_path_to(parent)
				i.visibility_range_end = 0.0
				i.visibility_range_end_margin = 0.0
			else:
				i.visibility_range_end = fin


func _decors() -> Node3D:
	var racine := Node3D.new()
	var k := 0
	var lots := {}
	for d: Dictionary in _dit["decors"]:
		k += 1
		var r := float(d["r"])
		var portee := Vector2(0.0, 24.0 + r * 0.5)
		if d["loin"]:
			portee = Vector2(0.0 if d["pres"] else portee.y, float(d["portee"]) + r)
		if d["menu"]:
			portee.y = minf(portee.y, 44.0)
		var ombre: bool = d["ombre"] and d["genre"] != "trace" and not d["menu"]
		_montrer(racine, _maille(d["f"], d["genre"]), "d%d" % k, Vector3(d["x"], d["y"], d["z"]), portee.x, portee.y,
			GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
		if d.genre == "decor" and not (d.pres and d.loin):
			var cle := [d.nom,d.x,d.y,d.z]
			if not lots.has(cle):
				lots[cle] = []
			lots[cle].append(racine.get_child(-1))
	var formes: Array[Mesh] = []
	for f: Dictionary in _dit["formes"]:
		var fin: bool = int(f.f.tri) >= 800 and String(f.nom) in ["jarres_eau","huile","poteries","robes_m","linge_a","linge_b","souk_tapis","s_tapis"]
		formes.append(_maille(f["f"], f["genre"], null, fin))
	for d: Dictionary in _dit["poses"]:
		k += 1
		# Le relais concerne désormais le lot entier, y compris les petites pièces.
		var portee := Vector2(0.0, 30.0) if d["pres"] else Vector2(30.0, 50.0 if d["menu"] else 69.0)
		if d.has("court"):
			portee = Vector2(0.0, 26.0)
		_semer(racine, formes[int(d["f"])], d, "p%d" % k, false, portee, not d["menu"])
		if not d.has("court"):
			var cle := [_dit.formes[int(d.f)].nom,d.x,d.z]
			if not lots.has(cle):
				lots[cle] = []
			lots[cle].append(racine.get_child(-1))
	_groupes = lots
	if not "--assembler" in OS.get_cmdline_user_args():
		_relier_decors(lots)
	return racine


## L'intérieur des mosquées, avec ses colonnes en deux finesses.
func _mosquees() -> Node3D:
	var racine := Node3D.new()
	var k := 0
	for e: Dictionary in _dit["mosquees"]:
		k += 1
		_montrer(racine, _maille(e["f"], e["genre"]), "m%d" % k, Vector3(e["x"], _dit["sol"], e["z"]), 0.0, float(e["r"]) + 40.0,
			GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED if e["ombre"] else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF)
	for p: Dictionary in _dit["pieces"]:
		var pres := _maille(p["pres"], "mosquee_piece")
		var loin := _maille(p["loin"], "mosquee_piece")
		for d: Dictionary in p["lots"]:
			k += 1
			_semer(racine, pres, d, "c%d" % k, true, Vector2(0.0, 11.0), false)
			_semer(racine, loin, d, "l%d" % k, true, Vector2(11.0, 70.0), true)
	return racine


## Écrans invisibles dans le plein des maisons : le moteur ne dessine pas ce qu'elles cachent. En retrait des façades, plus
## bas que les toits, et jamais là où Three.js a posé quelque chose : une boutique ouverte n'est pas un mur.
func _ecrans() -> Node3D:
	var objets: Dictionary[Vector2i, PackedVector3Array] = {}
	var lots: Array = _dit["poses"].duplicate()
	for q: Dictionary in _dit["series"]:
		lots.append_array(q["lots"])
	for d: Dictionary in lots:
		var t := _lire(d["places"]).to_float32_array()
		var pas := t.size() / int(d["n"])
		for i in int(d["n"]):
			_noter(objets, Vector3(t[i * pas + 3] + d["x"], t[i * pas + 7] + _dit["sol"], t[i * pas + 11] + d["z"]))
	for d: Dictionary in _dit["decors"]:
		_noter(objets, Vector3(d["x"], d["y"], d["z"]))
	var cases: Dictionary[Vector2i, Array] = {}
	var combien := 0
	for s: Array in _dit["solides"]:
		var h := Vector2(s[3], s[5]) * 0.5 - Vector2.ONE * RETRAIT
		if minf(h.x, h.y) < 0.3 or s[1] > _dit["sol"] + 0.5 or s[4] < 3.0:
			continue
		# Le dessus que l'on voit vraiment, pas celui du solide
		var vu := 0.0
		var rayon := ceili(maxf(s[3], s[5]) * 0.5) + 1
		for a in range(-rayon, rayon + 1):
			for b in range(-rayon, rayon + 1):
				var q := Vector2(a, b).rotated(float(s[6]))
				if absf(q.x) < s[3] * 0.5 + 0.5 and absf(q.y) < s[5] * 0.5 + 0.5:
					vu = maxf(vu, _hauts.get(Vector2i(roundi(s[0] + a), roundi(s[2] + b)), 0.0))
		var haut := minf(vu, s[1] + s[4]) - 0.6
		if haut < s[1] + 2.2 or _garni(objets, s, h, haut):
			continue
		combien += 1
		var c := Vector2i(floori(s[0] / 32.0), floori(s[2] / 32.0))
		var l: Array = cases.get_or_add(c, [])
		l.append([Transform3D(Basis(Vector3.UP, float(s[6])), Vector3(s[0], (haut + s[1]) * 0.5, s[2])), Vector3(h.x, (haut - s[1]) * 0.5, h.y)])
	var racine := Node3D.new()
	for c in cases:
		var points := PackedVector3Array()
		var faces := PackedInt32Array()
		for b: Array in cases[c]:
			var n := points.size()
			for k in 8:
				points.append((b[0] as Transform3D) * (Vector3(1 if k & 1 else -1, 1 if k & 2 else -1, 1 if k & 4 else -1) * (b[1] as Vector3)))
			for q: int in [0, 1, 3, 0, 3, 2, 4, 7, 5, 4, 6, 7, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]:
				faces.append(n + q)
		var o := ArrayOccluder3D.new()
		o.set_arrays(points, faces)
		var i := OccluderInstance3D.new()
		i.name = "ecran_%d_%d" % [c.x + 10, c.y + 10]
		i.occluder = o
		racine.add_child(i)
	print("maisons qui cachent : ", combien)
	return racine


func _noter(objets: Dictionary[Vector2i, PackedVector3Array], p: Vector3) -> void:
	var c := Vector2i(floori(p.x / 4.0), floori(p.z / 4.0))
	var l: PackedVector3Array = objets.get(c, PackedVector3Array())
	l.append(p)
	objets[c] = l


func _garni(objets: Dictionary[Vector2i, PackedVector3Array], s: Array, h: Vector2, haut: float) -> bool:
	var r := h.length()
	for a in range(floori((s[0] - r) / 4.0), floori((s[0] + r) / 4.0) + 1):
		for b in range(floori((s[2] - r) / 4.0), floori((s[2] + r) / 4.0) + 1):
			for p in objets.get(Vector2i(a, b), PackedVector3Array()):
				var q := Vector2(p.x - s[0], p.z - s[2]).rotated(float(s[6]))
				if absf(q.x) < h.x and absf(q.y) < h.y and p.y < haut and p.y > s[1] - 0.2:
					return true
	return false


## Murs, marches et obstacles : une boîte par solide de Three.js.
func _solides() -> Node3D:
	var racine := Node3D.new()
	var corps := StaticBody3D.new()
	corps.name = "Murs"
	corps.collision_layer = 1
	corps.collision_mask = 0
	racine.add_child(corps)
	var boites: Dictionary[Vector3, BoxShape3D] = {}
	for s: Array in _dit["solides"]:
		var t := Vector3(s[3], s[4], s[5]).snappedf(0.01).maxf(0.02)
		if not boites.has(t):
			boites[t] = BoxShape3D.new()
			boites[t].size = t
		var c := CollisionShape3D.new()
		c.shape = boites[t]
		c.transform = Transform3D(Basis(Vector3.UP, float(s[6])), Vector3(s[0], float(s[1]) + float(s[4]) * 0.5, s[2]))
		corps.add_child(c)
	var rampes: Array[PackedVector3Array] = load("res://ville/outils/three/rampes.gd").new().calculer(_dit["solides"], _dit["sol"], _degres)
	for r in rampes:
		var f := ConvexPolygonShape3D.new()
		f.points = r
		var c := CollisionShape3D.new()
		c.shape = f
		corps.add_child(c)
	print("pentes devant les marches : ", rampes.size())
	for s: Array in _dit["cylindres"]:
		if float(s[1]) < float(_dit["sol"]) + 0.05 and float(s[4]) <= 0.36:
			corps.add_child(_butte(s))
			continue
		var f := CylinderShape3D.new()
		f.radius = maxf(float(s[3]), 0.05)
		f.height = maxf(float(s[4]), 0.1)
		var c := CollisionShape3D.new()
		c.shape = f
		c.position = Vector3(s[0], float(s[1]) + f.height * 0.5, s[2])
		corps.add_child(c)
	return racine


## Socle rond et bas : un tronc de cône, qu'on monte sans buter.
func _butte(s: Array) -> CollisionShape3D:
	var f := ConvexPolygonShape3D.new()
	var points := PackedVector3Array()
	for k in 12:
		var d := Vector3.RIGHT.rotated(Vector3.UP, TAU * k / 12.0)
		points.append(d * float(s[3]) + Vector3.UP * float(s[4]))
		points.append(d * (float(s[3]) + float(s[4]) * 1.75))
	f.points = points
	var c := CollisionShape3D.new()
	c.shape = f
	c.position = Vector3(s[0], s[1], s[2])
	return c
