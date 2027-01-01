extends "res://corps/outils/tirage_ville.gd"
## Rejouer le patron des corps après l'animation et les yeux, sans GPU.
## Les mesures portent sur les sommets de peau et les plis en tailleur.
const Grille := preload("res://recit/outils/empreinte.gd")
var costume: ArrayMesh
var mesures := Vector2.ZERO
var acteur: Node3D
var minimum := Vector2.ZERO
var visage: TriangleMesh

func _maille(_c: CorpsAnime) -> ArrayMesh:
	return costume

func mesurer(a: Node3D) -> void:
	acteur = a
	var c: CorpsAnime = a.corps
	costume = a.costume
	objectif = Transform3D.IDENTITY
	var s := c.squelette
	s.skeleton_updated.connect(_relever,CONNECT_ONE_SHOT)
	s.advance(.001)

func _relever() -> void:
	var c: CorpsAnime = acteur.corps
	_lier(c.squelette,acteur.chair.skin,[])
	phase = c.phase
	# Inverser le suivi automatique de l'œil de _preparer pour
	# retrouver exactement la fermeture transmise par la scène.
	var axe := tete.transposed()*-(liens[-2].basis.z+liens[-1].basis.z)
	var suivi := clampf(axe.y*.5,-.156,.156)*.64
	clin = (_vecteur(&"paupiere").w+suivi)/(1.+suivi)
	_preparer(costume,_vecteur(&"mimique"))
	if costume.get_surface_count()==3:
		indices.append_array(costume.surface_get_arrays(1)[Mesh.ARRAY_INDEX])
	_draper(c)
	_mesurer_meches()
	var faces := PackedVector3Array()
	faces.resize(indices.size())
	for i in indices.size(): faces[i] = points[indices[i]]*100
	visage = TriangleMesh.new()
	visage.create_from_faces(faces)
	for i in 2:
		if acteur.geste._prise(i): mesures[i] = _pince(i)
		else: mesures[i] = _genou(i)

func _pince(i: int) -> float:
	var p: Vector3 = acteur.geste.cibles[i]
	var prise := INF
	var pire := INF
	var objet: Node3D = acteur.geste.objet
	var profils: Array[PackedVector2Array] = []
	if acteur.role==0:
		var profil := PackedVector2Array()
		for sommet: Vector3 in objet.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
			var r := Vector2(sommet.x,sommet.z).length()
			if profil.is_empty() or sommet.y>profil[-1].y+.00001: profil.append(Vector2(r,sommet.y))
		profils.append(profil)
	else:
		# Inclure le pommeau, la garde et les filets, même si leurs
		# diamètres changent. Les cylindres sont tous sur le même axe.
		for piece: MeshInstance3D in objet.get_children():
			var tour := piece.mesh as CylinderMesh
			var bas := piece.position.y-tour.height*.5
			var haut := bas+tour.height
			profils.append(PackedVector2Array([Vector2(0,bas),Vector2(tour.bottom_radius,bas),Vector2(tour.top_radius,haut),Vector2(0,haut)]))
	var milieu: float = objet.to_local(acteur.geste.cibles[0].lerp(acteur.geste.cibles[1],.5)).y
	for k in points.size():
		if roundi(matieres[k].x)!=16 or points[k].distance_squared_to(p)>.0064: continue
		var q := objet.to_local(points[k])
		if acteur.role==2 and (q.y<milieu)!=(i==0): continue
		var plat := Vector2(Vector2(q.x,q.z).length(),q.y)
		var distance := INF
		for profil in profils:
			var marge := INF
			var dedans := false
			for j in range(1,profil.size()):
				var a := profil[j-1]
				var b := profil[j]
				var bord := Geometry2D.get_closest_point_to_segment(plat,a,b)
				marge = minf(marge,plat.distance_to(bord))
				if b.y>a.y and q.y>=a.y and q.y<=b.y and (b-a).cross(plat-a)>0:
					dedans = true
			distance = minf(distance,-marge if dedans else marge)
		prise = minf(prise,absf(distance))
		pire = minf(pire,distance)
	minimum[i] = pire
	return prise

