extends Node3D
## Les quatre paires habillées sont préparées par controle_membres.mjs.
## Le rendu ne dépend ni du catalogue des passants ni de la scène du marché.

const SOURCE := "res://corps/outils/sortie/membres%d.bin"
const LARGEUR := 1600
const HAUTEUR := 1200

func lire_modele(fichier: FileAccess) -> MeshInstance3D:
	var n := fichier.get_32()
	var nb := fichier.get_32()
	var points := fichier.get_buffer(n * 12).to_float32_array()
	var tons := fichier.get_buffer(n * 12).to_float32_array()
	var indices := fichier.get_buffer(nb * 4).to_int32_array()
	var sommets := PackedVector3Array()
	var teintes := PackedColorArray()
	var normales := PackedVector3Array()
	sommets.resize(n)
	teintes.resize(n)
	normales.resize(n)
	for i in n:
		var j := i * 3
		sommets[i] = Vector3(points[j], points[j+1], points[j+2])
		teintes[i] = Color(tons[j], tons[j+1], tons[j+2])
	for i in range(0, nb, 3):
		var a := indices[i]
		var b := indices[i+1]
		var c := indices[i+2]
		var normale := (sommets[c]-sommets[a]).cross(sommets[b]-sommets[a])
		normales[a] += normale
		normales[b] += normale
		normales[c] += normale
	for i in n:
		normales[i] = normales[i].normalized()
	var tableaux := []
	tableaux.resize(Mesh.ARRAY_MAX)
	tableaux[Mesh.ARRAY_VERTEX] = sommets
	tableaux[Mesh.ARRAY_COLOR] = teintes
	tableaux[Mesh.ARRAY_NORMAL] = normales
	tableaux[Mesh.ARRAY_INDEX] = indices
	var maille := ArrayMesh.new()
	maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux)
	var matiere := StandardMaterial3D.new()
	matiere.vertex_color_use_as_albedo = true
	matiere.vertex_color_is_srgb = false
	matiere.roughness = 0.79
	matiere.cull_mode = BaseMaterial3D.CULL_DISABLED
	maille.surface_set_material(0, matiere)
	var sujet := MeshInstance3D.new()
	sujet.mesh = maille
	return sujet

func _ready() -> void:
	var chemin := OS.get_environment("VUES")
	if chemin.is_empty() or DirAccess.make_dir_recursive_absolute(chemin) != OK:
		push_error("Répertoire VUES absent ou inaccessible")
		get_tree().quit(1)
		return
	var cadre := SubViewport.new()
	cadre.size = Vector2i(LARGEUR, HAUTEUR)
	cadre.own_world_3d = true
	cadre.msaa_3d = Viewport.MSAA_4X
	add_child(cadre)
	var studio := Node3D.new()
	cadre.add_child(studio)
	var appareil := Camera3D.new()
	studio.add_child(appareil)
	appareil.projection = Camera3D.PROJECTION_ORTHOGONAL
	appareil.position = Vector3(0, 0.89, -4)
	appareil.rotation.y = PI
	appareil.current = true
	var ambiance := Environment.new()
	ambiance.background_mode = Environment.BG_COLOR
	ambiance.background_color = Color("#d6d5d0")
	ambiance.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambiance.ambient_light_color = Color.WHITE
	ambiance.ambient_light_energy = 0.59
	appareil.environment = ambiance
	var jour := DirectionalLight3D.new()
	jour.light_energy = 2.15
	jour.rotation_degrees = Vector3(-38, 147, 0)
	jour.shadow_enabled = true
	jour.directional_shadow_max_distance = 7
	studio.add_child(jour)
	var sol := MeshInstance3D.new()
	sol.mesh = PlaneMesh.new()
	sol.position.y = -0.003
	studio.add_child(sol)
	for numero in range(1, 5):
		var fichier := FileAccess.open(SOURCE % numero, FileAccess.READ)
		if fichier == null:
			push_error("Exécuter controle_membres.mjs avant la prise de vues")
			get_tree().quit(1)
			return
		var coude := numero == 4
		appareil.size = 0.81 if coude else 1.94
		appareil.position.y = 1.22 if coude else 0.885
		var paire := Node3D.new()
		studio.add_child(paire)
		for cote in [1, -1]:
			var sujet := lire_modele(fichier)
			paire.add_child(sujet)
			sujet.rotation.y = -1.13 if coude else -0.32
			sujet.position.x = cote * appareil.size / 3.0
			if coude:
				sujet.position.x += 0.035
		fichier.close()
		cadre.render_target_update_mode = SubViewport.UPDATE_ONCE
		await RenderingServer.frame_post_draw
		var photo := cadre.get_texture().get_image()
		if photo.save_jpg(chemin.path_join("mem-%d.jpg" % numero), 0.96) != OK:
			push_error("Échec d’écriture de la vue %d" % numero)
			get_tree().quit(1)
			return
		paire.free()
	get_tree().quit()
