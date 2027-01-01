extends RefCounted
## Projection verticale du décor fixe. Un échantillon de 25 cm par canal,
## regroupés par quatre pour filtrer les comparaisons en quatre lectures.
## Une fenêtre de 128 m, décalée de 16 m : le rayon utile de 48 m reste
## toujours à l'intérieur, et les centres des échantillons ne bougent jamais.
const PAS := .25
const COTE := 32
const DALLE := COTE*2*PAS
const LARGE := 8*COTE
const FORMAT := Image.FORMAT_RGBAH
const VIDE := Color(0,0,0,0)
var pages: Dictionary[Vector2i,Image] = {}
var carte := Image.create(LARGE,LARGE,false,FORMAT)
var centre := Vector2.INF
var origine := Vector2.ZERO
var grille: Vector4
var sol: float
var eaux := PackedVector4Array()
var texture: ImageTexture


const ReleveToits := preload("res://lumiere/pluie/projection.gd")
var fixe := ReleveToits.new()
var occupe := false
const CACHE := "res://lumiere/pluie/pays.res"


# Les deux scènes fournissent le décor fixe. Les maillages de remplacement
# peuvent provenir d'une réserve distincte de la scène qui les porte.
func _signature(terre: Node, chemin: String) -> String:
	if not terre: return ""
	var sources := {}
	for branche: NodePath in [^"Lieux",^"Estive/Nomades"]:
		var scene := terre.get_node_or_null(branche)
		if not scene or scene.scene_file_path.is_empty(): return ""
		sources[scene.scene_file_path] = true
		for n: MeshInstance3D in scene.find_children("*","MeshInstance3D",true,false):
			if n.mesh and n.mesh.resource_path.begins_with("res://"):
				sources[n.mesh.resource_path.get_slice("::",0)] = true
	var cle := ReleveToits.signature(chemin)
	for source: String in sources:
		var empreinte := FileAccess.get_sha256(source)
		if empreinte.is_empty(): return ""
		cle += empreinte
	return cle.sha256_text()


func _fixe(terre: Node, chemin: String) -> void:
	var signature := _signature(terre,chemin)
	if not signature.is_empty() and ResourceLoader.exists(CACHE):
		var plan := ResourceLoader.load(CACHE,"",ResourceLoader.CACHE_MODE_IGNORE) as ReleveToits
		if plan and plan.empreinte==signature:
			fixe = plan
			eaux = plan.eaux
			origine = plan.origine
			sol = plan.sol
			return
	_projeter(terre,chemin)
	fixe.ranger(pages)
	pages.clear()


# Appelé uniquement par le banc sans rendu, avec --cuire.
func cuire(terre: Node, chemin: String) -> Error:
	_projeter(terre,chemin)
	var plan := ReleveToits.new()
	plan.empreinte = _signature(terre,chemin)
	if plan.empreinte.is_empty(): return ERR_FILE_CANT_READ
	plan.ranger(pages)
	print("Planche et index ",plan.octets()," octets")
	plan.eaux = eaux
	plan.origine = origine
	plan.sol = sol
	return ResourceSaver.save(plan,CACHE,ResourceSaver.FLAG_COMPRESS)


func _projeter(terre: Node, chemin: String) -> void:
	# La géométrie importée arrive déjà projetée par couvertures.mjs.
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(chemin))
	var lieu := Monde.LIEUX[StringName(d.cle)]
	origine = Vector2(lieu.x,lieu.y)
	sol = d.sol
	for dalle: Array in d.dalles:
		var flux := Marshalls.base64_to_raw(dalle[2])
		var brut := flux.decompress(COTE*COTE*8,FileAccess.COMPRESSION_DEFLATE)
		pages[Vector2i(dalle[0],dalle[1])] = Image.create_from_data(COTE,COTE,false,FORMAT,brut)
	if terre:
		_batiments(terre.get_node_or_null(^"Lieux"))
		_batiments(terre.get_node_or_null(^"Estive/Nomades/Toiles"))