func _genou(i: int) -> float:
	var centre_main: Vector3 = acteur.geste.contacts[i]
	var main := Grille.new()
	var pan := Grille.new()
	main.signe = -1.
	for grille in [main,pan]:
		grille.y.resize(Grille.LARGEUR*Grille.LARGEUR)
		grille.y.fill(-INF)
	for k in range(0,indices.size(),3):
		var j := indices[k]
		var a := points[j]-centre_main
		if a.length_squared()>.054: continue
		var b := points[indices[k+1]]-centre_main
		var d := points[indices[k+2]]-centre_main
		if roundi(matieres[j].x)==16:
			main._triangle(a,b,d)
		elif roundi(matieres[j].y) in [1,5,8,10]:
			pan._triangle(a,b,d)
	var ecart := INF
	for k in main.y.size(): ecart = minf(ecart,-main.y[k]-pan.y[k])
	minimum[i] = ecart
	return absf(ecart)


# Détection sur les arêtes après déformation par les os. Les plis des jupes
# ne sont jamais candidats. Ne charger les tableaux qu'au changement de maille.
var modele: ArrayMesh
var attaches := PackedInt32Array()
var influences := PackedFloat32Array()
var source_cou := PackedVector3Array()
var reperes := PackedInt32Array()
var calcul := PackedVector3Array()
var matrices: Array[Transform3D] = []
var utiles := PackedInt32Array()
var corps_peau := PackedInt32Array()
var vetement := PackedInt32Array()
var pans: Array[AABB] = []
var secteurs: Array[AABB] = []
var bornes := PackedInt32Array()
var verifications := 0
var incidents := 0
var pire := ""
const LOT := 45
var boites: Array[AABB] = []
var instants := PackedFloat32Array()
var nombre := 0
var nom: String
var precedent := -1.
var vivants := PackedInt32Array()
var plis: Array[Basis] = []
var sourire := PackedVector3Array()
var manche := PackedInt32Array()
var coupe := PackedVector3Array()
var normales_repos: PackedVector3Array
var tronc: int
var crane: int

func surveiller(a: Node3D) -> void:
	acteur = a
	nom = a.name
	tronc = a.corps.squelette.find_bone("torse")
	crane = a.corps.squelette.find_bone("tete")
	acteur.corps.squelette.skeleton_updated.connect(_couvrir)

func _trier() -> void:
	verifier_lot()
	modele = acteur.costume
	var a := modele.surface_get_arrays(0)
	source_cou = a[Mesh.ARRAY_VERTEX]
	normales_repos = a[Mesh.ARRAY_NORMAL]
	attaches = a[Mesh.ARRAY_BONES]
	influences = a[Mesh.ARRAY_WEIGHTS]
	var pieces: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var faces: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	if modele.get_surface_count()==3:
		faces.append_array(modele.surface_get_arrays(1)[Mesh.ARRAY_INDEX])
	corps_peau.clear()
	vetement.clear()
	var pris := {}
	var lots := {}
	var actifs := {}
	for k in range(0,faces.size(),3):
		var i := faces[k]
		var j := faces[k+1]
		var l := faces[k+2]
		var v := source_cou[i]
		var mat := roundi(pieces[i].x)
		var habit := roundi(pieces[i].y)
		var chair := mat==16
		if not chair and (mat!=5 or habit not in [1,2,3,5]): continue
		var bas := minf(v.y,minf(source_cou[j].y,source_cou[l].y))
		var haut := maxf(v.y,maxf(source_cou[j].y,source_cou[l].y))
		var col := haut>=1.4 and bas<=1.543 and minf(absf(v.x),minf(absf(source_cou[j].x),absf(source_cou[l].x)))<=.145
		var poignet := haut>=.836 and bas<=.99 and (chair or habit==2)
		if not col and not poignet: continue
		var liste := corps_peau
		if not chair:
			var centre := (v+source_cou[j]+source_cou[l])/3.
			var secteur := Vector3i((centre*24.).floor())
			if not lots.has(secteur): lots[secteur] = PackedInt32Array()
			liste = lots[secteur]
		for r in [i,j,l]:
			if not pris.has(r): pris[r] = pris.size()
			liste.append(pris[r])
			for b in range(4*r,4*r+4):
				if influences[b]>.0001: actifs[attaches[b]] = true
	bornes.clear()
	for groupe: PackedInt32Array in lots.values():
		bornes.append(vetement.size()/3)
		vetement.append_array(groupe)
	bornes.append(vetement.size()/3)
	secteurs.resize(lots.size())
	reperes = PackedInt32Array(pris.keys())
	utiles = PackedInt32Array(actifs.keys())
	matrices.resize(acteur.corps.squelette.get_bone_count())
	calcul.resize(reperes.size()*LOT)
	boites.resize(reperes.size())
	pans.resize(vetement.size()/3)
	instants.resize(LOT)
	# Le menton avance aussi avec la réplique. Mêmes déplacements que
	# dans traits.gdshaderinc, y compris les nuances de la bouche.
	var repos: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	manche.clear()
	coupe.clear()
	vivants.clear()
	plis.clear()
	sourire.clear()
	var p: PackedByteArray = a[Mesh.ARRAY_CUSTOM1]
	var q: PackedByteArray = a[Mesh.ARRAY_CUSTOM2]
	var r: PackedByteArray = a[Mesh.ARRAY_CUSTOM3]
	for n in reperes.size():
		var i := reperes[n]
		if roundi(pieces[i].y)==2 and repos[i*4+1]<.982 and acteur.role!=2:
			manche.append(n)
			coupe.append(Vector3(repos[i*4],repos[i*4+1],repos[i*4+2]))
		if roundi(pieces[i].x)!=16 or pieces[i].y<.05: continue
		var b := i*4
		var u := Vector3(p[b]-128,p[b+1]-128,p[b+2]-128)*.00029
		var v := Vector3(p[b+3]-128,q[b]-128,q[b+1]-128)*.00009
		var w := Vector3(q[b+2]-128,q[b+3]-128,r[b]-128)*.00009
		var z := Vector3(r[b+1]-128,r[b+2]-128,r[b+3]-128)*.00009
		if u==Vector3.ZERO and v==Vector3.ZERO and w==Vector3.ZERO and z==Vector3.ZERO: continue
		vivants.append(n)
		plis.append(Basis(u,v,w))
		sourire.append(z)

