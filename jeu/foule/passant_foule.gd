class_name PassantFoule
extends CharacterBody3D
## Un figurant : un corps de la réserve, posé quelque part, qui marche, parle, regarde et s'écarte.
## Aucune vie calculée. `Foule` appelle `vivre` à chaque pas de physique, il ne tourne pas tout seul.

enum Etat { RESERVE, VENDEUR, FLANEUR, MARCHE, PAUSE, VERS_RANG, RANG }

const GRAVITE := 14.0
const DECOR := Monde.COUCHE_PASSANTS | Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_HEROS | Monde.COUCHE_BETES
const LOIN_SOUS_TERRE := Vector3(0.0, -300.0, 0.0)
## Sans avancer pendant ce temps, il change d'idée (s).
const PATIENCE := 2.5
const Champ := preload("res://foule/visibilite_foule.gd")
const Rues := preload("res://foule/rues.gd")
var _rues: Rues
var geste := preload("res://foule/gestes/nuances.gd").new()
var lien := preload("res://foule/liens.gd").new()
var enfant := false
var _dernier_ecart := 0.0
var _cote_fixe := Vector3.ZERO
var _cap_marche := 0.0
var _ancrage := Vector3.ZERO
var _coince := 0.0
var _tentatives := 0
var _issue := Vector3.ZERO
var _degagement := 0.0
var coiffe: StringName
const MARGE := 0.88
var contourne := false
var _normal := Vector3.ZERO
var _detour := Vector3.ZERO
var _distance := INF
var _poste_masque := false

var etat := Etat.RESERVE
var corps: CorpsAnime
var profil: StringName
var agent: NavigationAgent3D
var numero := 0
## Vendeur : il a le tablier et les gestes d'un métier.
var metier := &""
## Homme adulte : lui seul peut être appelé dans les rangs.
var homme := false
var allure := 1.3
var place: PlaceFoule
## Où il doit se tenir quand il ne marche pas, et vers où il se tourne.
var poste := Vector3.ZERO
var cap := 0.0
var assis := false
## Sa place est un siège : il s'y rassoit après s'être levé.
var siege := false
## Demande une nouvelle destination à Foule.
var sans_but := false
var bloque := 0
var appele := false
var rentre := false
## Temps avant de partir (vers la mosquée, ou après une pause).
var attente := 0.0

var _forme: CollisionShape3D
var _sure := Vector3.ZERO
var _fuite := Vector3.ZERO
var _fuite_reste := 0.0
var _retard := -1.0
var _fuite_cote := 1.0
var _dechu := false
var _presse := 0
var _presse_tour := 0
var _repere := Vector3.ZERO
var _depuis := 0.0
var _regarde := 0.0
var lasse := 0.0
var _pose := &""


func preparer(n: int, options: Dictionary) -> void:
	numero = n
	metier = options.get("metier", &"")
	corps = Corps.passant(n, options) as CorpsAnime
	add_child(corps)
	# Les voisins d'un même groupe échantillonnent leur pose sur des pas différents.
	corps._tour = n
	profil = corps.get_meta(&"personne")
	enfant = profil == &"garcon" or profil == &"fillette"
	var maille := corps.get_node(^"Squelette/Chair") as MeshInstance3D
	coiffe = maille.mesh.get_meta(&"coiffe", &"")
	if get_parent() is Foule:
		_rues = (get_parent() as Foule).rues
	homme = not bool(corps.get_meta(&"femme")) and corps.echelle > 0.86
	geste.installer(self)
	allure = randf_range(1.0, 1.6) if corps.echelle > 0.86 else randf_range(1.2, 1.7)
	allure *= clampf(corps.rythme, 0.83, 1.1)
	_fuite_cote = 1.0 if n % 2 else -1.0
	collision_mask = DECOR
	floor_snap_length = 0.4
	floor_max_angle = deg_to_rad(50.0)
	_forme = CollisionShape3D.new()
	var c := CapsuleShape3D.new()
	c.radius = Rues.RAYON + 0.02 # Marge pour la tolérance de contact du moteur physique.
	safe_margin = 0.006
	c.height = maxf(1.68 * corps.echelle, 0.8)
	_forme.shape = c
	_forme.position.y = c.height * 0.5 + 0.02
	add_child(_forme)
	agent = NavigationAgent3D.new()
	agent.radius = 0.36
	agent.height = 1.8
	agent.neighbor_distance = 4.0
	agent.max_neighbors = 6
	agent.time_horizon_agents = 1.6
	agent.max_speed = 2.65
	agent.path_desired_distance = 0.9
	agent.target_desired_distance = 0.9
	agent.path_max_distance = 4.0
	agent.navigation_layers = 1
	agent.velocity_computed.connect(_sur_vitesse_sure)
	add_child(agent)
	ranger()


