extends RefCounted
## Inventaire indépendant de la réserve. Confronter la scène source, les
## instances montées et les triangles réellement référencés de chaque îlot.
const Ouvrages := preload("res://principal/ouvrages.gd")
const Calcul := preload("res://principal/series.gd")
const LOIN := "res://principal/lointains.res"
const SOURCES := {"series":"res://ville/series_liees.scn","source":"res://ville/decors_lies.scn",
	"tentes":"res://ville/quartiers_lies.scn","pierre":"res://fabrique/mosquees.scn",
	"lieux":"res://terre/donnees/lieux.scn","limites":Calcul.FICHIER}
var fautes := {}
var fins := []
var marchandises := []
var verifies := {}
var modeles := []
var references := {}
var poses := {}
var ouvrages := []
var fonds := {}
var formes := {}
var empreintes := {}
var objets := 0
var relais := {}
var termine := false
var hauteurs := {}
var total := 0

func _refus(message: String, sujet: Variant) -> void:
	if not fautes.has(message): printerr("REFUS ",message," ",sujet)
	fautes[message]=fautes.get(message,0)+1

func _verifier(fichier: String,origines: Dictionary) -> void:
	var r := load(fichier)
	if not r:
		_refus("réserve absente",fichier)
		return
	for cle: String in origines:
		var chemin: String = origines[cle]
		if not FileAccess.file_exists(chemin) or FileAccess.get_modified_time(fichier)<FileAccess.get_modified_time(chemin) or r.get_meta(cle,"")!=FileAccess.get_sha256(chemin):
			_refus("réserve périmée "+fichier,chemin)

func preparer(ville: Node) -> void:
	_verifier(Calcul.FICHIER,{"source":SOURCES.series,"decors":SOURCES.source,"composition":Ouvrages.COMPOSITION})
	_verifier(LOIN,SOURCES)
	if load(Calcul.FICHIER).get_meta(&"version",0)!=Calcul.VERSION:
		_refus("format périmé",Calcul.FICHIER)
	var scene := (load(SOURCES.series) as PackedScene).instantiate()
	var familles := Ouvrages.familles(scene)
	var lots := ville.get_node(^"Series")
	var contre_epreuve := "--indices-importes" in OS.get_cmdline_user_args()
	for n: MultiMeshInstance3D in scene.get_children():
		if n.visibility_range_begin>0.: continue
		var fin := lots.get_node_or_null(NodePath(n.name)) as MultiMeshInstance3D
		if not fin or not fin.is_visible_in_tree() or fin.multimesh.instance_count!=n.multimesh.instance_count or fin.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			_refus("lot fin absent",n.name)
			continue
		var famille: String = familles.get(n.name,"")
		if famille.is_empty(): _refus("famille inconnue",n.name)
		var m := fin.multimesh
		# Contre-épreuve sur la copie montée. Conserver les portées et
		# les réserves valides, réintroduire uniquement les index fautifs.
		if contre_epreuve and famille=="porte": m.mesh=n.multimesh.mesh
		if m.visible_instance_count>=0 and m.visible_instance_count<m.instance_count: _refus("lot tronqué",n.name)
		var t := m.buffer
		var original := n.multimesh.buffer
		var bati := famille in Ouvrages.BATI
		var photo := famille in ["porte","arc"]
		_triangles(m.mesh)
		var forme := _modele(n.multimesh.mesh, m.mesh) if photo else -1
		var rayon := 0.
		var taille := 0.
		for j in range(0,t.size(),20):
			var pose := fin.transform*SemisTerre.pose(t,j)
			if is_zero_approx(pose.basis.determinant()): _refus("pose aplatie",n.name)
			if not pose.is_equal_approx(n.transform*SemisTerre.pose(original,j)):
				_refus("pose perdue",n.name)
			var p := pose.origin
			var h := (t[j+19]-floorf(t[j+19]))*16.
			var bas := (t[j+15]-floorf(t[j+15]))*16.
			if bati!=(t[j+19]>=64.): _refus("famille mal classée",n.name)
			var pied := p-Vector3.UP*bas
			var boite := m.custom_aabb
			if not boite.grow(.005).encloses(SemisTerre.pose(t,j)*m.mesh.get_aabb()):
				_refus("hors du lot fin",n.name)
			rayon=maxf(rayon,pied.distance_to(fin.transform*boite.get_center()))
			taille=maxf(taille,h)
			var cle := p.snappedf(.001)
			if not hauteurs.has(cle): hauteurs[cle]=[h,bas,bati]
			if photo:
				var face := {"genre":famille,"forme":forme,"taille":[pose.basis.x.length(),pose.basis.y.length(),pose.basis.z.length()],"origine":str(p),"h":h,"pivot":bas}
				poses[cle]=[pose.affine_inverse(),face]
				ouvrages.append(face)
				if famille=="arc":
					if bas<.1: _refus("arc sans pied",p)
			total+=1
		fins.append([fin,rayon,taille])
	scene.free()
	for n: MultiMeshInstance3D in lots.get_children():
		if n.material_override!=Ambiance.matiere(&"serie_loin"): continue
		_triangles(n.multimesh.mesh)
		var t := n.multimesh.buffer
		for j in range(0,t.size(),20):
			var p := n.transform*SemisTerre.pose(t,j).origin
			_indexer(p,(t[j+19]-floorf(t[j+19]))*16.,(t[j+15]-floorf(t[j+15]))*16.,t[j+19]>=64.,n)
	for i: MeshInstance3D in ville.get("_ilots"): _ilot(i)
	for p: Vector3 in hauteurs:
		var cle := _voisin(p,relais)
		if not relais.has(cle):
			_refus("sans représentation lointaine",p)
			continue
		var ligne: Array = relais[cle]
		var attendu: Array = hauteurs[p]
		if absf(ligne[0]-attendu[0])>.002 or absf(ligne[1]-attendu[1])>.002 or ligne[2]!=attendu[2]:
			_refus("portées désaccordées",p)
		if poses.has(p) and poses[p][1].genre=="arc":
			var inv: Transform3D = poses[p][0]
			var bas := _voisin(inv.affine_inverse().origin-Vector3.UP*attendu[1],poses)
			if not poses.has(bas) or poses[bas][1].genre!="porte" or absf(poses[bas][1].h-attendu[0])>.002:
				_refus("arc séparé des montants",p)
	_bassins(ville)
	_sources(ville)
	_decors(ville)
	_photos()
	termine=true

