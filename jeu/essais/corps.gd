extends EssaiBase
## Membres détachés et voisins jumeaux, sur le héros et sur chaque passant, pendant qu'ils bougent.
## Le raccord des mailles au poignet et au cou, et l'habit traversé, attendent de voir comment `corps` les fabrique.

## Un os ne s'éloigne pas de son parent : écart toléré avec le repos, en mètres.
const JEU_DES_OS := 0.01
const VOISINS := 9.0
const TAILLE_PROCHE := 0.02

var _pires: Dictionary[String, float] = {}
var _suivis: Array[Skeleton3D] = []


func jouer() -> void:
	_temoin()
	var h := Monde.heros as Heros
	for s in tous(h, &"Skeleton3D"):
		_suivis.append(s as Skeleton3D)
	if _suivis.is_empty():
		absent("corps du héros (aucun squelette)")
	# En ville, là où l'on croise du monde : devant la porte il n'y a presque personne.
	var etals := get_tree().get_nodes_in_group(&"etal")
	if etals.size():
		h.placer((etals[hasard.randi() % etals.size()] as Node3D).global_position)
		await secondes(4.0)
	var passants := get_tree().get_nodes_in_group(&"passant")
	for p in passants:
		for s in tous(p, &"Skeleton3D"):
			_suivis.append(s as Skeleton3D)
	for s in _suivis:
		s.skeleton_updated.connect(_relever.bind(s))
	Input.action_press(&"avancer")
	await secondes(2.0)
	Input.action_press(&"courir")
	await secondes(2.0)
	lacher()
	await appuyer(&"asseoir")
	await secondes(1.5)
	if _suivis.size():
		voir("aucun membre détaché (%d corps)" % _suivis.size(), _pires.is_empty(), _resume())
	if passants.is_empty():
		absent("voisins semblables (aucun passant)")
	else:
		await _jumeaux(passants)


func _resume() -> String:
	var t: Array[String] = []
	for k in _pires:
		t.append("%s %.1f cm" % [k, _pires[k] * 100.0])
	return "%d os %s" % [t.size(), t.slice(0, 5)]


## Le bassin et la racine ont le droit de bouger ; tous les autres os gardent leur longueur.
func _relever(s: Skeleton3D) -> void:
	for i in s.get_bone_count():
		var parent := s.get_bone_parent(i)
		if parent < 0 or s.get_bone_parent(parent) < 0:
			continue
		var repos := s.get_bone_rest(i).origin
		var e := absf(s.get_bone_pose_position(i).length() - repos.length())
		if e > JEU_DES_OS:
			var nom := s.get_bone_name(i)
			_pires[nom] = maxf(_pires.get(nom, 0.0), e)


func _temoin() -> void:
	var s := Skeleton3D.new()
	for nom: String in ["racine", "bassin", "bras", "main"]:
		s.add_bone(nom)
	for i in range(1, 4):
		s.set_bone_parent(i, i - 1)
		s.set_bone_rest(i, Transform3D(Basis.IDENTITY, Vector3(0, 0.25, 0)))
	s.reset_bone_poses()
	add_child(s)
	_relever(s)
	var sain := _pires.is_empty()
	s.set_bone_pose_position(3, Vector3(0, 0.25 if sabote else 0.29, 0))
	_relever(s)
	voir("témoin : une main écartée de 4 cm est vue", sain and _pires.has("main"), _resume())
	_pires.clear()
	s.queue_free()


## Ce que l'oeil retient d'un passant : maille, couleurs, taille, pose.
func _signature(p: Node) -> Dictionary:
	var mailles: Array[String] = []
	var couleurs: Array[String] = []
	var robe := Color.BLACK
	var teint := Color.BLACK
	var hauteur := 0.0
	for n in tous(p, &"MeshInstance3D"):
		var g := n as MeshInstance3D
		if g.mesh == null or not g.is_visible_in_tree():
			continue
		var c: Variant = g.get_instance_shader_parameter(&"robe")
		if c is Color:
			robe = c
		c = g.get_instance_shader_parameter(&"teint")
		if c is Color:
			teint = c
		var formes := ""
		for b in g.get_blend_shape_count():
			formes += "%.1f," % g.get_blend_shape_value(b)
		mailles.append("%s%s" % [g.mesh.get_rid().get_id(), formes])
		hauteur = maxf(hauteur, (g.global_transform * g.get_aabb()).size.y)
		for s in g.mesh.get_surface_count():
			var m := g.get_active_material(s)
			if m is BaseMaterial3D:
				couleurs.append((m as BaseMaterial3D).albedo_color.to_html())
			elif m:
				couleurs.append(str(m.get_rid().get_id()))
	mailles.sort()
	couleurs.sort()
	var pose := PackedFloat32Array()
	for n in tous(p, &"Skeleton3D"):
		var s := n as Skeleton3D
		for i in mini(s.get_bone_count(), 40):
			pose.append(s.get_bone_pose_rotation(i).get_angle())
	return {"mailles": mailles, "couleurs": couleurs, "hauteur": hauteur, "pose": pose, "robe": robe, "teint": teint, "ou": (p as Node3D).global_position, "qui": _qui(p)}


