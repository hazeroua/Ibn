class_name PassantFoule
extends CharacterBody3D
## Aucune vie calculée. `Foule` appelle `vivre` à chaque pas de physique, il ne tourne pas tout seul.
enum Etat { RESERVE, VENDEUR, FLANEUR, MARCHE, PAUSE, VERS_RANG, RANG }
const GRAVITE := 14.0
const DECOR := Monde.COUCHE_PASSANTS | Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_HEROS | Monde.COUCHE_BETES
const LOIN_SOUS_TERRE := Vector3(0.0, -300.0, 0.0)
## Sans avancer pendant ce temps, il change d'idée (s).
const PATIENCE := 2.5
const Croisements := preload("res://foule/croisements.gd")
const Rues := preload("res://foule/rues.gd")
var _rues: Rues
var sortie := preload("res://foule/circulation.gd").Sortie.new()
var geste := preload("res://foule/gestes/nuances.gd").new()
var lien := preload("res://foule/liens.gd").new()
var enfant := false
var local := false
var salle_locale: PriereFoule
var _dernier_ecart := 0.0
var _cote_fixe := Vector3.ZERO
var _cap_marche := 0.0
var sol_ecart := INF
var _ancrage := Vector3.ZERO
var _coince := 0.0
var _tentatives := 0
var _issue := Vector3.ZERO
var _degagement := 0.0
var coiffe: StringName
const MARGE := 0.88
var _frein := 0.0
var _attendre := false
@onready var _obstacle := NavigationObstacle3D.new()
var _proche := false
const Cap := preload("res://corps/cap_de_marche.gd")
var _petit_ecart := false
var pas_lateral := false
var _ecart := Cap.new()
var etat := Etat.RESERVE
var corps: CorpsAnime
var profil: StringName
var agent: NavigationAgent3D
var numero := 0
var metier := &""
var homme := false
var allure := 1.3
var place: PlaceFoule
var poste := Vector3.ZERO
var cap := 0.0
var assis := false
var siege := false
var sans_but := false
var bloque := 0
var appele := false
var rentre := false
var attente := 0.0
var _forme: CollisionShape3D
var _sure := Vector3.ZERO
var _axe := Vector3.ZERO
var _fuite := Vector3.ZERO
var _fuite_reste := 0.0
var _retard := -1.0
var _fuite_cote := 1.0
var _dechu := false
var retour_choc := false
var _repere := Vector3.ZERO
var _depuis := 0.0
var _regarde := 0.0
var lasse := 0.0
var _pose := &""
func preparer(n: int, options: Dictionary) -> void:
	numero = n
	metier = options.get("metier", &"")
	corps = preload("res://corps/couture/personne.gd").passant(n, options) as CorpsAnime
	preload("res://foule/gestes/donnees/foulee.gd").installer(corps)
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
	_forme.position.y = c.height * 0.5
	add_child(_forme)
	agent = NavigationAgent3D.new()
	agent.radius = 0.36
	agent.height = 1.8
	agent.neighbor_distance = 4.0
	agent.max_neighbors = 6
	agent.time_horizon_agents = 1.6
	agent.max_speed = 3.4
	agent.path_desired_distance = 0.9
	agent.target_desired_distance = 0.9
	agent.path_max_distance = 4.0
	agent.navigation_layers = 1
	agent.velocity_computed.connect(_sur_vitesse_sure)
	add_child(agent)
	_obstacle.radius = 0.37
	_obstacle.height = 1.8*corps.echelle
	_obstacle.avoidance_enabled = false
	add_child(_obstacle)
	ranger()
func _sur_vitesse_sure(v: Vector3) -> void:
	_sure = v
func protege() -> bool:
	return appele or etat==Etat.VERS_RANG or etat==Etat.RANG or corps.pose==&"priere" or is_in_group(&"orant")
func ranger() -> void:
	geste.effacer()
	# Une réapparition immédiate ne doit pas rejouer le geste qui vient de finir.
	lien.oublier()
	sortie.annuler()
	tramer(0.0)
	_obstacle.avoidance_enabled = false
	if place:
		place.quitter(self)
	place = null
	etat = Etat.RESERVE
	if local:
		geste.equiper(metier)
		local = false
		salle_locale = null
		agent.target_desired_distance = 0.9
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
	_ecart.liberer()
	corps.reinitialiser()
	corps.rang = false
	_frein = 0
	_petit_ecart = false
	_attendre = false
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
	sol_ecart = INF
	_tentatives = 0
	_coince = 0
	_degagement = 0
	_regarde = 0
	_dernier_ecart = 0
	_cote_fixe = Vector3.ZERO
	_fuite_reste = 0.0
	_retard = -1.0
	_dechu = false
	retour_choc = false
	lasse = randf_range(0.0, 3.0)
	corps.ne_plus_regarder()
