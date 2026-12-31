extends EssaiBase
## Pour comprendre un raté en ville : navigation, repères, souris sans fenêtre, sol sous les huit endroits de poids.gd.


func jouer() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	print("souris demandée capturée, lue : ", Input.mouse_mode)
	var carte := Monde.heros.get_world_3d().navigation_map
	print("carte active ", NavigationServer3D.map_is_active(carte), ", passage ", NavigationServer3D.map_get_iteration_id(carte), ", case ", NavigationServer3D.map_get_cell_size(carte))
	for r in tous(get_tree().root, &"NavigationRegion3D"):
		var n := r as NavigationRegion3D
		var m := n.navigation_mesh
		print("région ", n.get_path(), " active ", n.enabled, " couches ", n.navigation_layers, " polygones ", m.get_polygon_count() if m else -1, " bornes ", NavigationServer3D.region_get_bounds(n.get_rid()))
	for g: StringName in [&"etal", &"flanerie", &"priere", &"ablution", &"lampe", &"fontaine", &"puits", &"coin"]:
		var l := get_tree().get_nodes_in_group(g)
		print("repères ", g, " : ", l.size(), "  ", (l[0] as Node3D).global_position if l.size() else "")
	var temoin := (get_tree().get_nodes_in_group(&"flanerie")[0] as Node3D).global_position
	for s in 6:
		print("après ", s, " s : passage ", NavigationServer3D.map_get_iteration_id(carte), ", écart au trajet le plus proche ", temoin.distance_to(NavigationServer3D.map_get_closest_point(carte, temoin)))
		if s == 4:
			NavigationServer3D.map_force_update(carte)
		await secondes(1.0)
	var f := get_tree().get_nodes_in_group(&"flanerie") + get_tree().get_nodes_in_group(&"etal")
	for k in mini(4, f.size() - 1):
		var a := (f[k] as Node3D).global_position
		var b := (f[k + 1] as Node3D).global_position
		print("de ", a, " vers ", b, " : ", NavigationServer3D.map_get_path(carte, a, b, true).size(), " points ; plus proche ", NavigationServer3D.map_get_closest_point(carte, a))
	for p: Vector3 in [Vector3(155, 12, 0), Vector3(0, 12, 0), Vector3(-40, 12, -70), Vector3(0, 12, 135)]:
		var t := rayon(p + Vector3.UP * 40.0, p + Vector3.DOWN * 5.0)
		print("sous le ciel en ", p, " : ", t["position"].y if t else "rien")
	var d := tous(get_tree().root, &"StaticBody3D").filter(func(n: Node) -> bool: return module(n) == "decors")
	for n: Node in d.slice(0, 200):
		var bas := INF
		for i in tous(n, &"MeshInstance3D"):
			bas = minf(bas, ((i as MeshInstance3D).global_transform * (i as MeshInstance3D).get_aabb()).position.y)
		if absf(bas - (n as Node3D).global_position.y) > 0.1:
			print("décor ", n.name, " : bas à ", snappedf(bas - (n as Node3D).global_position.y, 0.01), " m de son origine")