func _voisin(p: Vector3, table: Dictionary) -> Vector3:
	var ici := p.snappedf(.001)
	if table.has(ici): return ici
	for x in range(-1,2):
		for z in range(-1,2):
			for y in range(-1,2):
				var v := (ici+Vector3(x,y,z)*.001).snappedf(.001)
				if table.has(v): return v
	return ici

func _indexer(p: Vector3,h: float,pivot: float,bati: bool,n: GeometryInstance3D) -> void:
	if n.visibility_range_begin>0. or not n.is_visible_in_tree() or n.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
		_refus("relais invisible",p)
	if bati and n.visibility_range_end!=0.: _refus("bâti tronqué",p)
	relais[p.snappedf(.001)]=[h,pivot,bati]

func _indices(m: ArrayMesh) -> Array:
	var f: Dictionary = m.get("_surfaces")[0]
	var lods: Array = f.get("lods",[])
	var resultat := []
	for j in range(0,lods.size(),2):
		var b: PackedByteArray = lods[j+1]
		var indices := PackedInt32Array()
		if f.vertex_count>65536: indices=b.to_int32_array()
		else:
			indices.resize(b.size()/2)
			for k in indices.size(): indices[k]=b.decode_u16(k*2)
		resultat.append([lods[j],indices])
	return resultat

func _modele(brut: ArrayMesh,monte: ArrayMesh) -> int:
	if references.has([brut,monte]): return references[[brut,monte]]
	var a := brut.surface_get_arrays(0)
	var b := monte.surface_get_arrays(0)
	var variantes := []
	for lod: Array in _indices(monte):
		variantes.append([lod[0],Array(lod[1])])
	var n := modeles.size()
	references[[brut,monte]]=n
	modeles.append({"sommets":Array(a[0].to_byte_array().to_float32_array()),"visibles":Array(b[0].to_byte_array().to_float32_array()),"brut":Array(a[12]),"fin":Array(b[12]),"variantes":variantes})
	return n

