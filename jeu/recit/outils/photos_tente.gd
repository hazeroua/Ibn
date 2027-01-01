extends Node
## Même monde, même optique et même écran, sans le chargement de Tunis.
const Lieux := preload("res://recit/lieux.gd")
const CLICS := [[[1,3.8],[5,7.44],[3,10.81],[2,14.53],[4,43.04]],[[6,4.44],[7,10.98],[8,22.94]]]
var debut := Time.get_ticks_msec()
var derniere_prise := debut
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name()=="headless"
var vues := 0
var erreurs := 0
const Mesure := preload("res://recit/outils/mesure_tente.gd")
const Temoin := preload("res://recit/outils/sommets_damas.gd")
var ecran: CanvasLayer
var film: Node
var traits := PackedVector3Array()

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	if "--basse" in args: Reglages.qualite = 0
	if "--normale" in args: Reglages.qualite = 1
	if "--haute" in args: Reglages.qualite = 2
	Reglages.appliquer(false)
	if sans_image:
		get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
		get_window().size = Vector2i(1920,1080)
	elif dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Répertoire VUES indisponible")
		get_tree().quit(1)
		return
	else:
		# La planche emploie le même rapport 16/10 sur tous les bureaux.
		var fenetre := get_window()
		fenetre.mode = Window.MODE_WINDOWED
		fenetre.size = Vector2i(1280,800) if "--apercu" in args else Vector2i(1920,1200)
	_reportage.call_deferred()

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-derniere_prise>170000:
		push_error("Délai du reportage dépassé")
		get_tree().quit(1)

