extends Node3D
## L'enquête garde le même livre, les mêmes acteurs et le même signet que le matin.
const Lieux := preload("res://recit/lieux.gd")
const Acteur := preload("res://recit/acteur.gd")
const Cercle := preload("res://recit/cercle.gd")
const CLES := ["eau","feux","hommes"]
var r: Node
var h: Heros
var b: Barq
var c: Cercle
var debut_vue := Vector3.ZERO
var fin_vue := Vector3.ZERO
var duree_vue := 0.0
var invites: Array[String] = []
var p: Dictionary[String,Vector3]
var indices: Array
var mots: Dictionary
var fin := preload("res://recit/denouement.gd").new()
var dernier := false
var joute := preload("res://recit/joute.gd").new()
var camp := preload("res://recit/bivouac.gd").new()
var sites := PackedVector3Array()
var proches := PackedByteArray()
var zones: Array[Area3D] = []
var vise := 0
var active := -1
var lieu := -1
var ligne_du_carnet := -1
var carnet := false
var observer := false
var pause := false
var revelation := false
var temps := 0.0
var prochain := 0.0
var touches := ""
var impressions := 0
var marques: Node2D
var axe_vue := PhysicsRayQueryParameters3D.new()
var choix_carnet := ""
var depart_vue := Vector3.ZERO

func installer(recit: Node) -> void:
	r = recit
	h = r.h
	b = Monde.barq as Barq
	c = r.matin.cercle
	r.matin.guide.r = r
	r.matin.guide.h = h
	p = r.lieux.points
	indices = r.donnees.mission2.etapes[7].preuves
	mots = Lieux.lire("preuves")
	joute.installer(r,mots)
	add_child(fin)
	fin.installer(r)
	axe_vue.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_BETES | Monde.COUCHE_PASSANTS
	axe_vue.hit_from_inside = true
	add_child(camp)
	camp.installer(r.lieux)
	for id: String in ["gardienne","chef"]:
		var a := Acteur.new()
		r.add_child(a)
		var habit := {"profil":"mere","tenue":"foulard","variante":2} if id=="gardienne" else {"profil":"ancien","tenue":"burnous","variante":2}
		a.installer(id,r.donnees.personnages[id],r.rachid.reseau,habit)
		c.gens[id] = a
		a.hide()
	sites = PackedVector3Array([p.gardienne_puits,p.centre_foyers,p.chef_nomades,p.abd_salam,p.conteur])
	proches.resize(sites.size())
	for i in sites.size():
		var a := Area3D.new()
		var forme := CollisionShape3D.new()
		var rayon := CylinderShape3D.new()
		rayon.radius = Monde.LIEUX.campement_armee.z+25 if i==1 else (5.3 if i==4 else 4.65)
		rayon.height = 36 if i==1 else 6
		forme.shape = rayon
		a.collision_layer = 0
		a.collision_mask = Monde.COUCHE_HEROS | Monde.COUCHE_BETES
		a.add_child(forme)
		add_child(a)
		a.global_position = sites[i]+Vector3.UP
		a.body_entered.connect(_presence.bind(i,true))
		a.body_exited.connect(_presence.bind(i,false))
		zones.append(a)
	marques = preload("res://ecrans/recit_comptage.gd").new()
	r.ecran.cadre.add_child(marques)
	marques.camp = camp
	marques.hide()

func _presence(n: Node3D,i: int,oui: bool) -> void:
	var masque := 1 if n==h else (2 if n==b else 0)
	proches[i] = proches[i]|masque if oui else proches[i]&~masque

func _present(i: int) -> bool:
	return (proches[i] & (2 if h.monture==b else 1))!=0

func ranger(quitter := true) -> void:
	if dernier: fin.ranger()
	camp.hide()
	carnet = false
	observer = false
	revelation = false
	marques.hide()
	b.set_physics_process(true)
	r.rachid.hide()
	if quitter:
		for a in zones: a.monitoring = false
		proches.fill(0)

