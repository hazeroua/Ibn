extends RefCounted
## Seules les entrées jouables sont accessibles depuis le signet.
const ETAPES := ["m2_matin","m2_lecon","m2_conteur","m2_envoi","m2_barq","m2_porte","m2_revelation","m2_preuves","m2_retour","m2_convaincre","m2_tambours","m2_armee","m2_tente","libre"]
const Acteur := preload("res://recit/acteur.gd")
const Cercle := preload("res://recit/cercle.gd")
var cercle := Cercle.new()
var guide := preload("res://recit/itineraire.gd").new()
var r: Node
var h: Heros
var b: Barq
var t: Dictionary
var p: Dictionary[String,Vector3]
var carton := false
var sortie := false
var attente := false
var bruit := 0.0
var remarque := false
var voix := 0.0
var crie := 0
var heure_en_attente := -1.0
var approche := false
var passage := false
var attente_monte := 0.0
var pause_lecon := -1
var dit := ""
var invite := ""
var monter := ""
var retour := ""
var anciens: Array[Acteur] = []

func installer(recit: Node) -> void:
	r = recit
	h = r.h
	b = Monde.barq as Barq
	t = r.lieux.ville.matin
	p = r.lieux.points
	cercle.installer(r)
	anciens.assign(r.acteurs.values())


func _point(v: Array) -> Vector3:
	return Vector3(v[0],v[1],v[2])

func ouvrir(reprise: bool) -> void:
	attente = false
	remarque = false
	pause_lecon = -1
	bruit = 0
	if reprise or r.id!="m2_porte" or dit!="ibn":
		voix = 0
	approche = false
	passage = false
	attente_monte = 0
	crie = 0
	sortie = false
	carton = false
	r.etal.hide()
	r.rachid.hide()
	var monde: Dictionary = r.donnees.mission2.etapes[0].monde
	for id: String in ["hamdan","garde"]:
		r.acteurs[id].visible = true
		if reprise or r.id=="m2_matin":
			r.acteurs[id].poser(monde.acteurs[id].ancre)
	if reprise or r.id=="m2_matin":
		heure_en_attente = monde.heure if _priere() else -1.0
		if heure_en_attente<0:
			Heure.regler(monde.heure)
		if r.id=="m2_matin" and not r.traces.has("jour_lecon"):
			r.traces.jour_lecon = Heure.jour+r.etape.jours
		if r.traces.has("jour_lecon"):
			Heure.jour = maxi(Heure.jour,int(r.traces.jour_lecon))
		if b:
			b.global_position = p[monde.barq]+Vector3.UP*.08
			b.rotation.y = r.lieux.cap(monde.barq)
			b.velocity = Vector3.ZERO
			b.reset_physics_interpolation()
		if r.id=="m2_porte":
			if r.traces.has("bab_jedid"):
				h.placer(_point(t.dehors),PI)
				if b:
					b.global_position = h.global_position+Vector3.RIGHT*1.6
					b.reset_physics_interpolation()
				_libre()
				return
			h.placer(_point(t.devant_barq),PI)
		else:
			r._poser(r.etape.reprise,r.lieux.cap(r.etape.reprise))
	cercle.ouvrir()
	cercle.ecole_visible(not _priere())
	guide.construire(r,reprise)
	_touches()
	r.zone.collision_mask = Monde.COUCHE_HEROS
	match r.id:
		"m2_matin":
			_carton(r.etape.carton.titre,r.etape.carton.sous)
			r._zone(p.lecon_place,r.etape.rayon)
		"m2_lecon":
			r._zone(p.lecon_place,1.24)
		"m2_conteur","m2_envoi":
			r._zone(cercle.gens[r.etape.pnj].global_position,5.25 if r.id=="m2_conteur" else 3.8)
		"m2_barq":
			if b:
				r._zone(b.global_position,Heros.PORTEE_MONTURE)
		"m2_porte":
			if h.monture==b and b:
				r.mise.ibn.poser(&"en_selle")
				if voix>0:
					r.mise.ibn.exprimer(&"parole")
					r.ecran.dire(r.donnees.personnages.ibn.nom,r.donnees.mission2.etapes[4].premier[0].texte,[],voix)
			r.zone.collision_mask = Monde.COUCHE_BETES
			r._zone(p[r.etape.ancre],r.etape.rayon)
	if not carton:
		r.ecran.objectif(r.etape.objectif)

