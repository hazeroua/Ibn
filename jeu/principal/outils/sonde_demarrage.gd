extends Node
## Autoload du banc seulement. Les durées partent du lancement du processus.
var mesures := {}
var dernier := 0
var rue := 0
var pire := 0
var pire_livre := 0
var images := 0
var avant: Array = []
var menu: Node
var origine := 0
var reserve := 0
var navigation := 0
var etape := ""

func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS
	origine = roundi(Time.get_unix_time_from_system()*1000000) - Time.get_ticks_usec() - int(OS.get_environment("DEPART_MS"))*1000
	mesures["moteur"] = maintenant()
	mesures["gpu"] = RenderingServer.get_video_adapter_name()
	print("BANC ",OS.get_user_data_dir()," ",mesures)
	RenderingServer.frame_post_draw.connect(_image)
	get_tree().node_added.connect(_noeud)
	Monde.pret.connect(_pret)
	NavigationServer3D.map_changed.connect(_carte)
	dernier = maintenant()

func maintenant() -> int:
	return Time.get_ticks_usec()+origine

func _carte(_rid: RID) -> void:
	if not navigation:
		navigation = maintenant()
		mesures["carte"] = navigation

func _noeud(n: Node) -> void:
	if n.name == &"Menu" and n.get_parent() == get_tree().current_scene:
		menu = n
	elif n.name == &"Passant_0":
		reserve = maintenant()
	elif n.name == &"Passant_47" and reserve:
		n.ready.connect(_fin_reserve,CONNECT_ONE_SHOT)

func _fin_reserve() -> void:
	mesures["reserve"] = maintenant()-reserve
	get_tree().node_added.disconnect(_noeud)

func _pret() -> void:
	if menu:
		menu.demonstration = true
	mesures["pret"] = maintenant()
	print("PRET ",mesures)

func _compteurs() -> Array:
	return [Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_CANVAS),
		Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_MESH),
		Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_SURFACE),
		Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_DRAW),
		Performance.get_monitor(Performance.PIPELINE_COMPILATIONS_SPECIALIZATION)]

func _image() -> void:
	var t := maintenant()
	var pas := t - dernier
	dernier = t
	if not menu:
		menu = get_node_or_null("/root/Principal/Menu")
		if not menu:
			return
	if not rue:
		if etape != menu._page.chapitre:
			etape = menu._page.chapitre
			print("PAGE ",t," ",etape)
		if not mesures.has("livre"):
			mesures["livre"] = t
			print("LIVRE ",t)
			if not OS.get_environment("PHOTOS_BANC").is_empty():
				_photo("livre")
		else:
			pire_livre = maxi(pire_livre,pas)
		if menu._colonne.visible and menu._page.page==menu.Page.TITRE and not mesures.has("titre"):
			mesures["titre"] = t
		if not menu._partie or get_tree().paused:
			if pas>100000:
				print("ATTENTE ", t, " +",pas," ",menu._page.chapitre," ",_compteurs())
			return
		rue = t
		avant = _compteurs()
		mesures["rue"] = rue
		mesures["pire_livre"] = pire_livre
		mesures["pipelines"] = avant
		mesures["taille"] = str(get_viewport().size)
		mesures["qualite"] = Reglages.qualite
		print("RUE ",mesures)
		return
	pire = maxi(pire,pas)
	images += 1
	if images == 3:
		mesures["premieres"] = t-rue
	if images == 1:
		mesures["primitives"] = Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
		mesures["appels"] = Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
		mesures["textures"] = Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED)
		var foule := get_tree().current_scene.get_node_or_null("Foule")
		if foule:
			mesures["places"] = foule.ouverture.lecture
	if t-rue>=30000000:
		mesures["fenetre"] = t-rue
		var apres := _compteurs()
		for i in apres.size():
			apres[i] -= avant[i]
		mesures["jeu"] = apres
		mesures["pire"] = pire
		mesures["images"] = images
		mesures["physique"] = Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS)*1000000
		mesures["navigation"] = Performance.get_monitor(Performance.TIME_NAVIGATION_PROCESS)*1000000
		var foule := get_tree().current_scene.get_node_or_null("Foule")
		if foule:
			mesures["installation"] = foule.ouverture.total
			mesures["population"] = foule.ouverture.temps
		print("RESULTAT ",JSON.stringify(mesures))
		if not OS.get_environment("PHOTOS_BANC").is_empty():
			_photo("rue")
		RenderingServer.frame_post_draw.disconnect(_image)
		get_tree().quit()

func _photo(nom: String) -> void:
	var im := get_viewport().get_texture().get_image()
	im.resize(960,600,Image.INTERPOLATE_LANCZOS)
	im.save_jpg(OS.get_environment("PHOTOS_BANC")+"/"+nom+".jpg",0.9)