func ouvrir(reprise: bool) -> void:
	r.zone.collision_mask = 0
	r.matin.retour = ("Y   " if r.menu.manette_recit() else "F   ")+r.menu.veille.INVITES[2]
	r.matin.carton = false
	r.matin.sortie = false
	r.matin.guide.lu = ""
	for a: Acteur in r.acteurs.values(): a.hide()
	r.etal.hide()
	lieu = -1
	active = -1
	temps = 0
	pause = false
	ligne_du_carnet = -1
	dernier = r.id in ["m2_tambours","m2_armee","m2_tente","libre"]
	if dernier:
		fin.ouvrir(reprise)
		return
	touches = "X   " if r.menu.manette_recit() else "E   "
	choix_carnet = ("→   " if r.menu.manette_recit() else "Tab   ")+r.donnees.mission2.etapes[7].note
	for a in zones: a.monitoring = true
	var dehors: bool = r.id=="m2_revelation" or r.id=="m2_preuves"
	camp.visible = dehors or r.id=="m2_retour"
	c.ouvrir()
	invites.clear()
	for i in 3:
		var cle := touches if i!=1 else ("LB   " if r.menu.manette_recit() else "V   ")
		invites.append(cle+str(indices[i].invite))
	invites.append(touches+str(r.donnees.personnages.abd_salam.nom))
	invites.append(touches+str(r.donnees.mission2.etapes[9].invite))
	if reprise:
		var q: Array = r.lieux.ville.matin.dehors
		var point := Vector3(q[0],q[1],q[2])
		if r.id=="m2_convaincre":
			point = p.zitouna_place
		elif r.traces.has("halte") and r.id!="m2_revelation":
			point = r.traces.halte
		h.placer(point,PI if dehors else 0)
		b.global_position = p.barq_attache if r.id=="m2_convaincre" else h.global_position+Vector3.RIGHT*1.52
		b.rotation.y = PI if dehors else 0
		b.velocity = Vector3.ZERO
		b.reset_physics_interpolation()
	if h.monture==b: r.mise.ibn.poser(&"en_selle")
	if r.id=="m2_revelation":
		revelation = true
		_figer()
		depart_vue = b.global_position if h.monture==b else b.global_position.lerp(h.global_position,.5)
		var haut := Vector3.UP*(2.15 if h.monture==b else 1.37)
		r.mise.viser(depart_vue+Vector3(1.9,1.52,3.8),depart_vue+haut,42,3.6,.64)
		return
	if r.id=="m2_preuves":
		impressions = 0
		camp.vus.fill(0)
		camp.nombre = 0
		camp.duree = 0
		camp.complet = 0
		for i: int in r.traces.get("vus",[]):
			camp.vus[i] = 1
			camp.nombre += 1
		for id: String in r.etape.monde.acteurs:
			var a := c.gens[id]
			a.show()
			a.poser(r.etape.monde.acteurs[id].ancre)
		_suivante()
		if vise==-1:
			r._suite()
			return
	elif r.id=="m2_convaincre" or r.id=="m2_retour":
		for cle: String in CLES: r.traces[cle] = 1
		r.rachid.show()
		r.rachid.poser("duel_rachid")
		r.rachid.regard(p.conteur+Vector3.UP*1.4,1)
		if r.traces.has("joute_finie"):
			r._suite()
			return
		vise = 3 if r.id=="m2_retour" else 4
	_objectif()

func _suivante() -> void:
	var meilleur := INF
	vise = -1
	for i in 3:
		if r.traces.has(CLES[i]): continue
		var d := h.global_position.distance_squared_to(sites[i])
		if d<meilleur:
			vise = i
			meilleur = d

func _objectif() -> void:
	if vise>=0:
		r.ecran.objectif(indices[vise].nom if vise<3 else r.etape.objectif)
	prochain = temps+16

func _figer() -> void:
	if h.monture==b:
		b.conduire(Vector3.ZERO,false,false)
		b.set_physics_process(false)
	r.mise.tenir()
	c.montrer_ibn(true)
	r.ecran.effacer()
	r.matin.guide.lu = ""

func _rendre() -> void:
	c.montrer_ibn(false)
	r.mise.liberer()
	b.set_physics_process(true)
	if h.monture==b: r.mise.ibn.poser(&"en_selle")
	r.ecran.effacer()
	marques.hide()
	r.matin.guide.lu = ""
	r.ligne = -1

func _carnet() -> void:
	carnet = true
	_figer()
	var page := []
	for i in 3:
		page.append({"nom":indices[i].nom,"preuve":mots[CLES[i]],"prise":r.traces.has(CLES[i])})
	r.ecran.manuscrit(page)
	r.ecran.encre.titre = r.donnees.mission2.etapes[7].note
	r.ecran.encre.selection = ligne_du_carnet if ligne_du_carnet>=0 else mini(2,vise)
	r.ecran.encre.queue_redraw()

