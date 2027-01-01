extends EssaiBase
## Glissement des pieds et des sabots, en centimètres par appui, sur l'image réellement affichée (après l'IK).
## Un témoin au pas exact passe d'abord : s'il glisse, c'est la mesure qui ment. Saboté, ses jambes vont trop vite.

## Un pied est posé quand il est à moins de 2,5 cm de son point le plus bas.
const POSE := 0.025
const MAX_PIED := 3.0
const MAX_SABOT := 0.02 # mètres, pour chaque appui, dès la première image
const CONTACT_SABOT := 0.005 # tolérance verticale sur le plan de la piste

## Trajet cumulé au contact de chaque semelle, hauteur comptée depuis le sol.
var _releves: Array[Array] = []
var _precedents: Array[Transform3D] = []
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
	_precedents.resize(_os.size())
	for i in _os.size():
		_releves.append([])
	if _os.size():
		s.skeleton_updated.connect(_relever)
	return _os.size() > 0


## Seul moment où la pose corrigée par les modificateurs peut se lire.
func _relever() -> void:
	var t := _squelette.get_global_transform_interpolated()
	for i in _os.size():
		var pied := t * _squelette.get_bone_global_pose(_os[i])
		var p := pied.origin
		if _temoin_seul:
			p.y -= Monde.SOL_TUNIS
		else:
			# Au déroulé, mesurer le même point de semelle sur les deux images.
			# La cheville avance même quand le talon reste parfaitement fixe.
			var avant := _precedents[i]
			if not _releves[i].is_empty():
				var point := PiedsAuSol.TALON if (avant * PiedsAuSol.TALON).y < (avant * PiedsAuSol.PLANTE).y else PiedsAuSol.PLANTE
				p = _releves[i].back() + (pied * point - avant * point)
			var bas := minf((pied * PiedsAuSol.TALON).y, (pied * PiedsAuSol.PLANTE).y)
			p.y = bas - Monde.hauteur(pied.origin.x, pied.origin.z)
			_precedents[i] = pied
		_releves[i].append(p)


## Pire appui et moyenne des appuis, en centimètres.
func _finir_releve() -> Vector2:
	_squelette.skeleton_updated.disconnect(_relever)
	var pire := 0.0
	var somme := 0.0
	_appuis = 0
	for r in _releves:
		# Pas le point le plus bas : un seul creux sous une semelle ferait croire que rien d'autre ne touche.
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


## Piste isolée comme dans essai_barq. La distance au plan est connue même en pente.
const PISTE := 420.0
const ANGLE := PI / 15.0
var _plan := Plane(Vector3.UP, PISTE)
var _empreintes := PackedVector3Array([Vector3.INF, Vector3.INF, Vector3.INF, Vector3.INF])
var _durees := PackedInt32Array([0, 0, 0, 0])
var _pire := 0.0
var _phase := -1.0
var _saut_phase := 0.0
var _cadence := 30
var _selle := 0.0
var _images := 0
var _barq: Barq
var _cavalier: Skeleton3D
var _hanche := -1
var _bassin := -1
var _derniere_hanche := Vector3.INF
var _repos_bassin := Vector3.ZERO
var _image_vue := -1
var _deplacement_cavalier := Vector3.INF
var _ecart_bassin := 0.0
var _precedent_bassin := INF
var _membres := 0
var _images_cavalier := 0
var _pointe_cavalier := 0.0


