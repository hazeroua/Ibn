extends SceneTree
## Lit les maillages montés par exporter_personnages_three.mjs et garde les scènes et gestes Godot.
## node outils/godot.mjs script res://corps/outils/importer_personnages_three.gd

const SOURCE := "res://corps/outils/sortie/"
const DESTINATION := "res://corps/donnees/"


func _initialize() -> void:
	var fin := OS.get_cmdline_user_args().has("--fin")
	var selection := OS.get_cmdline_user_args()
	selection.erase("--fin")
	if selection.has("carrure"):
		var noms := FileAccess.get_file_as_string(SOURCE+"retenues.txt").split("\n",false)
		if noms.is_empty():
			printerr("Liste des coupes absente")
			quit(1)
			return
		selection.clear()
		for nom in noms:
			selection.append(nom)
	if fin:
		DirAccess.make_dir_recursive_absolute(DESTINATION + "fins")
	if selection.is_empty() and not _atlas(fin):
		quit(1)
		return
	_importer(fin, selection)


func _atlas(fin: bool) -> bool:
	var fils := Planches.new()
	var pixels := FileAccess.get_file_as_bytes(SOURCE + ("sillons.bin" if fin else "tissages.bin"))
	const TAILLE := 512 * 512 * 4
	var pas := 4 * TAILLE if fin else TAILLE
	var nombre := 3 if fin else 8
	if pixels.size() != nombre * pas:
		printerr("Tissages absents ou incomplets")
		return false
	var atlas := Image.create_empty(512,512,false,Image.FORMAT_RGBA8)
	for i in nombre:
		var cote := 1024 if fin else 512
		var image := Image.create_from_data(cote, cote, false, Image.FORMAT_RGBA8, pixels.slice(i * pas, (i + 1) * pas))
		if fin:
			image.resize(248, 248, Image.INTERPOLATE_LANCZOS)
			atlas.blit_rect(image,Rect2i(0,0,248,248), Vector2i(4 + (i%2)*256,4+(i>>1)*256))
			if i < 2:
				continue
			image = atlas
		image.generate_mipmaps()
		# BC7 garde les quatre canaux (dont les deux pentes du fil).
		if image.compress(Image.COMPRESS_BPTC) != OK:
			printerr("Échec de compression des tissages")
			return false
		fils.images.append(image)
	if ResourceSaver.save(fils, DESTINATION + ("sillons.res" if fin else "tissages.res"), ResourceSaver.FLAG_COMPRESS) != OK:
		return false
	return true


