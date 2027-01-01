extends SceneTree
## node outils/godot.mjs script res://ville/outils/integrite/matieres.gd
## Après habillage, y compris substitutions par instance et matériaux des lots.
func _initialize() -> void:
	_verifier.call_deferred()

func _verifier() -> void:
	var erreurs := 0
	var total := 0
	var appuis := 0
	for lieu in ["terre","ville"]:
		var decor := (load("res://%s/%s.tscn" % [lieu,lieu]) as PackedScene).instantiate()
		root.add_child(decor)
		await process_frame
		if lieu == "terre":
			await physics_frame
			await physics_frame
			var controle: RefCounted = load("res://ville/outils/integrite/contacts.gd").new()
			appuis += controle.essayer(decor)
			appuis += controle._pieds(decor.get_node("Semis"), decor.relief)
		for g: GeometryInstance3D in decor.find_children("*","GeometryInstance3D",true,false):
			var m: Mesh
			if g is MultiMeshInstance3D and g.multimesh:
				m = g.multimesh.mesh
			elif g is MeshInstance3D:
				m = g.mesh
			if not m:
				continue
			for i in m.get_surface_count():
				total += 1
				var mat := g.material_override
				if not mat:
					mat = g.get_active_material(i) if g is MeshInstance3D else m.surface_get_material(i)
				if not mat or (mat is ShaderMaterial and not mat.shader):
					erreurs += 1
					if erreurs <= 20:
						push_error("Matière absente %s surface %d" % [g.get_path(),i])
		decor.free()
	print(total," surfaces, ",erreurs," sans matière")
	quit(1 if erreurs or appuis or not total else 0)