func _sur_vitesse_sure(v: Vector3) -> void:
	_sure = v


## Retour dans la réserve : ni vu, ni entendu, ni touché.
func ranger() -> void:
	geste.effacer()
	lien.oublier()
	tramer(0.0)
	contourne = false
	_detour = Vector3.ZERO
	_poste_masque = false
	if place:
		place.quitter(self)
	place = null
	etat = Etat.RESERVE
	visible = false
	collision_layer = 0
	agent.avoidance_enabled = false
	appele = false
	rentre = false
	sans_but = false
	velocity = Vector3.ZERO
	remove_from_group(&"passant")
	global_position = LOIN_SOUS_TERRE + Vector3(numero * 2.0, 0.0, 0.0)
	reset_physics_interpolation()


func paraitre(p: Vector3, angle: float) -> void:
	global_transform = Transform3D(Basis(Vector3.UP, angle), p)
	velocity = Vector3.ZERO
	reset_physics_interpolation()
	visible = true
	assis = false
	siege = false
	corps.vente_assise = false
	sans_but = false
	collision_layer = Monde.COUCHE_PASSANTS
	add_to_group(&"passant")
	bloque = 0
	appele = false
	_sure = Vector3.ZERO
	_cap_marche = angle
	_ancrage = p
	_tentatives = 0
	_coince = 0
	_degagement = 0
	_regarde = 0
	_dernier_ecart = 0
	_cote_fixe = Vector3.ZERO
	_fuite_reste = 0.0
	_retard = -1.0
	_dechu = false
	lasse = randf_range(0.0, 3.0)
	corps.ne_plus_regarder()


## Tenir une place : vendeur derrière son étal, ou membre d'un groupe.
func tenir(pl: PlaceFoule, p: Vector3, angle: float, est_assis: bool) -> void:
	paraitre(p, angle)
	place = pl
	poste = p
	cap = angle
	assis = est_assis
	siege = est_assis
	etat = Etat.VENDEUR if pl.vendeur else Etat.FLANEUR
	agent.avoidance_enabled = not pl.vendeur
	agent.avoidance_priority = 1.0
	if pl.vendeur:
		geste.equiper(pl.metier)
		corps.travail = Corps.GESTES.get(pl.metier, &"vendre")
		corps.vente_assise = assis
		if corps.travail == &"marteler" and not assis:
			poser(&"travail")
		poser(&"assis" if assis else &"ecouter")
	else:
		_reprendre_pose()


func _reprendre_pose() -> void:
	if assis:
		poser(&"assis" if place.au_sol else &"assis_siege")
	else:
		poser(&"attendre" if place.spectateur else &"ecouter")


func marcher_vers(p: Vector3) -> void:
	lien.rompre()
	lien.voisin = null
	lien.oriente = 0
	if geste.importance < 4:
		geste.effacer()
	if place:
		place.quitter(self)
		place = null
	if etat != Etat.MARCHE:
		_ancrage = global_position
		_tentatives = 0
		_coince = 0
		_degagement = 0
	etat = Etat.MARCHE
	assis = false
	sans_but = false
	_partir(p)


func aller_au_rang(p: Vector3, angle: float) -> void:
	marcher_vers(p)
	etat = Etat.VERS_RANG
	poste = p
	cap = angle


func _partir(p: Vector3) -> void:
	agent.avoidance_enabled = true
	agent.avoidance_priority = 0.4 + 0.01 * (numero % Foule.RESERVE)
	agent.target_position = p
	_cap_marche = rotation.y
	lien.allure = randf_range(0.88, 1.16)
	lien.repos = randf_range(2.5, 6.0)
	_repere = global_position
	_depuis = 0.0
	poser(&"debout")


func se_mettre_en_rang() -> void:
	etat = Etat.RANG
	global_transform = Transform3D(Basis(Vector3.UP, cap), Vector3(poste.x, global_position.y, poste.z))
	agent.avoidance_enabled = false
	velocity = Vector3.ZERO
	corps.ne_plus_regarder()
	poser(&"debout")
	# Un orant se tait : il ne compte plus dans la rumeur de la foule.
	remove_from_group(&"passant")


