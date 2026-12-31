extends SceneTree
## Lit les maillages montés par exporter_personnages_three.mjs et garde les scènes et gestes Godot.
## node outils/godot.mjs script res://corps/outils/importer_personnages_three.gd

const SOURCE := "res://corps/outils/sortie/"
const DESTINATION := "res://corps/donnees/"


func _initialize() -> void:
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
		var sommets := PackedVector3Array()
		var directions := PackedVector3Array()
		var teintes := PackedColorArray()
		var plans := PackedVector2Array()
		var n := int(fiche["sommets"])
		sommets.resize(n)
		directions.resize(n)
		teintes.resize(n)
		plans.resize(n)
		for i in n:
			sommets[i] = Vector3(p[3 * i], p[3 * i + 1], p[3 * i + 2])
			directions[i] = Vector3(normales[3 * i], normales[3 * i + 1], normales[3 * i + 2])
			teintes[i] = Color(couleurs[3 * i], couleurs[3 * i + 1], couleurs[3 * i + 2])
			plans[i] = Vector2(materiaux[i], 0.0)
		var tableaux := []
		tableaux.resize(Mesh.ARRAY_MAX)
		tableaux[Mesh.ARRAY_VERTEX] = sommets
		tableaux[Mesh.ARRAY_NORMAL] = directions
		tableaux[Mesh.ARRAY_COLOR] = teintes
		tableaux[Mesh.ARRAY_TEX_UV] = plans
		tableaux[Mesh.ARRAY_BONES] = _octets(brut, debut, tranches["osJeu"]).to_int32_array()
		tableaux[Mesh.ARRAY_WEIGHTS] = _flottants(brut, debut, tranches["poids"])
		tableaux[Mesh.ARRAY_INDEX] = _octets(brut, debut, tranches["index"]).to_int32_array()
		var maille := ArrayMesh.new()
		maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux)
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
