extends SceneTree
## Les coordonnées du patron sont retournées vers -Z une seule fois.
const SORTIE := "res://corps/couture/"
const SOURCE := "res://corps/donnees/fins/three_"
const FORMAT := Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT

static func origine(fiche: Dictionary) -> ArrayMesh:
	var cle := "heros" if fiche.corps=="heros" else "%s_%s_0"%[fiche.corps,fiche.tenue]
	return load(SOURCE+cle+".res") as ArrayMesh

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() < 2:
		quit(1)
		return
	var dossier := args[0]
	var nom := args[1]
	var fiche := JSON.parse_string(FileAccess.get_file_as_string(dossier.path_join("fiche.json"))) as Dictionary
	var modele := origine(fiche)
	var donnees := FileAccess.get_file_as_bytes(dossier.path_join("relief.bin"))
	if donnees.size()!=4194304:
		push_error("Carte des plis illisible")
		quit(1)
		return
	var carte := Image.create_from_data(1024,1024,false,Image.FORMAT_RGBA8,donnees)
	if fiche.get("second",false):
		carte.resize(512,512,Image.INTERPOLATE_LANCZOS)
	carte.generate_mipmaps()
	var err := carte.compress(Image.COMPRESS_S3TC)
	if err != OK:
		push_warning("Compression de la carte indisponible")
	var tissu := ShaderMaterial.new()
	tissu.shader = load(SORTIE+"laine.gdshader")
	tissu.set_shader_parameter(&"relief_cousu",ImageTexture.create_from_image(carte))
	tissu.set_shader_parameter(&"soie",Color(fiche.fil))
	tissu.set_shader_parameter(&"chaine",float(fiche.get("fibre",2 if fiche.patron=="robe" else 0)))
	print("Carte en octets ",carte.get_data_size())
	var ressources: Array[ArrayMesh] = []
	for niveau in 4:
		var peau := _visible(modele,niveau,fiche.patron=="robe")
		var habit := _tissu(dossier.path_join("tissu%d.bin"%niveau),nom in ["heros","forgeron","lettre"],peau if niveau>=2 else null,nom=="heros",fiche,niveau)
		if habit.get_surface_count()!=1:
			push_error("Échec de l'assemblage du vêtement")
			quit(1)
			return
		habit.surface_set_material(0,tissu)
		ressources.append(peau)
		ressources.append(habit)
		var n := ((peau.surface_get_array_index_len(0) if niveau<2 else 0)+habit.surface_get_array_index_len(0))/3
		print(nom," détail ",niveau," total ",n," dont portrait et extrémités ",peau.surface_get_array_index_len(0)/3)
		habit.custom_aabb = modele.custom_aabb
		peau.custom_aabb = modele.custom_aabb
	var portrait := ressources.pop_front() as ArrayMesh
	portrait.set_meta(&"tenue",fiche.tenue)
	portrait.set_meta(&"port",fiche.port)
	portrait.set_meta(&"niveaux",ressources)
	# Les variantes de visage du jeu ont les mêmes pivots de bras. Elles
	# partagent l'habit et les deux derniers niveaux fusionnés du profil.
	if nom!="heros":
		var variantes: Array[ArrayMesh]=[]
		for i in range(1,4):
			var chemin := SOURCE+"%s_%s_%d.res"%[fiche.corps,fiche.tenue,i]
			if not ResourceLoader.exists(chemin):
				push_error("Portrait source manquant "+chemin)
				quit(1)
				return
			var original := load(chemin) as ArrayMesh
			var autre := _visible(original,0,fiche.patron=="robe")
			var suite := ressources.duplicate()
			suite[1]=_visible(original,1,fiche.patron=="robe")
			autre.custom_aabb=portrait.custom_aabb
			suite[1].custom_aabb=portrait.custom_aabb
			autre.set_meta(&"tenue",fiche.tenue)
			autre.set_meta(&"port",fiche.port)
			autre.set_meta(&"niveaux",suite)
			variantes.append(autre)
		portrait.set_meta(&"variantes",variantes)
	preload("res://corps/couture/outils/finitions.gd").reprendre(portrait,nom)
	err = ResourceSaver.save(portrait,SORTIE+nom+".res",ResourceSaver.FLAG_COMPRESS)
	if err!=OK:
		push_error(error_string(err))
	quit(int(err!=OK))

