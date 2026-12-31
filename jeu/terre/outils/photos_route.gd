extends Node3D
## Ouvrir cette scène seule, VUES désigne le dossier de tirage.
## En mode sans fenêtre, contrôler la scène, les poses, la lumière et le cadrage.
const Principal := preload("res://principal/principal.tscn")
var piste := preload("res://terre/outils/piste.gd").new()
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name()=="headless"
var depart := Time.get_ticks_msec()
var echec := false


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK):
		push_error("Dossier VUES absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-depart>55000:
		push_error("Délai de prise de vues dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := Principal.instantiate()
	jeu.set(&"reportage",true)
	Heure.set_process(false)
	Heure.regler(9.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	var h := Monde.heros as Heros
	var b := Monde.barq as Barq
	if not h or not b:
		push_error("Monture ou héros absent.")
		get_tree().quit(1)
		return
	for i in piste.lieu.vues.size():
		var vue: Array = piste.lieu.vues[i]
		Heure.regler(vue[0])
		# La vue d'ensemble emploie la commande de regard du joueur.
		if i==5:
			Input.action_press(&"regarder")
		if i==6:
			Input.action_release(&"regarder")
		var a_pied := vue[1] is Vector2
		var p := piste.centre+Vector2(vue[1]) if a_pied else piste.point(vue[1],vue[2])
		var cible := piste.centre+Vector2(vue[2]) if a_pied else (piste.point(vue[3]) if vue[3] is float else Vector2(piste.lieu.origine)+Vector2(vue[3]))
		var d := p.direction_to(cible)
		var lacet := atan2(-d.x,-d.y)
		await get_tree().physics_frame
		if a_pied:
			if h.monture:
				h.call(&"_descendre")
				if h.monture:
					push_error("Descente impossible.")
					get_tree().quit(1)
					return
				var attente := piste.point(piste.longueur-23)
				jeu.call(&"_placer_barq",Vector3(attente.x,0,attente.y))
			h.placer(Vector3(p.x,0,p.y),lacet)
		else:
			jeu.call(&"_placer_barq",Vector3(p.x,0,p.y))
			b.rotation.y = lacet
			b.velocity = Vector3.ZERO
			b.reset_physics_interpolation()
			if not h.monture:
				h.placer(b.position+b.basis.x*1.1,lacet)
				h.call(&"_chercher_monture")
			if h.monture!=b:
				push_error("Montée en selle impossible.")
				get_tree().quit(1)
				return
			h.global_transform = b.selle.global_transform.orthonormalized()
			h.reset_physics_interpolation()
		h.camera.rejoindre(lacet)
		h.camera.tangage = vue[3] if a_pied else vue[4]
		# Laisser retomber la cape, le ressort de la caméra et les transitions du ciel.
		await get_tree().create_timer(1.18 if i in [0,6,9] else 0.72,true,false,true).timeout
		await get_tree().process_frame
		var chemin := dossier.path_join("route-%d.jpg"%(i+1))
		if not sans_image:
			await RenderingServer.frame_post_draw
			var image := get_viewport().get_texture().get_image()
			if image == null or image.is_empty() or image.save_jpg(chemin,0.96)!=OK:
				push_error("Prise impossible "+chemin)
				echec = true
		var sujet: Node3D = h if a_pied else b
		var dos := h.camera.global_position-sujet.global_position
		var valide := dos.dot(sujet.global_basis.z)>1.65 and h.camera.is_current()
		valide = valide and (h.monture==null if a_pied else b.cavalier==h)
		var position_sol := Vector2(sujet.global_position.x,sujet.global_position.z)
		valide = valide and position_sol.distance_to(p)<0.6
		if i==9:
			var points := 0
			for n: Node3D in get_tree().get_nodes_in_group(&"lampe"):
				if sujet.global_position.distance_to(n.global_position)<piste.lieu.visite:
					var dans := h.camera.is_position_in_frustum(n.global_position)
					print("Feu ",n.global_position," dans le champ ",dans," ",h.camera.unproject_position(n.global_position))
					points += int(dans)
			print("Feux dans le cadre du soir ",points)
			valide = valide and points>=3
		echec = echec or not valide
		print("Cadrage ",i+1," à ",Heure.heure," h, ",p," à pied " if a_pied else " en selle ",valide," recul ",dos.length())
	print("Photos route ",Time.get_ticks_msec()-depart," ms, ", "sans pixels" if sans_image else dossier)
	get_tree().quit(int(echec))
