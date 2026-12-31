extends SceneTree
## Change les fichiers de `corps/outils/sortie/` en ressources Godot : gestes, arbre, maillages, squelette et héros.
## node outils/godot.mjs script res://corps/outils/fabriquer_ressources.gd

const SORTIE := "res://corps/outils/sortie/"
const DONNEES := "res://corps/donnees/"
const ALLURES: Array[Array] = [["marche_lente", 0.8], ["marche", 1.4], ["marche_vive", 1.9], ["trot", 3.4], ["course", 5.4]]
const ETATS: Array[String] = ["assis", "assis_siege", "priere", "marteler", "petrir", "balayer", "parler", "ecouter", "attendre", "vendre"]

var _tete: Dictionary
var _d: PackedByteArray
var _debut := 0


func _initialize() -> void:
	# Refaire les animations sans toucher aux scènes ni aux corps.
	if "--gestes" in OS.get_cmdline_user_args():
		for suffixe: String in ["", "_voute", "_ventre", "_large", "_frele"]:
			_ouvrir("gestes" + suffixe)
			_ranger(_gestes(), "gestes" + suffixe + ".res")
		quit()
		return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DONNEES))
	_ouvrir("gestes")
	_ranger(_gestes(), "gestes.res")
	_ranger(_arbre(), "arbre.res")
	var os: Array = _tete["os"]
	_ranger(_peau(os), "peau_os.res")
	_ouvrir("chair")
	var yeux: Array = _tete["gens"]["heros"]["yeux"]
	_ranger(_maillage("heros_chair", _matiere("peau", &"peau")), "heros_chair.res")
	_ouvrir("habit")
	_ranger(_maillage("heros_habit", _matiere("etoffe", &"laine")), "heros_habit.res")
	_corps("CorpsHeros", os, yeux, "heros_")
	quit()


func _ouvrir(nom: String) -> void:
	_d = FileAccess.get_file_as_bytes(ProjectSettings.globalize_path(SORTIE + nom + ".bin"))
	var l := _d.decode_u32(0)
	_tete = JSON.parse_string(_d.slice(4, 4 + l).get_string_from_utf8())
	_debut = 4 + l


func _octets(r: Array) -> PackedByteArray:
	return _d.slice(_debut + int(r[1]), _debut + int(r[1]) + int(r[2]))


func _ranger(r: Resource, nom: String) -> void:
	var e := ResourceSaver.save(r, DONNEES + nom, ResourceSaver.FLAG_COMPRESS)
	if e != OK:
		printerr("ERREUR : ", nom, " ", error_string(e))
	r.take_over_path(DONNEES + nom)
	print("rangé ", nom, " ", FileAccess.get_file_as_bytes(DONNEES + nom).size() / 1024, " Ko")


static func _v(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])


func _gestes() -> AnimationLibrary:
	var bib := AnimationLibrary.new()
	var os: Array = _tete["os"]
	for nom: String in _tete["clips"]:
		var c: Dictionary = _tete["clips"][nom]
		var a := Animation.new()
		var n := int(c["n"])
		a.length = c["duree"]
		if c.has("appui"):
			a.add_marker(&"talon_G",0.0)
			a.add_marker(&"talon_D",0.5)
			a.add_marker(&"lever_G",float(c["appui"]))
			a.add_marker(&"lever_D",fposmod(0.5+float(c["appui"]),1.0))
		a.loop_mode = Animation.LOOP_LINEAR if c["boucle"] else Animation.LOOP_NONE
		var pas := a.length / (n - 1)
		for voie: Array in c["voies"]:
			var q := _octets(voie[1]).to_float32_array()
			var v := a.add_track(Animation.TYPE_ROTATION_3D)
			a.track_set_path(v, NodePath("Squelette:" + String(os[int(voie[0])][0])))
			for k in q.size() / 4:
				a.rotation_track_insert_key(v, k * pas, Quaternion(q[4 * k], q[4 * k + 1], q[4 * k + 2], q[4 * k + 3]).normalized())
		var p := _octets(c["bassin"]).to_float32_array()
		var b := a.add_track(Animation.TYPE_POSITION_3D)
		a.track_set_path(b, ^"Squelette:bassin")
		for k in n:
			a.position_track_insert_key(b, k * pas, Vector3(p[3 * k], p[3 * k + 1], p[3 * k + 2]))
		bib.add_animation(nom, a)
	return bib


