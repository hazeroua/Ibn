extends "res://foule/outils/marche_essai.gd"
## node outils/godot.mjs lancer res://foule/outils/mesure.tscn 60
## Coût au départ, réserve entière, sans occultation ni ombres, mailles au détail maximal.
func _ready() -> void:
	Reglages.qualite = 2
	super._ready()

func jouer() -> void:
	var f := get_tree().root.find_children("*", "Foule", true, false)[0] as Foule
	await pas(120)
	var mesures := PackedInt32Array()
	mesures.resize(720)
	var pic_objets := 0
	var pic_triangles := 0
	for i in mesures.size():
		await get_tree().physics_frame
		mesures[i] = f.cout_us
		var visibles := 0
		var faces := 0
		for p in f.gens:
			var outil := p.geste._objet
			if outil.visible and outil.mesh:
				visibles += 1
				var m := outil.mesh as ArrayMesh
				@warning_ignore("integer_division")
				faces += m.surface_get_array_len(0) / 3
		pic_objets = maxi(pic_objets, visibles)
		pic_triangles = maxi(pic_triangles, faces)
	mesures.sort()
	var triangles := 0
	var appels := 0
	var textures := {}
	var octets := 0
	for p in f.gens:
		for m: MeshInstance3D in p.corps.find_children("*", "MeshInstance3D", true, false):
			if not m.mesh or not m.visible or m == p.geste._objet:
				continue
			for i in m.mesh.get_surface_count():
				var maille := m.mesh as ArrayMesh
				var indices := maille.surface_get_array_index_len(i)
				@warning_ignore("integer_division")
				triangles += (indices if indices > 0 else maille.surface_get_array_len(i)) / 3
				appels += 1
				var mat := m.get_active_material(i) as ShaderMaterial
				if mat:
					for cle: StringName in [&"tissages", &"sillons", &"grain"]:
						var t: Variant = mat.get_shader_parameter(cle)
						if t and not textures.has(t):
							textures[t] = true
							if t is TextureLayered:
								for couche in (load("res://corps/donnees/%s.res" % cle) as Planches).images:
									octets += couche.get_data_size()
							elif t is Texture2D:
								octets += t.get_image().get_data_size()
	print("Actifs ", f._compter(Foule.VENDRE), " vendeurs ", f._compter(Foule.FLANER), " flâneurs ", f._compter(Foule.MARCHER), " marcheurs")
	print("Pic des accessoires ajoutés ", pic_triangles, " triangles, ", pic_objets, " appels")
	print("Réserve ", f.gens.size(), " triangles ", triangles, " surfaces ", appels,
		" textures ", textures.size(), " octets ", octets, " médiane µs ", mesures[360], " p95 ", mesures[684])
	var objets := preload("res://foule/gestes/objets.gd")
	var plafond := 0
	for maille: ArrayMesh in objets.formes.values():
		@warning_ignore("integer_division")
		plafond = maxi(plafond, maille.surface_get_array_len(0) / 3)
	print("Un accessoire de foule au maximum par personne, au plus ", plafond, " triangles par appel")
	voir("mesure complète", mesures[360] > 0 and triangles > 0, mesures.size())