func preparer(ciel: Node, chemin: String) -> void:
	_fixe(ciel.get_node_or_null(^"../Terre"),chemin)
	var foule := ciel.get_node_or_null(^"../Foule")
	if foule:
		for n in foule.find_children("*","StaticBody3D",true,false):
			if n.has_method(&"_toile"):
				_batiments(n)
	var ville := ciel.get_node_or_null(^"../Ville")
	if ville:
		for etal in ciel.get_tree().get_nodes_in_group(&"petit_etal"):
			if not ville.is_ancestor_of(etal): continue
			for pan in etal.get_children():
				if pan is MeshInstance3D: _maillage(pan)
		_bassins(ville)
	suivre(Monde.DEPART)


func suivre(oeil: Vector3) -> bool:
	var point := Vector2(oeil.x,oeil.z)
	var ecart := (point-centre).abs()
	if maxf(ecart.x,ecart.y)<14.: return false
	var case_centre := Vector2i(((point-origine)/DALLE).round())
	centre = origine+Vector2(case_centre)*DALLE
	grille = Vector4(centre.x,centre.y,1./(DALLE*8),1./(DALLE*8))
	occupe = false
	carte.fill(VIDE)
	for z in 8:
		for x in 8:
			var cle := case_centre+Vector2i(x-4,z-4)
			if pages.has(cle):
				carte.blit_rect(pages[cle],Rect2i(0,0,COTE,COTE),Vector2i(x,z)*COTE)
				occupe = true
			elif fixe.pages.has(cle):
				fixe.copier(cle,carte,Vector2i(x,z)*COTE)
				occupe = true
	if texture:
		texture.update(carte)
	else:
		texture = ImageTexture.create_from_image(carte)
	return true


func _batiments(racine: Node) -> void:
	if not racine: return
	if racine is MeshInstance3D:
		_maillage(racine)
	for n in racine.find_children("*","MeshInstance3D",true,false):
		_maillage(n)
	# Les cintres répétés de l'aqueduc ont la même peau triangulée
	# dans la physique, y compris sans rendu où les instances sont absentes.
	for c: CollisionShape3D in racine.find_children("*","CollisionShape3D",true,false):
		if c.shape is ConcavePolygonShape3D:
			var faces := c.global_transform*(c.shape as ConcavePolygonShape3D).get_faces()
			for i in range(0,faces.size(),3):
				_triangle(faces[i],faces[i+1],faces[i+2])


func _maillage(n: MeshInstance3D) -> void:
	var m := n.mesh as ArrayMesh
	if not m or n.visibility_range_begin>0.: return
	for k in m.get_surface_count():
		var a := m.surface_get_arrays(k)
		var sommets := n.global_transform*(a[Mesh.ARRAY_VERTEX] as PackedVector3Array)
		var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX]!=null else PackedInt32Array()
		if indices.is_empty():
			for j in range(0,sommets.size(),3):
				_triangle(sommets[j],sommets[j+1],sommets[j+2])
		else:
			if m.surface_get_name(k)=="eau_cuve":
				_disques(sommets,indices)
			for j in range(0,indices.size(),3):
				_triangle(sommets[indices[j]],sommets[indices[j+1]],sommets[indices[j+2]])


