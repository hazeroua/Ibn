extends Node
## Vérification indépendante du calcul CPU : premier pixel opaque, mêmes
## maillages et mêmes matières dans une fenêtre de lecture de 192 × 108
## pixels au centre d'un cadre virtuel de 1920 × 1080, sans historique FSR.
## Usage : --position -4000,-4000 --windowed ... -- avant|apres 2
var vue := SubViewport.new()
var camera := Camera3D.new()
var ville: Node3D
var terre: Node3D
var fichier: FileAccess
var args := OS.get_cmdline_user_args()
var vision: Variant
var cible := Vector3.ZERO
var axe := Vector3.BACK
var sujet: GeometryInstance3D
var mat: ShaderMaterial
var debut := Time.get_ticks_msec()
var echantillons := 0
var anomalies := 0
var fond := Color.TRANSPARENT
var temoin := ColorRect.new()
var lecture := 0

func _ready() -> void:
	get_window().mode = Window.MODE_WINDOWED
	get_window().position = Vector2i(-4000,-4000)
	get_window().size = Vector2i(320,180)
	_mesurer.call_deferred()

func _mesurer() -> void:
	Reglages.qualite = int(args[1])
	Reglages.appliquer(false)
	vision = Reglages.get(&"vision")
	var dossier := OS.get_environment("VUES")
	fichier = FileAccess.open(dossier.path_join("pixels-"+args[0]+args[1]+".csv"),FileAccess.WRITE)
	fichier.store_line("famille;vue;premier_pixel_m;hauteur_px;hauteur_approche_px")
	get_tree().physics_interpolation=false
	vue.size = Vector2i(192,108)
	# Le projet utilise FSR 2. Désactiver explicitement sa mémoire
	# temporelle pour que l'image précédente ne puisse pas laisser de trace.
	vue.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	vue.scaling_3d_scale = 1.
	vue.transparent_bg = false
	vue.use_taa = false
	vue.msaa_3d = Viewport.MSAA_DISABLED
	vue.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
	vue.own_world_3d = true
	vue.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(vue)
	vue.add_child(camera)
	camera.far = 4500.
	camera.make_current()
	var ciel := Environment.new()
	ciel.background_mode = Environment.BG_COLOR
	ciel.background_color = Color(1.,0.,1.,1.)
	ciel.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ciel.ambient_light_color = Color.WHITE
	camera.environment = ciel
	get_viewport().disable_3d = true
	ville = (load("res://ville/ville.tscn") as PackedScene).instantiate()
	ville.set_meta(&"bornes_series",preload("res://principal/series.gd").appliquer)
	add_child(ville)
	terre = (load("res://terre/terre.tscn") as PackedScene).instantiate()
	add_child(terre)
	await get_tree().process_frame
	RenderingServer.force_draw(true)
	var base := vue.get_texture().get_image()
	fond=base.get_pixel(0,0)
	if fond!=base.get_pixel(96,54) or fond.r<.95 or fond.b<.95 or fond.g>.01:
		printerr("Fond de mesure non uniforme")
		get_tree().quit(1)
		return
	temoin.color = Color.GREEN
	temoin.size = Vector2(2,2)
	vue.add_child(temoin)
	await get_tree().process_frame
	temoin.queue_redraw()
	await get_tree().process_frame
	if "sol" in args: await _touffes()
	else: await _sonder()
	fichier.close()
	print("Pixels ",echantillons," essais ",anomalies," anomalies, ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(anomalies>0))

func _sonder() -> void:
	var classes := {}
	if vision:
		for n: MeshInstance3D in ville.get("_ilots"):
			if classes.size()==3: break
			_mesurer_ilot(n,classes)
	for n: MultiMeshInstance3D in ville.get_node(^"Series").get_children():
		if n.material_override!=Ambiance.matiere(&"serie_loin"): continue
		var m := n.multimesh
		var t := m.buffer
		var pose := SemisTerre.pose(t,0)
		var b := pose*m.mesh.get_aabb()
		var cle := "série haute" if b.size.y>1.3 else ("série moyenne" if b.size.y>.45 else "petite série")
		if m.mesh.surface_get_array_index_len(0)<42 or b.size.y<.12 or minf(b.size.x,b.size.z)<.32*b.size.y or classes.has(cle): continue
		classes[cle]=true
		_instance(cle,m,t.slice(0,20),n.material_override,n.position,pose*m.mesh.get_aabb(),true)
		if classes.size()==3: break
	# Habillage des boutiques, puis des objets de route.
	for n: GeometryInstance3D in ville.find_children("*","MeshInstance3D",true,false):
		if not n.name.begins_with("Echoppe") and not n.name.begins_with("Etal"): continue
		var cle := "boutique" if n.name.begins_with("Echoppe") else "étal"
		if classes.has(cle): continue
		classes[cle]=true
		_isoler(cle,n)
	for n: GeometryInstance3D in terre.get_node(^"Lieux").find_children("*","MeshInstance3D",true,false):
		if n.name.begins_with("Meules"): _isoler(n.name,n)
	var semis: Node = terre.get("_semis")
	var noms: Array = semis.get("semis").places.keys()
	var rang := -1
	for e in semis.get("_especes"):
		rang+=1
		var k: int = e.portees.size()-1
		var t: PackedFloat32Array = semis.get("semis").places[noms[rang]].slice(0,12)
		if t.size()!=12: continue
		var m: MultiMesh = e.lots[k]
		_instance(noms[rang],m,t,e.noeuds[k].material_override,Vector3.ZERO,SemisTerre.pose(t,0)*m.mesh.get_aabb(),false)
		if Time.get_ticks_msec()-debut>47500: return
	await _touffes()
	var sol: Node = ville.get_node(^"Decors/Debris")
	var lot := sol.get("_lots") as Array
	for n: MultiMeshInstance3D in lot:
		if n.multimesh.mesh.get_aabb().size.y<.06: continue
		if not vision:
			var c := Camera3D.new()
			add_child(c)
			c.global_position = Monde.DEPART
			c.make_current()
			sol.call("_process",0.)
			if n.multimesh.visible_instance_count<1: continue
		var t := n.multimesh.buffer
		if t.size()<16: continue
		var b := SemisTerre.pose(t,0)*n.multimesh.mesh.get_aabb()
		var materiau := n.material_override if n.material_override else Ambiance.matiere(&"menu")
		_instance("débris",n.multimesh,t.slice(0,16),materiau,n.position,b,false)
		break

## Un pied par matière, extrait de la grille sans ses voisins. Garder les
## vrais tirages de pente, d'humidité et de distance au chemin.
func _touffes() -> void:
	var piste := preload("res://terre/outils/piste.gd").new()
	var s: float = Monde.IFRIQIYA.bosquet[0].x
	var origine := piste.point(s)
	var normales := piste.tangente(s).orthogonal()
	var types := {}
	for groupe: String in ["_pres","_tapis"]:
		for g: Node in terre.get(groupe):
			if Time.get_ticks_msec()-debut>44500: return
			mat = (g.get("matiere") as ShaderMaterial).duplicate()
			var sorte: int = mat.get_shader_parameter(&"sorte")
			if types.has(sorte): continue
			var n := MeshInstance3D.new()
			n.mesh = g.get("maille") if groupe=="_tapis" else _extraire((g.get("_lot") as MultiMesh).mesh)
			n.material_override = mat
			n.custom_aabb = AABB(Vector3(-3,-30,-3),Vector3(6,420,6))
			vue.add_child(n)
			if vision: vision.transmettre(mat)
			sujet=n
			axe=Vector3.BACK
			var cap: float = mat.get_shader_parameter(&"rayon")
			var retenu := false
			for i in 36:
				var p := origine+normales*(4.+.7*i)+piste.tangente(s)*(i%5)
				var h: float = Monde.hauteur(p.x,p.y)
				n.position = Vector3(p.x,0.,p.y)
				cible = Vector3(p.x,h+.05,p.y)
				if _lire(cap*.56)>0:
					retenu=true
					break
			if retenu:
				# Séparer le test au milieu du rayon de l'approche par le bord.
				var hors := cap+32.
				n.visible = false
				await get_tree().process_frame
				var distance_test := _lire(hors)
				if distance_test>0:
					anomalies+=1
					printerr("Image résiduelle après masquage ",sorte," ",distance_test)
					vue.get_texture().get_image().save_png(OS.get_environment("VUES").path_join("residu-%s.png"%sorte))
				n.visible = true
				await get_tree().process_frame
				print("Modèle ",sorte," ",n.mesh.get_aabb().size," portée ",cap," centre ",cible)
				types[sorte]=true
				_essayer("tapis "+str(sorte),n,cible,n.mesh.get_aabb().size.y)
			else: n.free()


func _extraire(source: Mesh) -> Mesh:
	var a := source.surface_get_arrays(0)
	var b: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
	var n := 1
	while n<b.size() and b[n]==b[0]: n+=1
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var fin := 0
	while fin<indices.size() and indices[fin]<n: fin+=1
	for k in Mesh.ARRAY_INDEX:
		if a[k]!=null: a[k]=a[k].slice(0,n*4 if k==Mesh.ARRAY_TANGENT else n)
	a[Mesh.ARRAY_INDEX] = indices.slice(0,fin)
	a[Mesh.ARRAY_TEX_UV2].fill(Vector2.ZERO)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return m


# Extraire une pose telle que l'îlot la dessine, y compris les teintes et
# la hauteur portées par les sommets. On conserve les indices d'origine.
func _mesurer_ilot(n: MeshInstance3D,classes: Dictionary) -> void:
	var a := n.mesh.surface_get_arrays(0)
	var calques: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
	if calques.is_empty() or calques[0].x>=0.: return
	var t: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var k := 0
	while k<indices.size() and classes.size()<3:
		var j := indices[k]*4
		var debut_pose := k
		var b := AABB(points[indices[k]],Vector3.ZERO)
		while k<indices.size():
			var u := indices[k]*4
			if t[j]!=t[u] or t[j+1]!=t[u+1] or t[j+2]!=t[u+2]: break
			b = b.expand(points[indices[k]])
			k+=1
		var cle := "série haute" if b.size.y>1.3 else ("série moyenne" if b.size.y>.45 else "petite série")
		if k-debut_pose<42 or b.size.y<.12 or minf(b.size.x,b.size.z)<.32*b.size.y or classes.has(cle): continue
		classes[cle]=true
		var m := ArrayMesh.new()
		a[Mesh.ARRAY_INDEX]=indices.slice(debut_pose,k)
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},n.mesh.surface_get_format(0))
		var o := MeshInstance3D.new()
		o.mesh=m
		o.custom_aabb=b.grow(.5)
		mat=n.material_override
		o.material_override=mat
		_essayer(cle,o,b.get_center(),maxf(b.size.y,t[j+3]),true)

