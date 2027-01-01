extends "res://principal/principal.gd"
## Les véritables modules du jeu, chargés sans ouvrir le livre ni arrêter l'horloge physique.
var depart_reportage := Vector2.ZERO
var lacet_reportage := 0.0

func _ready() -> void:
	_menu.hide()
	_menu.process_mode = Node.PROCESS_MODE_DISABLED
	for nom in MODULES:
		if not await _installer(nom):
			_remplacer(nom)
	var heros := (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	_ajouter(heros)
	await get_tree().physics_frame
	await get_tree().physics_frame
	var p := Vector3(depart_reportage.x, 0, depart_reportage.y)
	heros.placer(p, lacet_reportage)
	heros.camera.rejoindre(lacet_reportage)
	heros.camera.make_current()
	if Monde.barq:
		_placer_barq(p + Vector3(12, 0, 0))
	Monde.pret.emit()

# Une prise hors écran ne dessine rien pendant le chargement. Les milliers
# d'images d'attente épuiseraient le compteur avant la fin d'un module.
func _charger(chemin: String) -> PackedScene:
	return load(chemin) as PackedScene if ResourceLoader.exists(chemin) else null
