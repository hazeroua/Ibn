extends SceneTree
## Contrôle des voies au gabarit de trois mètres et des deux couches de navigation.
## node outils/godot.mjs script res://ville/outils/essai_marche.gd

const VOIES := [
	[[21,-6],[24,-5.7],[27.2,-3.36],[32,-2.62],[37,-3.14],[40.6,-3.35],[45.7,-2.42],[51.6,-0.89],[55.2,0]],
	[[26,-19],[25.6,-14],[24.8,-12],[24.6,-7.3],[23,-3.4],[21,0.2],[19.8,5.6],[19.1,9.3],[19.6,10.6]],
	[[48,-21],[47.6,-16],[47.5,-12],[46.22,-9.6],[46.37,-6.5],[46.8,-3],[49.1,-0.5],[51.56,2.4],[51.81,6.6],[50.73,10.6],[50.5,13.7],[50.24,15.46]]
]
var erreurs := 0


func _initialize() -> void:
	_controler.call_deferred()


func _controler() -> void:
	var ville := (load("res://ville/ville.tscn") as PackedScene).instantiate() as Node3D
	root.add_child(ville)
	var carte := ville.get_world_3d().navigation_map
	NavigationServer3D.map_set_use_async_iterations(carte, false)
	await physics_frame
	await physics_frame
	var espace := ville.get_world_3d().direct_space_state
	var cylindre := CylinderShape3D.new()
	cylindre.radius = 1.5
	cylindre.height = 2.85
	var requete := PhysicsShapeQueryParameters3D.new()
	requete.shape = cylindre
	requete.collision_mask = 1
	for voie: Array in VOIES:
		for i in range(1,voie.size()):
			var a := Vector3(voie[i-1][0],13.615,voie[i-1][1])
			var b := Vector3(voie[i][0],13.615,voie[i][1])
			requete.transform.origin = a
			requete.motion = b - a
			var fraction := espace.cast_motion(requete)[0]
			requete.motion = Vector3.ZERO
			if fraction < 1.0 or espace.intersect_shape(requete,1):
				print("Passage étroit entre ", a, " et ", b, " à ", a.lerp(b, fraction))
				erreurs += 1
			for couche in [1,2]:
				_chemin(carte, a, b, couche, 0.6)
	var compte := 0
	for m: Marker3D in ville.get_node("Marche").find_children("*","Marker3D",true,false):
		var p := m.global_position
		var client := p - m.global_basis.z * 2.7
		_chemin(carte, Vector3(24,12,-6),client,1,0.8)
		cylindre.height = 1.6
		cylindre.radius = 0.32
		requete.transform.origin = p + Vector3.UP
		if espace.intersect_shape(requete,1) or not m.is_in_group(&"etal") or not m.has_meta(&"metier"):
			print("Marchand mal placé ", p)
			erreurs += 1
		compte += 1
	print(compte," vendeurs, ", VOIES.size(), " passages, erreurs ", erreurs)
	quit(1 if erreurs or compte != 7 else 0)


func _chemin(carte: RID, a: Vector3, b: Vector3, couche: int, marge: float) -> void:
	a.y = 12.0
	b.y = 12.0
	var chemin := NavigationServer3D.map_get_path(carte,a,b,true,couche)
	if chemin.is_empty() or chemin[-1].distance_to(b) > marge or chemin[0].distance_to(a) > marge:
		print("Trajet incomplet ", a, " → ", b, " couche ", couche)
		erreurs += 1
