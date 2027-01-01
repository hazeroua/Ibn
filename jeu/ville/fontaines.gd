extends RefCounted
const PLAN := preload("res://ville/tunis_fontaines.gd")
const TOUR := preload("res://ville/taille.gd")
const PIERRE := preload("res://ville/pierre.gdshader")
const EAU := preload("res://ville/bassin.gdshader")
const JET := preload("res://ville/filets.gdshader")


## Le bâti importé est groupé par quartier. Garder tous les autres triangles,
## leur matière et la silhouette simplifiée qui porte déjà l'ombre du bassin.
func _retirer(quartiers: Node, numero: int, plages: Array) -> bool:
	var lots: Array[MeshInstance3D] = []
	for prefixe: String in ["pres_", "moyen_", "loin_"]:
		var lot := quartiers.get_node_or_null(prefixe + str(numero)) as MeshInstance3D
		if not lot or lot.mesh.get_surface_count() != (2 if lots.size() == 1 else 1):
			return false
		for j in lot.mesh.get_surface_count():
			# Les raccords de maçonnerie sont ajoutés en queue de surface.
			var ajout: int = lot.mesh.surface_get_array_index_len(j) - int(plages[lots.size()+j][0])
			if ajout < 0 or ajout % 30 != 0:
				return false
		lots.append(lot)
	for i in lots.size():
		var ancien := lots[i].mesh as ArrayMesh
		var nouveau := ArrayMesh.new()
		for j in ancien.get_surface_count():
			var a := ancien.surface_get_arrays(j)
			var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
			var coupes: Array = plages[i+j]
			var reste := PackedInt32Array()
			var debut := 0
			for k in range(1,coupes.size(),2):
				reste.append_array(indices.slice(debut,coupes[k]))
				debut = coupes[k+1]
			reste.append_array(indices.slice(debut))
			a[Mesh.ARRAY_INDEX] = reste
			nouveau.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
			nouveau.surface_set_name(j,"bati")
			nouveau.surface_set_material(j,ancien.surface_get_material(j))
		lots[i].mesh = nouveau
	if PLAN.COUVERCLES.has(numero):
		# Laisser les quatre murs dans la passe d'ombre, ouvrir le dessus.
		var ombre := quartiers.get_node("ombre_" + str(numero)) as MeshInstance3D
		var plage: Array = PLAN.COUVERCLES[numero]
		var faces := ombre.mesh.surface_get_arrays(0)
		var ids: PackedInt32Array = faces[Mesh.ARRAY_INDEX]
		faces[Mesh.ARRAY_INDEX] = ids.slice(0,plage[0]) + ids.slice(plage[1])
		var masque := ArrayMesh.new()
		masque.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,faces,[],{},Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
		ombre.mesh = masque
	return true


func _poser(parent: Node3D, maille: ArrayMesh, nuanceur: Shader) -> ShaderMaterial:
	var i := MeshInstance3D.new()
	var m := ShaderMaterial.new()
	m.shader = nuanceur
	i.mesh = maille
	i.material_override = m
	i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(i)
	return m


func _jets(parent: Node3D, ruban: ArrayMesh, b: Array) -> void:
	var lot := MultiMesh.new()
	lot.transform_format = MultiMesh.TRANSFORM_3D
	lot.use_custom_data = true
	lot.mesh = ruban
	lot.instance_count = b[8]
	for k in lot.instance_count:
		var a := k * TAU / lot.instance_count
		lot.set_instance_transform(k,Transform3D.IDENTITY)
		lot.set_instance_custom_data(k,Color(cos(a),sin(a),k*2.4,1.0))
	var jet := MultiMeshInstance3D.new()
	var m := ShaderMaterial.new()
	m.shader = JET
	m.set_shader_parameter(&"coupe",Vector3(b[6],b[7],b[5]))
	jet.material_override = m
	jet.multimesh = lot
	var s := Vector3(b[6]*1.7,b[7]+0.1,b[6]*1.7)
	jet.custom_aabb = AABB(Vector3(-s.x,0,-s.z),s*Vector3(2,1,2))
	jet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	jet.visibility_range_end = 32.0
	parent.add_child(jet)


func poser(ville: Node3D) -> void:
	var debut := Time.get_ticks_usec()
	var tour := TOUR.new()
	var ruban := tour.ruban()
	for i in PLAN.BASSINS.size():
		var b: Array = PLAN.BASSINS[i]
		var pans: int = PLAN.FORMES[i]
		var quartiers := ville.get_node(^"Quartiers")
		if not _retirer(quartiers,b[2],PLAN.DECOUPES[i]) and not _retirer(quartiers,b[2],PLAN.DECOUPES_AVANT[i]):
			push_error("Quartier réimporté, contrôler les découpes du bassin")
			continue
		for marque: Node3D in ville.get_tree().get_nodes_in_group(&"fontaine"):
			if ville.is_ancestor_of(marque) and marque.global_position.is_equal_approx(b[1]):
				marque.global_position = b[0]
		var socle := Node3D.new()
		socle.name = "Bassin%d" % i
		socle.position = b[0]
		ville.add_child(socle)
		var pierre := tour.pierre(b,pans,PLAN.SOLS[i])
		var eau := tour.eau(b,pans)
		var m := _poser(socle,pierre,PIERRE)
		m.set_shader_parameter(&"mat_couleurs",Ambiance.couches("matieres_couleurs"))
		m.set_shader_parameter(&"mat_reliefs",Ambiance.couches("matieres_reliefs"))
		m.set_shader_parameter(&"taille",Vector4(b[3],b[4],b[5],b[6]))
		m.set_shader_parameter(&"carreaux",128.0 if pans == 4 else (96.0 if not pans else 48.0))
		var miroir := _poser(socle,eau,EAU)
		miroir.set_shader_parameter(&"patine",Ambiance.couches("matieres_reliefs"))
		miroir.set_shader_parameter(&"bassin",Vector4(b[3]-minf(0.4,b[3]*0.21),b[6],b[8],b[9]))
		miroir.set_shader_parameter(&"carre",pans == 4)
		_jets(socle,ruban,b)
		if OS.is_debug_build():
			var total: int = pierre.surface_get_array_index_len(0)+eau.surface_get_array_index_len(0)+ruban.surface_get_array_index_len(0)*b[8]
			print("Fontaine ",socle.position," : ",total/3.0," triangles")
	if OS.is_debug_build():
		print("Pose des trois fontaines : ",(Time.get_ticks_usec()-debut)*0.001," ms")