func _mesurer_barq(h: Heros, s: Skeleton3D) -> void:
	_barq = Monde.barq as Barq
	_squelette = s
	_bassin = s.find_bone("bassin")
	_repos_bassin = s.get_bone_global_rest(_bassin).origin - CorpsCheval.OS_CORPS
	_cavalier = (h.corps as CorpsAnime).squelette
	_hanche = _cavalier.find_bone("bassin")
	_os.clear()
	for membre in OssatureCheval.MEMBRES:
		var os := s.find_bone("sabot" + membre)
		if os < 0:
			voir("quatre sabots", false, membre)
			return
		_os.append(os)
	bloc(Vector3(0, PISTE - 0.5, 0), Vector3(100, 1, 200))
	var rampe := bloc(Vector3(80, PISTE, 0), Vector3(20, 1, 100), ANGLE)
	var sommet := rampe.to_global(Vector3.UP * 0.5)
	var depart := Vector3(0, PISTE, 70)
	_barq._poser_a(depart, 0.0)
	h.global_transform = Transform3D(Basis.IDENTITY, depart + Vector3.RIGHT * 1.3)
	h.velocity = Vector3.ZERO
	h.reset_physics_interpolation()
	await pas(6)
	await appuyer(&"monter")
	await secondes(2.5)
	voir("en selle", h.monture == _barq and h.etat == Heros.Etat.EN_SELLE, h.etat)
	# Le lanceur fixe le débit. Faire varier ensemble l'échelle de temps et le
	# nombre de pas par seconde réelle maintient chaque pas simulé à 1/60 s.
	var physique := Engine.physics_ticks_per_second
	_cavalier.skeleton_updated.connect(_assiette)
	var echelle := Engine.time_scale
	var debit := roundi(echelle / get_process_delta_time())
	print("Débit de lancement : %d i/s" % debit)
	for hz: int in [30, 60]:
		_cadence = hz
		Engine.time_scale = float(debit) / hz
		Engine.physics_ticks_per_second = roundi(physique * Engine.time_scale)
		_plan = Plane(Vector3.UP, PISTE)
		_barq._poser_a(depart, 0.0)
		h.camera.lacet = 0.0
		await pas(36)
		_repartir()
		Input.action_press(&"avancer", 0.5)
		await _troncon("départ", 1.0, Barq.PAS)
		await _troncon("pas", 2.0, Barq.PAS)
		Input.action_press(&"avancer")
		await _troncon("passage au trot", 1.0, Barq.TROT)
		await _troncon("trot", 2.0, Barq.TROT)
		Input.action_press(&"courir")
		await _troncon("passage au galop", 1.0, Barq.GALOP)
		await _troncon("galop", 0.6, Barq.GALOP)
		await _troncon("charge", 3.0, Barq.CHARGE)
		await _troncon("galop en courbe", 1.2, Barq.CHARGE, -0.8)
		Input.action_release(&"courir")
		await _troncon("virage serré", 2.5, Barq.TROT, 2.9)
		lacher()
		await _troncon("arrêt", 1.5, 0.0)
		s.skeleton_updated.disconnect(_sabots)
		_plan = Plane(rampe.global_basis.y, sommet)
		_barq._poser_a(sommet + Vector3.UP * 0.1, 0.0)
		h.camera.lacet = 0.0
		await pas(36)
		_repartir()
		Input.action_press(&"avancer", 0.5)
		await _troncon("pas en pente", 1.5, Barq.PAS)
		Input.action_press(&"avancer")
		await _troncon("trot en pente", 2.5, Barq.TROT)
		Input.action_press(&"courir")
		await _troncon("galop en pente", 1.4, Barq.GALOP)
		lacher()
		await _troncon("arrêt en pente", 2.2, 0.0)
		s.skeleton_updated.disconnect(_sabots)
	_cavalier.skeleton_updated.disconnect(_assiette)
	Engine.time_scale = echelle
	Engine.physics_ticks_per_second = physique


func _repartir() -> void:
	_empreintes.fill(Vector3.INF)
	_durees.fill(0)
	_phase = -1.0
	_precedent_bassin = INF
	_derniere_hanche = Vector3.INF
	_deplacement_cavalier = Vector3.INF
	_squelette.skeleton_updated.connect(_sabots)


