extends SceneTree
## Après fabrication, comparer les scènes de la place à leurs mailles réelles, sans fenêtre.
## node outils/godot.mjs script res://ville/outils/three/verifier_place.gd

func _initialize() -> void:
	_verifier.call_deferred()


func _verifier() -> void:
	var chemin := ProjectSettings.globalize_path("res://../.moteur/export/tunis.json").simplify_path()
	var inventaire: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(chemin))
	var decors := (load("res://fabrique/decors.scn") as PackedScene).instantiate()
	var noms := {}
	var mailles := 0
	var erreurs := 0
	var k := 0
	for d: Dictionary in inventaire.decors:
		k += 1
		if d.x < 14 or d.x > 56.1 or d.z < -28 or d.z > 24.2:
			continue
		var i := decors.get_node_or_null("d%d" % k) as MeshInstance3D
		if not i or not i.position.is_equal_approx(Vector3(d.x, d.y, d.z)) or i.mesh.surface_get_array_index_len(0) != int(d.f.tri) * 3:
			push_error("Maille manquante ou déplacée : %s" % d.nom)
			erreurs += 1
			continue
		if d.pres and d.genre == "decor":
			noms[d.nom] = true
			if i.visibility_range_begin != 0.0 or i.get_aabb().size.length() < 0.01:
				push_error("Décor invisible de près : %s" % d.nom)
				erreurs += 1
		mailles += 1
	print("Place : ", mailles, " mailles, ", noms.size(), " scènes avec accessoires")
	if not noms.has("le coffre du conteur") or not noms.has("les dinandiers") or noms.size() < 18:
		erreurs += 1
	decors.free()
	erreurs += _marchandises(inventaire)
	var camera := Camera3D.new()
	root.add_child(camera)
	var lumiere := (load("res://lumiere/lumiere.tscn") as PackedScene).instantiate()
	camera.position = Vector3(30, 14, 38)
	root.get_node("Heure").regler(12.0)
	root.add_child(lumiere)
	var air := (lumiere.get_node("Air") as WorldEnvironment).environment
	var qualite: int = root.get_node("Reglages").qualite
	var poussiere := load("res://lumiere/poussiere.gdshader") as Shader
	if poussiere.get_shader_uniform_list().size() < 2:
		erreurs += 1
	erreurs += _air_souk(camera, lumiere, air)
	erreurs += _jours(Jour.direction_soleil(11.0))
	for h: float in [12.0, 17.0, 12.0]:
		lumiere._tout_refaire(h)
		var d: Vector3 = lumiere.direction
		var clarte: Vector3 = lumiere._clarte.en(camera.position)
		print("Heure ", h, ", hauteur ", rad_to_deg(asin(d.y)), ", volume ", air.volumetric_fog_enabled,
			", clarté ", clarte)
		var souk := camera.position.z > 24.0
		if not d.is_equal_approx(Jour.direction_soleil(h)) or air.volumetric_fog_enabled != (qualite >= 1 and (souk or h == 17.0)):
			erreurs += 1
		if souk and (clarte.y <= 0.0 or clarte.z <= 0.0):
			erreurs += 1
		if h == 17.0:
			erreurs += _ombres(d)
		camera.position = Vector3(33, 14, -4)
	print("Place : ", erreurs, " erreurs")
	quit(1 if erreurs else 0)


func _air_souk(camera: Camera3D, lumiere: Node, air: Environment) -> int:
	var reglages := root.get_node("Reglages")
	var depart: int = reglages.qualite
	var erreurs := 0
	camera.position = Vector3(30.32, 14.06, 63.36)
	for niveau in 4:
		reglages.qualite = niveau
		reglages.appliquer(false)
		lumiere._tout_refaire(11.0)
		var mat := Ambiance.matiere(&"bati")
		var densite: float = mat.get_shader_parameter(&"poussiere_souk")
		var simple: bool = mat.get_shader_parameter(&"rais_simples")
		var volume: Vector4 = lumiere._poussiere.get_shader_parameter(&"regard") if niveau else Vector4.ZERO
		print(reglages.niveau().nom, " : voile ", densite, ", grille ", volume.w, ", m ", air.volumetric_fog_length, ", rais simples ", simple)
		if not is_equal_approx(densite, 0.007) or simple != (niveau == 0) or air.volumetric_fog_enabled == simple:
			erreurs += 1
		if niveau and (volume.w < 0.0038 or air.volumetric_fog_length != 55.0):
			erreurs += 1
		if air.ssil_enabled != (niveau >= 2):
			erreurs += 1
	reglages.qualite = depart
	reglages.appliquer(false)
	camera.position = Vector3(24, 14, -6)
	lumiere._tout_refaire(17.0)
	if Ambiance.matiere(&"bati").get_shader_parameter(&"poussiere_souk") != 0.0:
		erreurs += 1
	camera.position = Vector3(30, 14, 38)
	return erreurs