func _touches() -> void:
	var manette: bool = r.menu.manette_recit()
	var touche := "Y   " if manette else "F   "
	monter = touche+r.donnees.mission2.etapes[4].apres
	retour = touche+r.menu.veille.INVITES[2]
	invite = ("X   " if manette else "E   ")+str(r.etape.get("invite",r.etape.objectif))

func _priere() -> bool:
	# Après la prière les fidèles peuvent rester assis tant qu'on les voit.
	# La classe, à l'écart des rangs, n'a pas à attendre leur disparition.
	return h.salle!=null and (h.salle.temps==PriereFoule.Temps.APPEL or h.salle.temps==PriereFoule.Temps.PRIE)

func _carton(titre: String,sous: String) -> void:
	carton = true
	r.temps = 0
	r.mise.tenir()
	r.ecran.carton(titre,sous)

func entrer(n: Node3D) -> void:
	if r.libre or r.ligne>=0:
		return
	if r.id=="m2_porte":
		if n==b:
			passage = true
	elif n==h:
		r.proche = true

func action() -> void:
	if carton:
		carton = false
		if sortie:
			_libre()
		else:
			r.mise.liberer()
			r.ecran.effacer()
			r.ecran.objectif(r.etape.objectif)
		return
	if attente or not r.proche or h.etat!=Heros.Etat.A_PIED or _priere():
		return
	match r.id:
		"m2_lecon":
			if not cercle.dedans(h.global_position) or remarque and voix>0:
				return
			r._poser("lecon_place",r.lieux.cap("lecon_place"))
			h.rotation.y = atan2(-cercle.axe.x,-cercle.axe.z)
			if remarque and cercle.babouches.chute<0:
				cercle.remarque()
			if pause_lecon>=0:
				r.mise.tenir()
				r.ecran.effacer()
				r.ligne = pause_lecon
				pause_lecon = -1
				if r.ligne>=2:
					cercle.asseoir()
				r._phrase()
			else:
				r._converser(r.donnees.lecon.slice(1) if remarque else r.donnees.lecon)
		"m2_conteur","m2_envoi":
			if r.id=="m2_conteur":
				# Même en arrivant derrière le tapis, Ibn écoute du côté du public.
				var place: Array = t.vers_conteur.back()
				var ici := Vector3(place[0],Monde.SOL_TUNIS,place[1])
				if h.global_position.distance_squared_to(ici)>.24: h.placer(ici,-PI*.5)
			var a: Node3D = cercle.gens[r.etape.pnj]
			var vers := h.global_position-a.global_position
			h.rotation.y = atan2(vers.x,vers.z)
			if r.id=="m2_envoi":
				cercle.gens.abd_salam.regard(h.global_position+Vector3.UP*1.54,1)
			r._converser(r.etape.dialogue)

func apres_dialogue() -> void:
	if r.etape.has("indices"):
		for indice: String in r.etape.indices:
			r.traces[indice] = 1
	r._suite()

func _libre() -> void:
	if b:
		b.set_physics_process(true)
	r.libre = true
	for a in anciens:
		a.hide()
	r.mise.liberer()
	if h.etat==Heros.Etat.EN_SELLE:
		r.mise.ibn.poser(&"en_selle")
	r.ecran.effacer()
	r.menu.chapitre_fini = true
	r.menu.veille.jouer()
	r.zone.collision_mask = 0
	cercle.ranger()

func sortir(retour_au_debut: bool) -> void:
	cercle.ranger()
	r.ecran.repere.modulate = Color.WHITE
	r.zone.collision_mask = Monde.COUCHE_HEROS
	if b and sortie:
		b.set_physics_process(true)
	if retour_au_debut:
		r.acteurs.hamdan.hide()
		r.acteurs.garde.hide()

func _silence() -> void:
	if r.ligne>=0:
		if r.id=="m2_lecon":
			pause_lecon = r.ligne
		r.ligne = -1
		r.mise.liberer()
		cercle.montrer_ibn(false)
		cercle.assis = false
		cercle.plans = ""
	cercle.ecole_visible(false)
	for a: Acteur in cercle.gens.values():
		if a.visible:
			a.exprimer(&"repos")
			a.corps.poser(&"debout")
			a.main.active = false
	r.ecran.effacer()
	guide.lu = ""
	voix = 0
	bruit = 0
	attente = true