static func _clip(nom: String) -> AnimationNodeAnimation:
	var a := AnimationNodeAnimation.new()
	a.animation = "corps/" + nom
	return a


## allures (selon la vitesse) -> cadence -> mêlées au repos ; puis un aiguillage entre les états.
func _arbre() -> AnimationNodeBlendTree:
	var t := AnimationNodeBlendTree.new()
	var allures := AnimationNodeBlendSpace1D.new()
	allures.min_space = 0.0
	allures.max_space = 6.0
	allures.sync = true
	for a in ALLURES:
		allures.add_blend_point(_clip(a[0]), a[1], -1, a[0])
	t.add_node(&"allures", allures)
	t.add_node(&"cadence", AnimationNodeTimeScale.new())
	t.connect_node(&"cadence", 0, &"allures")
	t.add_node(&"repos", _clip("repos"))
	t.add_node(&"bouge", AnimationNodeBlend2.new())
	t.connect_node(&"bouge", 0, &"repos")
	t.connect_node(&"bouge", 1, &"cadence")
	for d: Array in [["air", "monter", "tomber"], ["selle", "en_selle", "en_selle_galop"]]:
		t.add_node(d[0], AnimationNodeBlend2.new())
		for k in 2:
			t.add_node(d[1 + k], _clip(d[1 + k]))
			t.connect_node(d[0], k, d[1 + k])
	t.add_node(&"cheval", AnimationNodeTimeScale.new())
	t.connect_node(&"cheval", 0, &"selle")
	var etats: Array[String] = ["sol", "air", "en_selle"]
	var noeuds: Array[String] = ["bouge", "air", "cheval"]
	for e in ETATS:
		t.add_node("clip_" + e, _clip(e))
		etats.append(e)
		noeuds.append("clip_" + e)
	var x := AnimationNodeTransition.new()
	x.input_count = etats.size()
	x.xfade_time = 0.28
	for i in etats.size():
		x.set_input_name(i, etats[i])
		x.set_input_reset(i, etats[i] != "sol")
	t.add_node(&"etat", x)
	for i in etats.size():
		t.connect_node(&"etat", i, noeuds[i])
	t.connect_node(&"output", 0, &"etat")
	return t


## Le lien entre la maille et les os : au repos, aucun os n'est tourné.
func _peau(os: Array) -> Skin:
	var s := Skin.new()
	for i in os.size():
		s.add_bind(i, Transform3D(Basis.IDENTITY, -_v(os[i][2])))
	return s


func _matiere(nuanceur: String, grain: StringName) -> ShaderMaterial:
	var chemin := DONNEES + nuanceur + ".res"
	var m := ShaderMaterial.new()
	m.shader = load("res://corps/" + nuanceur + ".gdshader")
	m.set_shader_parameter(&"grain", load("res://matieres/" + grain + "_couleur.webp"))
	ResourceSaver.save(m, chemin)
	m.take_over_path(chemin)
	return m


