extends "res://recit/outils/photos_recit2.gd"
## Les plans du récit, avec leur caméra et leurs gestes. Aucun signet écrit.
const Cadre := preload("res://recit/outils/cadre.gd")
var enquete: Recit.Enquete
const Champ := preload("res://recit/outils/cadre_fin.gd")

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-debut>170000:
		push_error("Délai des huit vues dépassé")
		get_tree().quit(1)

func _reportage() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	add_child(jeu)
	var menu: Menu = jeu.get_node("Menu")
	while menu._charge: await get_tree().process_frame
	menu.sauvegarde = ""
	await jeu.ouvrir_histoire("m2_tambours")
	while get_tree().paused: await get_tree().process_frame
	r = jeu.get_node("Recit")
	h = Monde.heros as Heros
	while not r.enquete: await get_tree().process_frame
	enquete = r.enquete
	await _rumeur()
	if vues==0:
		# Deuxième départ si le premier rendu a pris toute la réplique.
		r.ouvrir(r.index)
		await _rumeur()
	if vues==0:
		push_error("La rue n'a pas pu être photographiée.")
		get_tree().quit(1)
		return
	r.ouvrir(r.lire("m2_armee"))
	var film: Node = enquete.fin.armee
	await _defiler(film,.65)
	var troupe: Node = film.troupe
	await _prendre(2,film.plan==0 and Champ.tester(film))
	r.avancer()
	await _defiler(film,3.08)
	await _prendre(4,film.plan==1 and Champ.tester(film))
	r.avancer()
	r.avancer()
	await _defiler(film,2.94)
	await _prendre(3,film.plan==3 and troupe.nombre>1500 and troupe.is_visible_in_tree() and Champ.tester(film))
	for i in 12:
		if film.plan>=7: break
		r.avancer()
	await _defiler(film,1.95)
	await _prendre(5,film.plan==7 and Champ.tester(film))
	for i in 19:
		if r.demande>=0: break
		r.avancer()
	while r.id=="m2_armee": await get_tree().process_frame
	await _attendre(.47)
	await _prendre(6,r.id=="m2_tente" and not r.matin.carton)
	r.avancer()
	await _attendre(1.04)
	await _prendre(7,r.matin.carton)
	r.ouvrir(r.lire("m2_preuves"))
	var camp := enquete.camp
	var approche := camp.centre+Vector3.RIGHT*31
	approche.y = Monde.hauteur(approche.x,approche.z)+.09
	h.placer(approche,PI*.5)
	await _attendre(.52)
	Input.action_press(&"regarder")
	await _attendre(.49)
	var de := r.mise.camera.global_position
	var visibles := 0
	var q := PhysicsRayQueryParameters3D.create(de,camp.centre,Monde.COUCHE_DECOR)
	for p in camp.points:
		q.to = p+Vector3.UP*.43
		if r.mise.camera.is_position_in_frustum(q.to) and h.get_world_3d().direct_space_state.intersect_ray(q).is_empty():
			visibles += 1
	print(visibles," foyers en vue")
	await _prendre(8,enquete.observer and camp.is_visible_in_tree() and camp.lots.size()==5 and visibles>=48)
	Input.action_release(&"regarder")
	print("Vues parcourues ",vues," en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if vues==8 else 1)

func _defiler(film: Node, duree: float) -> void:
	var plan: int = film.plan
	var cible: float = film.PLANS[plan]+duree
	while film.plan==plan and film.temps<cible:
		await get_tree().process_frame

func _rumeur() -> void:
	# La mise en route du rendu peut manger les premières images. La montre
	# du reportage et les pas de la foule ne commencent pas forcément ensemble.
	var tour := 0
	while r.ligne==0 and r.id=="m2_tambours":
		await get_tree().process_frame
		if r.temps<1.38 or enquete.fin.reagissent<enquete.fin.c.PLACE.size(): continue
		if r.ligne!=0: break
		tour += 1
		if not Cadre.visible(r,tour==1): continue
		# La validation et la lecture du tampon portent sur la même image.
		await _saisir("fin-1.jpg")
		if vues==1:
			print("Rue au pas ",r.temps," après ",tour," tentative(s)")
			return
	push_warning("Rue manquée, réplique %d, regards %d, essais %d" % [r.ligne,enquete.fin.reagissent,tour])

func _prendre(n: int, bon: bool) -> void:
	await get_tree().process_frame
	var nom := "fin-%d.jpg" % n
	if not Cadre.visible(r,true) or not bon:
		push_error("Instant manqué "+nom)
		return
	await _saisir(nom)

func _saisir(nom: String) -> void:
	if sans_image:
		print("Sans image ",nom," ",r.id)
	else:
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		if not image or image.is_empty():
			push_warning("Tampon vide "+nom)
			return
		var erreur := image.save_jpg(dossier.path_join(nom),.96)
		if erreur!=OK:
			push_error("Impossible d’enregistrer "+nom+" · "+error_string(erreur))
			return
		print(nom)
	vues += 1
