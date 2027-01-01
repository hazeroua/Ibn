extends Node3D
## Le livre ne vit qu'en histoire. Les scènes et la rue lisent les mêmes fiches.
const Matin := preload("res://recit/matin.gd")
var matin: Matin
var deux := false
var suite := false
const Enquete := preload("res://recit/enquete.gd")
var enquete: Enquete
const Lieux := preload("res://recit/lieux.gd")
const Acteur := preload("res://recit/acteur.gd")
const Navigation := preload("res://recit/navigation.gd")
const Ecran := preload("res://ecrans/recit_ecran.gd")
const Mise := preload("res://recit/mise.gd")
const LIBRES := ["parler","suivre","prendre"]
const Course := preload("res://recit/course.gd")
const Etal := preload("res://recit/etal.gd")
var etal: Etal
var lieux := Lieux.new()
var donnees := {}
var etapes: Array
var etape: Dictionary
var index := -1
var id := ""
var h: Heros
var menu: Menu
var ecran: Ecran
var mise: Mise
var acteurs: Dictionary[String,Acteur] = {}
var rachid: Acteur
var course := Course.new()
var traces := {}
var fichier := ""
var zone: Area3D
var forme: CylinderShape3D
var proche := false
var demande := -1
var dialogue: Array
var ligne := -1
var temps := 0.0
var duree := 0.0
var bavardage := 0
var appel := 0
var retard := 0.0
var page := 0
var damas := preload("res://recit/passage.gd").new()
var prise := false
var axe := 0
var fin := false
var libre := false
var question := ""
var reponse := ""
var pret := false
var rappel := 0.0
var parole := ""
var temps_parole := 0.0
var position_prise := Vector3.ZERO
var approche := 0.0

func commencer(depart: String, livre: Menu) -> bool:
	h = Monde.heros as Heros
	if not h or not h.corps is CorpsAnime:
		return false
	menu = livre
	menu.recommencer.connect(_recommencer)
	menu.rejouer.connect(_rejouer)
	fichier = menu.sauvegarde
	for nom: String in ["mission1","mission2","personnages","prologue","serment","lecon","intrigues","rue","voix","ville"]:
		var contenu: Variant = Lieux.lire(nom)
		if contenu == null:
			return false
		donnees[nom] = contenu
	etapes = donnees.mission1.etapes
	if donnees.mission2.id!="m2" or donnees.mission2.etapes.is_empty() or not lieux.ouvrir(etapes):
		return false
	for intrigue: Dictionary in donnees.intrigues:
		if intrigue.id=="hamdan":
			question = intrigue.texte
	for e: Dictionary in donnees.mission2.etapes:
		if e.has("apres") and e.apres is Dictionary and e.apres.has("carton"):
			reponse = e.apres.carton.titre
	etal = Etal.new()
	add_child(etal)
	etal.installer(lieux.ville)
	var reseau := Navigation.new()
	add_child(reseau)
	reseau.installer(lieux)
	for nom: String in etapes[0].monde.acteurs:
		var a := Acteur.new()
		add_child(a)
		a.installer(nom,donnees.personnages[nom],reseau)
		acteurs[nom] = a
	rachid = acteurs.rachid
	for e: Dictionary in etapes:
		if e.type=="poursuite":
			course.preparer(h,lieux,e,acteurs)
	course.parole.connect(_dire)
	course.echec.connect(_noter)
	course.arrivee.connect(_suite)
	course.elan.connect(_elan)
	ecran = Ecran.new()
	add_child(ecran)
	ecran.installer(menu,donnees.personnages)
	mise = Mise.new()
	add_child(mise)
	mise.installer(h,acteurs)
	zone = Area3D.new()
	zone.collision_layer = Monde.COUCHE_ZONES
	zone.collision_mask = Monde.COUCHE_HEROS
	forme = CylinderShape3D.new()
	forme.height = 1.5
	var collision := CollisionShape3D.new()
	collision.shape = forme
	zone.add_child(collision)
	zone.body_entered.connect(_entrer)
	zone.body_exited.connect(_sortir)
	add_child(zone)
	demande = lire(depart)
	if demande>etapes.size() and not Monde.barq:
		return false
	process_physics_priority = 15
	pret = true
	return true

