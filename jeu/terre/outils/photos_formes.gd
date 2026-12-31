extends Node3D
## Ouvrir cette scène seule avec VUES dans l'environnement : six vues de
## contrôle des formes (meule du jardin, camp, Trois Meules, deux corrigées).
## Sans fenêtre, la même suite tourne sans lire de pixels.

const Principal := preload("res://principal/principal.tscn")
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name() == "headless"
var depart := Time.get_ticks_msec()
var echec := false
var chambre: Camera3D


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier) != OK):
		push_error("Dossier VUES absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - depart > 95000:
		push_error("Délai de prise de vues dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := Principal.instantiate()
	jeu.set(&"reportage", true)
	Heure.set_process(false)
	Heure.regler(10.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	for calque in jeu.find_children("*", "CanvasLayer", true, false):
		(calque as CanvasLayer).hide()
	get_tree().paused = false
	chambre = Camera3D.new()
	chambre.far = 4500.0
	chambre.near = 0.045
	chambre.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(chambre)
	chambre.make_current()
	Monde.camera = chambre
	var meule := _centres(jeu,"PailleJardin0")[0]
	var camp := _centres(jeu,"PailleCamp")
	var aire := _centres(jeu,"PailleAire")
	var heros := Monde.heros as Heros
	_hero_cote(heros, meule)
	await _vue(1, meule + Vector3.UP * 0.9, Vector3(0.55, 0.12, 1.0), 5.0, 50.0)
	heros.placer(meule + Vector3(4,0,4),0)
	# Tangente à l'épaule, avec assez de recul radial pour dégager les pointes.
	var bord := meule + Vector3(0.35,1.42,1.25)
	await _vue(2,bord,Vector3(1,-0.23,0.12),1.2,62)
	var milieu := (camp[0]+camp[2])*0.5
	await _vue(3,milieu+Vector3.UP,Vector3(0.7,1.34,1),24,58)
	await _vue(4,aire[1]+Vector3.UP,Vector3(0.5,0.18,1),10,50)
	await _vue(5, _centre(374.0, 459.0, 4.7), Vector3(0.5, 0.1, 1.0), 10.0, 46.0)
	await _vue(6,aire[0]+Vector3.UP*0.94,Vector3(0.43,0.04,1),4.15,53)
	print("Photos formes en ", Time.get_ticks_msec() - depart, " ms, ", "sans pixels" if sans_image else dossier)
	get_tree().quit(int(echec))


func _vue(numero: int, cible: Vector3, direction: Vector3, distance: float, angle: float) -> void:
	await get_tree().physics_frame
	var oeil := cible + distance * direction.normalized()
	chambre.fov = angle
	chambre.look_at_from_position(oeil, cible)
	chambre.make_current()
	await get_tree().create_timer(0.55 if numero == 1 else 0.3, true, false, true).timeout
	await get_tree().process_frame
	var valide := chambre.is_current() and chambre.global_position.y > Monde.hauteur(oeil.x, oeil.z) + 0.1
	print("Photo ", numero, " à ", distance, " m, cadre ", valide)
	echec = echec or not valide
	if not sans_image:
		await RenderingServer.frame_post_draw
		var chemin := dossier.path_join("for-%d.jpg" % numero)
		var image := get_viewport().get_texture().get_image()
		if image == null or image.is_empty() or image.save_jpg(chemin, 0.96) != OK:
			push_error("Prise impossible " + chemin)
			echec = true


## Repères issus de la fabrication, y compris pour le camp en coordonnées locales.
func _centres(jeu: Node, nom: String) -> PackedVector3Array:
	var lot := jeu.find_child(nom,true,false) as MeshInstance3D
	var positions: PackedVector3Array = lot.get_meta(&"centres")
	return lot.global_transform * positions


func _centre(x: float, z: float, lift: float) -> Vector3:
	return Vector3(x, Monde.hauteur(x, z) + lift, z)


func _hero_cote(heros: Heros, meule: Vector3) -> void:
	var cote := meule + Vector3(2.0, 0.0, 1.5)
	var vers := meule - cote
	vers.y = 0.0
	heros.placer(cote, atan2(vers.x, vers.z))
