extends "res://essais/poids.gd"
## Contrôle sans fenêtre dans le vrai jeu, depuis l'épaule du héros.
const CAS := [
	["place", Vector3(24, 12, -6), -PI / 2, 10.0, Vector3(55, 14, -9)],
	["souk", Vector3(30, 12, 60), 0.0, 11.0, Vector3(34, 13, 54)],
	["ruelle", Vector3(120, 12, 0), -PI / 2, 9.0 + 1.0 / 3.0, Vector3(121, 14, -1)],
	["soir", Vector3(24, 12, -6), -PI / 2, 17.0, Vector3(55, 14, -9)],
	["parasol", Vector3(28, 12, 3), -PI / 2, 10.0, Vector3(38, 13, 6)],
	["sud", Vector3(30, 12, 60), PI, 11.0, Vector3(34, 13, 66)]
]


func jouer() -> void:
	var h := Monde.heros as Heros
	var l := get_tree().root.find_child("Lumiere", true, false) as Lumiere
	var ville := get_tree().root.find_child("Ville", true, false)
	print("Niveau chargé ", Reglages.niveau())
	Reglages.qualite = 2
	Reglages.appliquer(false)
	Heure.duree_jour = 1e10
	get_tree().paused = false
	for cas: Array in CAS:
		Heure.regler(cas[3])
		h.placer(cas[1], cas[2])
		await secondes(3.5)
		var debut := Time.get_ticks_usec()
		var images := Engine.get_process_frames()
		await secondes(2.0)
		var ms := (Time.get_ticks_usec() - debut) / 1000.0 / (Engine.get_process_frames() - images)
		var c := h.camera
		print(cas[0], " héros ", h.global_position, " œil ", c.global_position, " vers ", -c.global_basis.z, " ms ", ms)
		print("Lumière ", l._clarte.en(cas[4]), " exposition ", l.pose, " visée ", l._visee, " densité ", l._densite, " volume ", l._air.volumetric_fog_enabled)
		var budget := _compter(c)
		print("Budget ", budget)
		_repartir(c, ville, budget)
		print("Sol ", rayon(cas[1] + Vector3.UP, cas[1] - Vector3.UP).get("position"))
		voir("sens du regard", (-c.global_basis.z).dot(Vector3.FORWARD.rotated(Vector3.UP, cas[2])) > 0.99, cas[0])
		if cas[0] == "place":
			_olivier()
		if "--champ" in OS.get_cmdline_user_args():
			_relever(cas, c, ville, l, budget, ms)
			# Deuxième projection de contrôle, immobile, aux valeurs de coeur/camera.js.
			# champ.mjs vérifie l'œil obtenu contre le code Three.js avec ses collisions.
			var ancien := c.global_transform
			var angle := c.fov
			var proche := c.near
			var axes := Basis(Vector3.UP, cas[2]) * Basis(Vector3.RIGHT, -0.16)
			c.fov = 59.01
			c.near = 0.1
			# Dans la ruelle, le rayon d'épaule de Three bute contre le mur.
			var epaule := clampf(-0.02341 - h.global_position.z, 0.0, 0.42) if cas[0] == "ruelle" else 0.42
			c.global_transform = Transform3D(axes, h.global_position + Vector3.UP * 1.52 + axes.x * epaule + axes.z * 3.9)
			_relever(cas, c, ville, l, budget, ms, true)
			c.global_transform = ancien
			c.fov = angle
			c.near = proche
	var octets := 0
	for nom in ["matieres_couleurs", "matieres_reliefs", "scans_couleurs", "scans_reliefs", "mosquee_couleurs", "mosquee_reliefs", "mosquee_sculpture", "mosquee_suie", "mosquee_nuage", "clarte", "feux", "rues", "bruit", "tables"]:
		for image in Ambiance.planches(nom).images:
			octets += image.get_data_size()
	for nom in ["pierres", "reliefs"]:
		for image in (load("res://ville/" + nom + ".res") as Planches).images:
			octets += image.get_data_size()
	print("Planches ville et lumière ", octets, " octets")


