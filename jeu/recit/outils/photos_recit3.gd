extends "res://recit/outils/photos_recit2.gd"
## Le même reportage, en remontant le fil depuis la place. Aucun signet écrit.
const Cadre := preload("res://recit/outils/cadre.gd")
var place: Vector3
var enquete: Recit.Enquete

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-debut>165000:
		push_error("Délai des huit vues dépassé")
		get_tree().quit(1)

func _reportage() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	add_child(jeu)
	var menu: Menu = jeu.get_node("Menu")
	while menu._charge: await get_tree().process_frame
	menu.sauvegarde = ""
	jeu.ouvrir_histoire("m2_conteur")
	while get_tree().paused: await get_tree().process_frame
	r = jeu.get_node("Recit")
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	await _attendre(.51)
	place = _point(r.lieux.ville.matin.vers_conteur.back())
	h.placer(place,-PI*.5)
	await _attendre(.5)
	r.avancer()
	await _attendre(.98)
	await _prendre(1,r.ligne==0 and r.matin.cercle.rue)
	r.ouvrir(r.lire("m2_preuves"))
	enquete = r.enquete
	await _attendre(.51)
	await _monture()
	r.ouvrir(r.lire("m2_revelation"),false)
	await _attendre(1.46)
	await _prendre(2,h.monture==b and enquete.revelation)
	r.avancer()
	await _attendre(.41)
	await _monture()
	await _temoin(0,3)
	var camp := enquete.camp
	var approche := camp.centre+Vector3.RIGHT*31
	approche.y = Monde.hauteur(approche.x,approche.z)+.09
	h.placer(approche,PI*.5)
	await _attendre(.52)
	Input.action_press(&"regarder")
	await _attendre(.49)
	var vue := r.mise.camera.global_position
	var visibles := 0
	var q := PhysicsRayQueryParameters3D.create(vue,camp.centre,Monde.COUCHE_DECOR)
	for p in camp.points:
		q.to = p+Vector3.UP*.43
		if r.mise.camera.is_position_in_frustum(q.to) and h.get_world_3d().direct_space_state.intersect_ray(q).is_empty():
			visibles += 1
	print(visibles," foyers en vue")
	await _prendre(4,enquete.observer and camp.is_visible_in_tree() and camp.lots.size()==5 and visibles>=48)
	Input.action_release(&"regarder")
	await _attendre(.21)
	await _temoin(2,5)
	await _prendre(6,enquete.carnet and r.traces.has_all(["eau","hommes"]))
	r.avancer()
	r.ouvrir(r.lire("m2_convaincre"))
	h.placer(place,-PI*.5)
	await _attendre(.68)
	r.avancer()
	var duel := enquete.joute
	for i in 18:
		await _attendre(.16)
		if duel.etat=="defi":
			if duel.manche==0:
				await _attendre(.86)
				await _prendre(7,r.ecran.encre.options.size()==3)
			for j in r.ecran.encre.options.size():
				if r.ecran.encre.options[j].preuve==duel.duel.manches[duel.manche].juste:
					r.ecran.encre.selection = j
		elif duel.etat=="juste" and duel.manche==2:
			await _attendre(1.02)
			await _prendre(8,duel.convaincus==9 and duel.tour==9)
			break
		r.avancer()
	print("Vues parcourues ",vues," en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if vues==8 else 1)

func _temoin(i: int, n: int) -> void:
	var p := enquete.sites[i]+Vector3(2,.0,1.7)
	p.y = Monde.hauteur(p.x,p.z)+.09
	h.placer(p,.91)
	await _attendre(.83)
	r.avancer()
	await _attendre(.91)
	await _prendre(n,r.ligne==0 and enquete.active==i)
	for j in 17:
		if r.ligne<0: break
		r.avancer()
	await _attendre(.64)
	if i==0: r.avancer()

func _prendre(n: int, bon: bool) -> void:
	await get_tree().process_frame
	var nom := "preu-%d.jpg" % n
	if not Cadre.visible(r,true) or not bon:
		push_error("Instant manqué "+nom)
		return
	if sans_image:
		print("Sans image ",nom," ",r.id)
	else:
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		if not image or image.is_empty() or image.save_jpg(dossier.path_join(nom),.96)!=OK:
			push_error("Impossible d’enregistrer "+nom)
			return
		print(nom)
	vues += 1