func _isoler(cle: String,n: MeshInstance3D) -> void:
	var o := MeshInstance3D.new()
	o.mesh = n.mesh
	o.transform = n.global_transform
	o.visibility_range_end = n.visibility_range_end
	o.visibility_range_end_margin = n.visibility_range_end_margin
	o.visibility_range_fade_mode = n.visibility_range_fade_mode
	o.material_override = n.material_override
	mat = null
	_essayer(cle,o,o.transform*o.get_aabb().get_center(),o.get_aabb().size.y)

func _instance(cle: String,source: MultiMesh,t: PackedFloat32Array,materiau: ShaderMaterial,p: Vector3,b: AABB,serie: bool) -> void:
	var n := MultiMeshInstance3D.new()
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.use_colors = source.use_colors
	m.use_custom_data = source.use_custom_data
	m.mesh = source.mesh
	m.instance_count = 1
	m.buffer = t
	n.multimesh = m
	n.position = p
	n.custom_aabb = b.grow(1.)
	mat = materiau
	n.material_override = mat
	_essayer(cle,n,p+b.get_center(),maxf(b.size.y,.05),serie)

func _essayer(cle: String,n: GeometryInstance3D,c: Vector3,h: float,serie := false) -> void:
	sujet = n
	if not n.is_inside_tree(): vue.add_child(n)
	cible = c
	n.reset_physics_interpolation()
	for j in 3:
		var angle: float = [60.,71.,60.][j]
		camera.fov = rad_to_deg(2.*atan(.1*tan(deg_to_rad(angle*.5))))
		if vision:
			vision._cadre(angle,16./9.)
			vision.prevoir(Vector2(c.x,c.z),Vector2.RIGHT*(12. if j==1 else 0.),Vector2.RIGHT)
			if mat: vision.transmettre(mat)
		axe = Vector3.BACK if j==0 else (Vector3(.92,0.,.39).normalized() if j==1 else Vector3(-.26,0.,-.97).normalized())
		var bas := 0.
		var haut := minf(camera.far,maxf(180.,h*850.))
		if cle.begins_with("tapis"):
			haut = float(mat.get_shader_parameter(&"rayon"))+4.
		_lire(haut)
		_lire(haut)
		# Chercher du lointain vers l'œil. Une maille intermédiaire n'est
		# pas censée être visible à zéro. Garder la première plage couverte.
		var dernier := 0
		var finement := serie or cle.begins_with("tapis") or mat!=null
		for k in (128 if finement else 30):
			var essai := haut*(.987 if cle.begins_with("tapis") else (.96 if finement else .89))
			dernier = _lire(essai)
			if dernier>0:
				bas = essai
				break
			haut = essai
			if haut<.25: break
		if bas<=0.:
			print("Pas de fragment ",cle," ",j)
			continue
		for k in 7:
			var d := (haut+bas)*.5
			var mesure := _lire(d)
			if mesure>0:
				bas=d
				dernier=mesure
			else:
				haut=d
		var avance := _lire(maxf(bas-[.063,.4,0.][j],.1))
		fichier.store_line("%s;%s;%.3f;%d;%d"%[cle,["pied","galop","rotation"][j],bas,dernier,avance])
		echantillons+=1
		if dernier>6 or avance>6:
			anomalies+=1
			vue.get_texture().get_image().save_png(OS.get_environment("VUES").path_join("defaut-%s-%s-%s.png"%[args[1],cle,j]))
		if serie and bas<10.: print(cle," ",bas)
	fichier.flush()
	n.free()
	print(cle," ",Time.get_ticks_msec())

func _lire(d: float) -> int:
	camera.look_at_from_position(cible+axe*d,cible)
	sujet.force_update_transform()
	camera.force_update_transform()
	camera.reset_physics_interpolation()
	if mat: mat.set_shader_parameter(&"oeil",camera.position)
	# L'encoche verte dans la marge appartient à cette prise. Sur une
	# machine occupée la dernière image disponible peut être la précédente.
	lecture = (lecture+17)%185
	temoin.position = Vector2(lecture,0)
	RenderingServer.canvas_item_set_transform(temoin.get_canvas_item(),Transform2D(0.,temoin.position))
	for k in 6:
		for i in 3: RenderingServer.force_draw(true)
		var image := vue.get_texture().get_image()
		var coin := image.get_pixel(lecture,0)
		if coin.g>.8 and coin.r<.15:
			return _hauteur(image)
		RenderingServer.force_sync()
	push_error("Image de mesure périmée")
	anomalies+=1
	return 0

func _hauteur(image: Image) -> int:
	var haut := 108
	var bas := -1
	for y in range(2,108):
		for x in 192:
			if image.get_pixel(x,y)!=fond:
				haut=mini(haut,y)
				bas=y
				break
	return maxi(0,bas-haut+1)