func _maillage(nom: String, matiere: Material) -> ArrayMesh:
	var s: Dictionary = _tete["maillages"][nom]
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = _vecteurs(_octets(s["p"]).to_float32_array())
	t[Mesh.ARRAY_NORMAL] = _vecteurs(_octets(s["n"]).to_float32_array())
	t[Mesh.ARRAY_TANGENT] = _octets(s["tan"]).to_float32_array()
	var c := _octets(s["c"])
	var couleurs := PackedColorArray()
	couleurs.resize(c.size() / 4)
	for i in couleurs.size():
		couleurs[i] = Color8(c[4 * i], c[4 * i + 1], c[4 * i + 2], c[4 * i + 3])
	t[Mesh.ARRAY_COLOR] = couleurs
	if nom == "heros_habit":
		# Le burnous de référence tombe plus bas. On conserve les poids des os et les LOD existants.
		var sommets := t[Mesh.ARRAY_VERTEX] as PackedVector3Array
		for i in sommets.size():
			if c[4 * i + 1] != 2 * 32:
				continue
			var p := sommets[i]
			if p.y < 1.32:
				p.y = 0.22 + (p.y - 0.42) * (1.32 - 0.22) / (1.32 - 0.42)
			sommets[i] = p
		t[Mesh.ARRAY_VERTEX] = sommets
	t[Mesh.ARRAY_TEX_UV] = _plans(_octets(s["uv"]).to_float32_array())
	t[Mesh.ARRAY_TEX_UV2] = _plans(_octets(s["uv2"]).to_float32_array())
	t[Mesh.ARRAY_BONES] = _octets(s["os"]).to_int32_array()
	t[Mesh.ARRAY_WEIGHTS] = _octets(s["w"]).to_float32_array()
	t[Mesh.ARRAY_INDEX] = _octets(s["index"]).to_int32_array()
	var format := 0
	for k in (s["x"] as Array).size():
		t[Mesh.ARRAY_CUSTOM0 + k] = _octets(s["x"][k])
		format |= Mesh.ARRAY_CUSTOM_RGBA_HALF << (Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT + k * Mesh.ARRAY_FORMAT_CUSTOM_BITS)
	var lods := {}
	for l: Array in s["lods"]:
		lods[float(l[0])] = _octets(l[1]).to_int32_array()
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t, [], lods, format)
	m.surface_set_material(0, matiere)
	# Les gestes sortent de la boîte du repos : bras levé, corps étendu
	m.custom_aabb = AABB(Vector3(-1.1, -1.0, -1.1), Vector3(2.2, 3.1, 2.2))
	return m


static func _vecteurs(f: PackedFloat32Array) -> PackedVector3Array:
	var v := PackedVector3Array()
	v.resize(f.size() / 3)
	for i in v.size():
		v[i] = Vector3(f[3 * i], f[3 * i + 1], f[3 * i + 2])
	return v


static func _plans(f: PackedFloat32Array) -> PackedVector2Array:
	var v := PackedVector2Array()
	v.resize(f.size() / 2)
	for i in v.size():
		v[i] = Vector2(f[2 * i], f[2 * i + 1])
	return v


# ——— La scène du héros ———

## maille : début du nom des maillages ; vide pour la scène commune des passants, que `Corps.passant` habille.
func _corps(nom_scene: String, os: Array, yeux: Array, maille: String) -> void:
	var r := Node3D.new()
	r.name = nom_scene
	r.set_script(load("res://corps/corps_anime.gd"))
	var s := Skeleton3D.new()
	s.name = "Squelette"
	s.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_PHYSICS
	r.add_child(s)
	for i in os.size():
		s.add_bone(os[i][0])
		var parent := int(os[i][1])
		var p := _v(os[i][2])
		if String(os[i][0]).begins_with("oeil"):
			p = _v(yeux[0 if String(os[i][0]).ends_with("G") else 1])
		if parent >= 0:
			s.set_bone_parent(i, parent)
			p -= _v(os[parent][2])
		s.set_bone_rest(i, Transform3D(Basis.IDENTITY, p))
	s.reset_bone_poses()
	var peau := (load(DONNEES + "peau_os.res") as Skin).duplicate() as Skin
	for k in 2:
		peau.set_bind_pose(s.find_bone("oeil" + ("G" if k == 0 else "D")), Transform3D(Basis.IDENTITY, -_v(yeux[k])))
	for nom: String in ["Chair", "Habit"]:
		var m := MeshInstance3D.new()
		m.name = nom
		if maille != "":
			m.mesh = load(DONNEES + maille + nom.to_lower() + ".res")
			m.skin = peau
		m.skeleton = ^".."
		s.add_child(m)
	if maille != "":
		(s.get_node(^"Chair") as MeshInstance3D).set_instance_shader_parameter(&"signes", Vector4(0.02, 0.22, 0.37, 1.0))
	_modificateurs(r, s)
	var j := AnimationPlayer.new()
	j.name = "Gestes"
	r.add_child(j)
	j.add_animation_library(&"corps", load(DONNEES + "gestes.res"))
	var a := AnimationTree.new()
	a.name = "Arbre"
	a.tree_root = load(DONNEES + "arbre.res")
	r.add_child(a)
	a.anim_player = ^"../Gestes"
	a.root_node = ^".."
	a.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	a.deterministic = true
	_posseder(r, r)
	var scene := PackedScene.new()
	scene.pack(r)
	var fichier := "corps_heros" if maille != "" else "corps_passant"
	print(fichier, " : ", error_string(ResourceSaver.save(scene, "res://corps/" + fichier + ".tscn")), ", ", s.get_bone_count(), " os")
	r.free()