func lire(depart := "") -> int:
	traces = {}
	var demande_directe := _rang(depart)
	if demande_directe>=0:
		return demande_directe
	# Une étape inconnue ne doit pas écraser le signet.
	var f := ConfigFile.new()
	if not fichier.is_empty() and f.load(fichier)==OK:
		depart = str(f.get_value("chapitre","etape",""))
		var faits: Variant = f.get_value("chapitre","traces",{})
		if faits is Dictionary:
			traces = faits
	if depart=="m2_convaincre" and traces.has("joute_finie"):
		depart = "m2_tambours"
	if depart=="m2_porte" and traces.has("bab_jedid"):
		depart = "m2_revelation"
	return maxi(0,_rang(depart))

func _rang(depart: String) -> int:
	if depart=="fin":
		return etapes.size()
	for i in Matin.ETAPES.size():
		if Matin.ETAPES[i]==depart:
			return etapes.size()+1+i
	for i in etapes.size():
		if etapes[i].id==depart:
			return i
	return -1

func sauver() -> void:
	if fichier.is_empty():
		return
	var f := ConfigFile.new()
	f.set_value("chapitre","etape",id)
	f.set_value("chapitre","titre",donnees.mission2.titre if deux else donnees.mission1.titre)
	f.set_value("chapitre","traces",traces)
	if f.save(fichier)!=OK:
		push_warning("La partie n’a pas pu être enregistrée.")

func _noter(fait: String) -> void:
	traces[fait] = int(traces.get(fait,0))+1
	sauver()

func _recommencer() -> void:
	if h.etat!=Heros.Etat.A_PIED:
		ecran.objectif(menu.veille.INVITES[2 if h.etat==Heros.Etat.EN_SELLE else 3])
		return
	await get_tree().physics_frame
	ouvrir(index)

func _rejouer() -> void:
	if h.etat!=Heros.Etat.A_PIED:
		ecran.objectif(menu.veille.INVITES[2 if h.etat==Heros.Etat.EN_SELLE else 3])
		return
	await get_tree().physics_frame
	traces.clear()
	ouvrir(0)

func _suite() -> void:
	demande = index+1

func _poser(nom: String, cap: float) -> void:
	var p := lieux.points[nom]
	h.placer(p,cap)
	# Certains toits isolés ne figurent pas dans la grille de retour des rues.
	if absf(h.global_position.y-p.y)>.6:
		h.global_position = p+Vector3.UP*.045
		h.reset_physics_interpolation()
		h.camera.rejoindre(cap)

func ouvrir(i: int, reprise := true) -> void:
	damas.fermer()
	if suite:
		enquete.ranger(i<=etapes.size()+6)
	if deux:
		matin.sortir(i<=etapes.size())
		menu.chapitre_fini = false
		menu.veille.fermer()
	elif libre:
		menu.chapitre_fini = false
		menu.veille.fermer()
		zone.reparent(self,false)
		zone.collision_mask = Monde.COUCHE_HEROS
		zone.monitoring = true
		zone.body_entered.disconnect(_souvenir)
		zone.body_entered.connect(_entrer)
	demande = -1
	proche = false
	prise = false
	ligne = -1
	index = i
	temps = 0
	rappel = 0
	temps_parole = 0
	bavardage = 0
	appel = 0
	retard = 0
	page = 0
	mise.liberer()
	ecran.effacer()
	fin = i==etapes.size()
	libre = false
	deux = i>etapes.size()
	suite = i>etapes.size()+6
	if deux:
		if not matin:
			matin = Matin.new()
			matin.installer(self)
		etape = donnees.mission2.etapes[i-etapes.size()-1]
		id = etape.id
		if suite:
			if not enquete:
				enquete = Enquete.new()
				add_child(enquete)
				enquete.installer(self)
			enquete.ouvrir(reprise)
		else:
			matin.ouvrir(reprise)
		sauver()
		return
	etape = etapes[mini(i,etapes.size()-1)]
	id = "fin" if fin else etape.id
	etal.visible = id in ["m1_suivre","m1_distraction","m1_figues","m1_cri","m1_poursuite"]
	var monde := {}
	for j in mini(i+1,etapes.size()):
		if not etapes[j].has("monde"):
			continue
		var m: Dictionary = etapes[j].monde
		monde.merge(m.get("acteurs",{}),true)
		if m.has("heure") and (reprise or j==i):
			Heure.regler(m.heure)
	for nom: String in acteurs:
		var a := acteurs[nom]
		a.visible = monde[nom]!=null
		if a.visible and (reprise or etape.get("monde",{}).get("acteurs",{}).has(nom)):
			a.poser(monde[nom].ancre)
	if reprise or etape.get("scene","")=="serment" or id=="m1_distraction" or id=="m1_terrasse":
		var cap := lieux.cap(etape.reprise)
		if etape.reprise=="maison_terrasse":
			var d := lieux.points[etape.reprise]-rachid.global_position
			cap = atan2(d.x,d.z)
		_poser(etape.reprise,cap)
	sauver()
	if fin:
		mise.tenir()
		ecran.carton(reponse,question)
		return
	if etape.has("objectif"):
		ecran.objectif(etape.get("invite",etape.objectif))
	match etape.type:
		"cinematique":
			mise.tenir()
			if etape.scene=="prologue":
				if not damas.ouvrir(self,false): ecran.manuscrit(donnees.prologue.slice(0,4))
			else:
				# Assis côte à côte entre les deux marques de la terrasse.
				var a := lieux.points[etape.reprise]
				var b := lieux.points[etape.monde.acteurs.rachid.ancre]
				h.global_position = a.lerp(b,.265)
				rachid.global_position = b.lerp(a,.265)
				h.reset_physics_interpolation()
				rachid.reset_physics_interpolation()
				mise.assis = true
				h.rotation.y = lieux.cap(etape.reprise)+.038
				rachid.rotation.y -= .075
				_converser(donnees.serment)
		"parler":
			_zone(rachid.global_position,3.4)
		"suivre":
			rachid.partir(lieux.marche)
			_zone(lieux.points[lieux.marche.back()],etape.rayon)
			duree = 7
		"dialogue":
			_converser(etape.dialogue)
		"prendre":
			_zone(lieux.points[etape.ancre],2.8)
			rachid.regard(acteurs[etape.distrait].global_position+Vector3.UP*acteurs[etape.distrait].hauteur,1)
			rachid.corps.poser(&"parler")
			acteurs[etape.distrait].regard(rachid.global_position+Vector3.UP*rachid.hauteur,1)
		"poursuite":
			course.chutes = 0
			course.prises = 0
			course.commencer(0,not reprise)
			var vers := h.global_position-rachid.global_position
			h.camera.rejoindre(lieux.cap(etape.reprise) if reprise else atan2(vers.x,vers.z))

