extends EssaiBase
## Glissement des pieds et des sabots, en centimètres par appui, sur l'image réellement affichée (après l'IK).
## Un témoin au pas exact passe d'abord : s'il glisse, c'est la mesure qui ment. Saboté, ses jambes vont trop vite.

## Un pied est posé quand il est à moins de 2,5 cm de son point le plus bas.
const POSE := 0.025
const MAX_PIED := 3.0
const MAX_SABOT := 5.0

## Un relevé par os : des Vector3, hauteur comptée depuis le sol.
var _releves: Array[Array] = []
var _appuis := 0
var _temoin_seul := true
var _os: PackedInt32Array = []
var _squelette: Skeleton3D


func jouer() -> void:
	await _temoin()
	var h := Monde.heros as Heros
	var s := _trouver(h.corps)
	if s == null:
		absent("pieds du héros (aucun squelette)")
	else:
		await _mesurer_heros(h, s)
	var b := _trouver(Monde.barq) if Monde.barq else null
	if b == null:
		absent("sabots de Barq (aucun squelette)")
	else:
		await _mesurer_barq(h, b)


func _trouver(n: Node) -> Skeleton3D:
	var t := tous(n, &"Skeleton3D")
	return t[0] as Skeleton3D if t.size() else null


func _pieds(s: Skeleton3D) -> PackedInt32Array:
	var r := PackedInt32Array()
	var motif := RegEx.create_from_string("(?i)foot|pied|ankle|cheville|hoof|sabot")
	for i in s.get_bone_count():
		if motif.search(s.get_bone_name(i)):
			r.append(i)
	return r


func _commencer(s: Skeleton3D) -> bool:
	_squelette = s
	_os = _pieds(s)
	_releves.clear()
	for i in _os.size():
		_releves.append([])
	if _os.size():
		s.skeleton_updated.connect(_relever)
	return _os.size() > 0


## Seul moment où la pose corrigée par les modificateurs peut se lire.
func _relever() -> void:
	var t := _squelette.get_global_transform_interpolated()
	for i in _os.size():
		var p := t * _squelette.get_bone_global_pose(_os[i]).origin
		p.y -= Monde.SOL_TUNIS if _temoin_seul else Monde.hauteur(p.x, p.z)
		_releves[i].append(p)


## Pire appui et moyenne des appuis, en centimètres.
func _finir_releve() -> Vector2:
	_squelette.skeleton_updated.disconnect(_relever)
	var pire := 0.0
	var somme := 0.0
	_appuis = 0
	for r in _releves:
		# Pas le point le plus bas : un seul creux sous un sabot ferait croire que rien d'autre ne touche.
		var hauteurs := PackedFloat32Array()
		for p: Vector3 in r:
			hauteurs.append(p.y)
		hauteurs.sort()
		var bas := hauteurs[int(hauteurs.size() * 0.1)] if hauteurs.size() else 0.0
		var glisse := 0.0
		var duree := 0
		var dernier := 0.0
		for k in range(1, r.size()):
			if r[k].y < bas + POSE and r[k - 1].y < bas + POSE:
				# Le premier et le dernier pas de temps sont ceux où le pied se pose et se lève : ils ne comptent pas.
				glisse += dernier
				dernier = a_plat(r[k], r[k - 1]) if duree else 0.0
				duree += 1
			elif duree:
				if duree > 1:
					pire = maxf(pire, glisse)
					somme += glisse
					_appuis += 1
				glisse = 0.0
				dernier = 0.0
				duree = 0
		if duree > 1:
			pire = maxf(pire, glisse)
			somme += glisse
			_appuis += 1
	return Vector2(pire, somme / maxi(_appuis, 1)) * 100.0


func _juger(quoi: String, r: Vector2, seuil: float) -> void:
	# Sans appui relevé, il n'y a pas de mesure : ce n'est jamais « bon ».
	voir(quoi, _appuis > 0 and r.y <= seuil and r.x <= seuil * 2.5, "%.1f cm par appui, pire %.1f (seuil %.1f), %d appuis" % [r.y, r.x, seuil, _appuis])


func _mesurer_heros(h: Heros, s: Skeleton3D) -> void:
	if _pieds(s).is_empty():
		voir("os des pieds reconnus", false, "aucun os nommé pied ou foot")
		return
	h.placer(Vector3(240, 12, 30), 0.0)
	await secondes(0.5)
	_commencer(s)
	await secondes(2.0)
	_juger("pieds à l'arrêt", _finir_releve(), 0.5)
	for cas: Array in [["en marchant", [&"avancer"], 0.0], ["en courant", [&"avancer", &"courir"], 0.0], ["en virage", [&"avancer"], 0.9]]:
		h.placer(Vector3(240, 12, 30), 0.0)
		for a: StringName in cas[1]:
			Input.action_press(a)
		await secondes(0.8)
		_commencer(s)
		for t in 180:
			await get_tree().physics_frame
			h.camera.lacet += float(cas[2]) / 60.0
		lacher()
		_juger("pieds " + String(cas[0]), _finir_releve(), MAX_PIED)


func _mesurer_barq(h: Heros, s: Skeleton3D) -> void:
	if _pieds(s).is_empty():
		voir("os des sabots reconnus", false, "aucun os nommé sabot ou hoof")
		return
	# En plein champ : le galop et ses virages demandent de la place.
	Monde.barq.global_position = Vector3(260, Monde.hauteur(260, 40) + 0.1, 40)
	Monde.barq.reset_physics_interpolation()
	await pas(3)
	h.placer(Monde.barq.global_position + Monde.barq.global_basis.x * 1.5)
	await pas(3)
	await appuyer(&"monter")
	h.camera.lacet = -PI / 2.0
	for cas: Array in [["au trot", [&"avancer"], 0.0], ["au galop", [&"avancer", &"courir"], 0.0], ["au galop en virage", [&"avancer", &"courir"], 0.5]]:
		for a: StringName in cas[1]:
			Input.action_press(a)
		await secondes(2.5)
		_commencer(s)
		for t in 150:
			await get_tree().physics_frame
			h.camera.lacet += float(cas[2]) / 60.0
		lacher()
		_juger("sabots " + String(cas[0]), _finir_releve(), MAX_SABOT)


## Deux pieds dont l'appui recule exactement à la vitesse du corps.
func _temoin() -> void:
	var s := Skeleton3D.new()
	add_child(s)
	for nom: String in ["pied_g", "pied_d"]:
		s.add_bone(nom)
	_commencer(s)
	# Le témoin se relève à la main : avec le signal en plus, chaque point compterait deux fois.
	s.skeleton_updated.disconnect(_relever)
	var vite := 1.5
	var jambes := vite * (1.6 if sabote else 1.0)
	for i in 120:
		await get_tree().process_frame
		var t := i / 30.0
		s.global_position = Vector3(300, 12, 300 - vite * t)
		s.reset_physics_interpolation()
		for j in 2:
			var phase := fposmod(t + j * 0.5, 1.0)
			var pose := phase < 0.5
			var z := jambes * (phase - 0.25) if pose else jambes * (0.75 - phase)
			s.set_bone_pose_position(j, Vector3(0.1, 0.0 if pose else 0.15 * sin((phase - 0.5) * TAU), z))
		s.force_update_all_bone_transforms()
		if i == 0:
			# Ce qui précède la première pose ne compte pas.
			for r in _releves:
				r.clear()
		_relever()
	s.skeleton_updated.connect(_relever)
	_juger("témoin : pied exact", _finir_releve(), 1.0)
	s.queue_free()
	_temoin_seul = false
