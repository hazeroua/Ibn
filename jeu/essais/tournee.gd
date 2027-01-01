extends EssaiBase
## Godot --fixed-fps 30 --path jeu res://essais/tournee.tscn -- --partie=1
## Même pas physique à chaque comparaison. Sans écran, aucun faux tirage.
const TAILLE := Vector2i(1600,900)
const U := Vector3.UP
const R := Vector3.RIGHT
const AV := Vector3.FORWARD
var debut := Time.get_ticks_msec()
var dossier := OS.get_environment("VUES")
var muet := DisplayServer.get_name()=="headless"
var partie := 0
var numero := 0
var jeu: Node
var h: Heros
var b: Barq
var f: Foule
@onready var cam := Camera3D.new()
var images: Array[Image] = []
var yeux := PackedVector3Array()
var acteur: PassantFoule
var choc := false

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-debut>159000:
		push_error("Délai dépassé après %d images"%numero)
		get_tree().quit(1)

func _derouler() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--partie="):
			partie = a.trim_prefix("--partie=").to_int()
	if partie<1 or partie>4 or (not muet and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK)):
		push_error("Indiquer --partie=1 à 4 et un dossier VUES accessible")
		get_tree().quit(1)
		return
	get_tree().physics_interpolation = false
	Engine.max_physics_steps_per_frame = 2
	get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	Reglages.qualite = 2
	Reglages.couleurs = 0
	Reglages.appliquer(false)
	Heure.set_process(false)
	Heure.jour = 1
	Heure.regler(10.5)
	jeu = preload("res://principal/principal.tscn").instantiate()
	jeu.set(&"reportage",true)
	var menu := jeu.get_node("Menu") as Menu
	menu.sauvegarde = ""
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	f = jeu.get_node("Foule")
	var jour := jeu.get_node("Lumiere") as Lumiere
	jour._meteo._graine.seed = GRAINE
	jour._temps = 0
	jour._tout_refaire(Heure.heure)
	f.hameaux._hasard.seed = GRAINE
	b._projections._hasard.seed = GRAINE
	b.corps.vie.hasard.seed = GRAINE
	while not f._pret:
		await get_tree().process_frame
	h.camera.set_process(false)
	h.camera.set_physics_process(false)
	h.camera.set_process_unhandled_input(false)
	if partie==4:
		h.camera.global_position = Vector3(18.65,14.17,-3.68)
		h.camera.global_rotation = Vector3(-.12,-PI/2,0)
		await ecrans(menu)
	menu.jouer()
	menu.veille.fermer()
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false):
		n.hide()
	cam.far = 4500
	cam.near = .035
	add_child(cam)
	cam.make_current()
	Monde.camera = cam
	seed(GRAINE)
	await pas(4)
	match partie:
		1: await gens()
		2: await mouvement()
		3: await ville()
		4: await dehors()
	controler(numero==[0,12,10,14,12][partie],"nombre de vues")
	print("Durée avant déchargement ",Time.get_ticks_msec()-debut," ms")
	finir()

func controler(ok: bool, raison: String) -> void:
	if not ok:
		_rates += 1
		printerr("ERREUR det-%d-%d case %d, "%[partie,numero+1,yeux.size()+1],raison)
	else:
		_bons += 1

func tirer_au_sort(liste: Variant) -> Variant:
	return liste[hasard.randi_range(0,liste.size()-1)]

func cadre(cible: Vector3, recul: Vector3, angle: float) -> void:
	cam.fov = angle
	cam.look_at_from_position(cible+recul,cible)
	cam.reset_physics_interpolation()

func libre(cible: Vector3, marge: float, sujets: Array) -> bool:
	var q := PhysicsRayQueryParameters3D.create(cam.position,cible,31)
	var sauf: Array[RID] = []
	for n: Node3D in sujets:
		if n is CollisionObject3D:
			sauf.append(n.get_rid())
	q.exclude = sauf
	q.hit_from_inside = true
	var touche := espace().intersect_ray(q)
	if touche.is_empty() or cible.distance_to(touche.position)<=marge:
		return true
	# Un même enclos contient plusieurs bêtes. Seule la forme visée est admise.
	var corps := touche.collider as CollisionObject3D
	return corps != null and corps.shape_owner_get_owner(corps.shape_find_owner(touche.shape)) in sujets

