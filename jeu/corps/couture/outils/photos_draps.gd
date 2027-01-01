extends "res://recit/outils/photos_tente.gd"
## Les trois angles de contrôle du drapé, avec l'optique du film.
func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>35000:
		get_tree().quit(1)

func _reportage() -> void:
	var noms: Dictionary=Lieux.lire("personnages")
	ecran=preload("res://ecrans/recit_ecran.gd").new()
	add_child(ecran)
	ecran.installer(null,noms)
	var salle := load("res://recit/donnees/damas.res")
	if not sans_image: get_window().position=Vector2i(-14000,-14000)
	RenderingServer.render_loop_enabled=false
	for i in [1,0]:
		film=load("res://recit/damas.tscn").instantiate()
		add_child(film)
		var texte: Array=Lieux.lire("tente" if i else "prologue")
		if not film.installer(salle,i>0,texte,noms,ecran):
			get_tree().quit(1)
			return
		if sans_image:
			# Même champ que la photo de référence, y compris sans écran.
			film.vue.get_parent().stretch=false
			film.vue.size=Vector2i(1280,800)
		for clic: Array in CLICS[i]:
			if clic[0] not in [3,4,8]: continue
			film.temps=clic[1]-.9
			for j in 27:
				film.pas(1./30.)
				if j%3==2: await get_tree().process_frame
			if sans_image:
				var sujet: int={3:0,4:1,8:2}[clic[0]]
				var m := Mesure.new()
				m.mesurer(film.gens[sujet])
				await get_tree().process_frame
				var anomalie := m.anomalie()
				if not anomalie.is_empty():
					push_error(anomalie)
					erreurs+=1
				if clic[0]==3:
					_manche(m,film.camera,film.vue.size)
				vues+=1
				continue
			RenderingServer.render_loop_enabled=true
			await RenderingServer.frame_post_draw
			var vue := get_viewport().get_texture().get_image()
			var fichier := "tente-%d.jpg"%clic[0]
			if vue.save_jpg(dossier.path_join(fichier),.97)==OK:
				vues+=1
				print(fichier)
			RenderingServer.render_loop_enabled=false
		film.queue_free()
		await get_tree().process_frame
	print("VERDICT drapés ",vues," plans, ",erreurs," erreurs")
	get_tree().quit(int(vues!=3 or erreurs!=0))

## Au plan 3 les deux petits jours sont entre le haut de la manche et
## le devant du manteau. Sonder le maillage animé, avant l'éclairage.
func _manche(m: Mesure,cam: Camera3D,taille: Vector2i) -> void:
	var couleurs: PackedColorArray=m.costume.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
	# Mesure construit le TriangleMesh en centimètres.
	var origine := cam.global_position*100.
	var jours := 0
	var dessous := 0
	var total := 0
	for x in range(25,106):
		for y in range(112,164):
			var ecran_uv := Vector2(taille)*Vector2(x/530.,y/331.)
			var touche := m.visage.intersect_segment(origine,origine+cam.project_ray_normal(ecran_uv)*1000.)
			total+=1
			if touche.is_empty():
				jours+=1
				continue
			var i := int(touche.face_index)*3
			var ton := (couleurs[m.indices[i]]+couleurs[m.indices[i+1]]+couleurs[m.indices[i+2]])/3.
			if ton.r>ton.b: dessous+=1
	print("Manche de Tamerlan sur ",total," rayons, ",jours," jours, ",dessous," triangles de la robe")
	if jours or dessous:
		erreurs+=1