func _rumeur(qui: String,texte: String) -> void:
	voix = 2.2 if qui=="abd_salam" else 4.5
	dit = qui
	r.ecran.dire(r.donnees.personnages[qui].nom,texte,[],voix)
	if qui=="ibn":
		r.mise.ibn.exprimer(&"parole")
	else:
		cercle.gens[qui].exprimer(&"parole")

func _pas(dt: float,dedans: bool) -> void:
	if not remarque and dedans and pause_lecon<0 and h.etat==Heros.Etat.A_PIED:
		var vite := Input.is_action_pressed(&"courir") and h.velocity.length_squared()>.4
		var saut := Input.is_action_just_pressed(&"sauter")
		bruit = clampf(bruit+dt*(1.1 if vite else -.96)+(1 if saut else 0),0,1)
		if bruit>=1:
			remarque = true
			cercle.remarque()
			_rumeur("abd_salam",r.donnees.lecon[0].texte)
	if remarque and voix>0:
		guide.invite("")
	else:
		_inviter()

func _inviter() -> void:
	if h.etat==Heros.Etat.EN_SELLE:
		guide.invite(retour)
	elif r.proche and h.etat==Heros.Etat.A_PIED:
		guide.invite(invite)
		r.ecran.repere.hide()
	else:
		guide.invite("")

func avancer(dt: float) -> void:
	if carton:
		if r.temps>4.5:
			action()
		return
	var position := h.global_position
	var dedans := cercle.dedans(position)
	cercle.babouches.montrer(dedans and h.etat==Heros.Etat.A_PIED)
	cercle.babouches.apres_pas()
	var priere := _priere()
	if not priere and heure_en_attente>=0:
		Heure.regler(heure_en_attente)
		heure_en_attente = -1
	if priere and not attente and (cercle.lecon or r.ligne>=0 or r.id=="m2_conteur" or r.id=="m2_envoi"):
		_silence()
	if attente:
		if priere:
			return
		attente = false
		cercle.ecole_visible(true)
		if cercle.rue:
			cercle.gens.bousaid.corps.poser(&"parler")
		r.ecran.objectif(r.etape.objectif)
	cercle.avancer(dt)
	for a in anciens:
		if a.visible and position.distance_squared_to(a.global_position)<1600:
			a.rester(dt)
	if r.ligne>=0:
		r.mise.ibn.animer(Vector3.ZERO,true,dt)
		r.duree -= dt
		if r.duree<=0:
			r.avancer()
		return
	if voix>0:
		voix -= dt
		if voix<=0:
			if dit=="ibn":
				r.mise.ibn.exprimer()
			else:
				cercle.gens[dit].exprimer(&"repos")
	guide.indiquer(guide.cible(),bruit if not remarque else 0)
	match r.id:
		"m2_matin":
			if r.proche and h.etat==Heros.Etat.A_PIED and position.x<cercle.ecole.x1:
				r._suite()
			elif not dedans and not priere and crie<r.etape.crieur.textes.size() and r.temps>1.5+crie*9 and voix<=0 and position.distance_to(p.conteur)<30:
				_rumeur(r.etape.crieur.qui,r.etape.crieur.textes[crie])
				crie += 1
		"m2_lecon": _pas(dt,dedans)
		"m2_conteur","m2_envoi": _inviter()
		"m2_barq","m2_porte": _cheval(dt)
	r.rappel += dt
	if r.rappel>17 and guide.lu.is_empty():
		r.ecran.objectif(r.etape.objectif,3)
		r.rappel = 0

func _cheval(dt: float) -> void:
	if not b:
		return
	if h.monture!=b:
		var distance := h.global_position.distance_to(b.global_position)
		guide.invite(monter if distance<Heros.PORTEE_MONTURE else "")
		if r.id=="m2_barq" and not approche and distance<7:
			approche = true
			_rumeur("ibn",r.etape.premier[0].texte)
		return
	guide.invite("")
	if r.id=="m2_barq":
		if not approche:
			approche = true
			_rumeur("ibn",r.etape.premier[0].texte)
		attente_monte += dt
		if attente_monte>.8:
			r._suite()
		return
	var q := b.global_position
	var seuil: Array = t.seuil
	if passage and absf(q.x-seuil[0])<t.largeur and q.z>t.fin_porche and q.z<=p.bab_jedid.z+2 and b.velocity.z>0:
		sortie = true
		r.traces.bab_jedid = 1
		r.sauver()
		b.conduire(Vector3.ZERO,false,false)
		b.set_physics_process(false)
		r._suite()
