extends SceneTree
## Relit Barq tel qu'il est rangé et cherche ce qu'un œil verrait : `node outils/godot.mjs script res://cheval/outils/controler_barq.gd`.

const Chair := preload("res://cheval/outils/chair.gd")
const MATIERES: Array[String] = ["poil", "cuir", "laine", "metal", "oeil"]


func _initialize() -> void:
	_mailles()
	_mouvements()
	quit()


func _mailles() -> void:
	var chair := Chair.new()
	for nom: String in ["corps", "crins", "ombre"]:
		var m: ArrayMesh = load("res://cheval/barq/%s.res" % nom)
		var t := m.surface_get_arrays(0)
		var p: PackedVector3Array = t[Mesh.ARRAY_VERTEX]
		var n: PackedVector3Array = t[Mesh.ARRAY_NORMAL]
		var tri: PackedInt32Array = t[Mesh.ARRAY_INDEX]
		var w: PackedFloat32Array = t[Mesh.ARRAY_WEIGHTS]
		var envers := 0
		for i in range(0, tri.size(), 3):
			var g := (p[tri[i + 1]] - p[tri[i]]).cross(p[tri[i + 2]] - p[tri[i]])
			if g.dot(n[tri[i]] + n[tri[i + 1]] + n[tri[i + 2]]) > 0.0:
				envers += 1
		var pire := 0.0
		@warning_ignore("integer_division")
		for i in p.size():
			pire = maxf(pire, absf(w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3] - 1.0))
		@warning_ignore("integer_division")
		print("%s : %d triangles, %d faces à l'envers, boîte %s, poids faux de %.4f au pire" % [nom, tri.size() / 3, envers, m.get_aabb(), pire])
		if nom == "corps":
			_enfoncement(chair, p, t[Mesh.ARRAY_TEX_UV2])


## Le harnais doit être posé sur la peau : combien de points sont dessous, par matière, et de combien.
func _enfoncement(chair: Chair, p: PackedVector3Array, uv2: PackedVector2Array) -> void:
	for matiere in range(1, 5):
		var total := 0
		var dessous := 0
		var pire := 0.0
		var ou := Vector3.ZERO
		for i in p.size():
			if int(uv2[i].x + 0.5) != matiere:
				continue
			total += 1
			var d := chair.champ(Vector3(-p[i].x, p[i].y, -p[i].z))
			if d < -0.002:
				dessous += 1
				if d < pire:
					pire = d
					ou = p[i]
		print("  %s : %d points, %d sous la peau, au pire %.1f mm en %s" % [MATIERES[matiere], total, dessous, -pire * 1000.0, ou])


## Joue les mouvements écrits sur le squelette, sans IK : hauteur des pinces, du nez et du ventre.
func _mouvements() -> void:
	var b: AnimationLibrary = load("res://cheval/barq/mouvements.res")
	var s := OssatureCheval.squelette()
	root.add_child(s)
	for nom in b.get_animation_list():
		var a := b.get_animation(nom)
		var bas := 9.0
		var nez := 9.0
		var plie := 0.0
		for k in 41:
			var x := a.length * k / 40.0
			s.reset_bone_poses()
			for piste in a.get_track_count():
				var o := s.find_bone(String(a.track_get_path(piste)).get_slice(":", 1))
				if a.track_get_type(piste) == Animation.TYPE_POSITION_3D:
					s.set_bone_pose_position(o, a.position_track_interpolate(piste, x))
				else:
					var q := a.rotation_track_interpolate(piste, x)
					s.set_bone_pose_rotation(o, q)
					plie = maxf(plie, q.get_angle())
			for m in OssatureCheval.MEMBRES:
				bas = minf(bas, (_place(s, s.find_bone("sabot" + m)) * Vector3(0, -0.075, -0.075)).y)
			nez = minf(nez, (_place(s, s.find_bone("tete")) * Vector3(0, -0.385, -0.3)).y)
		print("%s : pince au plus bas %.1f cm, nez au plus bas %.2f m, plus grand pli %.0f degrés" % [nom, bas * 100.0, nez, rad_to_deg(plie)])
	s.free()


## Hors du jeu, le squelette ne rafraîchit pas ses places globales : on remonte les parents.
func _place(s: Skeleton3D, o: int) -> Transform3D:
	var t := s.get_bone_pose(o)
	while s.get_bone_parent(o) >= 0:
		o = s.get_bone_parent(o)
		t = s.get_bone_pose(o) * t
	return t