func tenir(pl: PlaceFoule, p: Vector3, angle: float, est_assis: bool, sur_place := false) -> void:
	if not sur_place:
		paraitre(p, angle)
	else:
		if est_assis:
			global_transform = Transform3D(Basis(Vector3.UP, angle), p)
		velocity = Vector3.ZERO
		sans_but = false
	place = pl
	poste = p
	cap = angle
	assis = est_assis
	siege = est_assis
	etat = Etat.VENDEUR if pl.vendeur else Etat.FLANEUR
	agent.avoidance_enabled = false
	agent.avoidance_priority = 1.0
	if pl.vendeur:
		if not get_parent() is Foule or not (get_parent() as Foule).vie.postes.has(pl): geste.equiper(pl.metier)
		corps.travail = Corps.GESTES.get(pl.metier, &"vendre")
		corps.vente_assise = assis
		poser(&"assis" if assis else &"ecouter")
	else:
		_reprendre_pose()
	if not get_parent() is Foule or not (get_parent() as Foule).vie.postes.has(pl):
		geste.amorcer()
func _reprendre_pose() -> void:
	if assis:
		poser(&"assis" if place.au_sol else &"assis_siege")
	else:
		poser(&"attendre" if place.spectateur else &"ecouter")
func marcher_vers(p: Vector3) -> void:
	geste.partir()
	lien.tache = null
	lien.rompre(false)
	sortie.annuler()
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
func recueillir() -> void:
	_fuite_reste = 0
	_retard = -1
	_frein = 0
	_dechu = false
	retour_choc = false
	_degagement = 0
	_dernier_ecart = 0
	_regarde = 0
	_cote_fixe = Vector3.ZERO
	_sure = Vector3.ZERO
	lien.oublier()
	sortie.annuler()
	geste.effacer()
	geste.active = false
	geste._objet.visible = false
	corps.reinitialiser()
	tramer(0)
func aller_au_rang(p: Vector3, angle: float) -> void:
	recueillir()
	marcher_vers(p)
	etat = Etat.VERS_RANG
	poste = p
	cap = angle
func _partir(p: Vector3) -> void:
	agent.avoidance_enabled = _proche
	agent.avoidance_priority = 0.4 + 0.01 * (numero % Foule.RESERVE)
	agent.target_position = p
	_cap_marche = rotation.y
	lien.allure = randf_range(0.88, 1.16)
	lien.repos = randf_range(2.5, 6.0)
	_repere = global_position
	_depuis = 0.0
	poser(&"debout")
func se_mettre_en_rang() -> void:
	var salle := salle_locale if local else (get_parent() as Foule).priere
	if not salle.disponible(poste,cap,self):
		return
	salle.proteger(int(get_meta(&"rang")),Transform3D(Basis(Vector3.UP,cap),poste))
	etat = Etat.RANG
	corps.rang = true
	corps.reinitialiser()
	global_transform = Transform3D(Basis(Vector3.UP, cap), Vector3(poste.x, maxf(salle.nattes,global_position.y), poste.z))
	agent.avoidance_enabled = false
	velocity = Vector3.ZERO
	corps.ne_plus_regarder()
	poser(&"debout")
	# Un orant se tait : il ne compte plus dans la rumeur de la foule.
	remove_from_group(&"passant")
func quitter_le_rang(p: Vector3) -> void:
	var salle := salle_locale if local else (get_parent() as Foule).priere
	salle.liberer_place(self)
	add_to_group(&"passant")
	appele = false
	corps.rang = false
	geste.equiper(metier)
	marcher_vers(p)
func poser(nom: StringName) -> void:
	if not geste.permis(corps.travail if nom==&"travail" else nom): nom=&"attendre"
	if nom != _pose or corps.pose != nom:
		assis = nom == &"assis" or nom == &"assis_siege"
		if assis or nom == &"priere": geste.repos.annuler(corps)
		_pose = nom
		corps.poser(nom)
		if corps._marteau and geste._charge == &"marteler":
			corps._marteau.visible = true
			(corps._marteau.get_child(0) as MeshInstance3D).visibility_range_end = 0