## Extraire chaque silhouette à partir des indices du lot chargé, et non
## d'un catalogue qui pourrait contenir des poses jamais dessinées.
func _ilot(n: MeshInstance3D) -> void:
	var a := n.mesh.surface_get_arrays(0)
	var composantes: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var ids: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var vues := {}
	var plans := {}
	var groupes := {}
	var precedent := Vector3.INF
	var cle := precedent
	var photo := false
	var inv := Transform3D.IDENTITY
	var faces := PackedVector3Array()
	var centres := {}
	for j in ids:
		var p := Vector3(composantes[j*4],composantes[j*4+1],composantes[j*4+2])
		if precedent!=p:
			precedent=p
			photo=false
			if uv[j].x<0.:
				cle=_voisin(p,hauteurs)
				if poses.has(cle):
					photo=true
					centres[cle]=p
					inv=poses[cle][0]
					faces=plans.get_or_add(cle,PackedVector3Array())
				_indexer(p,composantes[j*4+3],uv[j].y,uv[j].x< -1.5,n)
			else:
				cle=p.snappedf(.001)
				fonds[cle]=n
			vues[p]=vues.get(p,0)+1
		if photo: faces.append(inv*(n.transform*points[j]))
	for p: Vector3 in plans:
		var sommets: PackedVector3Array = plans[p]
		poses[p][1].loin=Array(sommets.to_byte_array().to_float32_array())
	var niveaux := _indices(n.mesh)
	if not uv.is_empty() and uv[0].x>=0.:
		_relever_objets(points,composantes,ids,3 if niveaux.is_empty() else 1)
		if not niveaux.is_empty(): _relever_objets(points,composantes,niveaux.back()[1],2)
	for lod: Array in niveaux:
		groupes.clear()
		for j in lod[1]:
			var p := Vector3(composantes[j*4],composantes[j*4+1],composantes[j*4+2])
			groupes[p]=groupes.get(p,0)+1
		for p: Vector3 in vues:
			if not groupes.has(p): _refus("pose perdue dans un index",p)
		for p: Vector3 in plans:
			var q: Vector3 = centres[p]
			if groupes.has(q) and int(groupes[q])<plans[p].size(): _refus("maçonnerie rognée",p)

func _bassins(ville: Node) -> void:
	var plan := preload("res://ville/tunis_fontaines.gd")
	var tour := preload("res://ville/taille.gd").new()
	for j in plan.BASSINS.size():
		var bassin := ville.get_node_or_null("Bassin%d"%j) as Node3D
		if not bassin or not bassin.is_visible_in_tree():
			_refus("bassin absent",j)
			continue
		var pierres := bassin.get_child(0) as MeshInstance3D
		if not pierres or not pierres.is_visible_in_tree() or pierres.visibility_range_end>0.:
			_refus("pierre de fontaine absente",j)
			continue
		var brut: ArrayMesh = tour.pierre(plan.BASSINS[j],plan.FORMES[j],plan.SOLS[j])
		var numero := _modele(brut,pierres.mesh)
		ouvrages.append({"genre":"fontaine","origine":str(bassin.position),"forme":numero,"taille":[1.,1.,1.]})

func _decors(ville: Node) -> void:
	for n: Node in ville.get_node(^"Decors").get_children():
		if not n is GeometryInstance3D or n.visibility_parent.is_empty(): continue
		var loin := n.get_node_or_null(n.visibility_parent) as GeometryInstance3D
		if not loin or not loin.is_visible_in_tree() or n.visibility_range_end!=0.:
			_refus("parent absent",n.name)
			continue
		if loin.has_meta(&"ilot"):
			var centre: Vector3 = loin.transform*loin.custom_aabb.get_center()
			if not fonds.has(_voisin(centre,fonds)): _refus("îlot sans relais",n.name)
	for n: MeshInstance3D in ville.get_node(^"Quartiers").get_children():
		if not n.name.begins_with("pres_"): continue
		var niveau := n
		for k in 3:
			if not niveau or not niveau.is_visible_in_tree() or niveau.visibility_range_end!=0.:
				_refus("ouvrage tronqué",n.name)
				break
			if niveau.name.begins_with("loin_"): break
			niveau=niveau.get_node_or_null(niveau.visibility_parent) as MeshInstance3D
		if not niveau or not niveau.name.begins_with("loin_"): _refus("mur absent",n.name)

func verifier(vue: RefCounted) -> void:
	# La borne proche doit dépasser la fin du mélange, y compris au
	# maximum de priorité dans l'axe du cheval et au bord du lot.
	for ligne: Array in fins:
		var n: MultiMeshInstance3D = ligne[0]
		var seuil: float = minf(18.,30.*ligne[2])*vue.detail*vue.portee*1.45
		if n.visibility_range_begin>0. or n.visibility_range_end+.002<seuil+ligne[1]:
			_refus("fin interrompue avant le relais",n.name)

	# Le fondu du lot intermédiaire ne commence qu'une fois le dernier
	# modèle entièrement visible. Le parent tranche le premier passage.
	for ligne: Array in marchandises:
		var n: MultiMeshInstance3D = ligne[0]
		var plein: float = ligne[1]*vue.detail*vue.portee*.93
		if n.visibility_range_end-n.visibility_range_end_margin+.001<plein:
			_refus("intervalle vide entre deux lots",n.name)