func _couvrir() -> void:
	if not is_instance_valid(acteur) or not acteur.is_inside_tree(): return
	if modele!=acteur.costume: _trier()
	if precedent==acteur.geste.temps: return
	precedent = acteur.geste.temps
	instants[nombre] = precedent
	var s: Skeleton3D = acteur.corps.squelette
	var peau: Skin = acteur.chair.skin
	# Repère du torse. Les boîtes enveloppent TOUTES les poses du lot.
	var base := s.get_bone_global_pose(tronc).affine_inverse()
	for j in utiles: matrices[j] = base*s.get_bone_global_pose(j)*peau.get_bind_pose(j)
	var debut := nombre*reperes.size()
	for n in reperes.size():
		var r := reperes[n]
		var v := Vector3.ZERO
		for b in range(4*r,4*r+4):
			if influences[b]>.0001: v += (matrices[attaches[b]]*source_cou[r])*influences[b]
		v *= 100.
		calcul[debut+n] = v
	# Plis des manches des deux personnages en tailleur. Le décalage
	# vertical de manche_pliee est dans le repère du squelette.
	var inverse := base.basis.inverse()
	for j in manche.size():
		var n := manche[j]
		var r := reperes[n]
		var normale := Vector3.ZERO
		for b in range(4*r,4*r+4):
			if influences[b]>.0001: normale += (matrices[attaches[b]].basis*normales_repos[r])*influences[b]
		var delta := Plis.manche_pliee(Vector3.ZERO,inverse*normale.normalized(),coupe[j])
		calcul[debut+n] += base.basis*delta*100.
	var jeu: Vector4 = acteur.chair.get_instance_shader_parameter(&"mimique")
	var tete := base.basis*s.get_bone_global_pose(crane).basis
	var force := Vector3(jeu.x,jeu.y,jeu.z)
	for j in vivants.size():
		calcul[debut+vivants[j]] += tete*(plis[j]*force+sourire[j]*jeu.w)*100.
	for n in reperes.size():
		var v := calcul[debut+n]
		boites[n] = boites[n].expand(v) if nombre else AABB(v,Vector3.ZERO)
	nombre += 1
	if nombre==LOT: verifier_lot()