func preuve(cible: Vector3, sujets: Array=[], marge:=.04, largeur:=1.0) -> void:
	var vue := get_viewport().get_visible_rect()
	var e := cam.unproject_position(cible)/vue.size-Vector2(.5,.5)
	controler(cam.current and not get_tree().paused and cam.is_position_in_frustum(cible) and absf(e.x)<.49*largeur and absf(e.y)<.49,"hors cadre "+str(cible))
	controler(libre(cible,marge,sujets),"obstacle vers "+str(cible)+" depuis "+str(cam.position))
	for n: Node3D in sujets:
		controler(n.is_visible_in_tree(),"sujet caché "+str(n.name))
		if n is PassantFoule or n is Heros:
			controler(n.corps._drape.maille.is_visible_in_tree(),"maillage caché")

func saisir() -> void:
	# placer() rappelle rejoindre() même caméra arrêtée. Restaurer les ombres
	# et l'opacité avant le tirage de la caméra documentaire.
	if cam.current and h.camera._fondu>0.0:
		for m in h.camera._ombres:
			m.transparency = 0.0
			m.cast_shadow = h.camera._ombres[m]
		h.camera._fondu = 0
		h.camera.corps_en_retrait = false
	if partie==2:
		var maille: MeshInstance3D = h.corps._drape.maille
		controler(maille.transparency==0 and maille.cast_shadow!=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY,"héros effacé")
	yeux.append(get_viewport().get_camera_3d().global_position)
	if muet:
		return
	await RenderingServer.frame_post_draw
	var vue := get_viewport().get_texture().get_image()
	if not vue or vue.is_empty():
		controler(false,"pixels absents")
		return
	vue.convert(Image.FORMAT_RGB8)
	var taille := vue.get_size()
	var zone := Vector2i(mini(taille.x,roundi(taille.y*16./9)),mini(taille.y,roundi(taille.x*9./16)))
	vue = vue.get_region(Rect2i((taille-zone)/2,zone))
	vue.resize(TAILLE.x,TAILLE.y,Image.INTERPOLATE_LANCZOS)
	images.append(vue)

func publier(lieu: String, sujet: String, colonnes:=1) -> void:
	var nom := "det-%d-%d.jpg"%[partie,numero+1]
	var n := 1 if colonnes==1 else 2*colonnes
	controler(yeux.size()==n and (muet or images.size()==n),"tirage incomplet")
	if not muet and images.size()==n:
		var planche := images[0]
		if n>1:
			planche = Image.create_empty(1600,900,false,Image.FORMAT_RGB8)
			for i in n:
				var x := roundi(1600.*(i%colonnes)/colonnes)
				var w := roundi(1600.*(i%colonnes+1)/colonnes)-x
				images[i].resize(800,450,Image.INTERPOLATE_LANCZOS)
				planche.blit_rect(images[i],Rect2i((800-w)>>1,0,w,450),Vector2i(x,450 if i>=colonnes else 0))
		controler(planche.save_jpg(dossier.path_join(nom),.96)==OK,"écriture JPEG")
	print(nom," | ",lieu," | ",sujet," | caméra ",yeux)
	yeux.clear()
	images.clear()
	numero += 1

func ecrans(menu: Menu) -> void:
	for page: String in ["Titre","Pause","Carte","Livret des commandes"]:
		match page:
			"Pause":
				menu.jouer()
				await pas(4)
				menu.ouvrir()
			"Carte": menu.carte()
			"Livret des commandes":
				menu.retour()
				menu.reglages()
				menu._action(menu._page.choix.find("Commandes"))
		await pas(48)
		await get_tree().process_frame
		if page!="Carte":
			controler(menu._page.page==[Menu.Page.TITRE,Menu.Page.PAUSE,-1,Menu.Page.COMMANDES][numero],"page du livre")
		controler(get_tree().paused and menu.visible and (is_instance_valid(menu.atlas) if page=="Carte" else menu._colonne.visible),"écran absent")
		await saisir()
		publier("Livre",page)

# Comme film_mains et photos_foule_corps, placer des passants habillés
# de la fabrique à côté de la foule, sans changer l'horloge de celle-ci.
func _physics_process(dt: float) -> void:
	if acteur and acteur.visible:
		acteur.geste.avancer(dt)
		acteur.vivre(dt)
		choc = choc or acteur.corps.equilibre._impact>0