func entree(e: InputEvent) -> bool:
	if dernier: return false
	if revelation or observer or r.ligne>=0 or pause: return false
	var tab: bool = (e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_TAB) or (e is InputEventJoypadButton and e.pressed and e.button_index==JOY_BUTTON_DPAD_RIGHT)
	if tab:
		if carnet: avancer()
		else: _carnet()
		return true
	if carnet:
		var de := int(e.is_action_pressed(&"ui_down") or e.is_action_pressed(&"reculer"))-int(e.is_action_pressed(&"ui_up") or e.is_action_pressed(&"avancer"))
		if de:
			r.ecran.encre.selection = wrapi(r.ecran.encre.selection+de,0,3)
			r.ecran.encre.queue_redraw()
			return true
	return false

func avancer() -> bool:
	if dernier:
		fin.avancer()
		return true
	if revelation:
		revelation = false
		_rendre()
		r._suite()
	elif carnet:
		var choix: int = r.ecran.encre.selection
		carnet = false
		ligne_du_carnet = -1
		_rendre()
		if vise<3 and not r.traces.has(CLES[choix]): vise = choix
		if vise==-1: r._suite()
		else: _objectif()
	elif r.ligne>=0:
		if r.id=="m2_convaincre" and joute.etat=="defi":
			joute.repondre()
		else: return false
	elif not pause and lieu>=0 and not observer:
		if lieu==1: return true
		if lieu>=3 and h.etat!=Heros.Etat.A_PIED: return true
		active = lieu
		_figer()
		if lieu==4:
			joute.commencer()
		else:
			var vers := h.global_position-sites[lieu]
			if h.monture!=b: h.rotation.y = atan2(vers.x,vers.z)
			r._converser(r.etape.dialogue if lieu==3 else indices[lieu].dialogue)
	return true

func phrase(parole: Dictionary) -> void:
	if r.id=="m2_convaincre":
		joute.phrase(parole)
		return
	var moi: bool = parole.qui=="ibn"
	var yeux := h.global_position+Vector3.UP*1.53
	if h.monture==b:
		var s := c.mise.ibn.squelette
		yeux = s.to_global(s.get_bone_global_pose(s.find_bone("oeilG")).origin)
	# Quand Ibn est en selle, Barq porte la capsule de son cavalier.
	if moi and h.monture==b: axe_vue.exclude = [b.get_rid()]
	else: axe_vue.exclude = []
	var face := yeux-h.global_basis.z*2
	if active!=1:
		var id: String = "abd_salam" if active==3 else indices[active].pnj
		var a := c.gens[id]
		face = a.global_position+Vector3.UP*a.hauteur
		a.regard(yeux,1)
		a.corps.poser(&"ecouter" if moi else &"parler")
		a.exprimer(&"repos" if moi else &"parole")
		if not moi and parole.has("geste"):
			a.main.saluer(parole.geste,a.to_local(yeux)-Vector3.UP*1.44)
	r.mise.ibn.regarder(face)
	r.mise.ibn.exprimer(&"parole" if moi else &"repos")
	if h.monture!=b: r.mise.ibn.poser(&"parler" if moi else &"ecouter")
	var cible := yeux if moi else face
	var d := (face-yeux) if moi else (yeux-face)
	d.y = 0
	if d.length_squared()<.2 or moi and h.monture==b:
		d = -h.global_basis.z
	d = d.normalized()
	var cote := d.cross(Vector3.UP)*(1 if moi else -1)
	# Le premier plan situe le témoin. En arrivant par l'autre côté du
	# puits ou avec Barq devant soi, préférer l'épaule dégagée.
	var ouverture: bool = not moi and active!=3 and r.ligne==0
	var recul := 1.42 if ouverture else 1.0
	var de := cible+d*.92+Vector3.UP*.18
	for epaule: float in [1.,-1.,.51,-.51]:
		var place := cible+(d*1.97+cote*epaule*1.27)*recul+Vector3.UP*.13
		axe_vue.from = place
		axe_vue.to = cible
		var espace := get_world_3d().direct_space_state
		if not espace.intersect_ray(axe_vue).is_empty(): continue
		axe_vue.to -= Vector3.UP*.27
		if not espace.intersect_ray(axe_vue).is_empty(): continue
		de = place
		break
	r.mise.viser(de,cible-Vector3.UP*(.46 if ouverture else .34),43,5,.79)

func apres_dialogue() -> void:
	if r.id=="m2_convaincre":
		joute.suite()
		return
	_rendre()
	if r.id=="m2_retour":
		r._suite()
		return
	var preuve: Dictionary = indices[active]
	r.traces[preuve.indice] = 1
	if preuve.has("donne"):
		r.traces[preuve.donne.fait] = 1
		r.traces[preuve.donne.objet] = 1
	if active==1: r.traces.licol = 1
	else:
		var temoin := c.gens[preuve.pnj]
		temoin.exprimer(&"repos")
		temoin.corps.poser(&"debout")
	r.traces.halte = b.global_position if h.monture==b else h.global_position
	r.sauver()
	ligne_du_carnet = active
	active = -1
	lieu = -1
	_suivante()
	_carnet()

