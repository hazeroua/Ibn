extends Node
## Rendu complet, pas simulé fixe pour les cadrages, temps mural pour les performances.
## --fixed-fps 30 res://outils/banc_affichage.tscn -- avant 2 [photos]
const Plan := preload("res://ville/outils/plan_tunis.gd")
var piste := preload("res://terre/outils/piste.gd").new()
var h: Heros
var b: Barq
var args := OS.get_cmdline_user_args()
var film := "film" in args
var photos := "photos" in args
var journal := PackedStringArray()
var plan := PackedStringArray()
var prefixe: String
var vue: RID
var debut_traitement := 0
var debut_dessin := 0
const PAS := 15

func _traitement() -> void:
	debut_traitement = Time.get_ticks_usec()

func _dessin() -> void:
	debut_dessin = Time.get_ticks_usec()

var images: Array[Image] = []
var noms: Array[String] = []
var base: float
var trajet: Array[Transform3D] = []
var vitesses := PackedVector3Array()
var allures := PackedFloat32Array()

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_window().mode = Window.MODE_WINDOWED
	get_window().position = Vector2i(-4000,-4000)
	get_window().size = Vector2i(1920,1080)
	seed(1347)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	_lancer.call_deferred()

func _lancer() -> void:
	var q := int(args[1])
	Reglages.qualite = q
	Reglages.appliquer(false)
	var racine := ProjectSettings.globalize_path("res://").path_join("..").simplify_path()
	if not racine.ends_with("affichage"):
		racine = racine.path_join(".moteur/revue/affichage")
	if OS.has_environment("VUES"): racine = OS.get_environment("VUES")
	prefixe = racine.path_join(args[0]+"-"+str(q)+"-")
	print("Début ",Time.get_ticks_msec())
	var jeu := (load("res://principal/principal.tscn") as PackedScene).instantiate()
	jeu.reportage = true
	add_child(jeu)
	await Monde.pret
	print("Prêt à ",Time.get_ticks_msec()," ms ",Reglages.niveau()," ",get_window().size," ",get_window().position)
	while get_viewport().disable_3d:
		await RenderingServer.frame_post_draw
	for i in 16:
		await RenderingServer.frame_post_draw
	for n: CanvasLayer in get_tree().root.find_children("*","CanvasLayer",true,false):
		n.visible = false
	get_tree().paused = false
	h = Monde.heros
	b = Monde.barq
	vue = get_viewport().get_viewport_rid()
	RenderingServer.viewport_set_measure_render_time(vue,true)
	get_tree().process_frame.connect(_traitement)
	RenderingServer.frame_pre_draw.connect(_dessin)
	Heure.regler(10.5)
	if "sans_reduction" in args:
		# Témoin de diagnostic. Sur la version refusée conserver la ville
		# et ses portées, enlever uniquement les index automatiques du bâti.
		_retablir(jeu.get_node(^"Ville/Series"))
	var terrasse: Rect2 = Plan.TERRASSES.front()[3]
	base = Monde.IFRIQIYA.bosquet[0].x - Barq.GALOP * 4.0
	if not photos and not film:
		await _trajet("place",Plan.PLACE.get_center()+Vector2.RIGHT*Plan.PLACE.size.x*.37,PI/2)
	await _trajet("souk",Plan.SOUK.get_center()+Vector2.DOWN*Plan.SOUK.size.y*.22,0)
	if film:
		var est: Array = Plan.RUES[0][2]
		var entree := Vector2(est[6],est[7])
		var axe := entree.direction_to(Vector2(est[8],est[9]))
		await _trajet("est",entree,atan2(-axe.x,-axe.y))
	elif not photos:
		await _trajet("toits",terrasse.get_center(),PI/2,Plan.TERRASSE)
	var d := piste.tangente(base)
	if film and "chemin" in args:
		await _trajet("chemin",piste.point(base),atan2(-d.x,-d.y))
	await _trajet("route",piste.point(base),atan2(-d.x,-d.y))
	if "double" in args:
		await _trajet("second",piste.point(base),atan2(-d.x,-d.y))
	if journal.size()>0:
		var f := FileAccess.open(prefixe+"temps.csv",FileAccess.WRITE)
		f.store_line("trajet;image;ms;gpu;cpu;triangles;appels;surface;dessin;specialisation;semis_us;sol_us;physique_ms;traitement_ms;dessin_ms;vitesse;textures_Mio")
		for ligne in journal: f.store_line(ligne)
		f.close()
	if film:
		var f := FileAccess.open(prefixe+"camera.csv",FileAccess.WRITE)
		for ligne in plan: f.store_line(ligne)
		f.close()
	for k in images.size():
		var err := images[k].save_jpg(prefixe+noms[k]+".jpg",.965) if film else images[k].save_png(prefixe+noms[k]+".png")
		if err!=OK: printerr("Capture ",err," ",prefixe)
	print("FIN ",Time.get_ticks_msec())
	get_tree().quit()