func figurant(profil: String, tenue: String, p: Vector3, cap:=0.0, objet:=&"") -> PassantFoule:
	if acteur:
		acteur.ranger()
	acteur = PassantFoule.new()
	f.add_child(acteur)
	acteur.preparer(hasard.randi_range(120,5000),{"profil":profil,"tenue":tenue,"variante":hasard.randi()%4})
	acteur.paraitre(p,cap)
	acteur.etat = PassantFoule.Etat.PAUSE
	acteur.attente = 30
	acteur.geste.style.objet = objet
	acteur.geste.equiper()
	acteur.poser(&"debout")
	acteur.geste.amorcer()
	controler(acteur.corps._fin and acteur.corps.get_meta("tenue")==tenue,"tenue "+tenue)
	return acteur

func os(c: CorpsAnime, nom: String) -> Vector3:
	var s := c.squelette
	return s.global_transform*s.get_bone_global_pose(s.find_bone(nom)).origin

func touche(action: StringName, enfoncee:=true) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = Entrees.TOUCHES[action][0]
	e.pressed = enfoncee
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func selle() -> void:
	var p := Vector3(300,Monde.hauteur(300,94)+.06,94)
	b._poser_a(p,0)
	h.placer(p-R*1.15,0)
	await pas(12)

func gens() -> void:
	var rue := Vector3(tirer_au_sort([110,120,130]),12,0)
	var p: PassantFoule
	for cas: Array in [["marchand","ceinte","", "repos, ceinture et manches"],["forgeron","tablier","","outil et poignet"],["porteuse","haik","panier","anses et drapé"],["ancien","ample","baton","prise du bâton"],["lettre","burnous","chapelet","doigts sur le chapelet"]]:
		p = figurant(cas[0],cas[1],rue,0,StringName(cas[2]))
		if numero==1:
			p.geste.equiper(&"forgeron")
			p.poser(&"marteler")
		cadre(rue+U,AV*1.4,42)
		await pas(24)
		# Position des mains au premier passage, indépendante des futures poses.
		var cible: Vector3 = rue+[Vector3(.28,.92,-.24),Vector3(.18,.93,-.37),Vector3(0,1.19,-.4),Vector3(.3,1.21,-.33),Vector3(-.23,1.19,-.3)][numero]
		var recul := Vector3(.48,.14,-.69)
		if numero>=2:
			recul = Vector3(-.53 if numero==4 else .53,.08,-1.27)
		await fixe("Rue est",cas[3]+" · "+cas[1],cible,recul,49 if numero>=2 else 39,[p])
	var bancs := (f.places+f._quartiers.foyers).filter(func(pl: PlaceFoule)->bool: return not pl.assis.is_empty() and pl.assis[0] and not pl.vendeur and not pl.au_sol and pl.gens.is_empty())
	var banc: PlaceFoule = tirer_au_sort(bancs)
	p = figurant("paysan","ceinte",banc.postes[0],banc.caps[0])
	p.tenir(banc,p.position,p.rotation.y,true)
	await fixe("Banc","assise, mains et genoux",p.global_transform*Vector3(0,.72,-.22),p.basis*Vector3(.58,.39,-1.05),43,[p],20)
	p = figurant("tisseuse","robe",rue)
	p.poser(&"assis")
	await fixe("Rue est","tailleur et plis",rue+U*.52,Vector3(.48,.45,-1.5),43,[p],26)
	p = figurant("mere","foulard",rue)
	await fixe("Rue est","profil, nuque et foulard",rue+U*1.52*p.corps.echelle,Vector3(.84,.03,.13),41,[p],20)
	p.ranger()
	h.placer(rue,0)
	touche(&"avancer")
	await pas(29)
	var doigt := rue+Vector3(.237,.69456,-.62486)
	touche(&"avancer",false)
	await fixe("Rue est","doigts en fin de pas",doigt,Vector3(.68,.07,-.24),38,[h],2)
	await fixe("Rue est","semelles et ombre de contact",rue+Vector3(0,.10554,-.70636),Vector3(.69,.12,-.49),33,[h])
	await selle()
	touche(&"monter")
	await pas(140)
	touche(&"monter",false)
	controler(h.monture==b,"rênes sans cavalier")
	await fixe("Champs","rênes entre les mains",Vector3(300,22.614,93.81),Vector3(.98,.33,-.28),36,[b,h])
	var salle := f.priere
	salle.appeler([])
	salle._depuis = 26
	await pas(24)
	for m in salle.meneurs:
		m.prier(20.55)
	var o: StaticBody3D = tirer_au_sort(salle.orants.filter(func(n: Node3D)->bool: return n.visible))
	controler(salle.temps==PriereFoule.Temps.PRIE,"prière inactive")
	await fixe("Mosquée","prière, passage accroupi et turban",o.global_transform*Vector3(0,.55,-.16),o.basis*Vector3(.86,.64,-1.19),52,[o],20)