func _photos() -> void:
	var dossier := OS.get_environment("VUES")
	if dossier.is_empty(): dossier=ProjectSettings.globalize_path("user://")
	var chemin := dossier.path_join("ouvrages.json")
	var f := FileAccess.open(chemin,FileAccess.WRITE)
	f.store_string(JSON.stringify({"modeles":modeles,"poses":ouvrages}))
	f.close()
	var sortie := []
	var code := OS.execute("node",[ProjectSettings.globalize_path("res://outils/images_ouvrages.mjs"),chemin],sortie,true)
	print("Continuité ",total," poses fines, ",relais.size()," relais, ",ouvrages.size()," ouvrages")
	print("".join(sortie).left(1200))
	if code!=0 or not "VERDICT images OK" in "".join(sortie): _refus("images différentes",code)

## Un îlot de marchandises reçoit parfois plusieurs objets ayant le même
## centre de tri. Retrouver des sommets propres à chaque pose dans les deux
## index, y compris le dernier, au lieu de valider la case en bloc.
func _relever_objets(positions: PackedVector3Array,centre: PackedFloat32Array,indices: PackedInt32Array,niveau: int) -> void:
	var precedent := Vector3.INF
	var points := {}
	for k in indices:
		var p := Vector3(centre[k*4],centre[k*4+1],centre[k*4+2])
		if precedent!=p:
			precedent=p
			points=empreintes.get_or_add(p.snappedf(.001),{})
		var cle := (positions[k]*500.).round()
		points[cle]=points.get(cle,0)|niveau

func _retrouver(lot: MultiMeshInstance3D, source: MultiMesh) -> void:
	var c := lot.transform*lot.custom_aabb.get_center()
	var points: Dictionary = empreintes.get(_voisin(c,empreintes),{})
	if not formes.has(source.mesh):
		formes[source.mesh]=source.mesh.surface_get_arrays(0)[0]
	var modele: PackedVector3Array = formes[source.mesh]
	var t := source.buffer
	for i in range(0,t.size(),16):
		var pose := lot.transform*SemisTerre.pose(t,i)
		var sommet := Vector3.INF
		var droite := Vector3.ZERO
		var triangle := false
		for v in modele:
			var cle := (pose*v*500.).round()
			if points.get(cle,0)!=3: continue
			if sommet==Vector3.INF: sommet=cle
			elif droite==Vector3.ZERO: droite=cle-sommet
			elif droite.cross(cle-sommet).length_squared()>0.:
				triangle=true
				break
		if not triangle: _refus("objet absent dans un niveau de l’îlot",[lot.name,i/16])
		objets+=1

func _sources(ville: Node) -> void:
	var scene := (load(SOURCES.source) as PackedScene).instantiate()
	var decors := ville.get_node(^"Decors")
	for n: Node in scene.get_children():
		if not n is GeometryInstance3D: continue
		var reel := decors.get_node_or_null(NodePath(n.name)) as GeometryInstance3D
		if not reel or not reel.is_visible_in_tree() or reel.visibility_parent!=n.visibility_parent:
			_refus("décor ou filiation absent",n.name)
			continue
		if n is MultiMeshInstance3D:
			if n.multimesh.instance_count!=reel.multimesh.instance_count or n.multimesh.buffer!=reel.multimesh.buffer:
				_refus("poses du décor modifiées",n.name)
			if n.visibility_range_begin>0. and n.multimesh.mesh.surface_get_name(0)=="decor" and n.custom_aabb.has_surface():
				if not reel.has_meta(&"ilot"): _refus("relais non déclaré",n.name)
				_retrouver(reel,n.multimesh)
				var taille: Vector3 = n.custom_aabb.size
				marchandises.append([reel,minf(23.,maxf(9.,taille.y*29.))+taille.length()*.5])
	scene.free()
	empreintes.clear()
	formes.clear()
	print("Vérification des deux index des îlots, ",objets," poses")
	if not objets: _refus("aucune marchandise",0)

## Contrôler tous les index automatiques, même ceux que les cinq prises
## ne sollicitent pas. Une seule lecture pour les formes partagées.
func _triangles(m: ArrayMesh) -> void:
	if verifies.has(m): return
	verifies[m]=true
	var a := m.surface_get_arrays(0)
	var points: PackedVector3Array = a[0]
	var niveaux := _indices(m)
	niveaux.append([0.,a[Mesh.ARRAY_INDEX]])
	for niveau: Array in niveaux:
		var indices: PackedInt32Array = niveau[1]
		var present := false
		for k in range(0,indices.size(),3):
			var p := points[indices[k]]
			if (points[indices[k+1]]-p).cross(points[indices[k+2]]-p).length_squared()>1.0e-16:
				present=true
				break
		if not present: _refus("index vide ou aplati",m)