func _trajet(nom: String, p: Vector2, angle: float, haut := 0.) -> void:
	print(nom," départ ",Time.get_ticks_msec())
	var route := nom=="route" or nom=="second"
	var pied := Vector3(p.x,Monde.hauteur(p.x,p.y) if route or nom=="chemin" else Plan.SOL+haut,p.y)
	if haut>0: pied = _toit(pied)
	h.placer(pied,angle)
	if route:
		b.global_transform = Transform3D(Basis(Vector3.UP,angle),pied+Vector3.UP*.15)
		b.velocity = Vector3.ZERO
		b._allure = 0.
		b._lacet = 0.
		b.reset_physics_interpolation()
		h.monture = b
		b.recevoir(h)
		b._poussee = 0.
		b._elan = 0.
		b._depart = 0.
		b._arret = 0.
		b._detour = 0.
		b._recul = 0.
		h._changer(Heros.Etat.EN_SELLE)
		Input.action_press(&"courir")
	for i in 12:
		await RenderingServer.frame_post_draw
	Input.action_press(&"avancer")
	if "postes" in args:
		await _postes()
	if "postes" in args:
		Input.action_release(&"avancer")
		return
	var terre := get_tree().root.find_child("Terre",true,false)
	var suivi := "suivi_us" in terre
	var ms := PackedFloat64Array()
	var cpu := 0.
	var gpu := 0.
	var appels := 0.
	var triangles := 0.
	var debut := 114 if route else 14
	var nombre := 90 if route else 54
	if film: nombre = 151
	var donnees := PackedFloat64Array()
	donnees.resize(nombre*PAS)
	ms.resize(nombre if not photos else 0)
	var avant := 0
	var origine := Vector3.ZERO
	var trace := prefixe.get_base_dir().path_join("galop-film.bin" if film else "galop-banc.bin")
	var reference := route and "fixer" in args
	var rejouer := route and not reference and FileAccess.file_exists(trace)
	if rejouer:
		var lecture := FileAccess.open(trace,FileAccess.READ)
		var ruban: Array = lecture.get_var()
		trajet.assign(ruban[0])
		vitesses = ruban[1]
		allures = ruban[2]
		lecture.close()
	elif nom=="route":
		trajet.resize(debut+nombre)
		vitesses.resize(debut+nombre)
		allures.resize(debut+nombre)
	for i in debut + nombre:
		if route:
			# Entre les prises, des passants traversent le chemin. Rejouer
			# les poses du premier galop sans désactiver la physique ni la foule.
			if rejouer or nom=="second":
				b.global_transform = trajet[i]
				b.velocity = vitesses[i]
				b._allure = allures[i]
			else:
				trajet[i] = b.global_transform
				vitesses[i] = b.velocity
				allures[i] = b._allure
			var s := piste.projection(Vector2(b.position.x,b.position.z)).x
			var d := piste.point(s+6.) - Vector2(b.position.x,b.position.z)
			h.camera.lacet = atan2(-d.x,-d.y)
		if film:
			h.camera.tangage = -.065+.105*sin((i-debut)*.032)
		await RenderingServer.frame_post_draw
		var t := Time.get_ticks_usec()
		if i==debut-1: origine = h.position
		if i>=debut:
			if photos: ms.append((t-avant)*.001)
			else: ms[i-debut] = (t-avant)*.001
			cpu += RenderingServer.viewport_get_measured_render_time_cpu(vue)
			gpu += RenderingServer.viewport_get_measured_render_time_gpu(vue)
			appels += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
			triangles += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
			var offset := PAS*(i-debut)
			donnees[offset] = ms[i-debut]
			donnees[offset+1] = RenderingServer.viewport_get_measured_render_time_gpu(vue)
			donnees[offset+2] = RenderingServer.viewport_get_measured_render_time_cpu(vue)
			donnees[offset+3] = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
			donnees[offset+4] = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
			donnees[offset+5] = Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_SURFACE)
			donnees[offset+6] = Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_DRAW)
			donnees[offset+7] = Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_SPECIALIZATION)
			if suivi:
				donnees[offset+8] = terre.suivi_us
				donnees[offset+9] = terre.sol_us
			donnees[offset+10] = (debut_traitement-avant)*.001
			donnees[offset+11] = (debut_dessin-debut_traitement)*.001
			donnees[offset+12] = (t-debut_dessin)*.001
			donnees[offset+13] = b.velocity.length() if route else h.velocity.length()
			donnees[offset+14] = RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED)/1048576.
			if film and (i-debut)%15==0:
				_photo("%s-%02d"%[nom,(i-debut)/15])
				plan.append("%s;%.1f;%s;%s;%s;%.2f"%[nom,(i-debut)/30.,h.position,h.camera.global_position,-h.camera.global_basis.z,b.velocity.length() if route else h.velocity.length()])
		avant = t
		if photos:
			if i==debut+20: _photo(nom)
			if route and i>=debut+36 and i<debut+44: _photo("galop-%02d"%(i-debut-35))
			if i>=debut+(43 if route else 20): break
	Input.action_release(&"avancer")
	Input.action_release(&"courir")
	if reference and nom=="route":
		var minimum := INF
		for i in range(debut,debut+nombre): minimum = minf(minimum,vitesses[i].length())
		print("Vitesse minimale du tracé ",minimum)
		if minimum>10.:
			var sortie := FileAccess.open(trace,FileAccess.WRITE)
			sortie.store_var([trajet,vitesses,allures])
			sortie.close()
	var total := 0.
	for v in ms: total += v
	for j in ms.size():
		var ligne := nom+";"+str(j)
		for k in PAS: ligne+=";"+str(donnees[j*PAS+k])
		journal.append(ligne)
	ms.sort()
	var n := ms.size()
	print("VUE %s %d images %.2f i/s max %.2f p95 %.2f cpu %.2f gpu %.2f appels %d tri %d textures %.1f Mio de %s à %s vitesse %.1f" % [nom,n,n*1000./total,ms[-1],ms[floori(n*.95)],cpu/n,gpu/n,appels/n,triangles/n,RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED)/1048576.,origine,h.position,h.velocity.length() if not route else b.velocity.length()])