func fixe(lieu: String, sujet: String, cible: Vector3, recul: Vector3, angle: float, sujets: Array=[], attente:=6, marge:=.04) -> void:
	cadre(cible,recul,angle)
	await pas(attente)
	await get_tree().process_frame
	if partie==1:
		if numero<5:
			var main := "mainG" if numero>=2 and acteur.geste._sens<0 else "mainD"
			preuve(os(acteur.corps,main),sujets)
			if numero>=2:
				controler(acteur.geste._objet.is_visible_in_tree() and acteur.geste._objet.mesh!=null,"prise absente")
				preuve(acteur.geste._objet.global_position,sujets)
			elif numero==1:
				controler(acteur.corps._marteau.is_visible_in_tree(),"marteau")
				preuve(acteur.corps._marteau.global_position,sujets)
		if numero in [5,6]:
			for main: String in ["mainD","mainG"]:
				preuve(os(acteur.corps,main),sujets)
		if numero==7:
			preuve(os(acteur.corps,"tete"),sujets)
		if numero==9:
			for pied: String in ["piedD","piedG"]:
				preuve(os(h.corps,pied),sujets,.10)
		if numero==8:
			preuve(os(h.corps,"index2D"),sujets)
		if numero==10:
			for main: String in ["mainD","mainG"]:
				preuve(os(h.corps,main),sujets)
	preuve(cible,sujets,marge)
	await saisir()
	publier(lieu,sujet)

# Trajectoires relevées une fois à 30 images/s. Conserver les mêmes
# coordonnées même si une allure ou une accélération change.
const RAILS := [
	[Vector3(108.9055,13.0273,0),Vector3(108.6522,13.0237,0),Vector3(108.3991,13.0114,-0.0003),Vector3(108.146,12.9996,-0.0006),Vector3(107.8927,12.9919,-0.0009),Vector3(107.6394,12.9913,-0.0008)],
	[Vector3(110.293,12.977,2.77),Vector3(109.9769,12.9918,2.7719),Vector3(109.6603,12.9916,2.7722),Vector3(109.5782,12.9881,2.7722),Vector3(109.5632,12.9873,2.7722),Vector3(109.5632,12.9873,2.7722)],
	[Vector3(109.0907,13.0773,2.8222),Vector3(108.994,13.079,2.8222),Vector3(108.9935,13.079,2.8222),Vector3(108.9935,13.079,2.8222),Vector3(109.0068,13.079,2.8222),Vector3(109.3395,13.0774,2.8222)],
	[Vector3(64.68,14.3102,64.0456),Vector3(64.68,14.5334,63.7697),Vector3(64.68,14.6471,63.4606),Vector3(64.68,14.8681,63.1905),Vector3(64.68,15.0953,62.8994),Vector3(64.68,15.161,62.599)],
	[Vector3(112.1764,13.3864,2.18),Vector3(111.9972,13.3864,2.18),Vector3(111.6972,13.3864,2.18),Vector3(111.3805,13.3864,2.18),Vector3(111.0638,13.3864,2.18),Vector3(110.7469,13.3864,2.1799)],
	[Vector3(112.6231,13.1112,2.0845),Vector3(112.4034,13.1127,2.0849),Vector3(112.2808,13.1141,2.1245),Vector3(112.243,13.1109,2.1666),Vector3(112.1736,13.1135,2.1554),Vector3(112.1241,13.1072,2.1238)],
	[Vector3(296.1,22.664,95.9),Vector3(296.1,22.664,95.9),Vector3(296.1,22.664,95.9),Vector3(296.1,22.664,95.9),Vector3(296.1,22.664,95.9),Vector3(296.1,22.664,95.9)],
	[Vector3(295.6047,22.3632,90.0338),Vector3(295.6075,22.4081,89.3701),Vector3(295.6083,22.4149,88.7042),Vector3(295.6083,22.299,85.4857),Vector3(295.6083,22.1798,84.1888),Vector3(295.6083,22.046,82.7236)],
	[Vector3(296.1083,21.9442,80.4729),Vector3(296.1083,21.9442,80.4729),Vector3(296.1083,21.9442,80.4729),Vector3(296.1083,21.9442,80.4729),Vector3(296.1083,21.9442,80.4729),Vector3(296.1083,21.9442,80.4729)],
]