func verifier_lot() -> void:
	if not nombre: return
	verifications += nombre
	for j in pans.size():
		var r := j*3
		pans[j] = boites[vetement[r]].merge(boites[vetement[r+1]]).merge(boites[vetement[r+2]])
	for g in secteurs.size():
		var couverture := pans[bornes[g]]
		for j in range(bornes[g]+1,bornes[g+1]):
			couverture = couverture.merge(pans[j])
		secteurs[g] = couverture
	for k in range(0,corps_peau.size(),3):
		var boite := boites[corps_peau[k]].merge(boites[corps_peau[k+1]]).merge(boites[corps_peau[k+2]])
		for g in secteurs.size():
			if not secteurs[g].intersects(boite): continue
			for j in range(bornes[g],bornes[g+1]):
				if boite.intersects(pans[j]) and _croisement(k,3*j):
					incidents += 1
					nombre = 0
					return
	nombre = 0

func _croisement(i: int,j: int) -> bool:
	for pose in nombre:
		var s := pose*reperes.size()
		var a := calcul[s+corps_peau[i]]
		var b := calcul[s+corps_peau[i+1]]
		var c := calcul[s+corps_peau[i+2]]
		var d := calcul[s+vetement[j]]
		var e := calcul[s+vetement[j+1]]
		var f := calcul[s+vetement[j+2]]
		if not AABB(a,Vector3.ZERO).expand(b).expand(c).intersects(AABB(d,Vector3.ZERO).expand(e).expand(f)): continue
		if _coupe(a,b,c,d,e,f) or _coupe(d,e,f,a,b,c):
			if pire.is_empty():
				pire = "%s %.2f s peau %s vêtement %s" % [nom,instants[pose],source_cou[reperes[corps_peau[i]]],source_cou[reperes[vetement[j]]]]
			return true
	return false

func _coupe(a: Vector3,b: Vector3,c: Vector3,d: Vector3,e: Vector3,f: Vector3) -> bool:
	return (Geometry3D.segment_intersects_triangle(a,b,d,e,f)!=null
		or Geometry3D.segment_intersects_triangle(b,c,d,e,f)!=null
		or Geometry3D.segment_intersects_triangle(c,a,d,e,f)!=null)

# Rejouer le calcul du sommet dans le matériau actif, après le squelette. Les UV
# d'une mèche ne sont pas les numéros de pièces du patron de la tunique.
var longueurs := Vector4.ZERO
var meches := 0
var longues := 0
var ecart_racine := 0.
var faute := ""
var poils := TriangleMesh.new()
var traits_visibles := PackedVector3Array()
var origine_camera: Vector3
var instant: float
var positions_poils: PackedVector3Array

func _matiere(i: int) -> Material:
	var surface: MeshInstance3D = acteur.chair
	if surface.material_override: return surface.material_override
	if i<surface.mesh.get_surface_count() and surface.get_surface_override_material(i):
		return surface.get_surface_override_material(i)
	return costume.surface_get_material(i)

func _vecteur(cle: StringName) -> Vector4:
	return acteur.chair.get_instance_shader_parameter(cle)

func _xyz(v: Vector4) -> Vector3:
	return Vector3(v.x,v.y,v.z)

