extends Foule
## Repères bruts de l’atelier, sans fabriquer les corps ni ouvrir le jeu.
func _ready() -> void:
	_hasard.seed = 1347
	for n in get_tree().get_nodes_in_group(&"etal"):
		var e := n as Node3D
		var p := Vector2(e.global_position.x, e.global_position.z)
		_buts.append(e.global_position - e.global_basis.z * 2.7)
		if not SANS_COMPTOIR.any(func(q: Vector2) -> bool: return q.distance_to(p) < 1.2):
			places.append(PlaceFoule.etal(e))
	for n in get_tree().get_nodes_in_group(&"flanerie"):
		# Les haltes de la fontaine et du conteur remplacent les deux groupes génériques.
		var q := (n as Node3D).global_position
		if q.distance_squared_to(Vector3(30, 12, -14)) < 16.0 or q.distance_squared_to(Vector3(38, 12, 12)) < 16.0:
			continue
		var groupe := PlaceFoule.groupe(n as Node3D, _hasard)
		rues.aligner(groupe)
		places.append(groupe)
		_buts.append((n as Node3D).global_position - (n as Node3D).global_basis.z * 1.8)
	PlaceFoule.peupler_place(places, _circulation.passages)
	_buts.append_array(_circulation.passages)
	PlaceFoule.ajouter_passages(_buts)
	# Points de passage de rues.js. Le moteur trace lui-même le chemin.
	for rue in preload("res://ville/outils/plan_tunis.gd").RUES:
		var noeuds: Array = rue[2]
		for i in range(2,noeuds.size(),2):
			var a := Vector3(noeuds[i-2],Monde.SOL_TUNIS,noeuds[i-1])
			var b := Vector3(noeuds[i],Monde.SOL_TUNIS,noeuds[i+1])
			var n := ceili(a.distance_to(b)/11.0)
			for k in n:
				_buts.append(a.lerp(b,k/float(n)))
	var carnet := ConfigFile.new()
	carnet.load("res://foule/donnees/vie.cfg")
	for nom in carnet.get_section_keys("postes"):
		var ligne: Array = carnet.get_value("postes",nom)
		var pl := PlaceFoule.new()
		pl.centre = Vector3(ligne[0],Monde.SOL_TUNIS,ligne[1])
		pl.metier = StringName(ligne[3])
		pl.spectateur = true
		pl.au_sol = ligne[4]
		pl._ajouter(pl.centre,ligne[2],pl.au_sol)
		places.append(pl)
		_buts.append(pl.centre)
	_quartiers.preparer(self)
	attention.preparer(self)
	_sondes()
	hameaux.preparer(self)
	_visibilite.free()