func bande(nom: String, lieu: String, intervalles: Array, recul: Vector3, ordres: Dictionary={}) -> void:
	var cheval := numero>=6
	var debut_bande := h.position
	var haut := h.position.y
	for i in 6:
		for ordre: String in ordres.get(i,[]):
			touche(ordre.trim_prefix("-"),not ordre.begins_with("-"))
		await pas(intervalles[i])
		await get_tree().process_frame
		var acteurs := [b,h] if cheval else [h]
		if numero==4:
			haut = maxf(haut,h.position.y)
		if numero==5:
			acteurs.append(acteur)
		cadre(RAILS[numero][i]-recul,recul,72 if numero==4 else (57 if numero==5 else (48 if numero==3 else 42)))
		preuve(h.position+U*.84,acteurs,.04,.66)
		for articulation: String in ["tete","piedG","piedD"]:
			preuve(os(h.corps,articulation),acteurs,.15,.66)
		if numero==5:
			preuve(acteur.position+U,acteurs,.04,.66)
		if cheval:
			preuve(b.position+U*1.13,acteurs,.04,.66)
			if numero==7 and i in [0,5]:
				controler(absf(b._allure-(4. if i==0 else 9.))<.45,"allure "+str(b._allure))
		await saisir()
	match numero:
		0: controler(a_plat(h.position,debut_bande)>1,"marche")
		1: controler(h.velocity.length()<.1,"freinage")
		2: controler(h.basis.z.x<-.8,"demi-tour")
		3: controler(h.position.y-debut_bande.y>.55,"escalier "+str(h.position))
		4: controler(haut-debut_bande.y>.7 and h.is_on_floor(),"envol ou réception")
		5: controler(choc,"contact du passant")
		6: controler(h.monture==b and not h.passage.actif and h.etat==Heros.Etat.EN_SELLE,"montée")
		8: controler(h.monture==null,"descente")
	publier(lieu,nom,3)

const PATIO := Vector3(63.1,12,62.94)
const RUE := Vector3(112,12,0)

func mouvement() -> void:
	var rue := Vector3(tirer_au_sort([RUE.x,120,128]),RUE.y,0)
	h.placer(rue,PI/2)
	await pas(12)
	await bande("Marche de face","Rue est",[19,8,8,8,8,8],Vector3(-2.78,.17,0),{0:["avancer"]})
	await bande("Profil et arrêt","Rue est",[4,10,10,4,4,6],Vector3(0,.15,2.77),{3:["-avancer"]})
	touche(&"avancer")
	await pas(16)
	await bande("Demi-tour","Rue est",[2,6,6,6,6,12],Vector3(0,.25,2.82),{1:["-avancer","reculer"]})
	touche(&"reculer",false)
	h.placer(PATIO,0)
	await pas(12)
	await bande("Montée des marches","Patio",[18,10,10,10,10,10],Vector3(1.58,1.42,1.42),{0:["avancer"]})
	touche(&"avancer",false)
	h.placer(rue,PI/2)
	await pas(12)
	await bande("Saut, chute et réception","Rue est",[2,10,10,10,12,17],Vector3(.2,0,2.18),{0:["sauter","avancer"],1:["-sauter"]})
	touche(&"avancer",false)
	h.placer(rue+R*1.65,PI/2)
	figurant("porteur","ceinte",rue+AV*.11,-PI/2)
	await pas(12)
	await bande("Bousculade","Rue est",[22,6,6,6,8,14],Vector3(0,.22,2.14),{0:["avancer","courir"],3:["-avancer","-courir"]})
	acteur.ranger()
	await selle()
	var action := {0:["monter"],1:["-monter"]}
	await bande("Montée en selle","Champs",[8,33,18,18,16,39],Vector3(-3.9,.45,1.9),action)
	touche(&"avancer")
	await pas(5)
	touche(&"avancer",false)
	await pas(4)
	touche(&"avancer")
	await pas(85)
	await bande("Trot puis galop","Champs",[2,10,10,36,10,10],Vector3(-4.4,.17,-.65),{3:["courir"]})
	touche(&"courir",false)
	touche(&"avancer",false)
	await pas(82)
	await bande("Descente de selle","Champs",[8,29,18,19,21,37],Vector3(-3.9,.45,1.9),action)
	await metiers()