func quitter_le_rang(p: Vector3) -> void:
	add_to_group(&"passant")
	appele = false
	marcher_vers(p)


func poser(nom: StringName) -> void:
	if nom != _pose or corps.pose != nom:
		_pose = nom
		corps.poser(nom)
		if corps._marteau and geste._charge == &"marteler":
			corps._marteau.visible = true
			(corps._marteau.get_child(0) as MeshInstance3D).visibility_range_end = 0


func tete() -> Vector3:
	return global_position + Vector3.UP * (1.18 if assis else 1.58) * corps.echelle


func vivre(delta: float) -> void:
	_dernier_ecart -= delta
	lien.temps(self, delta)
	_regarde -= delta
	lasse -= delta
	if contourne and _distance < MARGE and not appele and etat != Etat.VERS_RANG:
		if etat == Etat.PAUSE:
			sans_but = true
		elif etat == Etat.FLANEUR:
			_dechu = true
			_depuis = 0.0
			lasse = 0.6
		if not _s_ecarter(delta):
			poser(&"debout")
			var sortie := _normal * 1.45
			if is_on_wall():
				# Longer l'obstacle si le côté le plus court est fermé.
				var mur := get_wall_normal()
				var tangent := Vector3(-mur.z, 0.0, mur.x)
				if tangent.dot(_normal) < 0.0:
					tangent = -tangent
				sortie = tangent * 1.3 + mur * 0.12
			agent.velocity = sortie
			_bouger(sortie, delta, true)
		return
	match etat:
		Etat.VENDEUR:
			_immobile(delta)
		Etat.FLANEUR:
			if not _s_ecarter(delta):
				_tenir_place(delta)
		Etat.PAUSE:
			if not appele:
				attente -= delta
				sans_but = attente <= 0.0
			if lien.oriente > 0 and lien.partenaire:
				var vers := lien.partenaire.global_position - global_position
				rotation.y = rotate_toward(rotation.y, atan2(-vers.x, -vers.z), delta * 1.92)
			if not _s_ecarter(delta):
				_immobile(delta)
		Etat.MARCHE, Etat.VERS_RANG:
			if not _s_ecarter(delta):
				_suivre_chemin(delta)
		Etat.RANG:
			_immobile(delta)


func _immobile(delta: float) -> void:
	if agent.avoidance_enabled and velocity.length_squared() > 0.0001:
		agent.velocity = Vector3.ZERO
	velocity = Vector3.ZERO
	corps.animer(Vector3.ZERO, true, delta)


## Il s'était écarté : quand la voie est libre, il revient à sa place et reprend la conversation.
func _tenir_place(delta: float) -> void:
	var d := poste - global_position
	d.y = 0.0
	if _dechu:
		if _place_prise() and distrait() and place and place.gens.size() >= 2:
			var voisin := place.gens[0] if place.gens[0] != self else place.gens[1]
			voir(voisin.tete(), 0.62)
		if d.length() > 0.08 and _depuis < 4.0:
			_depuis += delta
			if _place_prise():
				_depuis = 0.0
			elif lasse <= 0.0:
				poser(&"debout")
				_bouger(d.normalized() * minf(1.1, d.length() * 4.0), delta, d.length() > 1.3)
				return
		else:
			_dechu = false
			assis = siege and d.length() < 0.15
			_reprendre_pose()
	var face := cap
	if lien.voisin and not assis:
		var vers := lien.voisin.global_position - global_position
		face += clampf(angle_difference(cap, atan2(-vers.x, -vers.z)), -0.31, 0.31)
	if absf(angle_difference(rotation.y, face)) > 0.001:
		rotation.y = rotate_toward(rotation.y, face, delta * 1.65)
	_immobile(delta)


## Le joueur ou Barq est encore là où il se tenait.
func _place_prise() -> bool:
	return _poste_masque or Monde.heros.global_position.distance_squared_to(poste) < 1.7 or (Monde.barq != null and Monde.barq.global_position.distance_squared_to(poste) < 5.0)


func tramer(fondu: float) -> void:
	corps._drape.tramer(fondu)


func eviter_champ(champ: Champ) -> void:
	if not contourne:
		_detour = Vector3.ZERO
	contourne = false
	_poste_masque = false
	if global_position.distance_squared_to(Monde.heros.global_position) > 81.0:
		return
	if appele or etat == Etat.VENDEUR or etat == Etat.RANG or etat == Etat.VERS_RANG:
		return
	if etat == Etat.FLANEUR and _dechu:
		# La caméra a pu pivoter depuis son départ. Attendre également
		# si le chemin de retour traverse le cadre.
		_poste_masque = champ.ecart(poste).length_squared() < 1.21 or champ.ecart(global_position.lerp(poste, 0.5)).length_squared() < 0.81
	var e := champ.ecart(global_position)
	_distance = e.length()
	if _distance >= 1.4:
		return
	contourne = true
	_normal = e / _distance if _distance > 0.015 else champ.travers() * _fuite_cote
	if assis and _distance < MARGE:
		assis = false