func _toit(cible: Vector3) -> Vector3:
	# La maison indiquée par le plan peut avoir une cour. Chercher un tronçon
	# continu de six mètres dans la carte de circulation effective.
	for rayon in 48:
		for x in range(-rayon,rayon+1):
			for z in [-rayon,rayon]:
				var p := cible+Vector3(x,0,z)
				var indice := h.secours.case_de(p)
				if indice<0: continue
				p.y = h.secours.hauteur(indice,Plan.SOL+Plan.HAUTEUR)
				if not is_finite(p.y) or p.y<Plan.SOL+Plan.TERRASSE-.5: continue
				var libre := true
				for i in range(-2,14):
					var q := p+Vector3.LEFT*(i*.5)
					if not h.secours.sur(q) or absf(Monde.sol_sous(q,.5)-p.y)>.2:
						libre=false
						break
				if libre: return p
	push_error("Aucune terrasse")
	return cible

func _photo(nom: String) -> void:
	images.append(get_viewport().get_texture().get_image())
	noms.append(nom)
	print(nom," ",h.camera.global_position," ",h.camera.fov," vitesse ",b.velocity.length())

func _postes() -> void:
	var ville := get_tree().root.find_child("Ville",true,false)
	var groupes := {}
	for n: GeometryInstance3D in ville.find_children("*","GeometryInstance3D",true,false):
		var cle := str(n.get_parent().name)
		if cle=="Decors":
			cle += " sol" if n.has_meta(&"pavage") else (" îlots" if n.material_override==ville.get("_marchandises") and n.material_override else "")
		elif cle=="Series":
			cle += " simple" if n.material_override else " proche"
		elif cle=="Quartiers":
			var famille := str(n.name).get_slice("_",0)
			if famille in ["toile","lueur","ombre"]: cle= famille
		elif cle=="Ville": cle="rues"
		elif not cle.begins_with("Mosqu"): cle = "divers"
		if n.visible: groupes.get_or_add(cle,[]).append(n)
	var terre := get_tree().root.find_child("Terre",true,false)
	for n: Node in terre.get_children():
		if not n is Node3D or not n.visible: continue
		var cle := "pays "+str(n.name)
		if n==terre.get("_semis"): cle="semis"
		if n.get_script()==preload("res://terre/nappes.gd"): cle="herbe"
		if n is TapisTerre: cle="tapis"
		if n==terre.get("_tuiles") or n==terre.get("_proche"): cle="relief"
		groupes.get_or_add(cle,[]).append(n)
	get_tree().paused = true
	for i in 3: await RenderingServer.frame_post_draw
	var tout := _compte()
	print("POSTE total ",tout)
	for cle: String in groupes:
		for n: Node3D in groupes[cle]: n.visible = false
		for i in 4: await RenderingServer.frame_post_draw
		print("POSTE ",cle," ",tout-_compte())
		for n: Node3D in groupes[cle]: n.visible = true
	get_tree().paused = false

func _compte() -> Vector2i:
	return Vector2i(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME),RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))

func _retablir(lots: Node) -> void:
	var source := (load(lots.scene_file_path) as PackedScene).instantiate()
	var familles := preload("res://principal/ouvrages.gd").familles(source)
	source.free()
	var copies := {}
	var changes := 0
	for n: MultiMeshInstance3D in lots.get_children():
		if familles.get(n.name,"") not in preload("res://principal/ouvrages.gd").BATI: continue
		var m := n.multimesh.mesh as ArrayMesh
		if not copies.has(m): copies[m]=preload("res://principal/ouvrages.gd").sans_perte(m)
		if copies[m]!=m:
			n.multimesh.mesh=copies[m]
			changes+=1
	print("Témoin sans index automatiques sur ",changes," lots de bâti")
