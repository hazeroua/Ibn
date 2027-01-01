extends Node
var debut := 0
var reserve := 0
var nav := 0

func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS
	seed(1347) # Même graine que les essais du jeu.
	get_tree().node_added.connect(_noeud)
	Monde.pret.connect(_pret)
	NavigationServer3D.map_changed.connect(_carte)
	print("MOTEUR ",Time.get_ticks_usec())

func _noeud(n: Node) -> void:
	if n.name==&"Passant_0":
		reserve = Time.get_ticks_usec()
	elif n.name==&"Passant_47":
		n.child_entered_tree.connect(_fin)

func _fin(n: Node) -> void:
	if n is CollisionShape3D:
		print("RESERVE ",Time.get_ticks_usec()-reserve)

func _carte(rid: RID) -> void:
	if not nav and NavigationServer3D.map_get_iteration_id(rid)>0:
		nav = Time.get_ticks_usec()
		print("CARTE ",nav)

func _pret() -> void:
	debut = Time.get_ticks_usec()
	print("PRET ",debut)
	get_tree().node_added.disconnect(_noeud)
	for i in 90:
		await get_tree().process_frame
	var f := get_tree().current_scene.get_node("Foule")
	print("FOULE ",f.ouverture.lecture," ",f.ouverture.total," ",f.ouverture.temps)
	var poids := load("res://principal/outils/compter.gd").new() as Node
	add_child(poids)
	await get_tree().physics_frame
	var bilan: Array = poids._compter(Monde.heros.camera)["total"]
	var textures := 0
	for nom: String in ["matieres_couleurs","matieres_reliefs","scans_couleurs","scans_reliefs","mosquee_couleurs","mosquee_reliefs","mosquee_sculpture","mosquee_suie","mosquee_nuage","rues"]:
		for image: Image in Ambiance.planches(nom).images:
			textures += image.get_data_size()
	for chemin: String in ["res://ville/pierres.res","res://ville/reliefs.res"]:
		for image: Image in (load(chemin) as Planches).images:
			textures += image.get_data_size()
	print("POIDS ",bilan," ",textures)
	for i in 60:
		await get_tree().process_frame
	var t := Time.get_ticks_usec()
	for i in 300:
		await get_tree().process_frame
	print("CPU ", (Time.get_ticks_usec()-t)/300.0)
	get_tree().quit()