func _se_degager(delta: float) -> bool:
	var avance := global_position - _ancrage
	avance.y = 0
	if avance.length_squared() > 0.0484:
		_ancrage = global_position
		_tentatives = 0
		_coince = 0.0
	else:
		_coince += delta
	if _coince > 1.12:
		_coince = 0
		_tentatives += 1
		# Signaler une impasse durable à la relève habituelle hors champ.
		if _tentatives >= 3:
			bloque = _tentatives
		_issue = lien.issue(self, _cap_marche, _issue)
		if _issue != Vector3.ZERO:
			_degagement = 1.06
		sans_but = true
	if _degagement <= 0:
		return false
	_degagement -= delta
	agent.velocity = _issue * 1.23
	_bouger(_issue * 1.23, delta, true)
	_cap_marche = rotation.y
	return true

func _suivre_chemin(delta: float) -> void:
	if etat == Etat.MARCHE and not appele and _se_degager(delta):
		return
	_depuis += delta
	if _depuis > PATIENCE:
		var peu := Vector2(global_position.x - _repere.x, global_position.z - _repere.z).length() < 0.6
		bloque = bloque + 1 if peu else 0
		_repere = global_position
		_depuis = 0.0
		if peu and etat == Etat.MARCHE:
			sans_but = true
	var reste := Vector2(agent.target_position.x - global_position.x, agent.target_position.z - global_position.z)
	if etat == Etat.VERS_RANG and reste.length() < 2.2:
		# Les derniers pas entre les rangs se font droit, sans que les voisins le repoussent.
		agent.avoidance_enabled = false
		if reste.length() < 0.12:
			se_mettre_en_rang()
			return
		_bouger(Vector3(reste.x, 0.0, reste.y).normalized() * minf(0.9, reste.length() * 4.0), delta, reste.length() > 0.4)
		return
	if agent.is_navigation_finished():
		if etat == Etat.MARCHE:
			if contourne:
				sans_but = true
				_bouger(_normal, delta, true)
				return
			etat = Etat.PAUSE
			attente = randf_range(1.5, 7.0)
			agent.avoidance_priority = 1.0
			poser(&"attendre")
		_immobile(delta)
		return
	var d := agent.get_next_path_position() - global_position
	d.y = 0.0
	var direction := d.normalized()
	if contourne and direction.dot(_normal) < 0.0:
		# Anticiper avant le freinage RVO et longer le segment en traversée.
		var tangente := Vector3(-_normal.z, 0.0, _normal.x)
		# Garder le côté choisi tant que le chemin traverse le champ.
		if tangente.dot(direction if _detour == Vector3.ZERO else _detour) < 0.0:
			tangente = -tangente
		_detour = tangente
		direction = direction.lerp(tangente, 1.0 - smoothstep(MARGE, 1.4, _distance)).normalized()
	if lien.repos <= 0 and not appele:
		lien.repos = randf_range(2.4, 6.8)
		lien.allure = randf_range(0.74, 1.32)
	var vitesse := 2.28 if lien.suivi > 0 else allure * lien.allure
	var voulu := atan2(-direction.x, -direction.z)
	# Anticiper le virage avec une foulée courte suivant l'arc du changement de cap.
	var angle := absf(angle_difference(_cap_marche, voulu))
	_cap_marche = rotate_toward(_cap_marche, voulu, 4.3 * delta)
	if angle > 0.16 and not contourne:
		direction = Vector3.FORWARD.rotated(Vector3.UP, _cap_marche)
		vitesse *= lerpf(1.0, 0.47, smoothstep(0.3, 1.9, angle))
	agent.velocity = direction * vitesse
	_bouger(_sure, delta, true)