## poids.gd emploie la grille avant déplacement par le nuanceur et compte
## les doublures d'ombre. Corriger ces deux cas pour la passe couleur.
func _repartir(c: Camera3D, ville: Node, budget: Dictionary) -> void:
	var postes := {}
	var total := Vector2i(budget.total[0], budget.total[1])
	var plans := c.get_frustum()
	var oeil := c.global_position
	var pixel := 2.0 * tan(deg_to_rad(c.fov * 0.5)) / (1080.0 * float(Reglages.niveau().echelle))
	for g: GeometryInstance3D in ville.find_children("*", "GeometryInstance3D", true, false):
		var m: Mesh
		var nombre := 1
		var boite := g.global_transform * g.get_aabb()
		if g is MultiMeshInstance3D:
			boite = _boite(g)
			m = g.multimesh.mesh
			nombre = g.multimesh.visible_instance_count if g.multimesh.visible_instance_count >= 0 else g.multimesh.instance_count
		elif g is MeshInstance3D:
			m = g.mesh
		if not m or not g.is_visible_in_tree():
			continue
		var d := oeil.distance_to(boite.get_center())
		var dans := _dans(plans, boite) and (d <= 15.0 or not _cachee(oeil, boite))
		if (g.visibility_range_end > 0.0 and d > g.visibility_range_end + g.visibility_range_end_margin) or d < g.visibility_range_begin - g.visibility_range_begin_margin:
			continue
		var rue := g.name.begins_with("Rues")
		if not dans and not rue:
			continue
		var pres := maxf(oeil.distance_to(oeil.clamp(boite.position, boite.end)), 0.1)
		var cout := Vector2i(0, m.get_surface_count())
		for s: Array in _maille(m):
			var triangles: int = s[0]
			for l: Array in s[1]:
				if l[0] * g.global_basis.get_scale().x < pres * pixel / g.lod_bias:
					triangles = mini(triangles, l[1])
			cout.x += nombre * triangles
		if rue and not dans:
			total += cout
		var poste := String(g.get_parent().name)
		if poste.begins_with("Comptoir"):
			poste = "Marché"
		if poste == "Quartiers":
			poste = g.name.get_slice("_", 0)
		if g.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			total -= cout
		postes[poste] = postes.get(poste, Vector2i.ZERO) + cout
	print("Couleur ", total, " détail ville ", postes)


func _xyz(p: Vector3) -> Array:
	return [p.x, p.y, p.z]


func _olivier() -> void:
	var present := false
	for i: MultiMeshInstance3D in tous(get_tree().root, &"MultiMeshInstance3D"):
		if module(i) != "terre" or not i.is_visible_in_tree() or i.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			continue
		for p in origines(i):
			if p.distance_to(Vector3(44, 12.4, -13)) < 0.02:
				present = true
				break
		if present:
			break
	voir("olivier de la place dans le tampon actif", present, present)
	voir("sol extérieur sous les dalles", Monde.hauteur(24, -6) < 11.5, Monde.hauteur(24, -6))


## Comparaison à matériaux et masques de soleil identiques : Three.js recalcule
## ses propres rebonds sur les 192 points de mesure du cadre.
func _rayons(c: Camera3D, l: Lumiere) -> Array:
	var liste := []
	var haut := tan(deg_to_rad(c.fov) * 0.5)
	var format := get_viewport().get_visible_rect().size.aspect()
	var ici := c.global_position
	for r in l._regards:
		var vers := (c.global_basis * Vector3(r.x * haut * format, r.y * haut, -1.0)).normalized()
		var p := ici + vers * 60.0
		var n := Vector3.UP
		if l._touche(ici, vers * 90.0):
			p = l._rayon.get_collision_point()
			n = l._rayon.get_collision_normal()
		elif vers.y >= -0.02:
			liste.append([vers.y])
			continue
		var soleil := n.dot(l.direction) > 0.0 and not l._touche(p + n * 0.1, l.direction * 60.0 - n * 0.1)
		liste.append([_xyz(p + n), _xyz(n), soleil])
	return liste