static func _visible(modele: ArrayMesh, niveau: int,voile: bool) -> ArrayMesh:
	# Garder les attributs des yeux et du portrait à l'identique, jusqu'aux
	# douze composantes d'expression. Exclure les sommets non référencés.
	var l: Array = modele.get_meta(&"distances")
	var source: ArrayMesh = modele if niveau==0 else l[[0,0,1,2][niveau]]
	var a := source.surface_get_arrays(0)
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var marque: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var table := {}
	var index := PackedInt32Array()
	var ind: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	for k in range(0,ind.size(),3):
		var i := ind[k]
		var zone := roundi(marque[i].y)
		var genre := roundi(marque[i].x)
		var hauteur := pos[i].y
		var peau := zone==0 and genre>=16 and genre!=17 and (hauteur>1.425 or hauteur<.903)
		var b := pos[ind[k+1]]
		var c := pos[ind[k+2]]
		var moyenne := (pos[i]+b+c)/3.0
		if voile and moyenne.z>.028 and moyenne.y>1.515:
			peau=false
		if not (peau or zone==7):
			continue
		for j in 3:
			var v := ind[k+j]
			if not table.has(v):
				table[v]=table.size()
			index.append(table[v])
	var resultat := []
	resultat.resize(Mesh.ARRAY_MAX)
	for k in Mesh.ARRAY_INDEX:
		if a[k]==null:
			continue
		var taille := int(a[k].size()/pos.size())
		var liste: Variant = a[k].slice(0,taille*table.size())
		for i: int in table:
			var j: int = table[i]
			for m in taille:
				liste[j*taille+m]=a[k][i*taille+m]
		resultat[k]=liste
	resultat[Mesh.ARRAY_INDEX]=index
	preload("res://corps/couture/outils/finir.gd").portrait(resultat)
	preload("res://corps/couture/outils/ajustage.gd").coiffe(resultat)
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,resultat,[],{},FORMAT)
	mesh.surface_set_material(0,modele.surface_get_material(0))
	for etiquette in [&"pivots_yeux",&"mannequin",&"coiffe",&"bras",&"demi_largeur",&"coude_visible"]:
		if modele.has_meta(etiquette):
			mesh.set_meta(etiquette,modele.get_meta(etiquette))
	return mesh

func _v(f: PackedFloat32Array,i: int) -> Vector3:
	return Vector3(f[i],f[i+1],-f[i+2])