func metiers() -> void:
	for forge: bool in [true,false]:
		var metier := "cuivres" if forge else "epices"
		var etals := get_tree().get_nodes_in_group("etal").filter(func(n: Node)->bool: return n.get_meta("metier","")==metier)
		var pl := PlaceFoule.etal(tirer_au_sort(etals))
		var p := figurant("forgeron" if forge else "marchand","tablier" if forge else "ceinte",pl.postes[0],pl.caps[0])
		p.tenir(pl,p.position,p.rotation.y,false)
		var cible := p.global_transform*Vector3(0,1.17,-.29)
		cadre(cible,p.basis*Vector3(.55,.28,-1.92),44)
		await pas(18)
		if forge:
			p.poser(&"marteler")
		else:
			controler(p.geste.jouer(&"peser",1.62,4,cible),"pesée")
		var trajet := PackedVector3Array()
		for i in 6:
			await pas(14)
			await get_tree().process_frame
			preuve(cible,[p],.04,.33)
			controler(p.corps._marteau.is_visible_in_tree() if forge else p.geste._objet.is_visible_in_tree(),"outil absent")
			var poignet := os(p.corps,"mainD" if forge or p.geste._sens<0 else "mainG")
			preuve(poignet,[p],.08,.33)
			trajet.append(poignet)
			await saisir()
		var ecart := 0.
		for point in trajet:
			ecart = maxf(ecart,trajet[0].distance_to(point))
		controler(ecart>.03,"geste absent "+metier+" "+str(ecart))
	publier("Souk","Marteau en haut, pesée en bas, six instants espacés de 0,23 s",6)

func placement(a: PackedFloat32Array, i: int) -> Transform3D:
	return Transform3D(Basis(Vector3(a[i],a[i+4],a[i+8]),Vector3(a[i+1],a[i+5],a[i+9]),Vector3(a[i+2],a[i+6],a[i+10])),Vector3(a[i+3],a[i+7],a[i+11]))

# Les tissus n'ont pas toujours de solide. Sonder aussi le premier triangle
# des lots proches dans un petit faisceau autour du point documenté.
func surface(cible: Vector3, recul: Vector3, rayon: float, lot: String) -> void:
	var oeil := cible+recul
	var base_vue := Basis.looking_at(-recul,U)
	var candidats := []
	for parent: String in ["Quartiers","Decors","Bassin0","Bassin1","Bassin2"]:
		for n in jeu.get_node("Ville/"+parent).get_children():
			if n is MeshInstance3D and n.visible and n.visibility_range_begin==0 and n.cast_shadow!=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
				if (n.global_transform*n.get_aabb()).grow(rayon).intersects_segment(oeil,cible):
					candidats.append(n)
	# Les jarres du patio sont instanciées, hors des lots de maçonnerie.
	if lot=="jarres":
		for code: String in ["s618","s2130"]:
			var n := jeu.get_node("Ville/Series/"+code) as MultiMeshInstance3D
			var a := n.multimesh.buffer
			for i in range(0,a.size(),20):
				var t := placement(a,i)
				var inv := (n.global_transform*t).affine_inverse()
				var r := n.multimesh.mesh.generate_triangle_mesh().intersect_segment(inv*oeil,inv*cible)
				if r and n.is_visible_in_tree() and cible.distance_to(inv.affine_inverse()*r.position)<rayon:
					return
	var proche := INF
	var touche := ""
	for pas_x: float in [0.,-.45,.45]:
		for pas_y: float in [0.,-.35,.35]:
			var but := cible+base_vue*Vector3(pas_x,pas_y,0)*rayon
			var fin := but+oeil.direction_to(but)*rayon
			var distance := INF
			var premier := ""
			for n: MeshInstance3D in candidats:
				var inv := n.global_transform.affine_inverse()
				var r := n.mesh.generate_triangle_mesh().intersect_segment(inv*oeil,inv*fin)
				if r:
					var d := oeil.distance_to(n.global_transform*r.position)
					if d<distance:
						distance = d
						premier = "bassin" if String(n.get_parent().name).begins_with("Bassin") else String(n.name)
			var ecart := absf(distance-oeil.distance_to(but))
			if ecart<proche and premier.match(lot):
				proche = ecart
				touche = premier
	controler(proche<=rayon,"surface "+lot+" introuvable "+touche+" écart "+str(proche))

