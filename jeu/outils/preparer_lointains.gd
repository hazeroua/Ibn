extends SceneTree
## Troisième représentation des marchandises : des silhouettes groupées
## par îlot. On conserve les vraies coordonnées de scan et la teinte.
const SOURCE := "res://ville/decors_lies.scn"
const SORTIE := "res://principal/lointains.res"
const COTE := 33.
const TENTES := "res://ville/quartiers_lies.scn"
const SERIES := "res://ville/series_liees.scn"
const LIEUX := "res://terre/donnees/lieux.scn"
const PIERRE := "res://fabrique/mosquees.scn"
var formes := {}
var cases := {}
var incomplet := false
var brut := 0
var reste := 0
var noms := PackedStringArray()

class Ilot:
	var points := PackedVector3Array()
	var normales := PackedVector3Array()
	var teintes := PackedColorArray()
	var images := PackedVector2Array()
	var parametres := PackedFloat32Array()
	var indices := PackedInt32Array()
	var silhouettes := PackedInt32Array()
	var calques := PackedVector2Array()
	var hauteur := 0.
	var bati := false

	func ajouter(a: Array,t: Transform3D,centre: Vector3,h: float,r: float) -> void:
		var premier := points.size()
		var base := t.basis.inverse().transposed()
		hauteur = maxf(h,hauteur)
		for j in a[0].size():
			points.append(t*a[0][j])
			normales.append((base*a[1][j]).normalized())
			teintes.append(a[2][j])
			images.append(a[3][j])
			calques.append(Vector2(a[4][j],r))
			parametres.append(centre.x)
			parametres.append(centre.y)
			parametres.append(centre.z)
			parametres.append(h)
		for index in a[5]:
			indices.append(premier+index)

		# Le second jeu d'indices partage les sommets et la matière. Une
		# maille de 2 × 2 × 2 s'applique à une seule pose, jamais au lot.
		var solidaire: bool = a[4][0]==-2
		bati = bati or solidaire
		var raccourci: PackedInt32Array = a[5] if solidaire else _enveloppe(a)
		for index in raccourci: silhouettes.append(premier+index)

	func _enveloppe(a: Array) -> PackedInt32Array:
		if a.size()>6: return a[6]
		var sommets: PackedVector3Array = a[0]
		var faces: PackedInt32Array = a[5]
		var boite := AABB(sommets[0],Vector3.ZERO)
		for p in sommets: boite = boite.expand(p)
		var milieu := boite.get_center()
		var coins := {}
		var cellule := PackedInt32Array()
		for j in sommets.size():
			var v := sommets[j]-milieu
			var cle := int(v.x>0.)+2*int(v.y>0.)+4*int(v.z>0.)
			cellule.append(cle)
			if not coins.has(cle) or v.length_squared()>milieu.distance_squared_to(sommets[coins[cle]]):
				coins[cle]=j
		var vus := {}
		var petits := PackedInt32Array()
		for k in range(0,faces.size(),3):
			var x := cellule[faces[k]]
			var y := cellule[faces[k+1]]
			var z := cellule[faces[k+2]]
			if x==y or y==z or z==x: continue
			var cle := (1<<x)|(1<<y)|(1<<z)
			if vus.has(cle): continue
			vus[cle] = true
			petits.append(coins[x])
			petits.append(coins[y])
			petits.append(coins[z])
		# Les formes ouvertes, les anses et les surfaces plates ne doivent
		# jamais se réduire à une ligne ni perdre leur partie haute.
		var reduite := AABB()
		for j in petits.size():
			var p := sommets[petits[j]]
			reduite = AABB(p,Vector3.ZERO) if j==0 else reduite.expand(p)
		if petits.size()<12 or reduite.size.y<boite.size.y*.91: petits=faces
		a.append(petits)
		return petits

	func maille() -> ArrayMesh:
		var a := []
		a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = points
		a[Mesh.ARRAY_NORMAL] = normales
		a[Mesh.ARRAY_COLOR] = teintes
		a[Mesh.ARRAY_TEX_UV] = images
		a[Mesh.ARRAY_TEX_UV2] = calques
		a[Mesh.ARRAY_CUSTOM0] = parametres
		a[Mesh.ARRAY_INDEX] = indices
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{.052:silhouettes} if silhouettes.size()<indices.size() else {},Mesh.ARRAY_CUSTOM_RGBA_FLOAT<<Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
		m.set_meta(&"hauteur",hauteur)
		if bati: m.set_meta(&"ouvrage",true)
		return m