func _zone(p: Vector3, rayon: float) -> void:
	forme.radius = rayon
	zone.global_position = p+Vector3.UP*.88
	if h.global_position.distance_to(p)<rayon:
		_entrer(h)

func _entrer(n: Node3D) -> void:
	if deux:
		matin.entrer(n)
		return
	if n!=h or fin or ligne>=0 or prise:
		return
	proche = true
	if etape.type=="parler" or etape.type=="prendre":
		ecran.repere.hide()
		ecran.invite(("X   " if menu.manette_recit() else "E   ")+etape.get("invite",etape.objectif))
		ecran.objectif("",0)

func _sortir(n: Node3D) -> void:
	if deux and n==matin.b:
		matin.passage = false
	if n==h:
		if deux:
			matin.guide.lu = ""
		proche = false
		ecran.invite("")

func _converser(phrases: Array) -> void:
	mise.tenir()
	ecran.effacer()
	dialogue = phrases.duplicate()
	ligne = 0
	_phrase()

func _phrase() -> void:
	if ligne>=dialogue.size():
		if suite:
			enquete.apres_dialogue()
		elif deux:
			matin.apres_dialogue()
		else:
			_suite()
		return
	var p: Dictionary = dialogue[ligne]
	var choix: Array = p.get("choix",[])
	ecran.dire(donnees.personnages[p.qui].nom,p.texte,choix)
	if suite:
		enquete.phrase(p)
	elif deux:
		matin.cercle.phrase(p)
	else:
		mise.regard(p.qui,p.get("geste",""),ligne,lieux.points[lieux.ville.sortie] if id=="m1_cri" else Vector3.INF)
	duree = clampf(1.42+p.texte.length()*.057,2.1,7.0) if choix.is_empty() else INF
	if id=="m2_convaincre": duree *= .81

