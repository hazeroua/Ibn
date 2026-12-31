extends EssaiBase
## Où sont les repères, et sont-ils reliés aux trajets des gens ?


func jouer() -> void:
	var carte := Monde.heros.get_world_3d().navigation_map
	for g: StringName in [&"etal", &"flanerie", &"priere", &"ablution"]:
		var l := get_tree().get_nodes_in_group(g)
		print("== ", g, " ", l.size())
		for k in l.size():
			if l.size() > 90 and k % 25:
				continue
			var n := l[k] as Node3D
			var p := n.global_position
			var q := NavigationServer3D.map_get_closest_point(carte, p)
			var metas: Array[String] = []
			for m in n.get_meta_list():
				metas.append("%s=%s" % [m, n.get_meta(m)])
			var av := -n.global_basis.z
			print("%s av(%.1f,%.1f) nav %.2f %s" % [p.snappedf(0.1), av.x, av.z, p.distance_to(q), " ".join(metas)])