func ville() -> void:
	var toit := 24.6
	var z: float = tirer_au_sort([69.,86.])
	var s: float = tirer_au_sort([-1.,1.])
	var etal: float = tirer_au_sort([26.,50.])
	var fontaine: Array = tirer_au_sort(preload("res://ville/tunis_fontaines.gd").BASSINS)
	var haut: Array = tirer_au_sort([[-64.5,16.9,14.7],[-78.5,17.04,5.5],[138.5,16.4,28.5]])
	var jarre: float = 65+.7*hasard.randi_range(0,3)
	var lampe: float = tirer_au_sort([73.25,77.5,81.75])
	var y := toit+4.2-sin(PI*(lampe-69)/17)*1.1
	for v: Array in [
		["Serment","Drapeau et hampe",Vector3(-92.47,toit+4.78,z),Vector3(.34,.21,2.38),36,.26,"toile_*"],
		["Serment","Corde et lanterne",Vector3(-93.4,y-.18,lampe),Vector3(1.05,.14,.6),41,.21,"pres_307"],
		["Serment","Tapis, bord et ombre des coussins",Vector3(-90.56,toit+.04,76.4),Vector3(1.24,1.05,.42),41,.37,"pres_307"],
		["Ruelle","Linge suspendu",Vector3(74,15.77,-44.86),Vector3(1.2,.41,2.7),54,.94,"d16"],
		["Souk","Toile et attaches",Vector3(27.79,14.92,etal),Vector3(1.65,-.95,.72),50,.37,"toile_*"],
		["Souk","Bois de l’étal et épices",Vector3(26.52,12.88,etal),Vector3(1.33,.68,.5),42,.34,"pres_300"],
		["Maison","Vantail, penture et gond",Vector3(67+s*.9,13.25,49.12),Vector3(-s*1.14,.24,.52),42,.16,"pres_*"],
		["Patio","Jarres et raccord du sol au mur",Vector3(jarre,12.36,62),Vector3(.28,.29,-1.45),49,.41,"jarres"],
		["Patio","Nez, limon et ombres",Vector3(63.1,13.17,60.57),Vector3(.21,.98,2.21),42,.27,"pres_*"],
		["Pavillon","Angle et naissance des arcs",Vector3(-85.22,toit+1.87,81.58),Vector3(-1.28,.05,-1.85),52,.41,"pres_*"],
		["Bassin","Fontaine, eau et lèvre",fontaine[0]+U*fontaine[4]+R*(fontaine[3]-.12),Vector3(1.63,.93,.6),50,.48,"bassin"],
		["Jardins","Puits et bois",(jeu.get_node("Ville/Decors/d289") as Node3D).global_position+U*.88332642,Vector3(1.19,.47,2.92),48,.95,"d289"],
		["Médina","Raccords des toits vus d’en haut",Vector3(haut[0],haut[1],haut[2]),Vector3(1.4,6.1,1.8),57,1.45,"pres_*"],
		["Ruelle","Balai contre le mur et ombre",Vector3(73.31,12.52,-33.26),Vector3(1.61,.12,-.4),48,.44,"d1"]]:
		surface(v[2],v[3],v[5],v[6])
		await fixe(v[0],v[1],v[2],v[3],v[4],[],6,v[5])

func semis(nom: StringName, texte: String, centre: Vector3, distance: float) -> void:
	var plantes := jeu.get_node("Terre/Semis") as SemisTerre
	var a: PackedFloat32Array = plantes.semis.places[nom]
	var i := 12*(hasard.randi()%int(a.size()/12))
	var t := placement(a,i)
	var modele := plantes.flore.formes[nom][0] as Mesh
	var cote := Vector3(.26,.26,1).normalized()
	var oeil := centre+cote*distance
	var geo := modele.generate_triangle_mesh()
	var r := geo.intersect_segment(oeil,centre-cote*distance)
	controler(not r.is_empty(),"plante hors faisceau "+nom)
	var cible: Vector3 = t*r.get("position",centre)
	cadre(cible,t*oeil-cible,51)
	await pas(10)
	await get_tree().process_frame
	# Dans les tampons réellement envoyés, le palmier a une inclinaison
	# et une échelle corrigées par rapport à la donnée de semis.
	var e := plantes._especes[plantes.semis.places.keys().find(nom)]
	var trouve := false
	for k in e.portees.size():
		if not e.noeuds[k].is_visible_in_tree():
			continue
		var m := e.tampons[k]
		for j in range(0,e.tailles[k],12):
			if Vector3(m[j+3],m[j+7],m[j+11]).distance_to(t.origin)>.002:
				continue
			var inv := placement(m,j).affine_inverse()
			var hit := e.lots[k].mesh.generate_triangle_mesh().intersect_segment(inv*cam.position,inv*(t*(centre-cote*distance)))
			if hit:
				preuve(inv.affine_inverse()*hit.position,[e.noeuds[k]],.38)
				trouve = true
	controler(trouve,"instance absente "+nom)
	await saisir()
	publier("Campagne",texte)