func _plan(dt: float) -> void:
	h.corps.animer(Vector3.ZERO,true,dt)
	if temps<3.6: return
	var camera := c.mise.camera
	var u := smoothstep(3.6,12.2,temps)
	# La caméra reste du côté de la plaine quand elle dépasse le linteau.
	var recul := minf(6+8*u,depart_vue.z-r.lieux.ville.matin.fin_porche-.56)
	var lieu_vue := depart_vue+Vector3(-1.5-3.5*u,2.9+14.1*u,-recul)
	camera.global_position = lieu_vue
	camera.look_at(depart_vue+Vector3(-40*u,2.6-.6*u,12+178*u))
	camera.fov = 52+10*u
	c.mise.reflet.hide()
	if temps>=12.2: avancer()

func _regarder(dt: float) -> void:
	if not observer:
		observer = true
		_figer()
		duree_vue = 0
		debut_vue = camp.centre+Vector3(119,24,29)
		debut_vue.y = maxf(debut_vue.y,Monde.hauteur(debut_vue.x,debut_vue.z)+5)
		fin_vue = camp.centre+Vector3(71,122,0)
		r.mise.viser(debut_vue,camp.centre+Vector3.UP*3.1,45,5,0)
		r.mise.mouvement.kill()
		marques.show()
	var vue := c.mise.camera
	var avant := camp.nombre
	duree_vue += dt
	var u := smoothstep(.83,3.8,duree_vue)
	if duree_vue<=3.9:
		vue.global_position = debut_vue.lerp(fin_vue,u)
		vue.look_at(camp.centre+Vector3.UP*3.1*(1-u))
		vue.fov = 45+27*u
	camp.compter(vue,dt)
	if duree_vue<=3.9 or avant!=camp.nombre:
		marques.queue_redraw()
	var mot := mini(2,int(camp.duree/2.5))
	if impressions!=mot+1:
		r.ecran.objectif(indices[1].textes[mot],4)
		impressions = mot+1
	if camp.nombre==camp.points.size():
		camp.complet += dt
		if camp.complet>.85:
			observer = false
			marques.hide()
			active = 1
			r._converser(indices[1].dialogue)

func _interrompre() -> void:
	observer = false
	impressions = 0
	var vus := []
	for i in camp.vus.size():
		if camp.vus[i]: vus.append(i)
	r.traces.vus = vus
	r.traces.halte = b.global_position if h.monture==b else h.global_position
	r.sauver()
	_rendre()

func pas(dt: float) -> void:
	if dernier:
		fin.pas(dt)
		return
	temps += dt
	if revelation:
		_plan(dt)
		return
	if carnet: return
	if vise>=3 and r.matin._priere():
		if not pause:
			pause = true
			lieu = -1
			_rendre()
			c.ranger()
			r.rachid.hide()
		return
	if pause:
		pause = false
		c.ouvrir()
		r.rachid.show()
		r.rachid.regard(p.conteur+Vector3.UP*1.4,1)
		_objectif()
	c.avancer(dt)
	if r.ligne>=0:
		if r.id=="m2_convaincre": joute.pas(dt)
		r.mise.ibn.animer(Vector3.ZERO,true,dt)
		r.duree -= dt
		if r.duree<=0: r.avancer()
		return
	if vise>=3 and h.global_position.distance_squared_to(p.duel_rachid)<3600:
		r.rachid.rester(dt)
	lieu = -1
	if vise<3:
		for i in 3:
			if not r.traces.has(CLES[i]) and _present(i):
				lieu = i
				break
	elif _present(vise):
		lieu = vise
	if lieu==1 and (Input.is_action_pressed(&"regarder") or camp.complet>0):
		_regarder(dt)
		return
	elif observer:
		_interrompre()
	if lieu>=0:
		r.ecran.repere.hide()
		r.matin.guide.invite(invites[lieu] if lieu<3 or h.etat==Heros.Etat.A_PIED else r.matin.retour)
	else:
		r.matin.guide.invite(choix_carnet if vise<3 and temps<7 else "")
		var cible := sites[vise]
		if vise==3 and h.global_position.z>p.bab_jedid.z:
			cible = p.bab_jedid
		r.matin.guide.indiquer(cible+Vector3.UP*2.35,0)
	if temps>prochain: _objectif()

