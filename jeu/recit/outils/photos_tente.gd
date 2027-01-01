extends Node
## Même monde, même optique et même écran, sans le chargement de Tunis.
const Lieux := preload("res://recit/lieux.gd")
const CLICS := [[[1,3.8],[5,7.44],[3,10.81],[2,14.53],[4,43.04]],[[6,4.44],[7,10.98],[8,22.94]]]
var debut := Time.get_ticks_msec()
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name()=="headless"
var vues := 0
var erreurs := 0
const Mesure := preload("res://recit/outils/mesure_tente.gd")
const Temoin := preload("res://recit/outils/sommets_damas.gd")
var ecran: CanvasLayer
var film: Node

func _ready() -> void:
	if sans_image:
		get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
		get_window().size = Vector2i(1920,1080)
	elif dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Répertoire VUES indisponible")
		get_tree().quit(1)
		return
	_reportage.call_deferred()

func _process(_dt: float) -> void:
	if Time.get_ticks_msec()-debut>170000:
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
		for clic: Array in CLICS[i]:
			# Avancer les poses hors champ sans dessiner les secondes inutiles.
			var suivant: float = film.temps+.5
			while film.temps<clic[1]-.0001:
				film.pas(minf(1./30.,clic[1]-film.temps))
				if film.temps>=suivant:
					await get_tree().process_frame
					suivant += .5
			await get_tree().process_frame
			await get_tree().process_frame
			await _prendre(clic[0])
		film.queue_free()
		await get_tree().process_frame
	print(vues," vues de Damas en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(0 if vues==8 and erreurs==0 else 1)

func _prendre(n: int) -> void:
	var nom := "tam-%d.jpg" % n
	var sujet: int = [0,0,0,0,1,1,0,1,2][n]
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
	if not sans_image:
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		if not image or image.is_empty() or image.save_jpg(dossier.path_join(nom),.96)!=OK:
			push_error("Prise manquée "+nom)
			return
	vues += 1

func _controler(a: Node3D,visage: bool,nom: String) -> void:
	var mesure := Mesure.new()
	mesure.mesurer(a)
	await get_tree().process_frame
	var erreur := mesure.anomalie()
	if erreur.is_empty() and visage: erreur = mesure.cache()
	if erreur.is_empty():
		var temoin := Temoin.new()
		add_child(temoin)
		if not temoin.installer(mesure):
			erreur = "préparation du témoin des mèches"
		elif not sans_image:
			await RenderingServer.frame_post_draw
			if not temoin.verifier(): erreur = "positions des mèches différentes sur la carte graphique"
		temoin.free()
	if not erreur.is_empty():
		erreurs += 1
		push_error("%s %s %s" % [nom,a.name,erreur])
