extends SceneTree
## Après patrons_damas.mjs. L'âge et les mèches sont préparés hors jeu.
## Les formes de MakeHuman partagent le même patron que les trois visages.
const D := "res://recit/.essai/"
const TRESSE := preload("res://recit/outils/peigner.gd")
var reperes := {}
var canon := PackedVector3Array()

func _initialize() -> void:
	var livre := Resource.new()
	canon = _forme("canon")
	if canon.is_empty():
		quit(1)
		return
	for i in canon.size():
		var cle := Vector2(canon[i].x,canon[i].z)
		if not reperes.has(cle): reperes[cle] = []
		reperes[cle].append(i)
	var fiches: Array = JSON.parse_string(FileAccess.get_file_as_string("res://recit/donnees/damas.json")).personnes
	for role in 3:
		var fiche: Dictionary = fiches[role]
		var nom: String = fiche.id
		var chemin := "res://corps/donnees/fins/three_%s_%s_%d.res" % [fiche.profil,fiche.tenue,fiche.variante]
		var m := load(chemin) as ArrayMesh
		var a := m.surface_get_arrays(0)
		var traits := _creuser(a,_forme(nom),role)
		# Planter dans la forme finale, après le raccord du cou.
		var coupe := preload("res://recit/portrait.gd").new()
		coupe.role = role
		coupe.ajuster_col(a[Mesh.ARRAY_VERTEX],a[Mesh.ARRAY_TEX_UV],a[Mesh.ARRAY_BONES],a[Mesh.ARRAY_WEIGHTS])
		var peigne := TRESSE.new()
		peigne.pigment = Color(fiche.cheveux)
		traits.poils = peigne.fabriquer(a,role)
		traits.types = peigne.types
		traits.sommets = peigne.sommets
		traits.parts = peigne.racines
		livre.set_meta(nom,traits)
		print(nom," ",traits.rangs.size()," sommets, ",traits.nombre," cibles, ",traits.poils.surface_get_array_index_len(0)/3," triangles de mèches")
		if traits.nombre<1200 or traits.poils.surface_get_array_index_len(0)<1000:
			quit(1)
			return
	livre.set_meta("relief",_image("relief",768,768,Image.FORMAT_RGBA8))
	livre.set_meta("meches",_image("meches",1024,384,Image.FORMAT_RG8))
	var err := ResourceSaver.save(livre,"res://recit/donnees/portraits.res",ResourceSaver.FLAG_COMPRESS)
	print(error_string(err))
	quit(err)

func _image(nom: String,l: int,h: int,format: Image.Format) -> Texture2D:
	var im := Image.create_from_data(l,h,false,format,FileAccess.get_file_as_bytes(D+nom+".bin"))
	im.generate_mipmaps()
	return ImageTexture.create_from_image(im)

func _forme(nom: String) -> PackedVector3Array:
	return FileAccess.get_file_as_bytes(D+nom+".bin").to_vector3_array()

func _bosse(x: float, y: float) -> float:
	return exp(-x*x-y*y)

func _creuser(a: Array,cible: PackedVector3Array,role: int) -> Dictionary:
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var patron: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var avant := points.duplicate()
	var normes: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var rangs := PackedInt32Array()
	var nombre := 0
	for i in uv.size():
		if roundi(uv[i].x)!=16 or uv[i].y<.05 or points[i].y<1.3: continue
		rangs.append(i)
		var q := Vector3(patron[i*4],patron[i*4+1],patron[i*4+2])
		var cle := Vector2(q.x,q.z)
		var x := absf(q.x)*1000.
		var y := q.y*1000.
		var face := smoothstep(.013,.062,-q.z)*smoothstep(1.515,1.546,q.y)*(1.-smoothstep(1.68,1.708,q.y))
		var libre := smoothstep(0.,1.,(absf(x-31.)/26.)**2+(absf(y-1641.)/14.)**2-.78)
		libre *= smoothstep(0.,1.,(x/33.)**2+((y-1571.)/23.)**2-.75)
		# Laisser les paupières sur les globes et les lèvres sur leurs coutures.
		if reperes.has(cle):
			var meilleur := .009
			var j := -1
			for r: int in reperes[cle]:
				if absf(canon[r].y-q.y)<meilleur:
					j = r
					meilleur = absf(canon[r].y-q.y)
			if j>=0:
				nombre += 1
				var part := .52 if role==0 else .38
				points[i] += (cible[j]-avant[i]).limit_length(.011)*face*libre*part
		var creux := _bosse((x-48.)/16.,(y-1586.)/19.)
		var arc := _bosse((x-27.)/24.,(y-1659.)/8.)
		var poche := _bosse((x-32.)/15.,(y-1626.)/4.7)
		var os := _bosse((x-47.)/17.,(y-1611.)/10.)
		points[i] += face*Vector3(-signf(q.x)*.0023*creux,-arc*(.002 if role==0 else .0012),.0042*creux-.0024*arc-.0016*poche-.0014*os)
	# Transporter la normale d'origine par la variation des triangles adjacents.
	var de := PackedVector3Array()
	de.resize(points.size())
	var vers := de.duplicate()
	for k in range(0,indices.size(),3):
		var i := indices[k]
		if roundi(uv[i].x)!=16 or uv[i].y<.05 or points[i].y<1.3: continue
		var j := indices[k+1]
		var l := indices[k+2]
		var n := (avant[l]-avant[i]).cross(avant[j]-avant[i])
		var m := (points[l]-points[i]).cross(points[j]-points[i])
		for r in [i,j,l]:
			de[r] += n
			vers[r] += m
	var pos := PackedVector3Array()
	var nor := PackedVector3Array()
	for i in rangs:
		if de[i].length_squared()>1e-18 and vers[i].length_squared()>1e-18:
			normes[i] = Quaternion(de[i].normalized(),vers[i].normalized())*normes[i]
		pos.append(points[i])
		nor.append(normes[i])
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normes
	return {"rangs":rangs,"points":pos,"normales":nor,"nombre":nombre}