func matiere(mail: Mesh, t: Transform3D, oeil: Vector3, but: Vector3, marge: float) -> void:
	var inv := t.affine_inverse()
	var r := mail.generate_triangle_mesh().intersect_segment(inv*oeil,inv*(but+oeil.direction_to(but)*marge))
	controler(not r.is_empty() and (t*Vector3(r.position)).distance_to(but)<marge,"surface manquante "+str(but))

func dehors() -> void:
	await semis(&"olivier_a","Olivier et feuilles",Vector3(.129,2.264,1.106),3.12)
	await semis(&"palmier_a","Couronne du palmier",Vector3(.229,10.53,-.104),5.65)
	await semis(&"muret","Muret entre champs",Vector3(-.058,.352,.023),2.4)
	var paille := jeu.find_child("PailleAire",true,false) as MeshInstance3D
	var centres: PackedVector3Array = paille.get_meta("centres")
	var meule: Vector3 = paille.global_transform*tirer_au_sort(centres)
	var piste := preload("res://terre/outils/piste.gd").new()
	var vers := Vector3(piste.centre.x,meule.y,piste.centre.y).direction_to(meule)
	matiere(paille.mesh,paille.global_transform,meule+vers.rotated(U,-.47)*5.7+U*3.35,meule+U,2.)
	await fixe("Trois Meules","Paille et village",meule+U,vers.rotated(U,-.47)*5.7+U*2.35,56,[paille],12,1.65)
	const Estive := preload("res://terre/estive.gd")
	var estive := jeu.get_node("Terre/Estive") as Estive
	var lot := estive._betes[3]
	var choisie: Transform3D = tirer_au_sort(lot.poses)
	var brebis: Transform3D = lot.global_transform*choisie
	var laine := brebis*Vector3(0,.52,.07)
	matiere(lot.multimesh.mesh,brebis,laine-brebis.basis.x*2.15+U*.21,laine,.74)
	await fixe("Pâturage du lac","Brebis",laine,-brebis.basis.x*2.15+U*.21,36,[lot,lot.capsules[lot.poses.find(choisie)]],10)
	var arches := jeu.get_node("Terre/Lieux/ArcadesLacTablier0") as MultiMeshInstance3D
	var indice := hasard.randi_range(0,arches.multimesh.instance_count-1)
	var pose := arches.global_transform*placement(arches.multimesh.buffer,12*indice)
	var arche := pose.origin
	matiere(arches.multimesh.mesh,pose,arche+Vector3(5,-2,12.6),arche+U*4.55,2.4)
	await fixe("Aqueduc","Deux étages d’arcades",arche+U*2,Vector3(5,-4,12.6),56,[arches],10,2.1)
	var eau := jeu.get_node("Terre/Mer") as MeshInstance3D
	var photos := preload("res://terre/outils/photos_eau.gd").new()
	var rive := photos._rive(Vector2(620,40),Vector2(-1,hasard.randf_range(-.3,.3)).normalized(),eau.position.y,304)
	photos.free()
	controler(rive.is_finite(),"rive absente")
	await fixe("Lac","Eau au bord de la rive",Vector3(rive.x,eau.position.y+.04,rive.y),Vector3(-3.2,1.23,.9),51,[eau],12)
	var x := -700.
	var z := 690.
	var oeil := Vector3(x,Monde.hauteur(x,z)+2.2,z)
	var sommet := Vector3(-1000,Monde.hauteur(-1000,1550)+2,1550)
	var crete := rayon(oeil,sommet)
	if crete:
		sommet = crete.position+U*.35
	controler(not crete.is_empty() and oeil.distance_to(sommet)>180,"vue du djebel trop courte")
	await fixe("Route du djebel","Piste, montagnes et ciel",sommet,oeil-sommet,76,[],12)
