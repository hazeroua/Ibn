extends SceneTree
## Charge tous les scripts, scènes et ressources du projet, et fabrique chaque scène une fois.

const TYPES: Array[String] = ["gd", "tscn", "tres", "res", "gdshader", "scn", "material"]

var _fichiers := 0
var _erreurs := 0


func _initialize() -> void:
	_controler.call_deferred()


func _controler() -> void:
	_visiter("res://")
	print("verifier : %d fichiers, %d erreurs" % [_fichiers, _erreurs])
	quit(1 if _erreurs else 0)


func _visiter(dossier: String) -> void:
	for d in DirAccess.get_directories_at(dossier):
		if not d.begins_with("."):
			_visiter(dossier.path_join(d))
	for f in DirAccess.get_files_at(dossier):
		if f.get_extension() in TYPES:
			_essayer(dossier.path_join(f))


func _essayer(chemin: String) -> void:
	_fichiers += 1
	var r := ResourceLoader.load(chemin)
	if r == null:
		_refuser(chemin, "ne se charge pas")
	elif r is GDScript:
		var s := r as GDScript
		if not s.can_instantiate() and not s.is_abstract():
			_refuser(chemin, "script invalide")
		if s.source_code.count("\n") > 600:
			_refuser(chemin, "plus de 600 lignes")
	elif r is PackedScene:
		var n := (r as PackedScene).instantiate()
		if n == null:
			_refuser(chemin, "scène impossible à fabriquer")
		else:
			n.free()


func _refuser(chemin: String, raison: String) -> void:
	_erreurs += 1
	printerr("ERREUR : ", chemin, " : ", raison)