func _importer(fin: bool, selection: PackedStringArray) -> void:
	var matiere := ShaderMaterial.new()
	matiere.shader = load("res://corps/three_corps.gdshader")
	var variantes: Array[String] = ["heros"]
	var catalogue := load("res://corps/donnees/gens.res") as CatalogueGensCorps
	for g in catalogue.gens:
		for habit in g["tenues"]:
			for i in 4:
				variantes.append("%s_%s_%d" % [g["nom"], habit["nom"], i])
	for nom in variantes:
		if not selection.is_empty() and not selection.has(nom):
			continue
		var chemin := SOURCE + ("fin_" if fin else "three_") + nom + ".bin"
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
		var duvet := _octets(brut, debut, tranches["duvet"]) if fin else PackedByteArray()
		var tissus := PackedVector2Array()
		var sommets := PackedVector3Array()
		var directions := PackedVector3Array()
		var teintes := PackedColorArray()
		var plans := PackedVector2Array()
		var n := int(fiche["sommets"])
		var poids := _flottants(brut, debut, tranches["poids"])
		if fin:
			# À 1,60 m, un écart de 1/255 déplace déjà un sommet de 6 mm.
			# Corriger l'arrondi des poids sources avant la conversion en 16 bits.
			for j in range(0, 4 * n, 4):
				var somme := poids[j] + poids[j+1] + poids[j+2] + poids[j+3]
				if somme <= 0.0:
					printerr("Sommet sans attache dans ", nom)
					quit(1)
					return
				if absf(somme - 1.0) > 0.000001:
					for k in 4:
						poids[j+k] /= somme
		sommets.resize(n)
		directions.resize(n)
		teintes.resize(n)
		plans.resize(n)
		tissus.resize(n)
		for i in n:
			sommets[i] = Vector3(p[3 * i], p[3 * i + 1], p[3 * i + 2])
			directions[i] = Vector3(normales[3 * i], normales[3 * i + 1], normales[3 * i + 2])
			# Surface opaque. Le quatrième canal distingue les maillages fins
			# et garde la densité de barbe, sans attribut supplémentaire.
			var marque := 0.8 - 0.6 * duvet[i] / 255.0 if fin else 1.0
			teintes[i] = Color(couleurs[3 * i], couleurs[3 * i + 1], couleurs[3 * i + 2], marque)
			plans[i] = Vector2(materiaux[i], couture[3 * i])
			tissus[i] = Vector2(couture[3 * i + 1], couture[3 * i + 2])
			if roundi(materiaux[i]) == 16 and roundi(couture[3 * i]) == 0:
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
		tableaux[Mesh.ARRAY_WEIGHTS] = poids
		tableaux[Mesh.ARRAY_INDEX] = _octets(brut, debut, tranches["index"]).to_int32_array()
		var maille := ArrayMesh.new()
		var format := Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
		var niveaux := {}
		if fin:
			for j in 3:
				tableaux[Mesh.ARRAY_CUSTOM1 + j] = _octets(brut, debut, tranches["jeu%d" % j])
			# Les trois attributs suivants sont au format par défaut RGBA8_UNORM.
			var seuils := [0.0065, 0.013, 0.022, 0.035, 0.042]
			var variantes_distance: Array[ArrayMesh] = []
			for j in 5:
				var indices := _octets(brut, debut, tranches["lod%d" % j]).to_int32_array()
				niveaux[seuils[j]] = indices
				var reduit := ArrayMesh.new()
				var limite := 0
				for indice in indices:
					limite = maxi(limite,indice+1)
				var coupe := tableaux.duplicate()
				for k in Mesh.ARRAY_INDEX:
					if tableaux[k] != null:
						coupe[k] = tableaux[k].slice(0,limite*(tableaux[k].size()/n))
				coupe[Mesh.ARRAY_INDEX] = indices
				reduit.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,coupe,[],{},format)
				reduit.surface_set_material(0,matiere)
				reduit.custom_aabb = AABB(Vector3(-1.2,-0.5,-1.2),Vector3(2.4,2.8,2.4))
				reduit.set_meta(&"coiffe", StringName(fiche["coiffe"]))
				variantes_distance.append(reduit)
			maille.set_meta(&"distances",variantes_distance)
		elif nom != "heros":
			niveaux[0.018] = _octets(brut, debut, tranches["lod0"]).to_int32_array()
			niveaux[0.042] = _octets(brut, debut, tranches["lod1"]).to_int32_array()
		maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux, [], niveaux, format)
		var yeux := PackedVector3Array()
		for v: Array in fiche["yeux"]:
			yeux.append(Vector3(v[0], v[1], v[2]))
		if fiche.has("mannequin"):
			maille.set_meta(&"mannequin", true)
			var os: PackedInt32Array = tableaux[Mesh.ARRAY_BONES]
			maille.set_meta(&"coude_visible",os.has(66) or os.has(68))
			if fiche.has("bras"):
				var axe: Array = fiche["bras"]
				maille.set_meta(&"bras",Vector3(axe[0],axe[1],axe[2]))
			maille.set_meta(&"axe_coude",float(fiche.get("axe",0.176)))
			var largeur := 0.0
			for sommet in sommets:
				if sommet.y > 1.31 and sommet.y < 1.415:
					largeur = maxf(largeur, absf(sommet.x))
			maille.set_meta(&"demi_largeur", largeur)
		maille.set_meta(&"pivots_yeux", yeux)
		maille.set_meta(&"coiffe", StringName(fiche["coiffe"]))
		maille.surface_set_material(0, matiere)
		maille.custom_aabb = AABB(Vector3(-1.2, -0.5, -1.2), Vector3(2.4, 2.8, 2.4))
		var sortie := DESTINATION + ("fins/" if fin else "") + "three_" + nom + ".res"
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
