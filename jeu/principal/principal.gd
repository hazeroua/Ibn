extends Node3D
## Charge les modules un par un, pose le héros, puis laisse jouer. Un module absent ou cassé n'arrête pas les autres.

## Ordre de chargement. Le nom est celui du dossier et de sa scène : res://<nom>/<nom>.tscn.
const MODULES: Array[StringName] = [&"lumiere", &"terre", &"ville", &"cheval", &"foule", &"faune", &"sons"]
const NOMS: Dictionary[StringName, String] = {
	&"lumiere": "Le ciel", &"terre": "Les champs", &"ville": "Tunis",
	&"cheval": "Barq", &"foule": "Les gens", &"faune": "Les oiseaux", &"sons": "Les bruits",
}

var reportage := false
var _heure_avant := 0.0
var _jour_avant := 1
var _sans_fenetre := DisplayServer.get_name() == "headless"

@onready var _menu: Menu = $Menu


func _ready() -> void:
	_menu.demonstration = reportage
	get_tree().paused = true
	process_mode = Node.PROCESS_MODE_ALWAYS
	var avec_rendu := not _sans_fenetre and DisplayServer.get_name() != "headless"
	var vue := get_viewport()
	var sans_3d := vue.disable_3d
	if avec_rendu:
		vue.disable_3d = true
	_menu.avancer("Le livre", 0.0)
	_menu.preparer_titre()
	if avec_rendu:
		await RenderingServer.frame_post_draw
		await get_tree().process_frame
	var lectures := preload("res://principal/lectures.gd").new()
	lectures.ouvrir(_menu, MODULES)
	var presents := PackedStringArray()
	var pas := 1.0 / (MODULES.size() + 4)
	for i in MODULES.size():
		var nom := MODULES[i]
		_menu.avancer(NOMS[nom], i * pas)
		await get_tree().process_frame
		await lectures.attendre(nom, NOMS[nom], i * pas, pas)
		if await _installer(nom):
			presents.append(nom)
		else:
			_remplacer(nom)
	print("modules présents : ", ", ".join(presents))
	_menu.avancer("Le voyageur", MODULES.size() * pas)
	await lectures.attendre(&"heros", "Le voyageur", MODULES.size() * pas, pas)
	var heros := (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	_ajouter(heros)
	lectures = null
	_menu.avancer("Les chemins", (MODULES.size() + 1) * pas)
	# Les collisions n'existent pour les requêtes qu'après un pas de physique, arrêté pendant la pause.
	get_tree().paused = false
	await get_tree().physics_frame
	await get_tree().physics_frame
	heros.placer(Monde.DEPART, -PI / 2.0)
	if Monde.barq:
		_placer_barq(Monde.DEPART + Vector3(5.0, 0.0, 2.5))
	heros.camera.make_current()
	# Les abonnés à Monde.pret peuvent lancer une partie dès ce signal.
	# Après cet instant, seul le menu décide de suspendre ou reprendre le jeu.
	get_tree().paused = true
	Monde.pret.emit()
	# L'ouverture de la foule utilise process_frame, même pendant la pause.
	# Garder la couverture visible pendant les premiers vrais dessins 3D.
	if avec_rendu:
		_menu.avancer("Les passants", (MODULES.size() + 2) * pas)
		var foule := get_node_or_null(^"Foule")
		if foule and not foule.gens.is_empty():
			while foule.ouverture.total == 0:
				await get_tree().process_frame
		_menu.avancer("La lumière", (MODULES.size() + 3) * pas)
		vue.disable_3d = sans_3d
		var stables := 0
		var compteur := -1.0
		for _tour in 12:
			if stables >= 2:
				break
			await RenderingServer.frame_post_draw
			var total := Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_SURFACE) + Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_DRAW)
			stables = stables + 1 if total == compteur else 0
			compteur = total
		await get_tree().process_frame
	_menu.avancer("La rue", 1.0)
	var arguments := OS.get_cmdline_user_args()
	if "--essai" in arguments:
		_ajouter((load("res://outils/essai.gd") as GDScript).new() as Node)
	_menu.histoire.connect(ouvrir_histoire)
	_menu.abandonner.connect(_retour_titre)
	var etape := ""
	for argument in arguments:
		if argument.begins_with("--etape="):
			etape = argument.trim_prefix("--etape=")
	var retour := get_tree().root.has_meta(&"retour_titre")
	if retour:
		get_tree().root.remove_meta(&"retour_titre")
	_menu.terminer_titre()
	if retour or _menu._partie or _menu.en_recit or _menu._charge:
		return
	if reportage:
		return
	elif "--histoire" in arguments or not etape.is_empty():
		ouvrir_histoire(etape)
	elif _sans_fenetre or "--jouer" in arguments:
		_menu.jouer()


