extends "res://recit/outils/graver.gd"
## La planche du second rang est indépendante du panorama.
func _ready() -> void:
	cheval = CorpsCheval.new()
	add_child(cheval)
	cheval.monte = true
	homme = Corps.passant(415,{"profil":"forgeron","tenue":"ceinte","variante":2})
	add_child(homme)
	homme.poser(&"en_selle")
	var chair := homme.squelette.get_node("Chair") as MeshInstance3D
	var corps := cheval.os.get_node("Corps") as MeshInstance3D
	var crins := cheval.os.get_node("Crins") as MeshInstance3D
	atlas = Image.create_empty(COTE*N,COTE*4,false,Image.FORMAT_RGBA8)
	profondeur.resize(COTE*COTE)
	var dernier := -1
	var phase := 0
	for i in 200:
		cheval.avancer(1.95,1./60)
		homme.animer(Vector3.ZERO,true,1./60)
		homme.transform = cheval.assise()
		await get_tree().process_frame
		var instant := int(cheval.phase_vue*N)
		if i<50 or dernier==instant: continue
		dernier = instant
		var sommets := PackedVector3Array()
		var indices := PackedInt32Array()
		tissus.clear()
		_ajouter(corps,cheval.os,sommets,indices,0)
		_ajouter(crins,cheval.os,sommets,indices,1)
		_ajouter(chair,homme.squelette,sommets,indices,2)
		var normales := PackedVector3Array()
		normales.resize(sommets.size())
		for j in range(0,indices.size(),3):
			var u := indices[j]
			var v := indices[j+1]
			var w := indices[j+2]
			var face := (sommets[w]-sommets[u]).cross(sommets[v]-sommets[u]).normalized()
			normales[u] += face
			normales[v] += face
			normales[w] += face
		for j in normales.size(): normales[j] = normales[j].normalized()
		for vue in 4:
			_imprimer(sommets,indices,normales,phase,vue,.56+.31*vue)
		print("Empreinte ",phase," ",_borne(sommets))
		phase += 1
		if phase==N: break
	atlas.fix_alpha_edges()
	atlas.generate_mipmaps()
	var livre := Resource.new()
	livre.set_meta("planche",atlas)
	_niveaux(livre,corps.mesh,"corps")
	_niveaux(livre,crins.mesh,"crins")
	var ok := phase==N and ResourceSaver.save(livre,"res://recit/donnees/escorte.res",ResourceSaver.FLAG_COMPRESS)==OK
	print("Escorte ",ok)
	get_tree().quit(0 if ok else 1)

func _ajouter(m: MeshInstance3D,s: Skeleton3D,v: PackedVector3Array,ix: PackedInt32Array,partie: int) -> void:
	var peau := _peau(m.mesh,s,m.skin)
	var a := m.mesh.surface_get_arrays(0)
	var base := v.size()
	for k in a[Mesh.ARRAY_INDEX]: ix.append(base+k)
	for i in peau.size():
		var p := s.global_transform*peau[i]
		var ton := Color("8c6244")
		if partie==2:
			ton = Color("9b6141")
			if p.y<1.17: ton = Color("48312a")
			if p.y>2.18: ton = Color("e4c695")
		elif partie==1 or p.y<.34 or a[Mesh.ARRAY_TEX_UV2][i].x>.5:
			ton = Color("45302b")
		v.append(p)
		tissus.append(ton)

func _niveaux(livre: Resource,source: ArrayMesh,nom: String) -> void:
	# Même réduction que l'atelier de Barq. Seuls les indices de deux niveaux
	# sont conservés. Les sommets, les poids et la peau viennent du cheval.
	var a := source.surface_get_arrays(0)
	var m := ImporterMesh.new()
	m.add_surface(Mesh.PRIMITIVE_TRIANGLES,a,[],{},null,"barq",source.surface_get_format(0))
	m.generate_lods(60.,25.,[])
	assert(m.get_surface_arrays(0)[Mesh.ARRAY_VERTEX]==a[Mesh.ARRAY_VERTEX])
	livre.set_meta(nom,[m.get_surface_lod_indices(0,0),m.get_surface_lod_indices(0,1)])