## Bouger ensemble, c'est être dans la même pose à deux instants : une seule fois, c'est un hasard.
func _jumeaux(passants: Array[Node]) -> void:
	var avant: Dictionary[Node, PackedFloat32Array] = {}
	for p in passants:
		if p is Node3D and (p as Node3D).is_visible_in_tree():
			avant[p] = _signature(p)["pose"]
	await secondes(1.3)
	var s: Array[Dictionary] = []
	for p in passants:
		# Une place vide de la réserve n'a pas de corps : elle ne compte pas.
		if p is Node3D and (p as Node3D).is_visible_in_tree() and tous(p, &"MeshInstance3D").size():
			s.append(_signature(p))
			s[-1]["pose_avant"] = avant.get(p, PackedFloat32Array())
	if sabote and s.size():
		s.append(s[0])
	var pareils: Array[String] = []
	var en_phase: Array[String] = []
	var memes := 0
	for i in s.size():
		for j in range(i + 1, s.size()):
			if (s[i]["ou"] as Vector3).distance_to(s[j]["ou"]) > VOISINS:
				continue
			var traits := 0
			traits += 1 if s[i]["mailles"] == s[j]["mailles"] else 0
			traits += 1 if s[i]["couleurs"] == s[j]["couleurs"] and _proche(s[i]["robe"], s[j]["robe"]) and _proche(s[i]["teint"], s[j]["teint"]) else 0
			traits += 1 if absf(float(s[i]["hauteur"]) - float(s[j]["hauteur"])) < TAILLE_PROCHE else 0
			if s[i]["mailles"] == s[j]["mailles"]:
				memes += 1
			# Même robe et même taille sur deux corps différents, ce ne sont pas des jumeaux.
			if traits >= 2 and s[i]["mailles"] == s[j]["mailles"]:
				pareils.append("%s %s et %s %s" % [s[i]["qui"], (s[i]["ou"] as Vector3).round(), s[j]["qui"], (s[j]["ou"] as Vector3).round()])
			if _meme_pose(s[i]["pose"], s[j]["pose"]) and _meme_pose(s[i]["pose_avant"], s[j]["pose_avant"]):
				en_phase.append("%s %s et %s %s" % [s[i]["qui"], (s[i]["ou"] as Vector3).snappedf(0.1), s[j]["qui"], (s[j]["ou"] as Vector3).snappedf(0.1)])
	voir("pas de voisins jumeaux", pareils.is_empty(), "%d paires sur %d passants %s" % [pareils.size(), s.size(), pareils.slice(0, 3)])
	voir("pas de voisins qui bougent ensemble", en_phase.is_empty(), "%d paires %s" % [en_phase.size(), en_phase.slice(0, 3)])
	print("  voisins de même corps et même coupe, couleurs comprises ou non : ", memes)


## Le nom du corps et ce qu'il fait, pour comprendre un raté.
func _qui(p: Node) -> String:
	var c: Variant = p.get("corps")
	return "%s état %s" % [(c as Node).get_meta(&"personne", "?") if c is Node else "?", p.get("etat")]


## Deux teintes que l'oeil confond.
func _proche(a: Color, b: Color) -> bool:
	return absf(a.r - b.r) + absf(a.g - b.g) + absf(a.b - b.b) < 0.08


## Même pose : aucun os ne diffère de plus de deux degrés. Une moyenne confondait deux gestes discrets, où presque rien ne bouge.
func _meme_pose(a: PackedFloat32Array, b: PackedFloat32Array) -> bool:
	if a.is_empty() or a.size() != b.size():
		return false
	var e := 0.0
	for i in a.size():
		e = maxf(e, absf(a[i] - b[i]))
	return e < 0.035