func avancer() -> void:
	if demande>=0 or libre or not pret:
		return
	if suite and enquete.avancer():
		return
	if fin:
		_sortie_libre()
	elif ligne>=0:
		if not ecran.encre.options.is_empty():
			var choix: Dictionary = ecran.encre.options[ecran.encre.selection]
			for autre: Dictionary in ecran.encre.options:
				if autre.has("trace"):
					traces.erase(autre.trace)
			if choix.has("trace"):
				traces[choix.trace] = 1
			sauver()
			var repliques: Array = choix.get("suite",[])
			for j in repliques.size():
				dialogue.insert(ligne+1+j,repliques[j])
		ligne += 1
		_phrase()
	elif deux:
		matin.action()
	elif id=="m1_prologue":
		page += 1
		if page==1 and not damas.film:
			ecran.manuscrit(donnees.prologue.slice(4))
		else:
			_suite()
	elif proche and h.etat==Heros.Etat.A_PIED:
		if etape.type=="parler":
			var marque := lieux.points[etape.reprise]
			if h.global_position.distance_to(marque)>.35:
				var vers := marque-rachid.global_position
				_poser(etape.reprise,atan2(vers.x,vers.z))
			_converser(etape.dialogue)
		elif etape.type=="prendre" and not prise:
			prise = true
			temps = 0
			ecran.effacer()
			if h.global_position.distance_to(lieux.points[etape.ancre])>1.35:
				_poser(etape.ancre,lieux.cap(etape.ancre))
			position_prise = h.global_position
			approche = maxf(.39,position_prise.distance_to(lieux.points.main)/2.25)
			mise.prendre(lieux.points.fruit)

func _input(e: InputEvent) -> void:
	if not pret or libre or get_tree().paused or demande>=0:
		return
	if suite and enquete.entree(e):
		get_viewport().set_input_as_handled()
		return
	if ligne>=0 and not ecran.encre.options.is_empty():
		var bas := int(e.is_action_pressed(&"ui_down") or e.is_action_pressed(&"reculer"))
		var haut := int(e.is_action_pressed(&"ui_up") or e.is_action_pressed(&"avancer"))
		var sens := bas-haut
		if e is InputEventJoypadMotion and e.axis==JOY_AXIS_LEFT_Y:
			var valeur := signi(roundi(e.axis_value))
			sens = valeur if axe==0 else 0
			axe = valeur
		if sens!=0:
			ecran.encre.selection = wrapi(ecran.encre.selection+sens,0,ecran.encre.options.size())
			ecran.encre.queue_redraw()
			get_viewport().set_input_as_handled()
			return
	var action: bool = e is InputEventKey and e.pressed and not e.echo and e.keycode==KEY_E
	action = action or (e is InputEventJoypadButton and e.pressed and e.button_index==JOY_BUTTON_X)
	if action or not h.is_physics_processing() and (e.is_action_pressed(&"ui_accept") or e.is_action_pressed(&"sauter")):
		avancer()
		get_viewport().set_input_as_handled()

func _dire(qui: String, phrase: String) -> void:
	if parole=="ibn":
		mise.ibn.exprimer()
	elif acteurs.has(parole):
		acteurs[parole].exprimer(&"repos")
	parole = qui
	temps_parole = 3.45
	ecran.dire(donnees.personnages[qui].nom,phrase,[],temps_parole)
	if qui=="ibn":
		mise.ibn.exprimer(&"parole")
	else:
		acteurs[qui].exprimer(&"parole")

func _elan(mode: int) -> void:
	if mode==0:
		ecran.invite("")
		return
	var courir: String = "RT" if menu.manette_recit() else etape.aide[0][0]
	var sauter: String = "A" if menu.manette_recit() else etape.aide[1][0]
	ecran.invite(courir if mode==1 else (sauter if mode==2 else courir+" + "+sauter))

func _suivre(dt: float) -> void:
	var d := h.global_position.distance_to(rachid.global_position)
	var rayon: float = etape.rayon
	var attendre := d>rayon-.35 or (retard>0 and d>rayon-1.5)
	var allure := Heros.MARCHE if d>rayon-1.5 else (Heros.COURSE if h.velocity.length()>3.6 else 2.7)
	if attendre:
		retard += dt
		rachid.regard(h.global_position+Vector3.UP*1.52,dt)
		if retard>7:
			retard = 0
			rachid.main.saluer("saluer",Vector3.ZERO)
			_dire(etape.pnj,etape.attendre[appel%etape.attendre.size()])
			appel += 1
			ecran.objectif(etape.objectif)
	else:
		if retard>0 and temps_parole<=0:
			rachid.corps.ne_plus_regarder()
		retard = 0
		duree -= dt
		if duree<0 and bavardage<etape.bavardages.size():
			var p: Dictionary = etape.bavardages[bavardage]
			_dire(p.qui,p.texte)
			duree = 3.4+p.texte.length()*.04
			bavardage += 1
	rachid.avancer(0.0 if attendre else allure,dt)
	mise.accompagner(rachid,dt)
	if proche and h.etat==Heros.Etat.A_PIED:
		var fin_marche := lieux.points[lieux.marche.back()]
		if rachid.termine or rachid.global_position.distance_to(fin_marche)<3 or h.global_position.distance_to(fin_marche)<6:
			_suite()
	if rachid.lent>1.8:
		rachid.poser(lieux.marche[maxi(0,rachid.indice-1)])
		rachid.partir(lieux.marche,rachid.indice)

