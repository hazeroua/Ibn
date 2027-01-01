extends Node3D
## Sans option : lancer res://recit/outils/essai_recit.tscn 165
## --chapitre (ville, héros, récit) ou --monde (depuis le titre, avec tous les modules).
## Parties indépendantes : --contacts, --etapes, --echecs, --marche, --depart=1 à 10, --budget.
const Pilote := preload("res://recit/outils/pilote.gd")
const Recit := preload("res://recit/recit.gd")
var r: Recit
var h: Heros
var menu: Menu
var pilote := Pilote.new()
var erreurs := 0
var arguments := OS.get_cmdline_user_args()
var debut := Time.get_ticks_msec()
var avant := 0.0
var TEMPORAIRE := "user://essai_recit_%d.cfg" % OS.get_process_id()

func _ready() -> void:
	# La ville peut ajouter des enfants à la racine lors de son installation.
	await get_tree().process_frame
	if "--basse" in arguments:
		Reglages.qualite = 0
		Reglages.appliquer(false)
	if "--tente" in arguments:
		var essai_damas := preload("res://recit/outils/essai_tente.gd").new()
		await essai_damas.jouer_tente(self)
		voir(essai_damas.termine,"deux séquences complètes et secours")
		_verdict()
		return
	var depart := 0
	var nombre := 1
	var cavalier := 0
	for arg in arguments:
		if arg.begins_with("--depart="):
			depart = int(arg.trim_prefix("--depart="))
		if arg.begins_with("--cavalier="):
			cavalier = int(arg.trim_prefix("--cavalier="))
		if arg.begins_with("--nombre="):
			nombre = int(arg.trim_prefix("--nombre="))
	for arg in arguments:
		if arg.begins_with("--mur=") or arg in ["--armee","--fin","--chapitre4","--cout4"]:
			var dernier := preload("res://recit/outils/essai_fin.gd").new()
			await dernier.lot(self,arg,nombre)
			voir(dernier.fait,"suite complète")
			_verdict()
			return
		if arg in ["--aller3","--retour3","--route3","--joute","--reprises3","--budget3"] or arg.begins_with("--preuves="):
			var enquete := preload("res://recit/outils/essai_preuves.gd").new()
			await enquete.jouer(self,arguments.find(arg),1)
			voir(enquete.termine,"fin de l’essai")
			_verdict()
			return
	if cavalier>0 or "--matin" in arguments or "--lecon" in arguments or "--place" in arguments or "--monde2" in arguments or "--reprises2" in arguments or "--trajet2" in arguments or "--budget2" in arguments or "--priere2" in arguments:
		var second := preload("res://recit/outils/essai_matin.gd").new()
		await second.jouer(self,cavalier,nombre)
		_verdict()
		return
	if depart>0 or "--marche" in arguments:
		var piste := preload("res://recit/outils/piste.gd").new()
		add_child(piste)
		voir(await piste.courir(maxi(0,depart-1),nombre,"--marche" in arguments),"trajet")
		_verdict()
		return
	get_tree().physics_interpolation = false
	if "--monde" in arguments or "--retour" in arguments or "--balade" in arguments:
		await _monde()
		_verdict()
		return
	menu = Menu.new()
	menu.demonstration = true
	menu.sauvegarde = TEMPORAIRE
	add_child(menu)
	add_child((load("res://ville/ville.tscn") as PackedScene).instantiate())
	h = (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	add_child(h)
	menu.jouer()
	await pas(4)
	if "--budget" in arguments:
		var lieu := preload("res://recit/lieux.gd").new()
		lieu.ouvrir(lieu.lire("mission1").etapes)
		var cap := lieu.points.maison_terrasse-lieu.points.terrasse_rachid
		h.placer(lieu.points.maison_terrasse,atan2(cap.x,cap.z))
		await pas(300)
		avant = await _temps()
		print("Héros seul (triangles, surfaces) ",_geometrie(h.corps))
	r = (load("res://recit/recit.tscn") as PackedScene).instantiate() as Recit
	add_child(r)
	menu.en_recit = true
	voir(r.commencer("m1_prologue",menu),"chargement")
	if erreurs:
		_verdict()
		return
	await pas(4)
	voir(r.donnees.mission2.etapes.size()==14,"mission 2")
	_reflet()
	if "--budget" in arguments:
		await _budget()
	elif "--contacts" in arguments:
		await _contacts()
	elif "--etapes" in arguments:
		await _etapes()
	elif "--echecs" in arguments:
		await _echecs()
	elif "--chapitre" in arguments:
		await _chapitre()
	else:
		await _etapes()
		await _echecs()
		r.ouvrir(r.lire("m1_prologue"))
		await _chapitre()
	_verdict()

func _reflet() -> void:
	var heure := Heure.heure
	Heure.regler(Heure.COUCHER-.1)
	r.mise.reflet_du_jour(.84)
	voir(r.mise.reflet.visible,"appoint de jour")
	Heure.regler(Heure.COUCHER+.1)
	r.mise._process(0.)
	voir(not r.mise.reflet.visible,"extinction au coucher")
	r.mise.reflet_du_jour(1.03)
	voir(not r.mise.reflet.visible,"aucun appoint nocturne")
	Heure.regler(heure)

func voir(ok: bool, raison: String) -> void:
	if not ok:
		erreurs += 1
		print("Échec ",raison," ",h.global_position if h else Vector3.ZERO)

func _verdict() -> void:
	if r and FileAccess.file_exists(TEMPORAIRE):
		DirAccess.remove_absolute(TEMPORAIRE)
	print("VERDICT ", "OK" if erreurs==0 else "ÉCHEC", " · ",erreurs," défaut(s) · ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if erreurs==0 else 1)

func pas(n: int) -> void:
	for i in n:
		await get_tree().physics_frame

func _contacts() -> void:
	var controle := preload("res://recit/outils/contacts.gd").new()
	controle.installer(r)
	controle.detail = "--detail" in arguments
	menu._page.facteur = 1.26
	var numero := 0
	for nom: String in ["m1_terrasse","m1_terrasse","m1_terrasse","m1_distraction","m1_figues","m1_cri","m1_serment"]:
		r.ouvrir(r.lire(nom))
		if r.ligne<0:
			r.avancer()
		var tours := 0
		while r.id==nom and tours<4200:
			await pas(1)
			controle.mesurer(r)
			tours += 1
			if nom=="m1_terrasse" and tours==150:
				r.ecran.encre.selection = numero
				numero += 1
				r.avancer()
		voir(tours<4200,"durée de "+nom)
	print("Marge sous les mains ",controle.marges)
	print("Contrôle ",controle.passages," poses, marge bras ",controle.bras," ",controle.pire," mains ",controle.mains," contact ",controle.touche," peau ",controle.peau," bouche ",controle.bouche)
	for marge: float in controle.marges.values():
		voir(marge>.022,"mains au-dessus du texte")
	voir(controle.marges.size()==8,"chaque contrechamp")
	voir(controle.lignes<=2,"deux lignes au maximum")
	voir(controle.bras>=0 and controle.mains>=0,"traversée")
	voir(absf(controle.touche)<=.006,"paumes jointes")
	voir(absf(controle.peau)<.002,"contact des deux peaux")
	print("Distance des genoux ",controle.ecart_genoux," sommets teints ",r.rachid.teinture.touches)
	voir(r.rachid.teinture.touches>0,"tunique ocre")
	voir(controle.ecart_genoux>.17 and is_finite(controle.ecart_genoux),"genoux séparés")
	voir(controle.bouche<=.33,"voix basse")

func _etapes() -> void:
	menu.ouvrir()
	menu._action(3)
	voir(menu._page.choix.has("Abandonner"),"abandon accessible")
	menu._action(1)
	await pas(4)
	voir(not get_tree().paused and r.id=="m1_prologue","recommencer depuis la pause")
	for facteur: float in [1.0,1.26]:
		var encre := r.ecran.encre
		var taille := roundi(32*facteur)
		var objectif: String = r.etapes[r.lire("m1_suivre")].objectif
		var fonte: Font = encre.gras
		var combles := fonte.get_string_size(objectif,HORIZONTAL_ALIGNMENT_LEFT,-1,taille).x
		combles -= fonte.get_string_size(objectif.replace(" ",""),HORIZONTAL_ALIGNMENT_LEFT,-1,taille).x
		print("Largeur des espaces ",combles," px")
		voir(combles>objectif.count(" ")*4,"espaces de l’objectif")
		for debut_page: int in [0,4]:
			encre.facteur = facteur
			encre.page = r.donnees.prologue.slice(debut_page,debut_page+4)
			encre._manuscrit(false)
			print("Page ",debut_page/4+1," taille ",facteur," bas ",encre.bas_page)
			voir(encre.bas_page<=890,"marge du manuscrit")
	var reseau := r.rachid.reseau
	var trajet := NavigationServer3D.map_get_path(reseau.carte,r.lieux.points[r.lieux.course.front()],r.lieux.points[r.lieux.course.back()],true)
	print("Navigation des toits ",trajet.size()," points ",reseau.liens.size()," liens")
	voir(trajet.size()>1 and trajet[-1].distance_to(r.lieux.points[r.lieux.course.back()])<.45,"liens des toits")
	for i in r.etapes.size()+1:
		r.ouvrir(i)
		await pas(4)
		var attendu := r.id
		var place := h.global_position
		var lu := r.lire()
		voir(lu==i,"sauvegarde "+attendu)
		r.ouvrir(lu)
		await pas(6)
		voir(r.id==attendu and h.global_position.distance_to(place)<.4,"reprise "+attendu)
		print("Reprise ",attendu," ",place)
		if r.id=="m1_terrasse":
			for j in 3:
				r.traces.clear()
				r.ouvrir(i)
				if j==2:
					# Revenir au dialogue depuis un autre côté de la terrasse.
					pilote.commencer(h,r.lieux,["descente0"])
					while not pilote.conduire(1.0/60):
						await pas(1)
					pilote.relacher()
					voir(not r.proche and pilote.erreur.is_empty(),"détour sur la terrasse")
					pilote.commencer(h,r.lieux,["terrasse_rachid"])
					while not r.proche and not pilote.conduire(1.0/60):
						await pas(1)
					pilote.relacher()
					voir(r.proche,"retour sur la terrasse")
				r.avancer()
				_verifier_vue()
				if j==0:
					await _vivants(r.rachid.corps,r.mise.ibn)
				var choix: Dictionary = r.dialogue[0].choix[j]
				if j==2:
					var bouton := InputEventJoypadButton.new()
					bouton.button_index = JOY_BUTTON_DPAD_UP
					bouton.pressed = true
					r._input(bouton)
				elif j==1:
					var touche := InputEventKey.new()
					touche.pressed = true
					touche.keycode = KEY_DOWN
					r._input(touche)
				if j==2:
					var validation := InputEventJoypadButton.new()
					validation.button_index = JOY_BUTTON_A
					validation.pressed = true
					r._input(validation)
				else:
					r.avancer()
				voir(r.ecran.encre.texte==choix.suite[0].texte,"réponse "+str(j))
				if choix.has("trace"):
					voir(r.traces.has(choix.trace),"trace "+choix.trace)
				await _passer()
				voir(r.id=="m1_suivre","sortie du choix")
		elif r.id=="m1_figues":
			r.avancer()
			await pas(54)
			voir(r.mise.prise.active and not h.camera.corps_en_retrait,"geste visible")
			voir(r.mise.prise.ecart<.06,"main au fruit")
			print("Écart de prise ",r.mise.prise.ecart," m")
			await pas(40)
			voir(r.id=="m1_cri" and r.traces.has("figues"),"prise")
		elif r.ligne>=0:
			if r.id=="m1_distraction":
				await _vivants(r.rachid.corps,r.acteurs.hamdan.corps)
			elif r.id=="m1_serment":
				await _vivants(r.rachid.corps,r.mise.ibn)
			await _passer()
			voir(r.index==i+1,"suite "+attendu)
		elif r.fin:
			r.traces.lecture = 1
			r.avancer()
			voir(r.parole=="rachid" and r.temps_parole>0,"Rachid se souvient du livre")
			voir(r.libre and h.is_physics_processing(),"sortie libre")
			menu.ouvrir()
			menu._action(3)
			menu._action(1)
			await pas(4)
			voir(r.id=="m1_prologue" and r.traces.is_empty() and not r.libre,"rejouer après la fin")

func _tete(c: CorpsAnime) -> Transform3D:
	var s := c.squelette
	return s.get_bone_global_pose(s.find_bone("tete"))

func _vivants(un: CorpsAnime, autre: CorpsAnime) -> void:
	await pas(30)
	var avant := _tete(un)
	var ecoute := _tete(autre)
	await pas(25)
	voir(not _tete(un).is_equal_approx(avant),"locuteur immobile "+r.id)
	voir(not _tete(autre).is_equal_approx(ecoute),"auditeur immobile "+r.id)
	_verifier_vue()

func _passer() -> void:
	for i in 20:
		if r.ligne<0 or r.demande>=0:
			break
		_verifier_vue()
		r.avancer()
		await pas(2)
	await pas(2)

func _verifier_vue() -> void:
	var qui: String = r.dialogue[r.ligne].qui
	var cible := h.global_position+Vector3.UP*(.83 if r.mise.assis or r.deux and r.matin.cercle.assis else 1.53)
	if qui!="ibn":
		var a := r.matin.cercle.gens[qui] if r.deux else r.acteurs[qui]
		cible = a.global_position+Vector3.UP*(.83 if r.mise.assis or r.id=="m2_lecon" else a.hauteur)
	var rayon := PhysicsRayQueryParameters3D.create(r.mise.camera.global_position,cible,Monde.COUCHE_DECOR)
	rayon.hit_from_inside = true
	voir(get_world_3d().direct_space_state.intersect_ray(rayon).is_empty(),"champ bouché "+r.id+" "+qui)
	voir(r.mise.camera.is_position_in_frustum(cible),"hors cadre "+r.id+" "+qui)
	if qui=="ibn":
		var chair: MeshInstance3D = r.mise.ibn.squelette.get_node(^"Chair")
		voir(chair.cast_shadow!=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY and chair.transparency<.01 and chair.is_visible_in_tree(),"héros masqué "+r.id)

func _echecs() -> void:
	r.ouvrir(r.lire("m1_suivre"))
	await pas(1080)
	voir(h.global_position.distance_to(r.rachid.global_position)<=r.etape.rayon,"attente dans le rayon")
	voir(r.appel>0 and r.id=="m1_suivre" and r.ecran.repere.visible,"Rachid attend")
	r.ouvrir(r.lire("m1_poursuite"))
	for i in 750:
		if r.course.prises:
			break
		await pas(1)
	voir(r.course.prises==1 and r.traces.has("capture"),"le marchand rattrape le héros")
	voir(r.ecran.encre.texte==r.etape.piques.attrape[0],"pique après capture")
	print("Prise ",r.course.prises," ",r.acteurs.hamdan.global_position)
	var route := r.lieux.course.duplicate()
	pilote.commencer(h,r.lieux,route)
	pilote.manquer = 2
	for i in 550:
		if pilote.conduire(1.0/60):
			break
		await pas(1)
		if r.course.chutes:
			break
	pilote.relacher()
	voir(r.course.chutes==1 and r.traces.has("chute"),"saut manqué")
	voir(r.ecran.encre.texte==r.etape.piques.tombe[0],"pique après chute")
	print("Repli ",r.course.sur," ",h.global_position)
	voir(h.is_physics_processing() and h.global_position.distance_to(r.lieux.points[route[r.course.sur]])<.8,"retour sur le toit")
	for i in r.course.piste.size():
		var nom := r.course.piste[i]
		if nom in r.lieux.ville.replis:
			r.course.sur = i
			r.course.tomber()
			await pas(3)
			voir(h.global_position.distance_to(r.lieux.points[nom])<.7,"appui "+nom)
	voir(r.lire()==r.index and r.traces.has("chute") and r.traces.has("capture"),"mémoire")

func _chapitre() -> void:
	var controle := preload("res://recit/outils/contacts.gd").new()
	controle.installer(r)
	voir(r.id=="m1_prologue" and r.damas.film!=null,"entrée sous la tente")
	r.avancer()
	r.avancer()
	await pas(4)
	voir(r.id=="m1_terrasse","terrasse")
	r.avancer()
	await _passer()
	voir(r.id=="m1_suivre","bavardages")
	pilote.commencer(h,r.lieux,r.lieux.marche)
	var avance := 0.0
	while r.id=="m1_suivre":
		controle.mesurer(r)
		avance = maxf(avance,h.global_position.distance_to(r.rachid.global_position))
		pilote.vitesse = pilote.indice>=8
		if pilote.conduire(1.0/60):
			break
		await pas(1)
	pilote.relacher()
	await pas(4)
	print("Distance maximale en marche ",avance," contacts ",controle.pertes)
	voir(avance<=9,"avance de Rachid")
	print("Souk ",r.id," ",r.rachid.indice," ",r.rachid.global_position," ",pilote.erreur)
	voir(r.id=="m1_distraction","arrivée à l’étal")
	if erreurs:
		return
	await _passer()
	voir(r.id=="m1_figues" and r.proche,"figues")
	r.avancer()
	await pas(92)
	voir(r.id=="m1_cri","cri")
	await _passer()
	voir(r.id=="m1_poursuite","départ de la course")
	if erreurs:
		return
	var route: Array[String] = [r.lieux.ville.sortie,"impasse"]
	route.append_array(r.lieux.course)
	pilote.commencer(h,r.lieux,route)
	var appels := 0
	var dernier_appel := 0
	while r.id=="m1_poursuite":
		controle.mesurer(r)
		if r.course.indication>=2 and dernier_appel<2:
			appels += 1
		dernier_appel = r.course.indication
		if pilote.conduire(1.0/60):
			break
		await pas(1)
	pilote.relacher()
	await pas(5)
	print("Contacts de route ",controle.pertes," sur ",controle.passages," poses")
	voir(controle.pertes.is_empty(),"bras et mains en déplacement")
	print("Course ",r.id," ",pilote.indice," ",pilote.erreur," prises ",r.course.prises," chutes ",r.course.chutes," Rachid ",r.rachid.indice," ",r.rachid.global_position)
	voir(r.id=="m1_serment" and pilote.erreur.is_empty(),"toit du serment")
	voir(appels==pilote.sauts,"appel de chaque saut")
	voir(r.course.abandon and r.course.encourage==r.course.etape.encouragements.size(),"poursuivants et encouragements")
	await _passer()
	voir(r.fin and not r.question.is_empty(),"carton")
	r.avancer()
	if Monde.barq:
		await pas(5)
		voir(r.id=="m2_matin" and r.matin.carton,"trois jours plus tard")
	else:
		voir(r.libre and h.is_physics_processing() and r.lire()==r.etapes.size(),"monde libre de secours")

func _monde() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	if "--retour" in arguments:
		await get_tree().process_frame
		get_tree().root.add_child(jeu)
		get_tree().current_scene = jeu
	else:
		add_child(jeu)
	menu = jeu.get_node("Menu")
	menu.sauvegarde = TEMPORAIRE
	while menu._charge:
		await get_tree().process_frame
	h = Monde.heros
	voir(not jeu.has_node("Recit"),"pas de récit au titre")
	voir(menu._page.choix.has("Balade libre"),"choix de la balade")
	if "--balade" in arguments:
		var place := h.global_position
		menu._action(1)
		await pas(20)
		voir(not jeu.has_node("Recit") and not menu.en_recit,"récit endormi")
		voir(h.global_position.distance_to(place)<.4 and h.is_physics_processing(),"même départ")
		return
	menu._action(0)
	while get_tree().paused:
		await get_tree().process_frame
	await pas(5)
	r = jeu.get_node_or_null("Recit")
	voir(r!=null,"menu histoire")
	if r and "--retour" in arguments:
		var r_titre: String = r.donnees.mission1.titre
		r.ouvrir(r.lire("m1_cri"))
		menu.ouvrir()
		menu._action(3)
		menu._action(2)
		await get_tree().scene_changed
		jeu = get_tree().current_scene
		menu = jeu.get_node("Menu")
		menu.sauvegarde = TEMPORAIRE
		while menu._charge:
			await get_tree().process_frame
		h = Monde.heros
		voir(get_tree().paused and not jeu.has_node("Recit"),"abandon au titre")
		voir(menu._page.choix.front()=="Histoire" and menu._page.get("mission")==r_titre,"titre avec signet")
		menu._action(0)
		await pas(6)
		r = jeu.get_node_or_null("Recit")
		voir(r!=null and r.id=="m1_cri","reprise après abandon")
	elif r:
		await _chapitre()

func _temps() -> float:
	var mesures := PackedFloat64Array()
	for i in 9:
		var t := Time.get_ticks_usec()
		await pas(60)
		mesures.append((Time.get_ticks_usec()-t)/60000.0)
	mesures.sort()
	return mesures[4]

func _budget() -> void:
	r.ouvrir(r.lire("m1_terrasse"))
	await pas(120)
	var trois := Vector2i.ZERO
	for a in r.acteurs.values():
		trois += _geometrie(a)
	print("Trois acteurs, distances sur la terrasse ",trois.x," triangles, ",trois.y," surfaces. Avec le héros ",trois+_geometrie(h.corps))
	print("Temps médian par pas (ville et héros) ",avant," puis ",await _temps()," ms")
	r.ouvrir(r.lire("m1_figues"))
	r.avancer()
	await pas(30)
	var triangles := 0
	var appels := 0
	for n: GeometryInstance3D in r.etal.get_children():
		var d := r.mise.camera.global_position.distance_to(n.global_position)
		if n.visibility_range_begin<=d and d<n.visibility_range_end:
			appels += 1
			if n is MultiMeshInstance3D:
				var serie: MultiMesh = n.multimesh
				triangles += serie.mesh.surface_get_array_index_len(0)*serie.instance_count/3
			else:
				triangles += n.mesh.surface_get_array_index_len(0)/3
	print("Fruits supplémentaires au gros plan ",triangles," triangles, ",appels," surfaces")

func _geometrie(corps: Node3D) -> Vector2i:
	var total := Vector2i.ZERO
	for n: MeshInstance3D in corps.find_children("*","MeshInstance3D",true,false):
		if n.mesh and n.is_visible_in_tree():
			for i in n.mesh.get_surface_count():
				total.y += 1
				var table := n.mesh.surface_get_arrays(i)
				total.x += (table[Mesh.ARRAY_INDEX].size() if table[Mesh.ARRAY_INDEX]!=null else table[Mesh.ARRAY_VERTEX].size())/3
	return total