func _initialize() -> void:
	_preparer.call_deferred()

func _reduire(m: ArrayMesh) -> Array:
	if formes.has(m): return formes[m]
	var a := m.surface_get_arrays(0)
	var modele := ImporterMesh.new()
	var couches: PackedByteArray = a[Mesh.ARRAY_CUSTOM0]
	a[Mesh.ARRAY_CUSTOM0] = null
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	if indices.size()>144:
		var simple := []
		simple.resize(Mesh.ARRAY_MAX)
		simple[Mesh.ARRAY_VERTEX] = a[Mesh.ARRAY_VERTEX]
		simple[Mesh.ARRAY_INDEX] = indices
		modele.add_surface(Mesh.PRIMITIVE_TRIANGLES,simple)
		modele.generate_lods(65.,65.,[])
		var cible := maxf(30.,indices.size()*.027)
		for k in modele.get_surface_lod_count(0):
			var choix := modele.get_surface_lod_indices(0,k)
			if choix.size()>0 and absf(choix.size()-cible)<absf(indices.size()-cible):
				indices = choix
	var vertices := PackedVector3Array()
	var normales := PackedVector3Array()
	var couleurs := PackedColorArray()
	var uv := PackedVector2Array()
	var calques := PackedInt32Array()
	var utilise := {}
	for k in indices.size():
		var j := indices[k]
		if not utilise.has(j):
			utilise[j]=vertices.size()
			vertices.append(a[Mesh.ARRAY_VERTEX][j])
			normales.append(a[Mesh.ARRAY_NORMAL][j])
			couleurs.append(a[Mesh.ARRAY_COLOR][j])
			uv.append(a[Mesh.ARRAY_TEX_UV][j] if a[Mesh.ARRAY_TEX_UV]!=null else Vector2.ZERO)
			calques.append(couches[j*4])
		indices[k]=utilise[j]
	formes[m]=[vertices,normales,couleurs,uv,calques,indices]
	return formes[m]

## Garder les attributs de la surface originale. Seuls les indices changent
## quand l'erreur géométrique est devenue négligeable à l'écran.
func _niveaux(scene: Node, menus: bool) -> Dictionary:
	var copies := {}
	var index := {}
	for n in scene.get_children():
		var lot := n as MultiMeshInstance3D
		if not lot and not n is MeshInstance3D: continue
		var m: ArrayMesh = lot.multimesh.mesh if lot else n.mesh
		if m.get_surface_count()!=1: continue
		if menus and not lot and n.visibility_range_begin<=0.: continue
		if menus and m.surface_get_name(0) not in ["menu","decor","plante"]: continue
		if not menus and lot and n.visibility_range_begin<=0.: continue
		if m.surface_get_array_index_len(0)<48: continue
		if not copies.has(m):
			var a := m.surface_get_arrays(0)
			var simple := a.duplicate()
			if m.surface_get_name(0) in ["toile","lueur"]:
				for k in range(1,Mesh.ARRAY_INDEX): simple[k]=null
			for k in range(Mesh.ARRAY_CUSTOM0,Mesh.ARRAY_CUSTOM3+1): simple[k]=null
			var modele := ImporterMesh.new()
			modele.add_surface(Mesh.PRIMITIVE_TRIANGLES,simple)
			modele.generate_lods(65.,65.,[])
			var variantes := {}
			var compte := modele.get_surface_lod_count(0)
			for k in compte:
				var poids := modele.get_surface_lod_size(0,k)
				var erreur := maxf(poids,.0002*(k+1))
				if m.surface_get_name(0) in ["toile","lueur"]: erreur*=.24
				var indices := modele.get_surface_lod_indices(0,k)
				if not indices.is_empty(): variantes[erreur]=indices
			var copie := ArrayMesh.new()
			if not variantes.is_empty():
				copie.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],variantes,m.surface_get_format(0))
				copie.surface_set_name(0,m.surface_get_name(0))
			copies[m]=copie
		if copies[m].get_surface_count(): index[n.name]=copies[m]
	return index