func _triangle(a: Vector3, b: Vector3, c: Vector3) -> void:
	var u := Vector2(b.x-a.x,b.z-a.z)
	var v := Vector2(c.x-a.x,c.z-a.z)
	var aire := u.cross(v)
	if absf(aire)<.00006: return
	var bas := a.min(b).min(c)
	var haut := a.max(b).max(c)
	var debut := Vector2i(((Vector2(bas.x,bas.z)-origine)/PAS-Vector2.ONE*.5).ceil())
	var fin := Vector2i(((Vector2(haut.x,haut.z)-origine)/PAS-Vector2.ONE*.5).floor())
	if debut.x>fin.x or debut.y>fin.y: return
	for z in range(debut.y,fin.y+1):
		for x in range(debut.x,fin.x+1):
			var p := origine+(Vector2(x,z)+Vector2.ONE*.5)*PAS
			var w := p-Vector2(a.x,a.z)
			var s := w.cross(v)/aire
			var t := u.cross(w)/aire
			if s<-.00001 or t<-.00001 or s+t>1.00001: continue
			var y := a.y+s*(b.y-a.y)+t*(c.y-a.y)
			if y<Monde.hauteur(p.x,p.y)+1.22: continue
			var cle := Vector2i(x>>6,z>>6)
			if not pages.has(cle):
				var nouvelle := Image.create(COTE,COTE,false,FORMAT)
				nouvelle.fill(VIDE)
				if fixe.pages.has(cle): fixe.copier(cle,nouvelle,Vector2i.ZERO)
				pages[cle] = nouvelle
			var page := pages[cle]
			var pixel := Vector2i((x>>1)&31,(z>>1)&31)
			var canal := (x&1)+2*(z&1)
			var h := page.get_pixelv(pixel)
			if y>h[canal]:
				h[canal] = y
				page.set_pixelv(pixel,h)


# La cuve est un éventail de triangles alternant avec des faces dégénérées.
# Les couleurs codent le matériau, seule la géométrie donne le rayon.
func _disques(p: PackedVector3Array, ind: PackedInt32Array) -> void:
	var faces := {}
	for i in range(0,ind.size(),3):
		var a := ind[i]
		var b := p[ind[i+1]]-p[a]
		var c := p[ind[i+2]]-p[a]
		if absf(b.y)+absf(c.y)>.002 or b.length_squared()<.04 or absf(b.length_squared()-c.length_squared())>.002:
			continue
		var cle := Vector4(p[a].x,p[a].y,p[a].z,snappedf(b.length(),.001))
		faces[cle] = faces.get(cle,0)+1
	for cle: Vector4 in faces:
		if faces[cle]>=10:
			eaux.append(cle)


func _bassins(ville: Node) -> void:
	for n in ville.find_children("Bassin*","Node3D",false,false):
		for forme: MeshInstance3D in n.find_children("*","MeshInstance3D",false,false):
			var mat := forme.material_override as ShaderMaterial
			if not mat or mat.shader.resource_path!="res://ville/bassin.gdshader": continue
			var taille: Vector4 = mat.get_shader_parameter(&"bassin")
			var carre: bool = mat.get_shader_parameter(&"carre")
			var p := forme.global_position
			var boite := forme.get_aabb()
			eaux.append(Vector4(p.x,p.y+boite.position.y,p.z,-taille.x if carre else taille.x))
			eaux.append(Vector4(p.x,p.y+boite.end.y,p.z,taille.y*.89))

# Même interpolation que av_exposition. Sert aux regards et au contrôle
# sans carte graphique. Les quatre canaux restent indépendants en hauteur.
func exposition(p: Vector3) -> float:
	var uv := (Vector2(p.x,p.z)-centre)/(PAS*2.)+Vector2.ONE*(LARGE*.5-.5)
	var coin := Vector2i(uv.floor())
	if coin.x<0 or coin.y<0 or coin.x>=LARGE-1 or coin.y>=LARGE-1: return 1.
	var t := uv-Vector2(coin)
	var nord := lerpf(_part(coin,p.y),_part(coin+Vector2i.RIGHT,p.y),t.x)
	var sud := lerpf(_part(coin+Vector2i.DOWN,p.y),_part(coin+Vector2i.ONE,p.y),t.x)
	return lerpf(nord,sud,t.y)


func _part(pixel: Vector2i, y: float) -> float:
	var h := carte.get_pixelv(pixel)
	var somme := 0.
	for i in 4:
		somme += smoothstep(.14,.42,h[i]-y)
	return 1.-.25*somme