func _reportage() -> void:
	var noms: Dictionary = Lieux.lire("personnages")
	ecran = preload("res://ecrans/recit_ecran.gd").new()
	add_child(ecran)
	ecran.installer(null,noms)
	var salle := load("res://recit/donnees/damas.res")
	for i in 2:
		film = load("res://recit/damas.tscn").instantiate()
		add_child(film)
		var texte: Array = Lieux.lire("tente" if i else "prologue")
		if not film.installer(salle,i>0,texte,noms,ecran):
			get_tree().quit(1)
			return
		if i==0: print("Première installation ",Time.get_ticks_msec()-debut," ms")
		await get_tree().process_frame
		if "--budget" in OS.get_cmdline_user_args():
			_budget()
			get_tree().quit()
			return
		for clic: Array in CLICS[i]:
			# Avancer les poses hors champ sans dessiner les secondes inutiles.
			RenderingServer.render_loop_enabled = false
			var suivant: float = film.temps+.5
			while film.temps<clic[1]-.0001:
				film.pas(minf(1./30.,clic[1]-film.temps))
				if film.temps>=suivant:
					await get_tree().process_frame
					suivant += .5
			await get_tree().process_frame
			await _prendre(clic[0])
			if clic[0]==2:
				var position_initiale: Transform3D = film.camera.transform
				var angle_initial: float = film.camera.fov
				var flou: bool = film.optique.dof_blur_far_enabled
				film.camera.position = Vector3(1.36,1.57,-2.65)
				film.camera.look_at(Vector3(-.44,1.22,3.85))
				film.camera.fov = 33.
				film.optique.dof_blur_far_enabled = false
				film.optique.dof_blur_near_enabled = false
				ecran.dire("","")
				RenderingServer.render_loop_enabled = false
				await get_tree().process_frame
				await _prendre(9)
				film.camera.transform = position_initiale
				film.camera.fov = angle_initial
				film.optique.dof_blur_far_enabled = flou
				film.optique.dof_blur_near_enabled = flou
				var replique: Dictionary = film.phrases[film.ligne]
				ecran.dire(noms[replique.qui].nom,replique.texte)
		film.queue_free()
		await get_tree().process_frame
	print(vues," vues de Damas en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if vues==9 and erreurs==0 else 1)

func _prendre(n: int) -> void:
	var nom := "tam-%d.jpg" % n
	var sujet: int = [0,0,0,0,1,1,0,1,2,0][n]
	var acteur: Node3D = film.gens[sujet]
	var cible: Vector3 = film.roi.position+Vector3.UP*.042 if n==3 else acteur.geste.regard
	if not film.camera.is_position_in_frustum(cible) or not acteur.chair.is_visible_in_tree():
		push_error("Sujet hors champ "+nom)
		return
	print(nom," ",film.prise," ",film.vue.size," paupières %.2f lèvres %.2f" % [acteur.corps._drape.clignement,acteur.corps._drape.mimique.x])
	for a in film.gens:
		if a.visible and a.geste.erreur>=.01:
			push_error("Appui perdu "+nom)
			return
	# Conserver aussi les clichés qui révèlent un défaut, mais refuser
	# le reportage dans le verdict. Sur le plan de côté, mesurer les deux.
	await _controler(acteur,n!=3,nom)
	if n==5: await _controler(film.gens[0],true,nom)
	RenderingServer.render_loop_enabled = true
	if n==9:
		for i in 2:
			if not film.camera.is_position_in_frustum(film.feux.foyers[3+i]):
				push_error("Torche hors champ "+nom)
				return
	if not sans_image:
		if n==9:
			var meches: MultiMesh = film.feux.flammes
			for i in film.feux.lampes.size():
				var centre := meches.get_instance_transform(i).origin
				centre.y += .41*meches.get_instance_custom_data(i).a
				if centre.distance_to(film.feux.foyers[i])>.001:
					erreurs += 1
					push_error("Flamme éloignée du foyer %d" % i)
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		if not image or image.is_empty() or image.save_jpg(dossier.path_join(nom),.96)!=OK:
			push_error("Prise manquée "+nom)
			return
		_clarte(image,n)
	vues += 1
	derniere_prise = Time.get_ticks_msec()

func _controler(a: Node3D,visage: bool,nom: String) -> void:
	var mesure := Mesure.new()
	mesure.mesurer(a)
	await get_tree().process_frame
	var erreur := mesure.anomalie()
	traits = mesure.traits_visibles
	if erreur.is_empty() and visage: erreur = mesure.cache()
	if erreur.is_empty():
		var temoin := Temoin.new()
		add_child(temoin)
		if not temoin.installer(mesure):
			erreur = "préparation du témoin des mèches"
		elif not sans_image:
			RenderingServer.render_loop_enabled = true
			await RenderingServer.frame_post_draw
			if not temoin.verifier(): erreur = "positions des mèches différentes sur la carte graphique"
		temoin.free()
	if not erreur.is_empty():
		erreurs += 1
		push_error("%s %s %s" % [nom,a.name,erreur])

func _clarte(image: Image,n: int) -> void:
	# Luminance relative sur la vue finale, sous-titres compris. Le seuil
	# artistique de 20 % porte sur les niveaux de gris à l'écran.
	var total := 0.
	var sombres := 0
	var taille := image.get_size()
	var nombre := 0
	for y in range(2,taille.y,5):
		for x in range(2,taille.x,5):
			var c := image.get_pixel(x,y)
			total += c.srgb_to_linear().get_luminance()
			if c.get_luminance()<.2: sombres += 1
			nombre += 1
	print("tam-%d luminance %.4f, %.1f %% sous 20 %%" % [n,total/nombre,100.*sombres/nombre])
	if n not in [2,4,6,7,8,9]: return
	# Les pupilles elles-mêmes sont noires. Chercher le contraste dans
	# chaque orbite et au joint des lèvres, à distance du sous-titre.
	var rayon := maxi(4,roundi(taille.y*.018))
	var echelle := Vector2(taille)/Vector2(film.vue.size)
	for i: int in ([3,4] if n==9 else [0,1,3]):
		var point: Vector3 = film.feux.foyers[i] if n==9 else traits[i]
		var centre := Vector2i(film.camera.unproject_position(point)*echelle)
		var bas := 1.
		var haut := 0.
		for y in range(maxi(0,centre.y-rayon),mini(taille.y,centre.y+rayon)):
			for x in range(maxi(0,centre.x-rayon),mini(taille.x,centre.x+rayon)):
				var l := image.get_pixel(x,y).get_luminance()
				bas = minf(bas,l)
				haut = maxf(haut,l)
		if n==9:
			if haut<.7:
				erreurs += 1
				push_error("Torche masquée sur le plan large %d" % i)
			continue
		print("  ",["œil G","œil D","nez","lèvres"][i]," %.0f–%.0f / 255" % [255.*bas,255.*haut])
		if haut<.07 or haut-bas<.035:
			erreurs += 1
			push_error("Trait illisible tam-%d, repère %d" % [n,i])

func _budget() -> void:
	var temps := PackedFloat64Array()
	for serie in 11:
		var avant := Time.get_ticks_usec()
		for i in 60: film.pas(1./60.)
		temps.append((Time.get_ticks_usec()-avant)/60.)
	temps.sort()
	print("Animation médiane sur 11 séries de 60 pas hors rendu %.1f µs" % temps[5])
