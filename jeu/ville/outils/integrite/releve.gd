extends Node3D
## Lecture après habillage et remplacement des fontaines. Une seule copie par maillage.
const DOSSIER := "res://ville/.banc/"
var formes := {}
var lots := []
var flux: FileAccess
var appels := 0
var triangles := 0
var volumes := []
var nappes := []
var cintres := []
var debut := Time.get_ticks_msec()


func _textures() -> int:
	var taille := 0
	for nom: String in ["matieres_couleurs","matieres_reliefs","scans_couleurs","scans_reliefs","mosquee_couleurs","mosquee_reliefs","mosquee_sculpture","mosquee_suie","mosquee_nuage","rues"]:
		for image: Image in Ambiance.planches(nom).images:
			taille += image.get_data_size()
	for chemin: String in ["res://ville/pierres.res","res://ville/reliefs.res"]:
		for image: Image in (load(chemin) as Planches).images:
			taille += image.get_data_size()
	return taille


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	var lieu := args[0] if args.size() and args[0].begins_with("res://") else "res://ville/ville.tscn"
	var ville := (load(lieu) as PackedScene).instantiate() as Node3D
	ville.set_meta(&"temoin", "--avant" in args)
	add_child(ville)
	print("Montage ",Time.get_ticks_msec()-debut," ms, textures ",_textures()," octets, témoin ","--avant" in args)
	if "--charge" in args:
		get_tree().quit()
		return
	DirAccess.make_dir_recursive_absolute(DOSSIER)
	await get_tree().physics_frame
	await get_tree().physics_frame
	var rapide := "--integrite-formes" in args
	var prefixe := "coques" if rapide else "dessin"
	var vols: Array = [] if rapide else JSON.parse_string(FileAccess.get_file_as_string(DOSSIER+("temoin_volees.json" if "--avant" in args else "volees.json")))
	if not rapide and not "--avant" in args:
		var filet := preload("res://heros/secours.gd").new()
		if filet.plan and not filet.plan.grille.is_empty():
			var p := Vector3(filet.plan.grille[0],filet.plan.grille[5],filet.plan.grille[1])
			for i in range(0,filet.plan.retours.size(),400):
				if filet.plan.retours.decode_u16(i) != 0:
					continue
				var j := i/4
				var l := int(filet.plan.grille[2])
				var ancien := p+Vector3(j%l+.5,0,j/l+.5)*filet.plan.grille[4]
				var corrige := filet.relire(ancien)
				if corrige==ancien or not filet.sur(corrige) or filet.relire(corrige)!=corrige:
					push_error("Point de reprise inaccessible")
				print("Reprise ",ancien," -> ",corrige)
				break
	var rates: Array = [] if rapide else load("res://ville/outils/integrite/marche.gd").new().essayer(self,vols)
	print("Marches ",vols.size()," volées, passages ratés ",rates.size()," en ",Time.get_ticks_msec()-debut," ms")
	if not ville.find_children("*","CollisionShape3D",true,false).size():
		push_error("Aucune collision à relever")
		get_tree().quit(1)
		return
	if not rapide:
		var fichier := FileAccess.open(DOSSIER+"passages.json",FileAccess.WRITE)
		fichier.store_string(JSON.stringify(rates))
		fichier.close()
	if "--marche" in args:
		get_tree().quit()
		return
	if not preload("res://ville/outils/three/relief.gd").ecrire():
		get_tree().quit(1)
		return
	flux = FileAccess.open(DOSSIER + prefixe + ".bin", FileAccess.WRITE)
	var objets := ville.find_children("*", "GeometryInstance3D", true, false)
	if "--pays" in args:
		# La marche et le secours ci-dessus gardent le périmètre urbain.
		# Les lots fixes du pays fournissent leurs poses même hors champ.
		for nom in ["lieux","camp"]:
			var lieu_fixe := (load("res://terre/donnees/"+nom+".scn") as PackedScene).instantiate()
			add_child(lieu_fixe)
			objets.append_array(lieu_fixe.find_children("*","GeometryInstance3D",true,false))
	for o in objets:
		var g := o as GeometryInstance3D
		if g.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY or not g.is_visible_in_tree():
			continue
		var m: Mesh
		var serie: MultiMesh
		if g is MultiMeshInstance3D:
			serie = g.multimesh
			if not serie or not serie.instance_count:
				continue
			m = serie.mesh
		elif g is MeshInstance3D:
			m = g.mesh
		if not m or m is PlaneMesh or g.name.begins_with("Rues"):
			continue
		var n := serie.instance_count if serie else 1
		var id := m.get_instance_id()
		if not formes.has(id):
			var faces := []
			for k in m.get_surface_count():
				var a := m.surface_get_arrays(k)
				var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
				var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
				var nom := (m as ArrayMesh).surface_get_name(k) if m is ArrayMesh else ""
				var niveaux := []
				if m is ArrayMesh:
					var maillage := RenderingServer.mesh_get_surface(m.get_rid(), k)
					for lod: Dictionary in maillage.get("lods", []):
						var nombre := (lod["index_data"] as PackedByteArray).size() / (2 if p.size() <= 65536 else 4)
						niveaux.append([lod["edge_length"], nombre])
				faces.append([nom,flux.get_position(),p.size(),indices.size(),niveaux])
				flux.store_buffer(p.to_byte_array())
				flux.store_buffer(indices.to_byte_array())
			formes[id] = faces
		var t := g.global_transform
		var place := -1
		var pas := 0
		if serie:
			place = flux.get_position()
			var b: PackedFloat32Array = g.get_meta(&"instances_fixes") if g.has_meta(&"instances_fixes") else serie.buffer
			pas = b.size() / n
			flux.store_buffer(b.to_byte_array())
		var lointain := g.get_parent()==ville.get_node("Series") and g.material_override==Ambiance.matiere(&"serie_loin")
		if g.visibility_range_begin == 0 and not lointain:
			for f: Array in formes[id]:
				appels += 1
				triangles += (f[3] if f[3] else f[2]) * n / 3
		# La limite haute d'un enfant est le seuil bas du parent,
		# mesuré au centre de la boîte de ce dernier.
		var relais := []
		if not g.visibility_parent.is_empty():
			var parent := g.get_node(g.visibility_parent) as GeometryInstance3D
			var cadre := parent.custom_aabb if parent.custom_aabb.has_volume() else parent.get_aabb()
			var centre := parent.global_transform * cadre.get_center()
			relais = [centre.x, centre.y, centre.z, parent.visibility_range_begin, parent.visibility_range_begin_margin]
		lots.append([str(ville.get_path_to(g)),g.visibility_range_begin,formes[id],[
			t.basis.x.x,t.basis.y.x,t.basis.z.x,t.origin.x,
			t.basis.x.y,t.basis.y.y,t.basis.z.y,t.origin.y,
			t.basis.x.z,t.basis.y.z,t.basis.z.z,t.origin.z],place,pas,n,g.visibility_range_end,g.visibility_range_end_margin,g.visibility_range_begin_margin,relais,
			Array(PackedVector3Array([g.custom_aabb.position,g.custom_aabb.size]).to_byte_array().to_float32_array()) if rapide else [],lointain])
	var racine: Node = self if rapide else ville
	for o: CollisionShape3D in racine.find_children("*", "CollisionShape3D", true, false):
		if o.disabled or not o.get_parent() is StaticBody3D:
			continue
		var s := o.shape
		var t := o.global_transform
		var taille := t.basis.get_scale()
		var p := t.origin
		var genre := "boite"
		if s is BoxShape3D:
			taille *= s.size
		elif s is CylinderShape3D:
			taille *= Vector3(s.radius*2,s.height,s.radius*2)
			genre = "rond"
		elif rapide and s is ConcavePolygonShape3D:
			var faces := t * (s as ConcavePolygonShape3D).get_faces()
			cintres.append([flux.get_position(),faces.size()])
			flux.store_buffer(faces.to_byte_array())
			continue
		elif s is ConvexPolygonShape3D:
			var points: PackedVector3Array = t * s.points
			nappes.append(Array(points.to_byte_array().to_float32_array()))
			continue
		elif s is HeightMapShape3D:
			nappes.append([flux.get_position(),s.map_width,s.map_depth,p.x,p.y,p.z,taille.x])
			flux.store_buffer(s.map_data.to_byte_array())
			continue
		else:
			continue
		volumes.append([p.x,p.y-taille.y/2,p.z,taille.x,taille.y,taille.z,t.basis.get_euler().y,genre])
	flux.close()
	# Les fragments du pavage ont été libérés par Debris.repartir.
	# Compter les poses par modèle dans toutes les cases, même hors champ.
	var inventaire := PackedInt32Array()
	var debris := ville.get_node_or_null("Decors/Debris")
	if debris and debris.get("_cases") is Dictionary:
		var lots_debris: Array = debris.get("_lots")
		inventaire.resize(lots_debris.size())
		var cases: Dictionary = debris.get("_cases")
		for cellule: Dictionary in cases.values():
			for rang: int in cellule:
				var donnees: PackedFloat32Array = cellule[rang]
				inventaire[rang] += donnees.size() / 16
	var rapport := FileAccess.open(DOSSIER + prefixe + ".json", FileAccess.WRITE)
	rapport.store_string(JSON.stringify({"relief":true,"debris":inventaire,"lots":lots,"solides":volumes,"nappes":nappes,"cintres":cintres,"triangles":triangles,"appels":appels}))
	rapport.close()
	for argument in args:
		if argument.begins_with("--jeton=pret-") and argument.trim_prefix("--jeton=pret-").is_valid_int():
			var pret := FileAccess.open(DOSSIER+argument.trim_prefix("--jeton="),FileAccess.WRITE)
			pret.close()
	print("Relevé ",lots.size()," lots, ",triangles," triangles, ",appels," surfaces, ",volumes.size()," solides en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit()