func _physics_process(dt: float) -> void:
	if not pret:
		return
	if demande>=0:
		ouvrir(demande,index<0)
	temps += dt
	if damas.film:
		if damas.film.pas(dt): avancer()
		return
	if deux:
		if libre and id=="libre": enquete.fin.souvenirs(dt)
		if not libre:
			if suite:
				enquete.pas(dt)
			else:
				matin.avancer(dt)
		return
	if temps_parole>0:
		var autre := rachid if parole=="ibn" else acteurs[parole]
		mise.ibn.regarder(autre.global_position+Vector3.UP*autre.hauteur)
		autre.corps.regarder(h.global_position+Vector3.UP*1.54)
		temps_parole -= dt
		if temps_parole<=0:
			mise.ibn.exprimer()
			mise.ibn.ne_plus_regarder()
			autre.exprimer(&"repos")
			autre.corps.ne_plus_regarder()
	if libre:
		if rachid.global_position.distance_squared_to(h.global_position)<900:
			rachid.rester(dt)
		return
	if fin:
		if temps>6:
			_sortie_libre()
		return
	if not h.is_physics_processing() and not prise:
		mise.ibn.animer(Vector3.ZERO,true,dt)
	if etape.type=="poursuite":
		if h.etat==Heros.Etat.A_PIED:
			course.avancer(dt)
			ecran.retrouver(h.camera,rachid.global_position+Vector3.UP*(rachid.hauteur+.4),h.global_position.distance_to(rachid.global_position))
		return
	for nom: String in acteurs:
		var a := acteurs[nom]
		if a.visible and (a!=rachid or etape.type!="suivre"):
			a.rester(dt)
	if ligne>=0:
		duree -= dt
		if duree<=0:
			avancer()
	elif etape.type=="suivre":
		_suivre(dt)
	elif prise:
		var t := smoothstep(0,approche,temps)
		var precedent := h.global_position
		h.global_position = position_prise.lerp(lieux.points.main,t)
		h.rotation.y = lerp_angle(h.rotation.y,lieux.cap(etape.ancre),t)
		mise.ibn.animer(h.global_basis.inverse()*(h.global_position-precedent)/dt,true,dt)
		mise.prise.temps = clampf((temps-approche+.05)/1.06,0,1)
		if temps>approche+1.02:
			_noter(etape.indice)
			_suite()
	elif etape.type=="parler":
		rachid.regard(h.global_position+Vector3.UP*1.55,dt)
	if ligne<0 and not prise and etape.type in LIBRES and (not proche or etape.type=="suivre"):
		var point := lieux.points[etape.ancre] if etape.type=="prendre" else rachid.global_position
		var distance := h.global_position.distance_to(point)
		ecran.retrouver(h.camera,point+Vector3.UP*(1.16 if etape.type=="prendre" else rachid.hauteur+.4),distance)
		rappel += dt
		if rappel>16:
			ecran.objectif(etape.get("invite",etape.objectif),3)
			rappel = 0

func _sortie_libre() -> void:
	if Monde.barq:
		_suite()
		return
	libre = true
	mise.liberer()
	ecran.effacer()
	menu.chapitre_fini = true
	menu.veille.jouer()
	rachid.corps.poser(&"assis")
	for p: Dictionary in donnees.ville:
		if p.get("qui","")=="rachid" and p.get("si",{}).get("quand","")=="libre" and p.si.has("fait") and traces.has(p.si.fait) and p.has("t"):
			_dire(p.qui,p.t)
			break
	zone.collision_mask = Monde.COUCHE_PASSANTS
	zone.body_entered.disconnect(_entrer)
	zone.body_entered.connect(_souvenir)
	forme.radius = 3.8
	zone.reparent(h,false)
	zone.position = Vector3.UP*.9

func _souvenir(n: Node3D) -> void:
	if not n is PassantFoule or n.protege() or ecran.duree>0:
		return
	var metier := "gamin" if n.profil in [&"garcon",&"apprenti"] else (str(n.profil) if n.homme else "femme")
	for p: Dictionary in donnees.rue:
		if p.rue==metier and p.si.get("apres","")=="m1_serment" and traces.has(p.si.get("fait",p.si.get("preuve",""))):
			ecran.dire(donnees.voix[p.rue],p.t,[],4.5)
			n.voir(h.global_position+Vector3.UP*1.53,2.5)
			zone.set_deferred(&"monitoring",false)
			return
