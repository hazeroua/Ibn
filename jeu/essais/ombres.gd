extends EssaiBase
## Un seul soleil, des réglages d'ombre qui ne changent ni avec le regard ni avec le lieu, une vraie nuit.

const LIEUX: Array[Vector3] = [Vector3(200, 12, 4), Vector3(0, 12, 0), Vector3(-350, 12, 330), Vector3(620, 12, 100)]


func jouer() -> void:
	if sabote:
		_saboter()
	await _un_seul_soleil()
	await _reglages_stables()
	await _soleil_calme()
	await _deux_minutes()
	await _nuit()
	await _minuit()


func _saboter() -> void:
	var l := DirectionalLight3D.new()
	l.shadow_enabled = true
	l.shadow_normal_bias = 0.1
	l.light_energy = 2.0
	add_child(l)
	get_tree().process_frame.connect(func() -> void:
		l.directional_shadow_max_distance = 50.0 + absf(Monde.camera.global_position.x) * 0.1)


func _soleils() -> Array[DirectionalLight3D]:
	var r: Array[DirectionalLight3D] = []
	for n in tous(get_tree().root, &"DirectionalLight3D"):
		var l := n as DirectionalLight3D
		if l.is_visible_in_tree() and l.light_energy > 0.01:
			r.append(l)
	return r


func _a_l_heure(h: float) -> void:
	Heure.regler(h)
	await secondes(0.3)


func _un_seul_soleil() -> void:
	var pire := 0
	var quand := 0.0
	var lampes := 0
	for k in 24:
		await _a_l_heure(k + 0.5)
		var n := 0
		for l in _soleils():
			n += 1 if l.shadow_enabled else 0
		if n > pire:
			pire = n
			quand = k + 0.5
		var m := 0
		for i in tous(get_tree().root, &"OmniLight3D") + tous(get_tree().root, &"SpotLight3D"):
			var l := i as Light3D
			m += 1 if l.shadow_enabled and l.is_visible_in_tree() else 0
		lampes = maxi(lampes, m)
	voir("une seule lumière à ombres, à toute heure", pire <= 1, "%d à %.1f h" % [pire, quand])
	voir("aucune lampe à ombres", lampes == 0, lampes)


func _regles(l: DirectionalLight3D) -> Array:
	return [l.directional_shadow_mode, l.directional_shadow_max_distance, l.directional_shadow_split_1, l.shadow_bias,
		l.shadow_normal_bias, l.shadow_blur, l.shadow_opacity, l.directional_shadow_blend_splits, l.light_angular_distance]


func _reglages_stables() -> void:
	await _a_l_heure(10.0)
	var s := _soleils()
	if s.is_empty():
		voir("il y a un soleil à 10 h", false, 0)
		return
	var changes: Array[String] = []
	for l in s:
		if not l.shadow_enabled:
			continue
		var reference := _regles(l)
		for p in LIEUX:
			(Monde.heros as Heros).placer(p)
			for a in 4:
				(Monde.heros as Heros).camera.lacet = a * PI / 2.0
				await pas(4)
				if _regles(l) != reference:
					changes.append("%s vers %d°" % [p, a * 90])
		voir("deux cascades au plus", l.directional_shadow_mode != DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS, l.directional_shadow_mode)
		voir("passage d'une cascade à l'autre fondu", l.directional_shadow_blend_splits or l.directional_shadow_mode == DirectionalLight3D.SHADOW_ORTHOGONAL, l.directional_shadow_blend_splits)
		# Taille d'un point d'ombre de la dernière cascade : le décalage par la normale se compte en points.
		var cote := float(Reglages.niveau()["ombre"]) / 2.0
		var point := 2.0 * l.directional_shadow_max_distance / cote
		voir("décalage suffisant pour les habits et l'aqueduc", l.shadow_normal_bias >= 1.0 and l.shadow_bias >= 0.02, "normale %.2f, biais %.3f, point de %.0f cm au loin" % [l.shadow_normal_bias, l.shadow_bias, point * 100.0])
	voir("mêmes règles d'ombre partout et de tous côtés", changes.is_empty(), "%d changements %s" % [changes.size(), changes.slice(0, 3)])


