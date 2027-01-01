extends Node
## Fabriquer sur le vrai départ, sans carte graphique. On ne garde que les
## nouvelles mailles produites par les fonctions de couture du jeu.
func _ready() -> void:
	if DisplayServer.get_name() != "headless":
		push_error("La préparation des poses demande le moteur sans fenêtre.")
		get_tree().quit(1)
		return
	get_tree().root.set_meta(&"atelier_poses",true)
	Monde.pret.connect(_sauver)
	var jeu := (load("res://principal/principal.tscn") as PackedScene).instantiate()
	jeu.reportage = true
	add_child(jeu)

func _sauver() -> void:
	var distances: Node = get_viewport().get_meta(&"details_corps") if get_viewport().has_meta(&"details_corps") else null
	var choix := {}
	# Les nouvelles tenues portent leurs propres plis. Dans ce cas, seules
	# les valeurs des bains sont à précalculer.
	var figures: Array = distances.figures if distances else []
	for f in figures:
		var source: ArrayMesh = f.mailles[0]
		var cle := source.resource_path
		if choix.has(cle):
			continue
		var poses := []
		for m: ArrayMesh in f.mailles:
			var assis := m.get_meta(&"assis") as ArrayMesh if m.has_meta(&"assis") else null
			var base: ArrayMesh = assis if assis else m
			var plie := base.get_meta(&"tailleur") as ArrayMesh if base.has_meta(&"tailleur") else null
			poses.append([assis,plie])
		choix[cle] = poses
	var somme := 0
	var assises := 0
	var tailleurs := 0
	var donnees := {}
	for chemin: String in choix:
		var poses: Array = choix[chemin]
		for paire: Array in poses:
			if paire[0]:
				assises += 1
			if paire[1]:
				tailleurs += 1
			for pan: ArrayMesh in paire:
				if pan:
					pan.surface_set_material(0,null)
					somme += pan.surface_get_array_len(0)
		donnees[chemin] = [FileAccess.get_sha256(chemin),poses]
	var r := Resource.new()
	r.set_meta(&"poses",donnees)
	var teintes := {}
	for nom: String in preload("res://corps/couture/personne.gd")._collection:
		var peau: ArrayMesh = preload("res://corps/couture/personne.gd")._collection[nom]
		var tissu: ArrayMesh = peau.get_meta(&"niveaux")[0]
		teintes[peau.resource_path] = [FileAccess.get_sha256(peau.resource_path), tissu.get_meta(&"valeur_bain"), tissu.get_meta(&"valeur_dessus")]
	r.set_meta(&"teintes",teintes)
	var recettes := {}
	for fichier in ["indices_plis.gd", "reprises_plis.gd", "tailleur.gd", "couture/personne.gd"]:
		var chemin: String = "res://corps/" + fichier
		recettes[chemin] = FileAccess.get_sha256(chemin)
	r.set_meta(&"recettes",recettes)
	if teintes.is_empty() and donnees.is_empty():
		push_error("La scène ne contient aucune tenue à préparer.")
		get_tree().quit(1)
		return
	var verdict := ResourceSaver.save(r,"res://principal/poses.res",ResourceSaver.FLAG_COMPRESS)
	print("FABRIQUE ",teintes.size()," teintures, ",choix.size()," modèles, ",assises," assises, ",tailleurs," tailleurs, ",somme," sommets, ",verdict)
	get_tree().quit(verdict)