func _modificateurs(r: Node3D, s: Skeleton3D) -> void:
	var regard := Node3D.new()
	regard.name = "Regard"
	regard.position = Vector3(0.0, 1.5, -5.0)
	r.add_child(regard)
	for nom: String in ["CibleG", "CibleD", "PoleG", "PoleD"]:
		var c := Node3D.new()
		c.name = nom
		s.add_child(c)
	var viser := PiedsAuSol.new()
	viser.name = "Viser"
	viser.cibles = [^"../CibleG", ^"../CibleD"]
	viser.poles = [^"../PoleG", ^"../PoleD"]
	s.add_child(viser)
	var ik := TwoBoneIK3D.new()
	ik.name = "Jambes"
	s.add_child(ik)
	ik.setting_count = 2
	for i in 2:
		var c: String = ["G", "D"][i]
		ik.set_root_bone_name(i, "cuisse" + c)
		ik.set_middle_bone_name(i, "tibia" + c)
		ik.set_end_bone_name(i, "pied" + c)
		ik.set_target_node(i, NodePath("../Cible" + c))
		ik.set_pole_node(i, NodePath("../Pole" + c))
		ik.set_pole_direction(i, SkeletonModifier3D.SECONDARY_DIRECTION_MINUS_Z)
	var redresser := PiedsAuSol.new()
	redresser.name = "Redresser"
	redresser.role = PiedsAuSol.Role.REDRESSER
	redresser.autre = ^"../Viser"
	s.add_child(redresser)
	_regard(s, "Tete", "tete", 1.05, 0.55)
	_regard(s, "OeilG", "oeilG", 0.42, 0.28)
	_regard(s, "OeilD", "oeilD", 0.42, 0.28)
	# Le burnous : trois brins qui traînent, dépassent et se calment
	var ressort := SpringBoneSimulator3D.new()
	ressort.name = "Etoffe"
	s.add_child(ressort)
	ressort.setting_count = 3
	for k in 3:
		ressort.set_root_bone_name(k, "cape%d0" % k)
		ressort.set_end_bone_name(k, "cape%d2" % k)
		ressort.set_extend_end_bone(k, true)
		ressort.set_end_bone_direction(k, SkeletonModifier3D.BONE_DIRECTION_MINUS_Y)
		ressort.set_end_bone_length(k, 0.3)
		ressort.set_stiffness(k, 1.6)
		ressort.set_drag(k, 0.55)
		ressort.set_gravity(k, 0.9)
		ressort.set_radius(k, 0.03)
		ressort.set_enable_all_child_collisions(k, true)
	for f: Array in [["bassin", Vector3(0.0, 0.0, 0.0), 0.15, 0.34], ["cuisseG", Vector3(0.0, -0.22, 0.0), 0.1, 0.5], ["cuisseD", Vector3(0.0, -0.22, 0.0), 0.1, 0.5], ["torse", Vector3(0.0, 0.05, 0.02), 0.13, 0.36]]:
		var o := SpringBoneCollisionCapsule3D.new()
		o.name = "Garde_" + String(f[0])
		ressort.add_child(o)
		o.bone_name = f[0]
		o.position_offset = f[1]
		o.radius = f[2]
		o.height = f[3]


func _regard(s: Skeleton3D, nom: String, os: String, cote: float, haut: float) -> void:
	var l := LookAtModifier3D.new()
	l.name = nom
	s.add_child(l)
	l.bone_name = os
	l.target_node = ^"../../Regard"
	l.forward_axis = SkeletonModifier3D.BONE_AXIS_MINUS_Z
	l.primary_rotation_axis = Vector3.AXIS_Y
	l.use_secondary_rotation = true
	l.use_angle_limitation = true
	l.symmetry_limitation = true
	l.primary_limit_angle = cote * 2.0
	l.secondary_limit_angle = haut * 2.0
	l.primary_damp_threshold = 0.6
	l.secondary_damp_threshold = 0.6
	l.duration = 0.18 if os.begins_with("oeil") else 0.45


func _posseder(n: Node, maitre: Node) -> void:
	for e in n.get_children():
		e.owner = maitre
		_posseder(e, maitre)