## Un soleil qui tourne un peu à chaque image recalcule tous les bords d'ombre : ils rampent.
func _soleil_calme() -> void:
	await _a_l_heure(10.0)
	var s := _soleils()
	if s.is_empty():
		return
	var avant := s[0].global_basis
	var bouge := 0
	for i in 90:
		await get_tree().process_frame
		if s[0].global_basis != avant:
			bouge += 1
			avant = s[0].global_basis
	voir("les ombres ne rampent pas (soleil immobile entre deux pas)", bouge <= 9, "le soleil bouge %d images sur 90" % bouge)


## Deux minutes de jeu sans bouger : part du temps où le soleil baisse, et saut d'ombre en pleine lumière.
func _deux_minutes() -> void:
	await _a_l_heure(10.0)
	var s := _soleils()
	if s.is_empty():
		return
	var plein := s[0].light_energy
	var avant := -s[0].global_basis.z
	var sombres := 0
	var saut := 0.0
	for i in 3600:
		await get_tree().process_frame
		if s[0].light_energy < plein * 0.8:
			sombres += 1
		elif s[0].shadow_opacity > 0.2:
			saut = maxf(saut, rad_to_deg(avant.angle_to(-s[0].global_basis.z)))
		avant = -s[0].global_basis.z
	voir("le soleil ne baisse pas sans cesse", sombres < 180, "assombri %.0f %% de deux minutes" % (sombres / 36.0))
	voir("les ombres ne sautent pas en pleine lumière", saut < 1.0, "%.1f degrés d'un coup, sans bouger" % saut)
	await _regard_vif(s[0])


## Même chose pour quelqu'un qui tourne vite la tête : l'ombre change-t-elle sous ses yeux ?
func _regard_vif(l: DirectionalLight3D) -> void:
	var c := (Monde.heros as Heros).camera
	var avant := -l.global_basis.z
	var saut := 0.0
	for i in 1500:
		if i % 300 < 20:
			c.lacet += 0.08
		await get_tree().process_frame
		if l.shadow_opacity > 0.2:
			saut = maxf(saut, rad_to_deg(avant.angle_to(-l.global_basis.z)))
		avant = -l.global_basis.z
	voir("les ombres ne sautent pas quand on tourne la tête", saut < 1.0, "%.1f degrés d'un coup" % saut)


func _force() -> float:
	var f := 0.0
	for l in _soleils():
		f += l.light_energy * l.light_color.get_luminance()
	return f


func _nuit() -> void:
	await _a_l_heure(12.5)
	var midi := _force()
	await _a_l_heure(23.0)
	var nuit := _force()
	voir("la nuit n'est pas éclairée comme le jour", nuit < midi * 0.35, "lumière directe %.2f la nuit, %.2f à midi" % [nuit, midi])
	var w := tous(get_tree().root, &"WorldEnvironment")
	voir("un seul ciel", w.size() == 1, w.size())
	var feux := get_tree().get_nodes_in_group(&"lampe").size() + get_tree().get_nodes_in_group(&"feu").size()
	if feux == 0:
		absent("lampes de nuit (aucun repère posé)")
		return
	var allumees := 0
	for n in tous(get_tree().root, &"OmniLight3D"):
		allumees += 1 if (n as Light3D).is_visible_in_tree() and (n as Light3D).light_energy > 0.05 else 0
	voir("des lampes éclairent la nuit", allumees > 0 and allumees <= 8, "%d allumées" % allumees)


func _minuit() -> void:
	Heure.regler(23.999)
	var a := Heure.direction_soleil()
	Heure.regler(0.001)
	var saut := rad_to_deg(a.angle_to(Heure.direction_soleil()))
	voir("le ciel ne saute pas à minuit", saut < 1.0, "%.1f degrés d'un coup" % saut)
	await _a_l_heure(9.0)