func _preparer() -> void:
	var limites := load("res://principal/series.res")
	if not limites or limites.get_meta(&"version",0)!=preload("res://principal/series.gd").VERSION or limites.get_meta(&"source","")!=FileAccess.get_sha256(SERIES) or limites.get_meta(&"decors","")!=FileAccess.get_sha256(SOURCE):
		printerr("Refabriquer series.res avant les lointains")
		quit(1)
		return
	var source := FileAccess.get_sha256(SOURCE)
	var lieux := FileAccess.get_sha256(LIEUX)
	var tentes := FileAccess.get_sha256(TENTES)
	var series := FileAccess.get_sha256(SERIES)
	var mosquee := FileAccess.get_sha256(PIERRE)
	var scene := (load(SOURCE) as PackedScene).instantiate()
	for n in scene.get_children():
		var i := n as MultiMeshInstance3D
		if not i or i.visibility_range_begin==0. or i.multimesh.mesh.surface_get_name(0)!="decor": continue
		var m := i.multimesh
		var t := m.buffer
		var b := i.custom_aabb
		if not b.has_surface(): continue
		var c := i.transform*b.get_center()
		var cle := Vector3i((c/Vector3(COTE,COTE*.5,COTE)).floor())
		if not cases.has(cle): cases[cle]=Ilot.new()
		var a := _reduire(m.mesh)
		for k in range(0,t.size(),16):
			var axes := Basis(Vector3(t[k],t[k+4],t[k+8]),Vector3(t[k+1],t[k+5],t[k+9]),Vector3(t[k+2],t[k+6],t[k+10]))
			var p := Vector3(t[k+3],t[k+7],t[k+11])
			cases[cle].ajouter(a,i.transform*Transform3D(axes,p),c,b.size.y,b.size.length()*.5)
			brut+=m.mesh.surface_get_array_index_len(0)/3
			reste+=a[5].size()/3
		noms.append(i.name)
	var profils := _niveaux(scene,true)
	# Modifier la maille d'un MultiMesh déjà en service force le pilote
	# à restituer son tampon. Préparer directement le lot définitif.
	for n in scene.get_children():
		if not n is MultiMeshInstance3D or not profils.has(n.name): continue
		var m: MultiMesh = n.multimesh
		var lot := MultiMesh.new()
		lot.transform_format = m.transform_format
		lot.use_colors = m.use_colors
		lot.use_custom_data = m.use_custom_data
		lot.mesh = profils[n.name]
		lot.instance_count = m.instance_count
		lot.custom_aabb = m.custom_aabb
		lot.buffer = m.buffer
		lot.visible_instance_count = m.visible_instance_count
		profils[n.name]=lot
	scene.free()
	var pierre := (load(PIERRE) as PackedScene).instantiate()
	var colonnes := _niveaux(pierre,false)
	var pierres := _pieces(pierre)
	pierre.free()
	var mailles: Array[ArrayMesh] = []
	for v: Ilot in cases.values(): mailles.append(v.maille())
	var res := Resource.new()
	res.set_meta(&"limites",FileAccess.get_sha256("res://principal/series.res"))
	res.set_meta(&"source",source)
	res.set_meta(&"pierres",pierres)
	res.set_meta(&"lieux",lieux)
	res.set_meta(&"pays",_pays())
	res.set_meta(&"tentes",tentes)
	res.set_meta(&"toiles",_tissus())
	res.set_meta(&"series",series)
	res.set_meta(&"poteries",_boutiques(series))
	res.set_meta(&"noms",noms)
	res.set_meta(&"lots_prets",profils)
	res.set_meta(&"colonnes",colonnes)
	res.set_meta(&"pierre",FileAccess.get_sha256(PIERRE))
	print("Modèles à indices partagés ",profils.size()," et ",colonnes.size())
	res.set_meta(&"mailles",mailles)
	if lieux!=FileAccess.get_sha256(LIEUX) or series!=FileAccess.get_sha256(SERIES) or tentes!=FileAccess.get_sha256(TENTES) or source!=FileAccess.get_sha256(SOURCE) or mosquee!=FileAccess.get_sha256(PIERRE):
		printerr("La scène a changé en cours de fabrication. Relancer le calcul.")
		quit(1)
		return
	if incomplet or reste<1 or reste>brut*.65:
		printerr("Réduction insuffisante ",reste," / ",brut)
		quit(1)
		return
	var erreur := ResourceSaver.save(res,SORTIE,ResourceSaver.FLAG_COMPRESS)
	print(noms.size()," lots, ",formes.size()," formes, ",cases.size()," îlots, ",brut," → ",reste," triangles, ",Time.get_ticks_msec()," ms, sortie ",erreur)
	quit(erreur)

