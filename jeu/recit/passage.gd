extends RefCounted
## Le livre reste disponible même si la scène ou son mobilier manque.
const SCENE := "res://recit/damas.tscn"
const DECOR := "res://recit/donnees/damas.res"
var film: Node
var pauses := {}
var fenetre: Viewport
var eteinte := false

func _mobilier() -> Resource:
	return load(DECOR) if ResourceLoader.exists(DECOR) else null

func ouvrir(r: Node, fin: bool) -> bool:
	if not ResourceLoader.exists(SCENE): return false
	var decor := _mobilier()
	if not decor: return false
	var scene := load(SCENE) as PackedScene
	if not scene or not scene.can_instantiate(): return false
	film = scene.instantiate()
	if not film or not film.has_method("installer"):
		if film: film.free()
		film = null
		return false
	r.add_child(film)
	var phrases: Array = r.enquete.fin.texte.slice(1) if fin else r.donnees.prologue
	if not film.installer(decor,fin,phrases,r.donnees.personnages,r.ecran):
		fermer()
		return false
	fenetre = r.get_viewport()
	eteinte = fenetre.disable_3d
	fenetre.disable_3d = true
	for n in r.get_parent().get_children():
		if n!=r and n!=r.menu and not n is CanvasLayer:
			_suspendre(n)
	_suspendre(Heure)
	film.tree_exiting.connect(_rendre,CONNECT_ONE_SHOT)
	return true

func _suspendre(n: Node) -> void:
	pauses[n] = n.process_mode
	n.process_mode = Node.PROCESS_MODE_DISABLED

func _rendre() -> void:
	if is_instance_valid(fenetre): fenetre.disable_3d = eteinte
	for n: Node in pauses:
		if is_instance_valid(n): n.process_mode = pauses[n]
	pauses.clear()

func fermer() -> void:
	if not film: return
	film.hide()
	film.get_parent().remove_child(film)
	film.queue_free()
	film = null