## Les paniers et les jarres entourant les cinq parasols de zitouna.js sont en série.
## On n'inclut ni les copies lointaines ni le contenu des scènes fixes.
func _marchandises(inventaire: Dictionary) -> int:
	var series := (load("res://fabrique/series.scn") as PackedScene).instantiate()
	var k := 0
	var paniers := 0
	var jarres := 0
	var erreurs := 0
	for s: Dictionary in inventaire.series:
		for lot: Dictionary in s.lots:
			k += 1
			var panier: bool = s.nom.begins_with("panier|")
			if s.loin or not (panier or s.nom.begins_with("jarre ")):
				continue
			var i := series.get_node_or_null("s%d" % k) as MultiMeshInstance3D
			if not i or i.multimesh.instance_count != int(lot.n):
				erreurs += 1
				continue
			# Sans carte graphique, get_instance_transform renvoie l'identité.
			# Lire les trois lignes de chaque transformation dans le tampon enregistré.
			var t := i.multimesh.buffer
			if t.size() != i.multimesh.instance_count * 20:
				erreurs += 1
				continue
			for j in i.multimesh.instance_count:
				var p := i.position + Vector3(t[j * 20 + 3], t[j * 20 + 7], t[j * 20 + 11])
				if p.x >= 14 and p.x <= 56.1 and p.z >= -28 and p.z <= 24.2:
					if panier:
						paniers += 1
					else:
						jarres += 1
	series.free()
	print("Place, objets en série : ", paniers, " paniers, ", jarres, " jarres")
	# Cinq parasols, quatre paniers et deux jarres par parasol au minimum.
	return erreurs + int(paniers < 20 or jarres < 10)


## Vérifier aussi les trous dans les mailles d’ombre, toiles comprises.
func _jours(direction: Vector3) -> int:
	var toit := _obstacles(AABB(Vector3(21, 12, 31), Vector3(18, 14, 58)), true)
	if not toit:
		return 1
	for sens: int in [-1, 1]:
		var libres := 0
		for i in 80:
			for j in 17:
				var p := Vector3(28.0 + j * 0.25, 14.0, 60.0 + sens * (i + 1) * 0.25)
				if toit.intersect_segment(p, p + 18.0 * direction).is_empty():
					libres += 1
		print("Souk à 11 h vers le ", "nord" if sens < 0 else "sud", ", points dans un rai à hauteur d’œil ", libres, " sur 1360")
		if libres == 0 or libres == 1360:
			return 1
	return 0


func _obstacles(traverse: AABB, toiles: bool) -> TriangleMesh:
	var quartiers := (load("res://fabrique/quartiers.scn") as PackedScene).instantiate()
	var faces := PackedVector3Array()
	for i: MeshInstance3D in quartiers.get_children():
		var masque := i.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		if (masque or (toiles and i.name.begins_with("toile_"))) and traverse.intersects(i.transform * i.get_aabb()):
			faces.append_array(i.transform * i.mesh.get_faces())
	quartiers.free()
	var murs := TriangleMesh.new()
	return murs if murs.create_from_faces(faces) else null


## Traversée de la place d'ouest en est, sur les triangles qui portent réellement l'ombre.
func _ombres(direction: Vector3) -> int:
	var murs := _obstacles(AABB(Vector3(-42, 12, -5), Vector3(99, 14, 10)), false)
	if not murs:
		return 1
	var ombre := 0
	for x in range(14, 57):
		var p := Vector3(x, 12.05, -4.0)
		if not murs.intersect_segment(p, p + 55.0 * direction).is_empty():
			ombre += 1
	print("À 17 h, points à l'ombre sur la place : ", ombre, " sur 43")
	return 0 if ombre >= 30 and ombre < 43 else 1