## Un matériau par îlot. UV2.x négatif distingue les teintes déjà cuites
## des photos des décors. Les tapis tissés gardent leur matière spécialisée.
func _boutiques(source: String) -> Array:
	var reserve := load("res://principal/series.res")
	if source!=reserve.get_meta(&"source"): return []
	var groupes: Array = reserve.get_meta(&"groupes")
	var scene := (load(SERIES) as PackedScene).instantiate()
	var bois := _ais(scene,groupes)
	var retirer := PackedStringArray()
	var zones := {}
	for n: MultiMeshInstance3D in scene.get_children():
		var ligne: Array = groupes[n.get_index()]
		if ligne.is_empty() or n.visibility_range_begin<=0.: continue
		var m := n.multimesh.mesh
		var a := m.surface_get_arrays(0)
		var tons: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		var tissage := false
		for j in range(3,tons.size(),4):
			if tons[j]>=32.: tissage = true
		if tissage: continue
		var calques := PackedInt32Array()
		calques.resize(uv.size())
		var bati: bool = ligne[4] in preload("res://principal/ouvrages.gd").BATI
		calques.fill(-2 if bati else -1)
		var t: PackedFloat32Array = ligne[3]
		for k in range(0,t.size(),20):
			var pose := n.transform*_pose(t,k)
			var p := pose.origin
			var h := (t[k+19]-floorf(t[k+19]))*16.
			var cle := Vector2i((Vector2(p.x,p.z)/COTE).floor())
			if not zones.has(cle): zones[cle] = Ilot.new()
			var couleurs := PackedColorArray()
			var un := Vector3(t[k+12],t[k+13],t[k+14])
			var deux := Vector3(t[k+16],t[k+17],t[k+18])
			for j in uv.size():
				var v := Vector3(tons[j*4],tons[j*4+1],tons[j*4+2])+un*uv[j].x+deux*uv[j].y
				v = v.maxf(0.)*(Vector3(.79,.69,.62) if absf(tons[j*4+3]-27.)<.1 else Vector3.ONE*.94)
				couleurs.append(Color(sqrt(v.x/3.),sqrt(v.y/3.),sqrt(v.z/3.)))
			zones[cle].ajouter([a[0],a[1],couleurs,uv,calques,a[Mesh.ARRAY_INDEX]],pose,p,h,(t[k+15]-floorf(t[k+15]))*16. if bati else 0.)
			if ligne[4] in ["porte","arc"]:
				_fermer(zones[cle],bois,pose,un,h,(t[k+15]-floorf(t[k+15]))*16.)
		retirer.append(n.name)
	scene.free()
	var mailles: Array[ArrayMesh] = []
	for zone: Ilot in zones.values(): mailles.append(zone.maille())
	print(retirer.size()," séries en ",mailles.size()," mailles")
	return [retirer,mailles]


