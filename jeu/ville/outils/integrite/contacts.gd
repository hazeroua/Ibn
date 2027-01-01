extends RefCounted
## Tester le serveur physique, pas seulement la présence de nœuds de collision.
## Les dimensions de l'intrados viennent du maillage du lieu.
var tests := 0
var echecs := 0


func _verifier(ok: bool, detail: String) -> void:
	tests += 1
	if not ok:
		echecs += 1
		if echecs <= 10:
			printerr("Contact absent ", detail)


func essayer(pays: Node3D) -> int:
	var espace := pays.get_world_3d().direct_space_state
	var semis := pays.get_node("Semis") as SemisTerre
	var poses: Dictionary[Vector3,Transform3D] = {}
	for n in semis.get_children():
		if not n is StaticBody3D:
			continue
		var corps := (n as StaticBody3D).get_rid()
		for i in PhysicsServer3D.body_get_shape_count(corps):
			var t := PhysicsServer3D.body_get_shape_transform(corps,i)
			poses[t.origin] = t
	for nom: StringName in [&"muret",&"bloc_a",&"bloc_c",&"bloc_d"]:
		var v: PackedFloat32Array = semis.semis.places.get(nom,PackedFloat32Array())
		var maille: Mesh = semis.flore.formes[nom][0]
		for i in range(0,v.size(),12):
			var t := SemisTerre.pose(v,i)
			if nom != &"muret" and (t*maille.get_aabb()).end.y-t.origin.y < 0.3:
				continue
			_verifier(poses.has(t.origin) and poses[t.origin].is_equal_approx(t), str(nom," ",t.origin))
	print(tests," poses de pierre comparées au serveur")
	const Estive := preload("res://terre/estive.gd")
	var estive := pays.get_node("Estive") as Estive
	for lot in estive._betes:
		for pose in lot.poses:
			var p := lot.global_transform * pose
			var requete := PhysicsRayQueryParameters3D.create(p*Vector3(-.6,.47,0),p*Vector3(.6,.47,0),Monde.COUCHE_DECOR)
			var r := espace.intersect_ray(requete)
			_verifier(not r.is_empty() and lot.get_parent().is_ancestor_of(r.collider),str("troupeau ",p.origin))
	var arcs := 0
	var parapets := 0
	for c: CollisionShape3D in pays.get_node("Lieux").find_children("*","CollisionShape3D",true,false):
		if c.shape is BoxShape3D:
			var boite := c.shape as BoxShape3D
			if is_equal_approx(boite.size.y, .55) and is_equal_approx(minf(boite.size.x, boite.size.z), .28):
				var axe := Vector3.RIGHT if boite.size.x < boite.size.z else Vector3.BACK
				var rive := c.global_transform
				var tir := PhysicsRayQueryParameters3D.create(rive * (-axe * .45), rive * (axe * .45), c.get_parent().collision_layer)
				var mur := espace.intersect_ray(tir)
				_verifier(not mur.is_empty() and mur.collider == c.get_parent() and mur.position.distance_to(rive * (-axe * .14)) < .03, str("parapet ",rive.origin))
				parapets += 1
		if not c.shape is ConcavePolygonShape3D:
			continue
		var t := c.global_transform
		var test := PhysicsRayQueryParameters3D.create(t.origin,t*Vector3(0,6,0),c.get_parent().collision_layer)
		var r := espace.intersect_ray(test)
		_verifier(not r.is_empty() and r.collider == c.get_parent() and absf(r.position.y-t.origin.y-3.5)<.03, str("cintre ",t.origin))
		arcs += 1
	_verifier(arcs>0,"aucune voûte")
	_verifier(parapets > 0 and parapets % 4 == 0, "rebords incomplets")
	print(parapets," parapets, ",arcs," voûtes, ",tests," contrôles de collision, ",echecs," échecs")
	return echecs


## Les MultiMesh de flore ne contiennent que ce qui est autour du joueur.
## Parcourir les positions de semis originales et la base du niveau proche.
func _pieds(semis: SemisTerre, relief: DonneesRelief) -> int:
	var total := 0
	var rates := 0
	for nom: StringName in semis.semis.places:
		var poses: PackedFloat32Array = semis.semis.places[nom]
		var forme: Mesh = semis._especes[semis.semis.places.keys().find(nom)].lots[0].mesh
		const Racines := preload("res://terre/outils/enraciner.gd")
		var points := Racines.sommets(forme)
		for j in range(0, poses.size(), 12):
			var t := SemisTerre.pose(poses, j)
			total += 1
			var ecart := Racines.ecart(t, points, relief)
			if ecart > 0.03:
				rates += 1
				if rates <= 12:
					printerr(nom, " ", t.origin, " écart ", ecart)
	print(total, " semis, ", rates, " pieds au-delà de 3 cm")
	return rates
