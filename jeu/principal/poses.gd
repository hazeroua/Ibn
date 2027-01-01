extends RefCounted
## Remplir les caches que les couturiers consultent déjà. Ne jamais substituer
## une coupe si le patron, le maillage ou l'une des recettes a changé.
const FICHIER := "res://principal/poses.res"
var _poses: Dictionary
var _teintes: Dictionary
var _valides := {}
var _controle := -1

func ouvrir(donnees: Resource) -> void:
	if not donnees:
		return
	var recettes: Dictionary = donnees.get_meta(&"recettes")
	for chemin: String in recettes:
		if not _identique(chemin, recettes[chemin]):
			return
	_poses = donnees.get_meta(&"poses")
	_teintes = donnees.get_meta(&"teintes")
	_controle = WorkerThreadPool.add_task(_verifier)

func _verifier() -> void:
	# Lecture seule des fichiers. Les objets du jeu restent sur le fil principal.
	for groupe: Dictionary in [_poses, _teintes]:
		for chemin: String in groupe:
			if _identique(chemin, groupe[chemin][0]):
				_valides[chemin] = true

func attendre(arbre: SceneTree) -> void:
	if _controle < 0:
		return
	if DisplayServer.get_name() != "headless":
		while not WorkerThreadPool.is_task_completed(_controle):
			await arbre.process_frame
	WorkerThreadPool.wait_for_task_completion(_controle)
	_controle = -1

func _identique(chemin: String, signature: String) -> bool:
	return not signature.is_empty() and FileAccess.file_exists(chemin) and FileAccess.get_sha256(chemin) == signature

func chemins() -> Array:
	return _poses.keys() + _teintes.keys()

func appliquer(chemin: String, source: Resource) -> void:
	if _controle >= 0 or not source is ArrayMesh or not _valides.has(chemin):
		return
	if _teintes.has(chemin):
		var couleurs: Array = _teintes[chemin]
		var tissu: ArrayMesh = source.get_meta(&"niveaux")[0]
		tissu.set_meta(&"valeur_bain", couleurs[1])
		tissu.set_meta(&"valeur_dessus", couleurs[2])
	elif _poses.has(chemin):
		var coupe: Array = _poses[chemin]
		var niveaux: Array[ArrayMesh] = [source]
		niveaux.append_array(source.get_meta(&"distances"))
		var variantes: Array = coupe[1]
		if niveaux.size() != variantes.size():
			return
		for i in niveaux.size():
			var base := niveaux[i]
			for j in 2:
				var pan: ArrayMesh = variantes[i][j]
				if pan:
					pan.surface_set_material(0, base.surface_get_material(0))
					base.set_meta(&"assis" if j == 0 else &"tailleur", pan)
					base = pan