func _pose(t: PackedFloat32Array,k: int) -> Transform3D:
	var b := Basis(Vector3(t[k],t[k+4],t[k+8]),Vector3(t[k+1],t[k+5],t[k+9]),Vector3(t[k+2],t[k+6],t[k+10]))
	return Transform3D(b,Vector3(t[k+3],t[k+7],t[k+11]))


## Le vent et la lumière utilisent les coordonnées mondiales. Conserver UV,
## couleurs et normales sous leur forme d'origine après changement de repère.
func _tissus() -> Dictionary:
	var scene := (load(TENTES) as PackedScene).instantiate()
	var resultat := {}
	for genre in ["toile","lueur"]:
		var zones := {}
		for n: MeshInstance3D in scene.get_children():
			if not n.name.begins_with(genre+"_"): continue
			var p := n.transform*n.get_aabb().get_center()
			var cle := Vector2i((Vector2(p.x,p.z)/COTE).floor())
			if not zones.has(cle):
				var fusion := SurfaceTool.new()
				fusion.begin(Mesh.PRIMITIVE_TRIANGLES)
				zones[cle] = fusion
			zones[cle].append_from(n.mesh,0,n.transform)
		var objets := Node.new()
		for fusion: SurfaceTool in zones.values():
			var i := MeshInstance3D.new()
			i.name = genre+"_"+str(objets.get_child_count())
			i.mesh = fusion.commit()
			i.mesh.surface_set_name(0,genre)
			objets.add_child(i)
		var indices := _niveaux(objets,false)
		var mailles: Array[ArrayMesh] = []
		for i: MeshInstance3D in objets.get_children():
			mailles.append(indices.get(i.name,i.mesh))
		resultat[genre]=mailles
		objets.free()
	scene.free()
	return resultat


## Les colonnes ont deux teintes d'instance. Partager la même géométrie
## par pâté de maisons, en gardant les couleurs et les poses de chaque fût.
func _pieces(scene: Node) -> Array:
	var lots := {}
	for n: Node in scene.get_children():
		if not n is MultiMeshInstance3D or not n.name.begins_with("l"): continue
		var proche := scene.get_node_or_null("c"+n.name.substr(1)) as MultiMeshInstance3D
		if not proche: continue
		var m: MultiMesh = n.multimesh
		var p: Vector3 = n.position
		var cle := Vector2i((Vector2(p.x,p.z)/24.).floor())
		var ici: Dictionary = lots.get_or_add(cle,{})
		var ligne: Array = ici.get_or_add(m.mesh,[n.name,PackedStringArray(),PackedFloat32Array(),AABB(),p,{}])
		var decalage: Vector3 = p-ligne[4]
		var t := m.buffer
		var boite := AABB()
		for k in range(0,t.size(),20):
			var b := _pose(t,k)*m.mesh.get_aabb()
			boite = b if k==0 else boite.merge(b)
			t[k+3]+=decalage.x
			t[k+7]+=decalage.y
			t[k+11]+=decalage.z
		var pres := proche.multimesh.buffer
		for k in range(0,pres.size(),20):
			boite = boite.merge(_pose(pres,k)*proche.multimesh.mesh.get_aabb())
		ligne[5][proche.name]=boite
		boite.position+=decalage
		ligne[3]=boite if ligne[1].is_empty() else ligne[3].merge(boite)
		ligne[1].append(n.name)
		ligne[2].append_array(t)
	var resultat := []
	for ici: Dictionary in lots.values(): resultat.append_array(ici.values())
	print("Colonnes en ",resultat.size()," lots")
	return resultat