func _tissu(nom: String,cavalier: bool,fond: ArrayMesh,transfert: bool,fiche: Dictionary,niveau: int) -> ArrayMesh:
	var fichier := FileAccess.open(nom,FileAccess.READ)
	var n := fichier.get_32()
	var nb := fichier.get_32()
	var pas := 47 if cavalier else 41
	var f := fichier.get_buffer(n*pas*4).to_float32_array()
	var indices := fichier.get_buffer(nb*12).to_int32_array()
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	var c := PackedColorArray()
	var os := PackedInt32Array()
	var poids := PackedFloat32Array()
	var uv := PackedVector2Array()
	var tan := PackedFloat32Array()
	for i in range(0,f.size(),pas):
		tan.append_array(PackedFloat32Array([f[i+6],f[i+7],-f[i+8],-1]))
		uv.append(Vector2(f[i+9],f[i+10]))
		c.append(Color(f[i+11],f[i+12],f[i+13],f[i+14]))
		for k in 4:
			os.append(int(f[i+15+k]))
			poids.append(f[i+19+k])
	a[Mesh.ARRAY_INDEX]=indices
	a[Mesh.ARRAY_COLOR]=c
	a[Mesh.ARRAY_TEX_UV]=uv
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	var mesh := ArrayMesh.new()
	mesh.add_blend_shape("Banc")
	mesh.add_blend_shape("Tailleur")
	mesh.add_blend_shape("Accroupi")
	mesh.blend_shape_mode = Mesh.BLEND_SHAPE_MODE_NORMALIZED
	var formes := []
	var offsets := [0,23,29,35]
	if cavalier:
		mesh.add_blend_shape("Selle")
		offsets.append(41)
	for j: int in offsets:
		var sommets := PackedVector3Array()
		var directions := PackedVector3Array()
		for i in range(0,f.size(),pas):
			sommets.append(_v(f,i+j))
			directions.append(_v(f,i+j+3))
		var forme := []
		forme.resize(Mesh.ARRAY_MAX)
		if j==0:
			forme=a
		else:
			formes.append(forme)
		forme[Mesh.ARRAY_VERTEX]=sommets
		forme[Mesh.ARRAY_NORMAL]=directions
		forme[Mesh.ARRAY_TANGENT]=tan
	if transfert:
		# La chausse est étendue seulement pendant le franchissement.
		# La resserrer dans les plis pour les autres gestes, y compris
		# l'agenouillement. La forme de selle a son ajustement propre.
		mesh.add_blend_shape("Franchissement")
		var ample := []
		ample.resize(Mesh.ARRAY_MAX)
		for index in [Mesh.ARRAY_VERTEX,Mesh.ARRAY_NORMAL,Mesh.ARRAY_TANGENT]:
			ample[index]=a[index]
		for piece: Array in [a,formes[0],formes[1],formes[2]]:
			var points: PackedVector3Array=piece[Mesh.ARRAY_VERTEX]
			for i in points.size():
				var p := points[i]
				if uv[i].x!=0 or os[i*4] not in [28,29,52,53] or p.y<.218:
					continue
				var dose := smoothstep(.211,.334,p.y)
				p.x=lerpf(p.x,p.x*.46+signf(p.x)*.038,dose)
				p.z*=1.-.49*dose
				points[i]=p
			piece[Mesh.ARRAY_VERTEX]=points
		formes.append(ample)
	preload("res://corps/couture/outils/repassage.gd").ajuster(a,formes,niveau,fiche.patron=="tunique",fiche.port)
	preload("res://corps/couture/outils/tombe.gd").ajuster(a,formes,fiche.port,fiche.cle)
	preload("res://corps/couture/outils/finir.gd").ajuster(a,formes,fiche.cle,fiche.port,niveau)
	preload("res://corps/couture/outils/reprises.gd").ajuster(a,formes,fiche.cle,fiche.port,niveau)
	preload("res://corps/couture/outils/superposer.gd").appliquer(a,formes,fiche.cle,fiche.port,niveau)
	if fond:
		_fusionner(fond,a,formes)
		mesh.set_meta(&"fusion",true)
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,formes)
	return mesh

## Dans les deux derniers niveaux, un seul lot pour la coiffe, le portrait et
## la tenue. Les expressions ne sont plus actives à ces distances. La peau
## conserve ses poids du squelette et ne reçoit aucune déformation du tissu.
func _fusionner(fond: ArrayMesh, a: Array,formes: Array) -> void:
	var visage := fond.surface_get_arrays(0)
	var depart: int=a[Mesh.ARRAY_VERTEX].size()
	var indices: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	for i: int in visage[Mesh.ARRAY_INDEX]:
		indices.append(depart+i)
	a[Mesh.ARRAY_INDEX]=indices
	var couleurs: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var tangentes := PackedFloat32Array()
	for c: Color in visage[Mesh.ARRAY_COLOR]:
		couleurs.append(Color(c.r,c.g,c.b,1))
		uv.append(Vector2(-1,0))
		tangentes.append_array(PackedFloat32Array([1,0,0,1]))
	a[Mesh.ARRAY_COLOR]=couleurs
	a[Mesh.ARRAY_TEX_UV]=uv
	if a[5]!=null: a[5].resize(uv.size())
	for cle: int in [Mesh.ARRAY_BONES,Mesh.ARRAY_WEIGHTS]:
		var attribut: Variant=a[cle]
		attribut.append_array(visage[cle])
		a[cle]=attribut
	var ensemble := [a]
	ensemble.append_array(formes)
	for surface: Array in ensemble:
		for cle: int in [Mesh.ARRAY_VERTEX,Mesh.ARRAY_NORMAL,Mesh.ARRAY_TANGENT]:
			var valeurs: Variant=surface[cle].duplicate()
			valeurs.append_array(tangentes if cle==Mesh.ARRAY_TANGENT else visage[cle])
			surface[cle]=valeurs
