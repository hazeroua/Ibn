extends Node3D
## Le même signet couvre le changement de jour et le retour dans la rue.
const Lieux := preload("res://recit/lieux.gd")
const Acteur := preload("res://recit/acteur.gd")
const Cercle := preload("res://recit/cercle.gd")
var r: Node
var h: Heros
var ami: Acteur
var c: Cercle
var p: Dictionary[String,Vector3]
var t: Dictionary
var pages: Array
var texte: Array
var arrivee: Array
var mule: Array
var trajet: Array[String] = []
var rues: Array
var rang := -1
var attente := 0.0
var reagissent := 0
var anciens: Array[Acteur] = []
var legende := {}
var deja := {}
var reste := 0.0
var parle: Acteur
var armee: Node3D
var dernier_appui: Vector3

func installer(recit: Node) -> void:
	r = recit
	h = r.h
	ami = r.rachid
	anciens.assign(r.acteurs.values())
	c = r.matin.cercle
	p = r.lieux.points
	t = r.lieux.ville.denouement
	texte = [r.donnees.prologue.front()]
	texte.append_array(Lieux.lire("tente"))
	pages = Lieux.lire("lecture")
	arrivee = Lieux.lire("arrivee")
	mule = Lieux.lire("mule")
	rues = t.vers_mur+t.montee
	for i in rues.size():
		var q: Array = rues[i]
		var cle := "mur_%d" % i
		p[cle] = Vector3(q[0],q[2] if q.size()>2 else Monde.SOL_TUNIS,q[1])
		trajet.append(cle)
	trajet.append("rempart_rachid")

func ranger() -> void:
	ami.hide()
	if armee:
		c.gens.erase("vieux")
		armee.hide()
		armee.queue_free()
		armee = null
	rang = -1
	r.zone.collision_mask = 0

func ouvrir(reprise: bool) -> void:
	r.zone.collision_mask = 0
	r.matin.carton = false
	r.matin.guide.lu = ""
	c.montrer_ibn(false)
	# Un signet rouvert dans une nouvelle partie garde le jour de la leçon.
	Heure.jour = maxi(Heure.jour,int(r.traces.get("jour_lecon",Heure.jour)))
	match r.id:
		"m2_tambours":
			if reprise and r.traces.has("appel_vu"):
				r._poser(r.etape.reprise,PI)
				ami.poser("ami_mur")
				_marche(true)
			else:
				if reprise: r._poser("orateur",0)
				c.ouvrir()
				ami.show()
				ami.poser("duel_rachid")
				c.gens.abd_salam.poser("appel_maitre")
				Heure.regler(r.etape.monde.heure)
				r.mise.tenir()
				c.montrer_ibn(true)
				reagissent = 0
				rang = 0
				_appel()
		"m2_armee":
			r._poser(r.etape.reprise,r.lieux.cap(r.etape.reprise))
			ami.poser("rempart_rachid")
			ami.show()
			r.mise.tenir()
			c.montrer_ibn(true)
			Heure.regler(Heure.COUCHER-.76)
			_film()
		"m2_tente":
			r.mise.tenir()
			if not r.damas.ouvrir(r,true): r.ecran.manuscrit(texte)
		"libre": _matin()

func _appel() -> void:
	var a := c.gens.auditeur1 if rang==0 else c.gens.abd_salam
	r.dialogue = r.etape.annonce
	r.ligne = rang
	var replique: Dictionary = r.dialogue[rang]
	r.ecran.dire(r.donnees.personnages[replique.qui].nom,replique.texte)
	var yeux := a.global_position+Vector3.UP*a.hauteur
	var ouest := yeux+Vector3(-8,3,1)
	var cible := h.global_position+Vector3.UP*1.52
	c.gens.auditeur1.exprimer(&"repos")
	if rang: c.gens.auditeur1.corps.poser(&"ecouter")
	a.regard(ouest if rang==0 else cible,1)
	a.corps.poser(&"parler")
	a.exprimer(&"parole")
	a.main.saluer("montrer",Vector3(.32,.33,-1))
	h.corps.regarder(yeux)
	ami.regard(ouest,1)
	# De l'avant du tapis, voir les premiers visages tourner à tour de rôle.
	var de := yeux+Vector3(-2.51,.19,2.95) if rang==0 else yeux+Vector3(1.13,.14,1.98)
	c.mise.viser(de,yeux-Vector3.UP*.38,46,5,.88)
	attente = 3.8

func _marche(reprise: bool) -> void:
	rang = -1
	r.ligne = -1
	if not reprise: r._noter("appel_vu")
	c.ranger()
	c.mise.liberer()
	r.ecran.effacer()
	r.ecran.objectif(r.etape.objectif)
	Heure.regler(r.etape.monde.heure)
	ami.show()
	ami.partir(trajet,t.vers_mur.size() if reprise else 0)
	var g = r.matin.guide
	g.points.clear()
	g.prochain = 0
	for nom in trajet:
		if nom!="rempart_rachid": g.points.append(p[nom])
	g._rejoindre()
	if reprise: g.prochain = t.vers_mur.size()
	r.zone.collision_mask = Monde.COUCHE_HEROS
	r._zone(p.rempart_ouest,r.etape.rayon)