func _dans_champ(c: Camera3D, b: AABB) -> bool:
	var p := c.global_position
	return p.distance_to(p.clamp(b.position, b.end)) < 25.0 and _dans(c.get_frustum(), b)


## Les portées portent sur le centre du lot, le cadre sur chaque pièce.
## Le serveur sans fenêtre ne connaît pas la boîte des MultiMesh.
func _relever(cas: Array, c: Camera3D, ville: Node, l: Lumiere, budget: Dictionary, ms: float, reference := false) -> void:
	var prises := []
	for branche in ["Decors", "Series", "Etals", "Quartiers"]:
		var groupe := ville.get_node_or_null(NodePath(branche))
		if not groupe:
			continue
		for enfant in groupe.get_children():
			var i := enfant as GeometryInstance3D
			if not i or not i.is_visible_in_tree() or not (i.layers & c.cull_mask):
				continue
			if branche == "Quartiers" and not (i.name.begins_with("pres_") or i.name.begins_with("toile_") or i.name.begins_with("moyen_")):
				continue
			var boite := AABB()
			var places: Array[Transform3D] = []
			var forme: Mesh
			if i is MultiMeshInstance3D:
				var m := (i as MultiMeshInstance3D).multimesh
				forme = m.mesh
				if forme.surface_get_name(0) == "menu":
					continue
				var a := m.buffer
				@warning_ignore("integer_division")
				var pas_lot := a.size() / m.instance_count
				for j in m.instance_count if m.visible_instance_count < 0 else m.visible_instance_count:
					var k := j * pas_lot
					var axes := Basis(Vector3(a[k], a[k+4], a[k+8]), Vector3(a[k+1], a[k+5], a[k+9]), Vector3(a[k+2], a[k+6], a[k+10]))
					var t := i.global_transform * Transform3D(axes, Vector3(a[k+3], a[k+7], a[k+11]))
					var b := t * forme.get_aabb()
					boite = b if j == 0 else boite.merge(b)
					if _dans_champ(c, b):
						places.append(t)
				if m.custom_aabb.has_volume():
					boite = i.global_transform * m.custom_aabb
			else:
				forme = (i as MeshInstance3D).mesh
				boite = i.global_transform * forme.get_aabb()
				if forme.surface_get_name(0) != "trace" and _dans_champ(c, boite):
					places.append(i.global_transform)
			if places.is_empty():
				continue
			var distance := c.global_position.distance_to(boite.get_center())
			var actif := distance >= i.visibility_range_begin and (i.visibility_range_end == 0 or distance < i.visibility_range_end)
			for t in places:
				if branche == "Series":
					var d: float = c.global_position.distance_to(t.origin) / Ambiance.matiere(&"serie").get_shader_parameter(&"distance_serie")
					var loin := i.material_override != null
					if (loin and (d < 20 or d >= 44)) or (not loin and d >= 20):
						continue
				var sommets := ""
				if actif and i is MeshInstance3D:
					var points: PackedVector3Array = forme.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
					if branche == "Quartiers" and forme.get_surface_count() > 1:
						points.append_array(forme.surface_get_arrays(1)[Mesh.ARRAY_VERTEX])
					sommets = Marshalls.raw_to_base64((t * points).to_byte_array())
				prises.append([i.name, _xyz(t.origin), _xyz(t.basis.x), _xyz(t.basis.z), actif, sommets])
	var vue := {"nom": cas[0], "heure": cas[3], "oeil": _xyz(c.global_position), "avant": _xyz(-c.global_basis.z),
		"angle": c.fov, "format": c.get_viewport().get_visible_rect().size.aspect(), "prises": prises,
		"sonde": _xyz(cas[4]), "carte": _xyz(l._clarte.en(cas[4])), "visee": l._visee, "pose": l._exposer(l._visee),
		"reference": reference, "rayons": [] if reference else _rayons(c, l),
		"heros": _xyz(Monde.heros.global_position), "budget": budget, "ms": ms}
	print("CHAMP ", JSON.stringify(vue))
