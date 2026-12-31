extends RefCounted
## Chaque paire désigne une face et un sommet de la maille fine qui
## disparaissait à la réduction. Les planches de couleurs restent communes.
const Reprises := preload("res://corps/reprises_plis.gd")

static func ajouter(f: PackedInt32Array, j: int, v: int) -> void:
	var a := f[j]
	var b := f[j+1]
	var c := f[j+2]
	f[j+2] = v
	f.append(b)
	f.append(c)
	f.append(v)
	f.append(c)
	f.append(a)
	f.append(v)

static func appliquer(f: PackedInt32Array, lignes: PackedInt32Array) -> void:
	for i in range(0,lignes.size(),2):
		if lignes[i]==-2147483648:
			# Sommet d’une face entière reprise sur la chaussure fine.
			f.append(lignes[i+1])
		elif lignes[i]>=0:
			ajouter(f,lignes[i],lignes[i+1])
		else:
			var j := -1-lignes[i]
			f.append(f[j])
			f.append(f[j-2 if j%3==2 else j+1])
			f.append(lignes[i+1])

## Uniquement à l'inscription, jamais pendant le changement de distance.
## Ne recopier que les attributs des sommets utilisés à ce niveau.
static func reserver(source: ArrayMesh, mailles: Array[ArrayMesh]) -> Array[ArrayMesh]:
	var nom := source.resource_path.get_file().get_basename().trim_prefix("three_")
	if not Reprises.COUTURES.has(nom):
		return mailles
	var variantes := mailles.duplicate()
	var complet := []
	var total := source.surface_get_array_len(0)
	for k: int in Reprises.COUTURES[nom]:
		if k>=mailles.size():
			continue
		var m := mailles[k]
		if m.has_meta(&"assis"):
			variantes[k] = m.get_meta(&"assis")
			continue
		if complet.is_empty():
			complet = source.surface_get_arrays(0)
		var t := m.surface_get_arrays(0)
		var indices: PackedInt32Array = t[Mesh.ARRAY_INDEX]
		var choix := PackedInt32Array(Reprises.COUTURES[nom][k])
		var ajout := {}
		var limite := m.surface_get_array_len(0)
		for j in range(1,choix.size(),2):
			var i := choix[j]
			if i>=limite:
				if not ajout.has(i):
					ajout[i] = limite+ajout.size()
				choix[j] = ajout[i]
		appliquer(indices,choix)
		for rang in Mesh.ARRAY_INDEX:
			if t[rang]==null:
				continue
			var pas: int = complet[rang].size()/total
			var valeurs: Variant = t[rang]
			for i: int in ajout:
				for j in pas:
					valeurs.append(complet[rang][i*pas+j])
			t[rang] = valeurs
		t[Mesh.ARRAY_INDEX] = indices
		var pan := ArrayMesh.new()
		pan.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,t,[],{},Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
		pan.custom_aabb = m.custom_aabb
		pan.surface_set_material(0,m.surface_get_material(0))
		variantes[k] = pan
		m.set_meta(&"assis",pan)
	return variantes

## Dans le format léger, les trois listes partagent un seul tableau de
## sommets. Certains modèles n'ont même plus l'anneau au-dessus du genou.
## Interpoler les points du même patron sur les rayons qui subsistent.
static func entrepoints(a: Array) -> void:
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var r: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var total := pos.size()
	var lignes := {}
	for i in total:
		if roundi(uv[i].y)!=1 or r[4*i+1]<.53 or r[4*i+1]>.95 or r[4*i+2]>.01:
			continue
		var rayon := roundi(atan2(r[4*i],-r[4*i+2])*15)
		if not lignes.has(rayon) or absf(r[i*4+1]-.76)<absf(r[lignes[rayon]*4+1]-.76):
			lignes[rayon] = i
	for k in Mesh.ARRAY_INDEX:
		if a[k]==null:
			continue
		var valeurs: Variant = a[k]
		var pas: int = valeurs.size()/total
		for i: int in lignes.values():
			for hauteur: float in [.68,.765,.832]:
				for j in pas:
					var v: Variant = valeurs[i*pas+j]
					if k==Mesh.ARRAY_CUSTOM0 and j==1:
						v = hauteur
					if k==Mesh.ARRAY_VERTEX:
						v.y = hauteur
					valeurs.append(v)
		a[k] = valeurs

static func niveaux_legers(m: ArrayMesh) -> Array[PackedInt32Array]:
	var niveaux: Array[PackedInt32Array] = []
	for lod: Dictionary in RenderingServer.mesh_get_surface(m.get_rid(),0).get("lods",[]):
		var octets: PackedByteArray = lod.index_data
		var liste := PackedInt32Array()
		for i in octets.size()/2:
			liste.append(octets.decode_u16(i*2))
		niveaux.append(liste)
	return niveaux

static func leger(m: ArrayMesh) -> ArrayMesh:
	if m.has_meta(&"assis"):
		return m.get_meta(&"assis")
	var nom := m.resource_path.get_file().get_basename().trim_prefix("three_")
	var lignes: Dictionary = Reprises.COUTURES.get(nom,{})
	if not lignes.has(6) and not lignes.has(7) and not lignes.has(8):
		return m
	var a := m.surface_get_arrays(0)
	var niveaux := niveaux_legers(m)
	niveaux.push_front(a[Mesh.ARRAY_INDEX])
	entrepoints(a)
	for i in niveaux.size():
		if lignes.has(6+i):
			appliquer(niveaux[i],PackedInt32Array(lignes[6+i]))
	a[Mesh.ARRAY_INDEX] = niveaux[0]
	var autres := {}
	var seuils := [.018,.042]
	for i in niveaux.size()-1:
		autres[seuils[i]] = niveaux[i+1]
	var pan := ArrayMesh.new()
	pan.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],autres,Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	pan.custom_aabb = m.custom_aabb
	pan.surface_set_material(0,m.surface_get_material(0))
	m.set_meta(&"assis",pan)
	return pan