## Aucune dépendance de compilation. On ne charge le récit qu'après le choix.
func ouvrir_histoire(etape := "") -> void:
	if _menu.en_recit:
		return
	_heure_avant = Heure.heure
	_jour_avant = Heure.jour
	_menu.en_recit = true
	_menu._charge = true
	if await _installer(&"recit"):
		var livre := get_node_or_null(^"Recit")
		if livre and livre.has_method(&"commencer") and livre.call(&"commencer",etape,_menu):
			_menu.jouer()
			return
		if livre:
			livre.queue_free()
	_menu.en_recit = false
	_menu.jouer()


func _retour_titre() -> void:
	# La répartition des passants se poursuit sur plusieurs images, même en pause.
	# Finir ce travail avant de déposer la ville qui le porte.
	var foule := get_node_or_null(^"Foule")
	var ouverture: Variant = foule.get(&"ouverture") if foule else null
	if ouverture:
		for i in 300:
			if ouverture.total>0:
				break
			await get_tree().process_frame
	Heure.jour = _jour_avant
	Heure.regler(_heure_avant)
	get_tree().root.set_meta(&"retour_titre",true)
	get_tree().change_scene_to_file("res://principal/principal.tscn")


func _installer(nom: StringName) -> bool:
	var debut := Time.get_ticks_msec()
	var scene := await _charger("res://%s/%s.tscn" % [nom, nom])
	if scene == null or not _saine(scene):
		return false
	var n := scene.instantiate()
	if n == null:
		return false
	if nom == &"ville":
		n.set_meta(&"bornes_series", preload("res://principal/series.gd").appliquer)
	_ajouter(n)
	print("module %s : %d ms" % [nom, Time.get_ticks_msec() - debut])
	return true


## Une scène dont le script principal est cassé se fabrique quand même, mais vide : on la refuse.
func _saine(scene: PackedScene) -> bool:
	var s := scene.get_state()
	for i in s.get_node_property_count(0):
		if s.get_node_property_name(0, i) == &"script":
			var script := s.get_node_property_value(0, i) as Script
			return script != null and script.can_instantiate()
	return true


## La scène principale continue pendant la pause ; ce qu'elle porte s'arrête.
func _ajouter(n: Node) -> void:
	n.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(n)


func _charger(chemin: String) -> PackedScene:
	if not ResourceLoader.exists(chemin):
		return null
	# Sans fenêtre, les images défilent trop vite pour attendre un chargement en arrière-plan.
	if DisplayServer.get_name() == "headless":
		return load(chemin) as PackedScene
	ResourceLoader.load_threaded_request(chemin)
	while ResourceLoader.load_threaded_get_status(chemin) == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
		await get_tree().process_frame
	return ResourceLoader.load_threaded_get(chemin) as PackedScene


func _placer_barq(p: Vector3) -> void:
	p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	Monde.barq.global_position = p
	Monde.barq.rotation.y = PI / 2.0
	Monde.barq.reset_physics_interpolation()


func _remplacer(nom: StringName) -> void:
	if nom == &"lumiere":
		_ajouter(Provisoire.lumiere())
	elif nom == &"terre":
		_ajouter(Provisoire.sol())