func tete() -> Vector3:
	return global_position + Vector3.UP * (1.18 if assis else 1.58) * corps.echelle
func au_loin() -> bool:
	return not _proche and (etat==Etat.VENDEUR or etat==Etat.FLANEUR or ((etat==Etat.MARCHE or etat==Etat.PAUSE) and not local and corps.distance>18 and not agent.avoidance_enabled)) and not appele and not _dechu and _fuite_reste<=0 and _retard<0 and corps.equilibre._impact<=0 and not lien.partenaire and not sortie.autre and not corps.voisin
func vivre(delta: float) -> void:
	pas_lateral = false
	var reserve := protege()
	if lien.partenaire and (reserve or corps.equilibre._impact>0): lien.rompre()
	if not reserve and (corps.equilibre._proche or corps.equilibre._reprise>0) and Croisements.rattraper(self,delta):
		return
	_dernier_ecart -= delta
	_frein -= delta
	if not reserve:
		lien.temps(self,delta)
		if _regarde>0:
			_regarde -= delta
			if _regarde<=0 and not lien.voisin and not lien.partenaire:
				corps.ne_plus_regarder()
	lasse -= delta
	match etat:
		Etat.VENDEUR:
			_immobile(delta)
		Etat.FLANEUR:
			if not _s_ecarter(delta):
				_tenir_place(delta)
		Etat.PAUSE:
			if sortie.autre and sortie.avancer(self,delta): return
			if not appele and not lien.partenaire:
				attente -= delta
				sans_but = attente <= 0.0
			if lien.oriente > 0 and lien.partenaire:
				var vers := lien.partenaire.global_position - global_position
				rotation.y = rotate_toward(rotation.y, atan2(-vers.x, -vers.z), delta * 1.92)
			if not _s_ecarter(delta):
				if not appele and Vector2(velocity.x,velocity.z).length_squared()>0.01:
					_bouger(Vector3.ZERO,delta,false)
				else:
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
	corps.anticiper(Vector3.ZERO,delta)
	corps.animer(Vector3.ZERO, true, delta)
func _tenir_place(delta: float) -> void:
	var d := poste - global_position
	d.y = 0.0
	if _dechu:
		if _place_prise() and distrait() and place and place.gens.size() >= 2:
			var voisin := place.gens[0] if place.gens[0] != self else place.gens[1]
			voir(voisin.tete(), 0.62)
		if d.length() > 0.012 and _depuis < 4.0:
			_depuis += delta
			if _place_prise():
				_depuis = 0.0
			elif lasse <= 0.0:
				if corps.pose!=&"debout":
					corps.poser(&"debout")
				_bouger(d.normalized() * minf(1.1, d.length() * 6.0), delta, d.length() > 1.3)
				return
		else:
			_dechu = false
			assis = siege and d.length() < 0.15
			if retour_choc:
				poser(_pose)
			elif corps.pose==&"debout":
				_reprendre_pose()
			retour_choc = false
	var face := cap
	if lien.voisin and not assis:
		var vers := lien.voisin.global_position - global_position
		face += clampf(angle_difference(cap, atan2(-vers.x, -vers.z)), -0.31, 0.31)
	if absf(angle_difference(rotation.y, face)) > 0.001:
		rotation.y = rotate_toward(rotation.y, face, delta * 1.65)
	_immobile(delta)
func _place_prise() -> bool:
	return Monde.heros.global_position.distance_squared_to(poste) < 0.36 or (Monde.barq != null and Monde.barq.global_position.distance_squared_to(poste) < 5.0)
func tramer(fondu: float) -> void:
	corps._drape.tramer(fondu)
	# Un outil ne reste pas suspendu quand son porteur masque la caméra.
	geste._objet.transparency=fondu
	if geste.pincee: geste.pincee.transparency=fondu
	if corps._marteau: (corps._marteau.get_child(0) as MeshInstance3D).transparency=fondu