func _bouger(v: Vector3, delta: float, tourner: bool) -> void:
	if _rues and not appele and etat != Etat.VERS_RANG and _degagement <= 0:
		v = _rues.longer(global_position, v, _fuite_cote)
	var plan := Vector3(velocity.x, 0.0, velocity.z).move_toward(v, 7.0 * delta)
	velocity = Vector3(plan.x, -1.0 if is_on_floor() else velocity.y - GRAVITE * delta, plan.z)
	move_and_slide()
	if tourner and get_position_delta().length_squared() > delta * delta * 0.015 and plan.length_squared() > 0.04:
		var but := atan2(-plan.x, -plan.z)
		rotation.y = rotate_toward(rotation.y, but, minf(6.5 * delta, absf(angle_difference(rotation.y, but)) * (1.0 - exp(-7.5 * delta))))
	var vraie := get_real_velocity()
	vraie.y = 0.0
	corps.animer(global_basis.inverse() * vraie, true, delta)


# ——— Réagir ———

## Quelqu'un vient sur lui : `v` sa vitesse, `large` l'espace qu'il prend, `horizon` l'avance avec laquelle on le voit (s).
func menacer(p: Vector3, v: Vector3, large: float, horizon: float, vif: float) -> void:
	if _fuite_reste > 0.0 or _retard >= 0.0 or etat == Etat.VENDEUR or etat == Etat.RANG:
		return
	var r := global_position - p
	if absf(r.y) > 2.0:
		return
	r.y = 0.0
	if assis:
		# Assis, on ne bouge pas pour si peu ; si quelqu'un insiste, on se lève et on le laisse passer.
		if r.length() > large + 0.25 or r.dot(v) < 0.2:
			return
		var tour := Engine.get_physics_frames()
		_presse = _presse + 1 if tour - _presse_tour < 4 else 0
		_presse_tour = tour
		if _presse < 20 and r.length() > large:
			return
		assis = false
		_presse = 0
	var l2 := v.length_squared()
	if l2 < 0.2:
		return
	var t := r.dot(v) / l2
	if t < -0.1 or t > horizon:
		return
	var cote := r - v * t
	var ecart := cote.length()
	if ecart > large:
		return
	var travers := Vector3(-v.z, 0.0, v.x).normalized()
	var sens := signf(travers.dot(cote)) if ecart > 0.12 else _fuite_cote
	var dir := travers * sens
	if _dernier_ecart > 0 and _cote_fixe.dot(dir) < -0.4:
		if ecart > 0.45 or t > 0.32:
			return
		dir = _cote_fixe
	# Un mur de ce côté : on passe de l'autre, ou bien on recule en biais.
	# On ne sonde que les murs et les objets : celui qui nous pousse n'est pas un mur.
	collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_PASSANTS
	if test_move(global_transform.translated(Vector3.UP * 0.1), dir * 0.6):
		if not test_move(global_transform.translated(Vector3.UP * 0.1), -dir * (large + ecart)):
			dir = -dir
			ecart = -ecart
		else:
			dir = (dir + v.normalized()).normalized()
	collision_mask = DECOR
	_cote_fixe = dir
	_dernier_ecart = 1.18
	_fuite = dir * vif
	_fuite_reste = clampf((large - ecart + 0.15) / vif, 0.2, 1.4)
	# Chacun son retard, mais plus personne n'attend quand c'est tout près.
	_retard = minf(randf_range(0.055, 0.21), maxf(t - _fuite_reste - 0.12, 0.0))
	voir(p + Vector3.UP * 1.6, randf_range(1.6, 3.0))


func _s_ecarter(delta: float) -> bool:
	if _retard >= 0.0:
		_retard -= delta
		if _retard >= 0:
			return false
	if _fuite_reste <= 0.0:
		return false
	_fuite_reste -= delta
	poser(&"debout")
	# Départ franc : on saute de côté, on ne glisse pas.
	velocity.x = lerpf(velocity.x, _fuite.x, 1.0 - exp(-16.0 * delta))
	velocity.z = lerpf(velocity.z, _fuite.z, 1.0 - exp(-16.0 * delta))
	_bouger(_fuite, delta, true)
	if _fuite_reste <= 0.0:
		_sure = Vector3.ZERO
		_cap_marche = rotation.y
		_dechu = etat == Etat.FLANEUR
		_depuis = 0.0
		lasse = maxf(lasse, randf_range(0.8, 1.8))
		if etat == Etat.PAUSE:
			poser(&"attendre")
	return true


## Pose les yeux quelque part pour un moment ; rien d'autre ne les détourne avant.
func voir(point: Vector3, duree: float) -> void:
	corps.regarder(point)
	_regarde = duree


func distrait() -> bool:
	return _regarde <= 0.0


func s_ecarte() -> bool:
	return _fuite_reste > 0.0 or _dechu