func _mesurer_meches() -> void:
	var chair: MeshInstance3D = acteur.chair
	var s: Skeleton3D = acteur.corps.squelette
	instant = acteur.geste.temps
	origine_camera = acteur.get_viewport().get_camera_3d().global_position
	if chair.get_base()!=costume.get_rid() or costume.get_surface_count()!=3:
		faute = "maille de rendu différente"
		return
	var materiau := _matiere(2) as ShaderMaterial
	if not materiau or not materiau.shader:
		faute = "matériau des mèches absent"
		return
	if materiau.shader==preload("res://corps/three_corps.gdshader"):
		faute = "mèches traitées comme une tunique"
		return
	if materiau!=acteur.portrait.barbe or materiau.shader!=preload("res://recit/poils.gdshader") or not materiau.get_shader_parameter(&"fibres"):
		faute = "nuanceur ou transparence des mèches"
		return
	if _matiere(1)!=acteur.portrait.peau: faute = "peau masquée"
	if _matiere(0)!=acteur.etoffe: faute = "matériau du corps absent"
	var a := costume.surface_get_arrays(2)
	var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	var u: PackedByteArray = a[Mesh.ARRAY_CUSTOM1]
	var v: PackedByteArray = a[Mesh.ARRAY_CUSTOM2]
	var w: PackedByteArray = a[Mesh.ARRAY_CUSTOM3]
	var haut := _xyz(_vecteur(&"paupiere"))
	var fond := _xyz(_vecteur(&"arriere"))
	var repere := s.global_basis*Basis(haut.cross(fond),haut,fond)
	var jeu := _vecteur(&"mimique")
	# Comme dans le nuanceur, appliquer la translation du modèle après les os.
	# La somme des poids quantifiés peut différer de 1 de deux unités sur 65535.
	var origine := s.global_position
	for i in p.size():
		var r := origine
		var b := 4*i
		for k in range(b,b+4):
			if poids[k]>0.: r += (liens[os[k]]*p[i]-origine)*poids[k]
		var bouche := Vector3(u[b]-128,u[b+1]-128,u[b+2]-128)
		var mot := Vector3(u[b+3]-128,v[b]-128,v[b+1]-128)
		var joie := Vector3(v[b+2]-128,v[b+3]-128,w[b]-128)
		var peine := Vector3(w[b+1]-128,w[b+2]-128,w[b+3]-128)
		p[i] = r+repere*(bouche*(.00029*jeu.x)+(mot*jeu.y+joie*jeu.z+peine*jeu.w)*.00009)
	positions_poils = p
	var traits: Dictionary = acteur.portrait.traits
	var types: PackedByteArray = traits.get("types",PackedByteArray())
	var sommets: PackedInt32Array = traits.get("sommets",PackedInt32Array())
	var parts: PackedVector3Array = traits.get("parts",PackedVector3Array())
	var limites := Vector4([.04,.09,.03][acteur.role],.02,.01,.03)
	meches = p.size()/10
	if not meches or types.size()!=meches or sommets.size()!=3*meches or parts.size()!=meches:
		faute = "ancrages absents"
		return
	for n in meches:
		var j := n*10
		var racine := (p[j]+p[j+1])*.5
		var type := types[n]
		var peau := Vector3.ZERO
		for i in 3: peau += points[sommets[3*n+i]]*parts[n][i]
		ecart_racine = maxf(ecart_racine,racine.distance_to(peau))
		var arc := 0.
		var precedent_centre := racine
		for k in range(j+2,j+10,2):
			var centre := (p[k]+p[k+1])*.5
			arc += precedent_centre.distance_to(centre)
			precedent_centre = centre
		var distance := arc
		for k in range(j+2,j+10):
			distance = maxf(distance,p[k].distance_to(racine))
		longueurs[type] = maxf(longueurs[type],distance)
		if distance>limites[type]: longues += 1
	var ix: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var triangles := PackedVector3Array()
	triangles.resize(ix.size())
	for i in ix.size(): triangles[i] = p[ix[i]]*100.
	poils.create_from_faces(triangles)
	_cibles()

func _cibles() -> void:
	# Centres des deux cornées, pointe du nez et joint des lèvres.
	traits_visibles.resize(4)
	var comptes := Vector2i.ZERO
	var pres := INF
	var nez := 0.
	for i in matieres.size():
		if roundi(matieres[i].x)==19:
			var cote := 0 if (points[i]-acteur.geste.regard).dot(tete.x)<0. else 1
			traits_visibles[cote] += points[i]
			comptes[cote] += 1
		if roundi(matieres[i].x)!=16 or matieres[i].y<.05: continue
		var q := repere_peau[i]
		if q.z>-.06 or absf(q.x)>.004: continue
		if q.z<nez:
			nez = q.z
			traits_visibles[2] = points[i]
		var ecart := absf(q.y-1.57)+absf(q.x)
		if ecart<pres:
			pres = ecart
			traits_visibles[3] = points[i]
	for i in 2: traits_visibles[i] /= maxi(1,comptes[i])

func anomalie() -> String:
	if faute: return faute
	if longues: return "%d mèches hors limite, maxima en mm %s" % [longues,longueurs*1000.]
	if ecart_racine>.001: return "racine à %.2f mm" % (ecart_racine*1000.)
	return ""

func cache() -> String:
	# Même les parties transparentes des bandes doivent laisser ces rayons libres.
	if traits_visibles.size()!=4: return "cibles absentes"
	for j in 4:
		if not poils.intersect_segment(origine_camera*100.,traits_visibles[j]*100.).is_empty():
			return ["œil gauche","œil droit","nez","bouche"][j]
	return ""