func proximite(distance2: float) -> void:
	var rayon := (9.0 if Reglages.qualite==0 else 12.0)+(2 if _proche else 0)
	_proche = distance2<rayon*rayon
	var mobile := etat==Etat.MARCHE or etat==Etat.VERS_RANG or _fuite_reste>0 or _dechu
	var active := mobile and _proche and etat!=Etat.RANG
	if active!=agent.avoidance_enabled:
		agent.avoidance_enabled = active
		_sure = Vector3.ZERO
	var fixe := _proche and not mobile
	if _obstacle.avoidance_enabled!=fixe:
		_obstacle.avoidance_enabled = fixe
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
		if lien.attendre_passage(self,delta): return true
		_issue = lien.issue(self, _cap_marche, _issue)
		if _issue != Vector3.ZERO:
			_degagement = 1.06
		sans_but = true
	if _degagement <= 0:
		return false
	_degagement -= delta
	_bouger(_issue * 1.23, delta, true)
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
	if etat == Etat.VERS_RANG and reste.length() < (2.9 if local else 2.2):
		# Les derniers pas entre les rangs se font droit, sans que les voisins le repoussent.
		agent.avoidance_enabled = false
		if reste.length() < 0.12:
			if not local or agent.target_position == poste:
				se_mettre_en_rang()
			return
		_bouger(Vector3(reste.x, 0.0, reste.y).normalized() * minf(0.9, reste.length() * 4.0), delta, reste.length() > 0.4)
		return
	if local and etat == Etat.MARCHE and reste.length() < 1.25:
		_bouger(Vector3(reste.x, 0, reste.y).limit_length(1.0), delta, reste.length() > 0.28)
		return
	if agent.is_navigation_finished():
		if etat == Etat.MARCHE:
			etat = Etat.PAUSE
			attente = randf_range(.27, 1.24)
			agent.avoidance_priority = 1.0
			poser(&"attendre")
		_immobile(delta)
		return
	var d := agent.get_next_path_position() - global_position
	d.y = 0.0
	var direction := d.normalized()
	if lien.repos <= 0 and not appele:
		lien.repos = randf_range(2.4, 6.8)
		lien.allure = randf_range(0.98, 1.17)
	var vitesse := 2.28 if lien.suivi > 0 else maxf(1.04,allure) * lien.allure
	if not appele and lien.suivi<=0: vitesse *= float(geste.style.VITESSE[geste.style.demarche])
	_bouger(lien.accorder(self,direction*vitesse),delta,true)
func _bouger(v: Vector3, delta: float, tourner: bool) -> void:
	var libre := not protege()
	var esquive := not tourner and _fuite_reste>0 and _retard<0
	if libre and _frein>0:
		v *= 0 if _attendre else 0.75
	if agent.avoidance_enabled:
		agent.velocity = v
		if not esquive and not _dechu and etat!=Etat.PAUSE and _degagement<=0:
			v = _sure if not _attendre or _frein<=0 else Vector3.ZERO
	if _rues and not local and libre and _degagement<=0 and not esquive and etat==Etat.MARCHE:
		v = _rues.longer(global_position,v,_fuite_cote)
	if _rues and libre:
		var salle := salle_locale if local else (get_parent() as Foule).priere
		if salle:
			v = salle.freiner(global_position,v,6)
	# Un contact avec le mur indique de quel côté repartir au pas suivant.
	if is_on_wall() and not esquive:
		var n := (get_wall_normal()*Cap.PLAN).normalized()
		if v.dot(n)<0:
			v = v.slide(n)
	if libre:
		corps.anticiper(v.normalized(),delta)
	pas_lateral = esquive and _petit_ecart
	var plan := v*minf(1.,_fuite_reste/delta) if pas_lateral else Cap.avancer(self,v,delta,esquive)
	_cap_marche = rotation.y
	velocity = Vector3(plan.x, -1.0 if is_on_floor() else velocity.y - GRAVITE * delta, plan.z)
	var avant := global_position
	var pas := maxf(1,delta/get_physics_process_delta_time())
	velocity *= pas
	move_and_slide()
	velocity /= pas
	if not protege():
		Croisements.retenir(self, avant, _fuite_reste > 0.0 or _dechu)
		corps.equilibre.contacts(corps,self,plan)
	var reel := (global_position-avant)/delta
	var trajet := reel*Cap.PLAN
	# Sur un pavé en pente, la récupération latérale de Jolt peut
	# dépasser le premier pas. Conserver son avance dans le cap.
	if etat==Etat.MARCHE and not esquive and not is_on_wall() and is_on_floor() and corps.equilibre._impact<=0:
		reel = lien.dans_le_cap(self,avant,reel,delta)
		trajet = reel*Cap.PLAN
	var sort := trajet.length_squared()>.0001 and trajet.dot(-global_basis.z)<.968*trajet.length()
	if (pas_lateral or sort) and corps.equilibre._impact<=0:
		pas_lateral = (pas_lateral or trajet.length()>plan.length()+.01) and _ecart.court(delta,trajet.length()*delta)
		# Décollé d'un mur ou d'un voisin : le remettre en place le figerait devant le cheval.
		if not pas_lateral and not (esquive and trajet.length()>plan.length()+.01):
			global_position = avant
			velocity = Vector3.ZERO
			reel = Vector3.ZERO
	else:
		_ecart.liberer()
	corps.animer(global_basis.transposed()*reel,is_on_floor(),delta)