func _troncon(nom: String, duree: float, cible: float, virage := 0.0) -> void:
	_pire = 0.0
	_appuis = 0
	_images = 0
	_saut_phase = 0.0
	_selle = 0.0
	_images_cavalier = 0
	_membres = 0
	_ecart_bassin = 0.0
	_pointe_cavalier = 0.0
	var cap := _barq.rotation.y
	for i in roundi(60 * duree):
		if virage != 0.0:
			(Monde.heros as Heros).camera.lacet = cap + virage
		await get_tree().physics_frame
	var v := _barq.corps.vitesse_vue
	var atteint := absf(v - cible) < 0.3 and absf(_images - duree * _cadence) <= 2
	if virage != 0.0:
		atteint = atteint and absf(angle_difference(cap, _barq.rotation.y)) > absf(virage) * 0.8
	# L'assiette se mesure par rapport à la selle, le bassin de Barq par
	# rapport au balancement prévu. Le bond au galop fait partie du geste.
	var continu := _saut_phase < 0.01 and _selle < 0.05 and _ecart_bassin < 0.01 and _pointe_cavalier < 0.02
	var complet := _membres == 0b1111 and absi(_images_cavalier - _images) <= 1
	voir("sabots %d i/s %s" % [_cadence, nom], atteint and complet and continu and _pire <= MAX_SABOT,
			"%.2f cm max, %d appuis, %.2f m/s, %d images, phase %.4f, selle %.2f cm, écarts des bassins %.2f et %.2f cm, %d vues en selle, quatre sabots %s" %
			[_pire * 100, _appuis, v, _images, _saut_phase, _selle * 100, _ecart_bassin * 100, _pointe_cavalier * 100, _images_cavalier, "oui" if _membres == 0b1111 else "non"])


func _assiette() -> void:
	# Le héros anime son squelette à chaque pas de physique.
	if _image_vue == Engine.get_process_frames():
		return
	_image_vue = Engine.get_process_frames()
	_images_cavalier += 1
	var p := _cavalier.get_global_transform_interpolated() * _cavalier.get_bone_global_pose(_hanche).origin
	var ici := p - _barq.corps.siege_vu()
	if _derniere_hanche.is_finite():
		var d := ici - _derniere_hanche
		if _deplacement_cavalier.is_finite():
			_pointe_cavalier = maxf(_pointe_cavalier, 0.5 * d.distance_to(_deplacement_cavalier))
		_deplacement_cavalier = d
	_derniere_hanche = ici


func _sabots() -> void:
	var c := _barq.corps
	var bassin := _squelette.get_bone_global_pose(_bassin).origin
	var geste := AlluresCheval.corps(c.vitesse_vue, c.phase_vue)
	var hauteur_voulue := CorpsCheval.OS_CORPS.y + geste.x - 0.008 * (1.0 - AlluresCheval.allant(c.vitesse_vue))
	hauteur_voulue += (Basis.from_euler(Vector3(geste.y, 0, geste.z)) * _repos_bassin).y
	# Le repos sur une hanche et le souffle décalent doucement la hauteur.
	# Mesurer le saut entre deux images, pas ce décalage volontaire.
	var ecart_bassin := bassin.y - hauteur_voulue
	if is_finite(_precedent_bassin):
		_ecart_bassin = maxf(_ecart_bassin, absf(ecart_bassin - _precedent_bassin))
	_precedent_bassin = ecart_bassin
	var t := _squelette.get_global_transform_interpolated()
	_images += 1
	var v := c.vitesse_vue
	if _phase >= 0.0:
		var pas_vu := wrapf(c.phase_vue - _phase, -0.5, 0.5)
		var attendu := AlluresCheval.cadence(v) / _cadence if v > 0.02 else 0.0
		_saut_phase = maxf(_saut_phase, absf(pas_vu - attendu))
	_phase = c.phase_vue
	var siege := c.siege_vu() - _barq.selle.get_global_transform_interpolated().basis.y * CorpsCheval.SOUS_SIEGE
	_selle = maxf(_selle, siege.distance_to(Monde.heros.get_global_transform_interpolated().origin))
	for i in 4:
		var os := _squelette.get_bone_global_pose(_os[i])
		var p := t * (os * Vector3(0, -0.075, -OssatureCheval.PINCE))
		var hauteur := _plan.distance_to(p)
		# La pince est le pivot du fer. Lire l'os après correction, sans
		# croire les drapeaux du solveur ni retirer les bords de l'appui.
		if hauteur > CONTACT_SABOT:
			_durees[i] = 0
			continue
		if _durees[i] == 0:
			_empreintes[i] = p
		else:
			_membres |= 1 << i
			if _durees[i] == 1:
				_appuis += 1
			var ecart := (p - _empreintes[i]).slide(_plan.normal).length()
			_pire = maxf(_pire, ecart)
		_durees[i] += 1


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
