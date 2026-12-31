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
		var attaches: PackedInt32Array = t[Mesh.ARRAY_BONES]
		var erreurs := 0
		for i in range(0, tri.size(), 3):
			var g := (p[tri[i + 1]] - p[tri[i]]).cross(p[tri[i + 2]] - p[tri[i]])
			if g.dot(n[tri[i]] + n[tri[i + 1]] + n[tri[i + 2]]) > 0.0:
				envers += 1
		var pire := 0.0
		@warning_ignore("integer_division")
		for i in p.size():
			pire = maxf(pire, absf(w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3] - 1.0))
		# La chair s'arrête au-dessus de la sole. Un seul sommet lié au tronc
		# ferait traîner la corne sur plusieurs dizaines de centimètres au galop.
		if nom == "corps":
			var rang := OssatureCheval.rangs()
			var peau := PackedInt32Array()
			for f in range(0, tri.size(), 3):
				if t[Mesh.ARRAY_TEX_UV2][tri[f]].x < 0.1:
					peau.append_array(tri.slice(f, f + 3))
			var trous := preload("res://cheval/outils/peau.gd").trous(peau, p)
			if trous:
				push_error("%d arêtes irrégulières dans la peau" % trous)
			for i in p.size():
				if p[i].y > 0.076:
					continue
				var pied := "sabot" + ("A" if p[i].z < 0 else "P") + ("G" if p[i].x < 0 else "D")
				if attaches[i * 4] != rang[pied] or w[i * 4] < 0.999:
					erreurs += 1
			if erreurs > 0:
				push_error("%d sommets de corne ne suivent pas leur sabot" % erreurs)
			else:
				print("  quatre soles entièrement liées à leurs sabots")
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
		var ligne := int(nom.trim_prefix("allure")) if nom.begins_with("allure") else -1
		var carpe := 0.0
		var proche := INF
		var phase := 0.0
		var jeu := Vector2.ZERO
		var angle := Vector2.ZERO
		for k in 161:
			var x := a.length * k / 160.0
			s.reset_bone_poses()
			for piste in a.get_track_count():
				var o := s.find_bone(String(a.track_get_path(piste)).get_slice(":", 1))
				if a.track_get_type(piste) == Animation.TYPE_POSITION_3D:
					s.set_bone_pose_position(o, a.position_track_interpolate(piste, x))
				else:
					var q := a.rotation_track_interpolate(piste, x)
					s.set_bone_pose_rotation(o, q)
					plie = maxf(plie, q.get_angle())
			if ligne >= 0:
				var l := AlluresCheval.LIGNES[ligne]
				for i in 4:
					var membre := OssatureCheval.MEMBRES[i]
					var haut := s.find_bone("haut" + membre)
					var pli := s.find_bone("milieu" + membre)
					var boulet := s.find_bone("boulet" + membre)
					var pied := s.find_bone("sabot" + membre)
					var p := _place(s, pied)
					var rang := i >> 1
					jeu[rang] = maxf(jeu[rang], s.get_bone_pose_position(haut).distance_to(s.get_bone_rest(haut).origin))
					var segment := _place(s, boulet).origin
					angle[rang] = maxf(angle[rang], (_place(s, s.get_bone_parent(boulet)).origin - segment).angle_to(segment - p.origin))
					if i < 2:
						var u := fposmod(x - AlluresCheval.instant_poser(l, i), 1.0)
						if u < l[AlluresCheval.APPUI] * 0.95:
							var genou := _place(s, pli).origin
							carpe = maxf(carpe, (genou - _place(s, haut).origin).angle_to(segment - genou))
						var autre := _place(s, s.find_bone("sabot" + OssatureCheval.MEMBRES[i + 2]))
						var ecart := (p * Vector3(0, -0.04, -0.01)).distance_to(autre * Vector3(0, -0.04, -0.01))
						if ecart < proche:
							proche = ecart
							phase = x
			for m in OssatureCheval.MEMBRES:
				bas = minf(bas, (_place(s, s.find_bone("sabot" + m)) * Vector3(0, -0.075, -0.075)).y)
			nez = minf(nez, (_place(s, s.find_bone("tete")) * Vector3(0, -0.385, -0.3)).y)
		print("%s : pince au plus bas %.1f cm, nez au plus bas %.2f m, plus grand pli %.0f degrés" % [nom, bas * 100.0, nez, rad_to_deg(plie)])
		if ligne >= 0:
			if proche < 0.136 or carpe > deg_to_rad(13.0) or bas < -0.004 or angle.x > deg_to_rad(63.0):
				push_error("Contrôler le croisement, les appuis et les plis de " + nom)
			print("  %.2f m/s : carpe chargé %.1f°, jeu coude/hanche %s cm, boulets %s°, sabots %.1f cm à %.2f" % [
					AlluresCheval.LIGNES[ligne][0], rad_to_deg(carpe), (jeu * 100).snappedf(0.1), (angle * 180 / PI).round(), proche * 100, phase])
	s.free()


## Hors du jeu, le squelette ne rafraîchit pas ses places globales : on remonte les parents.
func _place(s: Skeleton3D, o: int) -> Transform3D:
	var t := s.get_bone_pose(o)
	while s.get_bone_parent(o) >= 0:
		o = s.get_bone_parent(o)
		t = s.get_bone_pose(o) * t
	return t
