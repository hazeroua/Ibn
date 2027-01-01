extends RefCounted
## Mesures de la scène exacte, fabriquées sans GPU par outils/fabriquer_series.gd.
## Une autre scène ou un fichier modifié conserve le calcul habituel de la ville.
const FICHIER := "res://principal/series.res"

static func appliquer(lots: Node, decors: Node, loin: ShaderMaterial, series: Array[MultiMeshInstance3D], rayons: PackedFloat32Array) -> bool:
	if lots.scene_file_path.is_empty() or not ResourceLoader.exists(FICHIER):
		return false
	var limites := load(FICHIER)
	if not limites:
		return false
	if not decors.scene_file_path.is_empty() and limites.get_meta(&"decors") == FileAccess.get_sha256(decors.scene_file_path):
		var menus: Dictionary = limites.get_meta(&"menus")
		for objet in decors.get_children():
			if menus.has(objet.name):
				# Le répartiteur déplace les matrices dans sa copie.
				objet.set_meta(&"instances_fixes", menus[objet.name].duplicate())
	if limites.get_meta(&"source") != FileAccess.get_sha256(lots.scene_file_path):
		return false
	var boites: Array = limites.get_meta(&"boites")
	var distances: PackedFloat32Array = limites.get_meta(&"rayons")
	if boites.size() != lots.get_child_count() or distances.size() != boites.size():
		return false
	rayons.append_array(distances)
	for k in boites.size():
		var i := lots.get_child(k) as MultiMeshInstance3D
		if i.visibility_range_begin > 0.0:
			i.material_override = loin
		i.multimesh.custom_aabb = boites[k]
		series.append(i)
	return true
