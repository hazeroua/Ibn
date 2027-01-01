extends Node
## Règle 5. Observer le montage complet (matrices avant occlusion), sans
## dépendre d'un pilote graphique. Les fermetures derrière un mur ou au bord
## de l'image ne sont pas des disparitions. Unités : m et pixels à 1080 lignes.
const Plan := preload("res://ville/outils/plan_tunis.gd")
const VITESSES := [1.9,12.,0.]
const ANGLES := [60.,71.,60.]
const MODES := ["pied","galop","rotation"]
var piste := preload("res://terre/outils/piste.gd").new()
var ville: Node3D
var terre: Node3D
var camera := Camera3D.new()
var vision: Variant
var lignes := {}
var erreurs := 0
var continuite := preload("res://outils/continuite.gd").new()
var types := {}
var niveau := 0
var mode := 0
var focale := 0.
var nombre := 0
var series: Array = []
var fixes: Array = []
var debris: Array = []
var journal: FileAccess
var debut := Time.get_ticks_msec()
var saboter := "--saboter" in OS.get_cmdline_user_args()

func _ready() -> void:
	_lancer.call_deferred()

func _lancer() -> void:
	var dossier := OS.get_environment("VUES")
	if not dossier.is_empty():
		journal = FileAccess.open(dossier.path_join("apparitions.csv"),FileAccess.WRITE)
		if journal: journal.store_line("qualité;vue;famille;objets;entrée_min_m;entrée_max_m;hauteur_max_px")
	vision = Reglages.get(&"vision")
	add_child(camera)
	camera.far = 4500.
	camera.make_current()
	ville = (load("res://ville/ville.tscn") as PackedScene).instantiate()
	ville.set_meta(&"bornes_series",preload("res://principal/series.gd").appliquer)
	add_child(ville)
	terre = (load("res://terre/terre.tscn") as PackedScene).instantiate()
	add_child(terre)
	continuite.preparer(ville)
	_inventorier()
	for q in Reglages.QUALITES.size():
		niveau = q
		Reglages.qualite = q
		Reglages.appliquer(false)
		if vision: continuite.verifier(vision)
		for j in 3:
			mode = j
			_mesurer()
		if Time.get_ticks_msec()-debut>55000:
			_refus("plus de 55 s")
			break
	if Reglages.QUALITES.size()<5: _refus("cinq niveaux attendus")
	if series.is_empty() or fixes.is_empty() or nombre<1000: _refus("inventaire vide")
	if journal: journal.close()
	if not continuite.termine: _refus("comparaison des ouvrages interrompue")
	for cle in continuite.fautes:
		erreurs+=continuite.fautes[cle]
		types[cle]=continuite.fautes[cle]
	print(types)
	print("VERDICT apparitions ", "OK" if erreurs==0 else "ÉCHEC"," ",nombre," observations, ",erreurs," défauts, ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(erreurs>0))

func _inventorier() -> void:
	var simples := {}
	# Relever les sommets effectivement indexés. Un lot fusionné ne peut
	# être validé par la seule présence de ses données de préparation.
	if vision:
		for n: MeshInstance3D in ville.get("_ilots"):
			if not n.visible: _refus("îlot caché")
			var a := n.mesh.surface_get_arrays(0)
			var mesures: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
			var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
			if uv.is_empty() or uv[0].x>=0.: continue
			var centre := n.get_aabb().get_center()
			var dernier := Vector3.INF
			var hauteur := 0.
			for j in a[Mesh.ARRAY_INDEX]:
				var p := Vector3(mesures[4*j],mesures[4*j+1],mesures[4*j+2])
				if p!=dernier:
					dernier=p
					hauteur=mesures[4*j+3]
					simples[p.snappedf(.001)]=hauteur
					series.append([n,hauteur,hauteur,p.distance_to(centre),p])
				elif mesures[4*j+3]!=hauteur: _refus("hauteurs incohérentes")
	for n: MultiMeshInstance3D in ville.get_node(^"Series").get_children():
		var loin := n.material_override==Ambiance.matiere(&"serie_loin")
		var m := n.multimesh
		var t := m.buffer
		for j in range(0,t.size(),20):
			var pose := SemisTerre.pose(t,j)
			var p := (n.transform*pose.origin).snappedf(.001)
			var h := (pose*m.mesh.get_aabb()).size.y
			if loin:
				simples[p]=h
				var code := (t[j+19]-floorf(t[j+19]))*16.
				var marge := pose.origin.distance_to(m.custom_aabb.get_center())
				series.append([n,h,code,marge,p])
	for n: MultiMeshInstance3D in ville.get_node(^"Series").get_children():
		if n.material_override==Ambiance.matiere(&"serie_loin"): continue
		var t := n.multimesh.buffer
		for j in range(0,t.size(),20):
			var pose := SemisTerre.pose(t,j)
			var p := (n.transform*pose.origin).snappedf(.001)
			if simples.has(p) and float(simples[p])+.002<(pose*n.multimesh.mesh.get_aabb()).size.y:
				_refus("relais trop bas "+str(p))
			if not simples.has(p):
				# Deux additions flottantes après déplacement dans l'îlot.
				var voisin := false
				for point: Vector3 in simples:
					if point.distance_squared_to(p)<.000004:
						voisin=true
						break
				if not voisin: _refus("sans relais "+str(p))
			if vision and (pose*n.multimesh.mesh.get_aabb()).size.y>(t[j+19]-floorf(t[j+19]))*16.+.002:
				_refus("hauteur de série tronquée "+str(p))
	for racine: Node in [ville,terre.get_node(^"Lieux")]:
		for n: GeometryInstance3D in racine.find_children("*","GeometryInstance3D",true,false):
			if n.get_parent()==ville.get_node(^"Series") or n.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY: continue
			if n.has_meta(&"pavage"):
				debris.append(n)
				continue
			if n.visibility_range_end<=0.: continue
			if vision and n is MeshInstance3D and n.material_override==ville.get("_marchandises") and n.material_override!=null:
				# Le fondu se mesure par marchandise, jamais sur la boîte de tout le quartier.
				if not "smoothstep(bord_objet" in n.material_override.shader.code:
					_refus("pas de fondu des marchandises")
				continue
			if n.has_meta(&"ilot"):
				if ville.get("_ilots").is_empty(): _refus("aucun îlot de relève")
				continue
			var b := n.custom_aabb if n.custom_aabb.has_surface() else n.get_aabb()
			if b.size.y<=.0001: continue
			var famille := str(n.get_parent().name)
			if famille=="Lieux": famille = str(n.name).trim_suffix("0")
			if n is MultiMeshInstance3D:
				var m := (n as MultiMeshInstance3D).multimesh
				var t := m.buffer
				var pas := t.size()/maxi(1,m.instance_count)
				for k in (m.instance_count if pas>=12 else 0):
					if not b.grow(.05).encloses(SemisTerre.pose(t,k*pas)*m.mesh.get_aabb()):
						_refus("boîte trop petite "+str(n.name))
			fixes.append([n,famille,b.size.y,b.size.length()*.5])

func _mesurer() -> void:
	lignes.clear()
	camera.fov = ANGLES[mode]
	focale = 540./tan(deg_to_rad(camera.fov*.5))
	var pos := piste.point(Monde.IFRIQIYA.bosquet[0].x)
	var p := Vector3(pos.x,Monde.hauteur(pos.x,pos.y)+2.,pos.y)
	camera.position = p
	camera.rotation = Vector3.ZERO
	if vision:
		vision.suivre(camera,1./30.)
		vision.prevoir(pos,piste.tangente(Monde.IFRIQIYA.bosquet[0].x)*VITESSES[mode],Vector2.LEFT)
		if mode==1 and vision.avance<8.*VITESSES[mode]: _refus("moins de huit secondes")
		ville.call(&"_process",0.)
	terre.call(&"_suivre",p,Vector3.FORWARD)
	var m := Ambiance.matiere(&"serie_loin")
	var projection: Variant = m.get_shader_parameter(&"vue_projection")
	if vision and (not projection or not "vue_presence(" in m.shader.code): _refus("nuanceur de série")
	for ligne: Array in series:
		var n: GeometryInstance3D = ligne[0]
		var h: float = ligne[1]
		var bord := n.visibility_range_end-float(ligne[3])
		if n.visibility_range_end==0. and n is MeshInstance3D and n.mesh.has_meta(&"ouvrage"): bord=INF
		if projection:
			h = maxf(h,ligne[2])
			bord = minf(bord,ligne[2]*projection.x*projection.y)
		else:
			bord = minf(bord,44.*float(m.get_shader_parameter(&"distance_serie")))
		_noter("séries",h,minf(bord,10.) if saboter else bord)
	for ligne: Array in fixes:
		var n: GeometryInstance3D = ligne[0]
		var d: float = n.visibility_range_end-ligne[3]
		_noter(ligne[1],ligne[2],d)
		if n.visibility_range_end_margin<=0. or n.visibility_range_fade_mode==GeometryInstance3D.VISIBILITY_RANGE_FADE_DISABLED:
			_refus("coupe franche "+str(n.name))
	_relever_sol(p)
	_plantations(p)
	if vision:
		var estive: Node = terre.get("_estive")
		for mat: ShaderMaterial in estive.get("_matieres"):
			var h: float = mat.get_shader_parameter(&"hauteur_bete")
			_noter("troupeaux",h,minf(estive.get("fin_troupeau")-24.,projection.x*projection.y*h))
		for i: MeshInstance3D in ville.get("_ilots"):
			var h: float = i.mesh.get_meta(&"hauteur")
			_noter("marchandises",h,minf(INF if i.mesh.has_meta(&"ouvrage") and i.visibility_range_end==0. else i.visibility_range_end-i.get_aabb().size.length()*.5,h*projection.x*projection.y))
	if mode==2: _tourner(p)
	else: _avancer()
	var pire := 0.
	for cle in lignes:
		var l: Array = lignes[cle]
		pire = maxf(pire,l[3])
		if journal: journal.store_line("%s;%s;%s;%d;%.3f;%.3f;%.3f"%[Reglages.niveau().nom,MODES[mode],cle,l[0],l[1],l[2],l[3]])
	print(Reglages.niveau().nom," ",MODES[mode]," ",lignes.size()," familles, pire entrée %.3f px"%pire)

func _relever_sol(p: Vector3) -> void:
	if debris.is_empty():
		var fin: float = Ambiance.matiere(&"menu").get_shader_parameter(&"fin_debris")
		_noter("débris",.09484,fin)
	for i: MultiMeshInstance3D in debris:
		var mat := i.material_override as ShaderMaterial
		var fin: float = mat.get_shader_parameter(&"fin_debris")
		var h := i.multimesh.mesh.get_aabb().size.y
		var t := i.multimesh.buffer
		var grand := 0.
		for j in range(0,t.size(),16):
			grand = maxf(grand,h*Vector3(t[j+1],t[j+5],t[j+9]).length())
		_noter("débris",grand,minf(fin,i.visibility_range_end-i.custom_aabb.size.length()*.5))
	for groupe: String in ["_pres","_tapis"]:
		for g: Node in terre.get(groupe):
			var mat: ShaderMaterial = g.get("matiere")
			var fin: float = mat.get_shader_parameter(&"rayon")
			var sorte: int = mat.get_shader_parameter(&"sorte")
			var proj: Variant = mat.get_shader_parameter(&"vue_projection")
			var h := 1.22 if sorte!=1 and sorte!=2 else (g.get("maille") as Mesh).get_aabb().size.y*1.7
			# Au terme du rabattement géométrique, avant le fondu de la touffe.
			var d := fin*.81
			if proj:
				d = minf(d,h*proj.x*proj.y)
				h = minf(h,d*.75/proj.x)
			_noter("tapis "+str(sorte),h,d)
			if groupe=="_tapis" and (g.get("_n")-1)*g.get("carreau")*.5<fin+g.get("_debord"):
				_refus("couverture des carreaux "+str(sorte))
			if groupe=="_pres" and (g.get("_lot") as MultiMesh).visible_instance_count<=0 and Vector2(p.x,p.z).length()>Plan.REMPART.length():
				_refus("nappe vide")

func _plantations(p: Vector3) -> void:
	var semis: Node = terre.get("_semis")
	var noms: Array = semis.get("semis").places.keys()
	var rang := -1
	for e in semis.get("_especes"):
		rang+=1
		var k: int = e.portees.size()-1
		var mat: ShaderMaterial = e.noeuds[k].material_override
		var proj: Variant = mat.get_shader_parameter(&"vue_projection")
		var bornes: Vector4 = mat.get_shader_parameter(&"portee")
		var taille: Vector3 = e.dimensions if proj else e.lots[k].mesh.get_aabb().size
		var t: PackedFloat32Array = e.tampons[k]
		var cle := str(e.nom) if vision else (str(noms[rang]) if rang<noms.size() else str(rang))
		if e.tailles[k]>0 and (not e.noeuds[k].visible or e.tailles[k]!=e.lots[k].visible_instance_count*12):
			_refus("tampon incomplet "+cle)
		if proj:
			if mat.shader==null or not "semis_fondus(" in mat.shader.code: _refus("nuanceur "+cle)
			var nombre_attendu := 0
			for bloc in e.ilots:
				var bord: float = bloc.rayon-bloc.boite.size.length()*.5-48.
				if bloc.retenu:
					nombre_attendu+=bloc.places.size()
				elif bloc.centre.distance_to(Vector2(p.x,p.z))<bloc.rayon-48.:
					_refus("îlot en retard "+cle)
				_matrices(cle,bloc.places,bloc.places.size(),taille,bord,proj.x*proj.y)
			if nombre_attendu!=e.tailles[k]: _refus("îlot incomplet "+cle)
		else:
			_matrices(cle,t,e.tailles[k],taille,bornes.w,INF)
		if proj and bornes.y!=0.: _refus("dernier étage "+cle)
		if proj and e.centre.distance_to(Vector2(p.x,p.z))>10.: _refus("détail en retard "+cle)

func _matrices(cle: String,t: PackedFloat32Array,n: int,taille: Vector3,bord: float,facteur: float) -> void:
	for j in range(0,n,12):
		var h := Vector3(t[j+4],t[j+5],t[j+6]).abs().dot(taille)
		_noter(cle,h,minf(bord,h*facteur))


## Avancer réellement les anneaux, y compris au franchissement de plusieurs
## cellules. Pendant cette séquence la pose globale de départ ne peut plus
## masquer un retard de préparation ou un manque de capacité.
func _avancer() -> void:
	var semis: Node = terre.get("_semis")
	var s: float = Monde.IFRIQIYA.bosquet[0].x
	var pas: float = VITESSES[mode]/30.
	for image in (90 if mode==1 else 45):
		s += pas
		var point := piste.point(s)
		var cap := piste.tangente(s)
		camera.position = Vector3(point.x,Monde.hauteur(point.x,point.y)+2.,point.y)
		camera.rotation.y = atan2(-cap.x,-cap.y)
		if vision:
			vision.prevoir(point,cap*VITESSES[mode],cap)
			if mode==1 and vision.priorite(piste.point(s+VITESSES[mode]*8.))<.45:
				_refus("virage non anticipé")
		terre.call(&"_suivre",camera.position,-camera.global_basis.z)
		if not vision: continue
		for e in semis.get("_especes"):
			if point.distance_to(e.centre)>9.: _refus("détail en retard "+str(e.nom))
			for k in e.lots.size():
				if e.tailles[k]>e.tampons[k].size(): _refus("capacité "+str(e.nom))
				if e.tailles[k]>0 and (not e.noeuds[k].visible or e.tailles[k]!=e.lots[k].visible_instance_count*12):
					_refus("trou "+str(e.nom))


func _empreinte() -> Array:
	var v := []
	for e in terre.get("_semis").get("_especes"):
		for k in e.lots.size():
			v.append(e.tailles[k])
			v.append(hash(e.tampons[k]))
	for g in terre.get("_pres"):
		v.append(g.get("_lot").visible_instance_count)
		v.append(hash(g.get("_places")))
	return v

func _tourner(p: Vector3) -> void:
	var avant := _empreinte()
	for cap: float in [PI,PI*.5,-PI*.5,0.]:
		camera.rotation.y = cap
		terre.call(&"_suivre",p,-camera.global_basis.z)
		if _empreinte()!=avant: _refus("la rotation modifie les lots à "+str(cap))

func _noter(cle: String,h: float,d: float) -> void:
	# Première image après franchissement du bord à trente images/s.
	var entree := maxf(.001,d-VITESSES[mode]/30.)
	var pixels := h*focale/entree
	nombre+=1
	if not lignes.has(cle): lignes[cle]=[0,INF,0.,0.]
	var l: Array = lignes[cle]
	l[0]+=1
	l[1]=minf(l[1],entree)
	l[2]=maxf(l[2],entree)
	l[3]=maxf(l[3],pixels)
	if pixels>=6. or (entree<25. and h>.3):
		_refus("%s %.2f m %.2f px"%[cle,entree,pixels])

func _refus(quoi: String) -> void:
	var cat := quoi.get_slice(" ",0)
	if not types.has(cat): printerr("REFUS ",quoi)
	types[cat]=types.get(cat,0)+1
	erreurs+=1