func _monter(dt: float) -> void:
	if r.proche and h.etat==Heros.Etat.A_PIED and absf(h.global_position.y-p.rempart_ouest.y)<.65:
		dernier_appui = ami.global_position
		r._suite()
		return
	var guide = r.matin.guide
	var cible: Vector3 = guide.cible()
	guide.indiquer(cible,0)
	var distance := h.global_position.distance_to(ami.global_position)
	var allure := 5.85 if guide.prochain>=ami.indice else (0. if distance>7.5 else 5.45)
	ami.avancer(allure,dt)
	if allure==0 or ami.termine: ami.regard(h.global_position+Vector3.UP*1.5,dt)

func avancer() -> void:
	match r.id:
		"m2_tambours":
			if rang==0:
				rang = 1
				_appel()
			elif rang==1: _marche(false)
		"m2_armee": armee.avancer()
		"m2_tente":
			if r.matin.carton:
				r._suite()
			else:
				r.damas.fermer()
				var carton: Dictionary = r.etape.apres.carton
				r.matin._carton(carton.titre,carton.sous)

func pas(dt: float) -> void:
	match r.id:
		"m2_tambours":
			if rang<0:
				_monter(dt)
				return
			attente -= dt
			if reagissent<c.PLACE.size() and r.temps>.12*reagissent:
				var nom: String = c.PLACE[reagissent]
				reagissent += 1
				if nom!="auditeur1":
					var a := c.gens[nom]
					var ouest := a.global_position+Vector3(-6,4.2,1)
					if not nom in c.ENFANTS: a.corps.poser(&"ecouter")
					a.corps.regarder(ouest)
					a.exprimer(&"surprise")
			for i in reagissent:
				var nom: String = c.PLACE[i]
				if nom!="auditeur1" and not nom in c.ENFANTS:
					var a := c.gens[nom]
					a.rotation.y = rotate_toward(a.rotation.y,2.03,dt*2.7)
			c.avancer(dt)
			ami.rester(dt)
			h.corps.animer(Vector3.ZERO,true,dt)
			if attente<=0: avancer()
		"m2_armee":
			if armee: armee.pas(dt)
		"m2_tente":
			if r.matin.carton and r.temps>6: avancer()

func _matin() -> void:
	if not r.traces.has("jour_libre"): r.traces.jour_libre = Heure.jour+r.etape.jours
	Heure.jour = r.traces.jour_libre
	Heure.regler(r.etape.monde.heure)
	r._poser(r.etape.reprise,r.lieux.cap(r.etape.reprise))
	Monde.barq.global_position = p[r.etape.monde.barq]+Vector3.UP*.08
	Monde.barq.rotation.y = r.lieux.cap(r.etape.monde.barq)
	Monde.barq.velocity = Vector3.ZERO
	Monde.barq.reset_physics_interpolation()
	r.matin._libre()
	c.ouvrir()
	legende.clear()
	deja.clear()
	parle = null
	reste = 0
	for nom: String in ["bousaid","abd_salam","rachid","hamdan","garde","chef","gardienne"]:
		var a: Acteur = r.acteurs[nom] if r.acteurs.has(nom) else c.gens[nom]
		if not a.visible:
			a.poser(r.etape.monde.acteurs[nom].ancre)
			a.show()
		for q: Dictionary in r.donnees.ville:
			if q.qui!=nom or not q.has("t") or q.si.get("quand","")!="libre": continue
			if q.si.has("fait"):
				if r.traces.has(q.si.fait):
					legende[nom] = q.t
					break
			elif q.si.size()==1: legende[nom] = q.t
	c.gens.bousaid.corps.poser(&"parler")

func souvenirs(dt: float) -> void:
	c.avancer(dt)
	for a in anciens:
		if a.visible and h.global_position.distance_squared_to(a.global_position)<1600: a.rester(dt)
	if reste>0:
		reste -= dt
		if reste<=0:
			parle.exprimer(&"repos")
			parle.corps.ne_plus_regarder()
		return
	for id: String in legende:
		if deja.has(id): continue
		var a: Acteur = r.acteurs[id] if r.acteurs.has(id) else c.gens[id]
		if a.global_position.distance_squared_to(h.global_position)>10: continue
		deja[id] = true
		parle = a
		reste = 4.6
		a.regard(h.global_position+Vector3.UP*1.5,1)
		a.exprimer(&"parole")
		r.ecran.dire(r.donnees.personnages[id].nom,legende[id],[],reste)
		break

func _film() -> void:
	armee = preload("res://recit/arrivee.gd").new()
	add_child(armee)
	armee.installer(self)