## Quelqu'un vient sur lui : `v` sa vitesse, `large` l'espace qu'il prend, `horizon` l'avance avec laquelle on le voit (s).
func contourner(p: Vector3, v: Vector3, large: float, horizon: float, vif: float, pieton := false) -> void:
	if assis or protege() or corps.equilibre._impact>0 or (_dernier_ecart>0 and pieton) or _fuite_reste>0 or _retard>=0 or etat==Etat.VENDEUR:
		return
	var r := global_position - p
	if absf(r.y) > 2.0:
		return
	r.y = 0.0
	var relatif := v-velocity*Vector3(1,0,1)
	var l2 := relatif.length_squared()
	if l2 < 0.2:
		return
	var t := r.dot(relatif)/l2
	if t <= 0 or t > horizon:
		return
	var cote := r-relatif*t
	var ecart := cote.length()
	if ecart > large:
		return
	if ecart<0.66:
		corps.equilibre.effacer(corps,-r)
	if pieton:
		_frein = 0.25
		var ralenti := v-velocity*Vector3(0.75,0,0.75)
		if (r-ralenti*clampf(r.dot(ralenti)/maxf(0.01,ralenti.length_squared()),0,1.1)).length()>=0.75:
			return
	var travers := Vector3(-relatif.z,0,relatif.x).normalized()
	var sens := signf(travers.dot(cote)) if ecart > 0.12 else _fuite_cote
	var dir := travers * sens
	if _dernier_ecart>0:
		dir = _cote_fixe
	_attendre = false
	# Un mur de ce côté : on passe de l'autre, ou bien on recule en biais.
	# On ne sonde que les murs et les objets : celui qui nous pousse n'est pas un mur.
	collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_PASSANTS
	if test_move(global_transform.translated(Vector3.UP * 0.1), dir * 0.6):
		if _dernier_ecart<=0 and not test_move(global_transform.translated(Vector3.UP * 0.1), -dir * (large + ecart)):
			dir = -dir
			ecart = -ecart
		else:
			_attendre = true
			_frein = 0.32
			collision_mask = DECOR
			return
	collision_mask = DECOR
	_cote_fixe = dir
	_dernier_ecart = 1.0
	_axe = -global_basis.z*allure if pieton else Vector3.ZERO
	_fuite = dir * vif
	_fuite_reste = clampf((maxf(0.2,large - ecart + 0.13)) / vif, 0.2, 1.4)
	if not pieton:
		_fuite_reste += 0.095
	if pieton:
		_fuite_reste = clampf((0.79-ecart)*0.5/vif,0.17,0.34)
	_petit_ecart = _fuite_reste<.54 and (_fuite+_axe).length()*_fuite_reste<.37
	# Chacun son retard, mais plus personne n'attend quand c'est tout près.
	_retard = minf(randf_range(0.055, 0.21), maxf(t - _fuite_reste - 0.12, 0.0))
	voir(p + Vector3.UP * 1.6, randf_range(1.6, 3.0))
func _s_ecarter(delta: float) -> bool:
	if protege():
		return false
	if _retard >= 0.0:
		_retard -= delta
		if _retard >= 0:
			return false
	if _fuite_reste <= 0.0:
		return false
	poser(&"debout")
	_bouger(_fuite+_axe,delta,false)
	_fuite_reste -= delta
	if _fuite_reste <= 0.0:
		_sure = Vector3.ZERO
		_dechu = etat == Etat.FLANEUR
		_depuis = 0.0
		lasse = maxf(lasse, randf_range(0.8, 1.8))
		if etat == Etat.PAUSE:
			poser(&"attendre")
	return true
func voir(point: Vector3, duree: float) -> void:
	if protege():
		return
	corps.regarder(point)
	_regarde = duree
func distrait() -> bool:
	return _regarde <= 0.0
func s_ecarte() -> bool:
	return _fuite_reste > 0.0 or (_dechu and not retour_choc)