## Un même dessin pour toutes les matières du hameau, des citernes et des
## arches. Ne pas supprimer une surface lorsqu'elle devient très petite.
func _pays() -> Dictionary:
	var scene := (load(LIEUX) as PackedScene).instantiate()
	var formes_lieux := {}
	var index := {}
	for n: GeometryInstance3D in scene.find_children("*","GeometryInstance3D",true,false):
		var lot := n as MultiMeshInstance3D
		if not lot and not n is MeshInstance3D: continue
		var m: ArrayMesh = lot.multimesh.mesh if lot else n.mesh
		if not formes_lieux.has(m):
			var copie := ArrayMesh.new()
			for j in m.get_surface_count():
				var a := m.surface_get_arrays(j)
				var lod := {}
				if m.surface_get_array_index_len(j)>=48:
					var simple := a.duplicate()
					for k in range(1,Mesh.ARRAY_INDEX): simple[k]=null
					var modele := ImporterMesh.new()
					modele.add_surface(Mesh.PRIMITIVE_TRIANGLES,simple)
					modele.generate_lods(65.,65.,[])
					for k in modele.get_surface_lod_count(0):
						var indices := modele.get_surface_lod_indices(0,k)
						if indices.size()>=12: lod[maxf(.0003*(k+1),modele.get_surface_lod_size(0,k))]=indices
				copie.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],lod,m.surface_get_format(j))
				copie.surface_set_name(j,m.surface_get_name(j))
			formes_lieux[m]=copie
		index[scene.get_path_to(n)]=formes_lieux[m]
	scene.free()
	return index

## Les modèles lointains d'origine ne contiennent que la pierre. Le bois
## était peint sur le mur du quartier, qui change d'index à un autre moment.
## Reprendre la face des ais de chaque vantail, sans ses ferrures ni ses côtés.
func _ais(scene: Node,groupes: Array) -> Dictionary:
	var formes_bois := {}
	var poses_bois := {}
	for n: MultiMeshInstance3D in scene.get_children():
		var ligne: Array = groupes[n.get_index()]
		if ligne.is_empty() or n.visibility_range_begin>0. or ligne[4] not in ["porte","arc"]: continue
		var m := n.multimesh.mesh
		if not formes_bois.has(m):
			var a := m.surface_get_arrays(0)
			var faces: PackedInt32Array = a[Mesh.ARRAY_INDEX]
			var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
			var p := PackedVector3Array()
			var normales := PackedVector3Array()
			var bois := PackedVector2Array()
			var indices := PackedInt32Array()
			var calques := PackedInt32Array()
			for k in range(0,faces.size(),3):
				var i := faces[k]
				if uv[i].x<=0. or a[1][i].z<.98: continue
				for l in range(k,k+3):
					i=faces[l]
					p.append(a[0][i])
					normales.append(a[1][i])
					bois.append(uv[i])
					calques.append(-2)
					indices.append(indices.size())
			formes_bois[m]=[p,normales,PackedColorArray(),bois,calques,indices]
		var t: PackedFloat32Array = ligne[3]
		for k in range(0,t.size(),20):
			var p := n.transform*_pose(t,k).origin
			poses_bois[p.snappedf(.001)]=formes_bois[m]
	return poses_bois

func _fermer(ilot: Ilot,bois: Dictionary,pose: Transform3D,teinte: Vector3,h: float,pivot: float) -> void:
	var cle := pose.origin.snappedf(.001)
	if not bois.has(cle):
		for voisin: Vector3 in bois:
			if voisin.distance_squared_to(cle)<.000003:
				cle=voisin
				break
	if not bois.has(cle) or bois[cle][0].is_empty():
		push_error("Ais introuvables "+str(cle))
		incomplet=true
		return
	var a: Array = bois[cle]
	var couleurs := PackedColorArray()
	for uv: Vector2 in a[3]:
		var v := teinte*uv.x*.94
		couleurs.append(Color(sqrt(v.x/3.),sqrt(v.y/3.),sqrt(v.z/3.)))
	a[2]=couleurs
	ilot.ajouter(a,pose,pose.origin,h,pivot)
