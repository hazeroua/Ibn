extends SceneTree
## Lit les maillages montés par exporter_personnages_three.mjs et garde les scènes et gestes Godot.
## node outils/godot.mjs script res://corps/outils/importer_personnages_three.gd

const SOURCE := "res://corps/outils/sortie/"
const DESTINATION := "res://corps/donnees/"


func _initialize() -> void:
	var fils := Planches.new()
	var pixels := FileAccess.get_file_as_bytes(SOURCE + "tissages.bin")
	const TAILLE := 512 * 512 * 4
	if pixels.size() != 8 * TAILLE:
		printerr("Tissages absents ou incomplets")
		quit(1)
		return
	for i in 8:
		var image := Image.create_from_data(512, 512, false, Image.FORMAT_RGBA8, pixels.slice(i * TAILLE, (i + 1) * TAILLE))
		image.generate_mipmaps()
		# BC7 garde les quatre canaux (dont les deux pentes du fil).
		if image.compress(Image.COMPRESS_BPTC) != OK:
			printerr("Échec de compression des tissages")
			quit(1)
			return
		fils.images.append(image)
	if ResourceSaver.save(fils, DESTINATION + "tissages.res", ResourceSaver.FLAG_COMPRESS) != OK:
		quit(1)
		return
	var matiere := ShaderMaterial.new()
	matiere.shader = load("res://corps/three_corps.gdshader")
	var variantes: Array[String] = ["heros"]
	var catalogue := load("res://corps/donnees/gens.res") as CatalogueGensCorps
	for g in catalogue.gens:
		for habit in g["tenues"]:
			for i in 4:
				variantes.append("%s_%s_%d" % [g["nom"], habit["nom"], i])
	for nom in variantes:
		var chemin := SOURCE + "three_" + nom + ".bin"
		if not FileAccess.file_exists(chemin):
			printerr("maillage absent : ", chemin)
			quit(1)
			return
		var brut := FileAccess.get_file_as_bytes(chemin)
		var debut := brut.decode_u32(0) + 4
		var fiche: Dictionary = JSON.parse_string(brut.slice(4, debut).get_string_from_utf8())
		var tranches: Dictionary = fiche["donnees"]
		var p := _flottants(brut, debut, tranches["p"])
		var normales := _flottants(brut, debut, tranches["no"])
		var couleurs := _flottants(brut, debut, tranches["couleurs"])
		var materiaux := _flottants(brut, debut, tranches["matieres"])
		var couture := _flottants(brut, debut, tranches["couture"])
		var repos := _flottants(brut, debut, tranches["repos"])
		var clin := _flottants(brut, debut, tranches["clin"])
		var tissus := PackedVector2Array()
		var sommets := PackedVector3Array()
		var directions := PackedVector3Array()
		var teintes := PackedColorArray()
		var plans := PackedVector2Array()
		var n := int(fiche["sommets"])
		sommets.resize(n)
		directions.resize(n)
		teintes.resize(n)
		plans.resize(n)
		tissus.resize(n)
		for i in n:
			sommets[i] = Vector3(p[3 * i], p[3 * i + 1], p[3 * i + 2])
			directions[i] = Vector3(normales[3 * i], normales[3 * i + 1], normales[3 * i + 2])
			teintes[i] = Color(couleurs[3 * i], couleurs[3 * i + 1], couleurs[3 * i + 2])
			plans[i] = Vector2(materiaux[i], couture[3 * i])
			tissus[i] = Vector2(couture[3 * i + 1], couture[3 * i + 2])
			if materiaux[i] == 16.0 and couture[3 * i] == 0.0:
				# Sur la peau, ni tissage ni bord flottant. Réutiliser ces trois canaux.
				tissus[i] = Vector2(clin[3 * i], clin[3 * i + 1])
				repos[4 * i + 3] = clin[3 * i + 2]
		var tableaux := []
		tableaux.resize(Mesh.ARRAY_MAX)
		tableaux[Mesh.ARRAY_VERTEX] = sommets
		tableaux[Mesh.ARRAY_NORMAL] = directions
		tableaux[Mesh.ARRAY_COLOR] = teintes
		tableaux[Mesh.ARRAY_TEX_UV] = plans
		tableaux[Mesh.ARRAY_TEX_UV2] = tissus
		tableaux[Mesh.ARRAY_CUSTOM0] = repos
		tableaux[Mesh.ARRAY_BONES] = _octets(brut, debut, tranches["osJeu"]).to_int32_array()
		tableaux[Mesh.ARRAY_WEIGHTS] = _flottants(brut, debut, tranches["poids"])
		tableaux[Mesh.ARRAY_INDEX] = _octets(brut, debut, tranches["index"]).to_int32_array()
		var maille := ArrayMesh.new()
		var format := Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
		var niveaux := {}
		if nom != "heros":
			niveaux[0.018] = _octets(brut, debut, tranches["lod0"]).to_int32_array()
			niveaux[0.042] = _octets(brut, debut, tranches["lod1"]).to_int32_array()
		maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux, [], niveaux, format)
		var yeux := PackedVector3Array()
		for v: Array in fiche["yeux"]:
			yeux.append(Vector3(v[0], v[1], v[2]))
		maille.set_meta(&"pivots_yeux", yeux)
		maille.surface_set_material(0, matiere)
		maille.custom_aabb = AABB(Vector3(-1.2, -0.5, -1.2), Vector3(2.4, 2.8, 2.4))
		var sortie := DESTINATION + "three_" + nom + ".res"
		var erreur := ResourceSaver.save(maille, sortie, ResourceSaver.FLAG_COMPRESS)
		if erreur != OK:
			printerr("erreur d'import : ", sortie, " ", error_string(erreur))
			quit(1)
			return
		print(nom, " : ", fiche["triangles"], " triangles Three.js")
	quit()


static func _octets(brut: PackedByteArray, debut: int, tranche: Array) -> PackedByteArray:
	return brut.slice(debut + int(tranche[0]), debut + int(tranche[0]) + int(tranche[1]))


static func _flottants(brut: PackedByteArray, debut: int, tranche: Array) -> PackedFloat32Array:
	return _octets(brut, debut, tranche).to_float32_array()
