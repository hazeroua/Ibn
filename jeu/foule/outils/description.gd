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
	_quartiers.preparer(self, true)
	attention.preparer(self)
	_sondes()
	hameaux.preparer(self)
	_visibilite.free()
