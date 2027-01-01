extends Node3D
## Studio de contrôle. Modèles, caméra 3D, gestes et matières du jeu.
const Couture := preload("res://corps/couture/personne.gd")
const DT := 1./30.
var dossier := OS.get_environment("VUES")
@onready var camera := Camera3D.new()
var debut := Time.get_ticks_msec()
var args := OS.get_cmdline_user_args()
var soleil := DirectionalLight3D.new()

func _ready() -> void:
	if DisplayServer.get_name()=="headless" or dossier.is_empty():
		camera.free()
		soleil.free()
		get_tree().quit(1)
		return
	get_window().mode=Window.MODE_WINDOWED
	get_window().position=Vector2i(-14000,-14000)
	get_window().content_scale_size=Vector2i.ZERO
	get_window().size=Vector2i(1440,1000)
	get_window().position=Vector2i(-14000,-14000)
	get_viewport().scaling_3d_mode=Viewport.SCALING_3D_MODE_BILINEAR
	get_viewport().scaling_3d_scale=1.
	for cle in ["am_ciel","am_terre","am_rebond","am_nuit","am_sol"]:
		RenderingServer.global_shader_parameter_set(cle,Vector3(.51,.49,.48))
	RenderingServer.global_shader_parameter_set("am_cle",Vector4(.1,.6,-.65,.72))
	get_tree().physics_interpolation=false
	RenderingServer.render_loop_enabled=false
	add_child(camera)
	camera.make_current()
	camera.near=.04
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	var jour := Environment.new()
	jour.background_mode=Environment.BG_COLOR
	jour.background_color=Color("afa297")
	jour.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	jour.ambient_light_color=Color("fff4ee")
	jour.ambient_light_energy=.66
	camera.environment=jour
	add_child(soleil)
	soleil.light_color=Color("ffebd4")
	soleil.light_energy=2.3
	soleil.shadow_enabled=true
	soleil.directional_shadow_max_distance=7.
	soleil.shadow_bias=.045
	soleil.shadow_normal_bias=.78
	get_viewport().msaa_3d=Viewport.MSAA_2X
	_serie.call_deferred()

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-debut>35000:
		get_tree().quit(1)

func _cadre(angle: float,y: float,taille: float,z := 0.) -> void:
	var but := Vector3(0,y,z)
	camera.size=taille
	camera.position=but+Vector3(sin(angle),.059,-cos(angle))*3.1
	camera.look_at(but)
	soleil.position=camera.position+camera.global_basis.x*2.7+Vector3.UP*3.
	soleil.look_at(but)

func _photo(nom := "") -> Image:
	await get_tree().process_frame
	RenderingServer.render_loop_enabled=true
	await RenderingServer.frame_post_draw
	var vue := get_viewport().get_texture().get_image()
	RenderingServer.render_loop_enabled=false
	vue.convert(Image.FORMAT_RGB8)
	if nom=="profil": vue=vue.get_region(Rect2i((vue.get_width()-750)/2,0,750,vue.get_height()))
	if nom!="": _ecrire(vue,nom)
	return vue

func _ecrire(vue: Image,nom: String) -> void:
	if vue.save_jpg(dossier.path_join(nom+".jpg"),.97)!=OK:
		get_tree().quit(1)
	if "--apercu" in args:
		var copie := vue.duplicate() as Image
		var taille := 1330 if nom=="arret" else (500 if nom.contains("-") else 660)
		copie.resize(taille,roundi(taille*float(vue.get_height())/vue.get_width()),Image.INTERPOLATE_LANCZOS)
		copie.save_jpg(OS.get_environment("APPDATA").path_join(nom+".jpg"),.96)
	print(nom," ",Time.get_ticks_msec()-debut)

func _preparer(c: CorpsAnime) -> void:
	c._manuel=true
	c.phase=.23
	add_child(c)
	c.squelette.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL

func _pas(c: CorpsAnime,v: float,n: int) -> void:
	for i in n:
		c.animer(Vector3.FORWARD*v,true,DT)
		await get_tree().process_frame

func _serie() -> void:
	Couture.precharger()
	if "--revue" in args:
		await _heros()
		await _catalogue(Couture._collection.keys(),false)
		await _apprentis()
		await _ombre()
	elif "--tenues" in args:
		await _catalogue(Couture._collection.keys(),false)
	elif "--ombre" in args:
		await _ombre()
	elif "--noms" in args:
		var noms: Array=preload("res://recit/lieux.gd").lire("personnages").keys()
		for id in preload("res://recit/cercle.gd").PROFILS:
			if not id in noms: noms.append(id)
		await _catalogue(noms,true)
	else:
		await _heros()
	get_tree().quit()

func _heros() -> void:
	var c := Couture.heros()
	_cadre(PI/2,.87,1.93,.035)
	_preparer(c)
	await _pas(c,0.,30)
	await _photo("profil")
	_cadre(.18,1.415,.66)
	await _photo("col")
	_cadre(PI,1.286,1.04,.04)
	await _photo("dos")
	_cadre(PI/2,1.26,.78,.045)
	await _pas(c,1.4,48)
	await _pas(c,5.8,27)
	await _photo("epaule")
	_cadre(PI/2,.87,1.94,.035)
	var planche := Image.create_empty(3100,1600,false,Image.FORMAT_RGB8)
	for i in 10:
		if i>0: await _pas(c,0.,3)
		var prise := await _photo()
		var largeur := roundi(.775*prise.get_height())
		var crop := prise.get_region(Rect2i((prise.get_width()-largeur)/2,0,largeur,prise.get_height()))
		crop.resize(620,800,Image.INTERPOLATE_LANCZOS)
		planche.blit_rect(crop,Rect2i(0,0,620,800),Vector2i(i%5*620,i/5*800))
	_ecrire(planche,"arret")
	c.free()

func _catalogue(noms: Array,nommer: bool) -> void:
	var prefixe := "portraits" if nommer else "tenues"
	var fiches: Dictionary=preload("res://recit/lieux.gd").lire("personnages")
	var ordre := ""
	var rang := 0
	for debut_lot in range(0,noms.size(),4):
		var groupe := []
		for id: String in noms.slice(debut_lot,debut_lot+4):
			var c := _nomme(id,fiches.get(id,{})) if nommer else Couture.creer(id)
			c.position.x=(1.5-groupe.size())*.864
			_preparer(c)
			if id=="rachid":
				preload("res://corps/couture/teinture.gd").new().installer(c,true)
			if id in ["tamerlan","vieil_ibn","vieux_rachid"]:
				for fiche in preload("res://recit/lieux.gd").lire("damas").personnes:
					if fiche.id!=id: continue
					var habit := c.squelette.get_node(^"Habit") as MeshInstance3D
					Couture.teindre(habit,Color(fiche.robe).srgb_to_linear())
					Couture.teindre_dessus(habit,Color(fiche.manteau).srgb_to_linear())
			c.regarder(c.position+Vector3(0.,1.61*c.echelle,-4.2))
			groupe.append(c)
		rang+=1
		var planche := Image.create_empty(1440,3000,false,Image.FORMAT_RGB8)
		var noms_lot := noms.slice(debut_lot,debut_lot+4)
		var legendes := _legender(noms_lot)
		_cadre(0.,.952,2.4)
		for j in 35:
			for c: CorpsAnime in groupe: c.animer(Vector3.ZERO,true,DT)
			if j%3==2: await get_tree().process_frame
		for i in 3:
			for c: CorpsAnime in groupe: c.rotation.y=[0.,-PI/2.,PI][i]
			await get_tree().process_frame
			var prise := await _photo()
			planche.blit_rect(prise,Rect2i(0,0,1440,1000),Vector2i(0,i*1000))
			legendes.visible=false
		legendes.free()
		var page := prefixe+"-%02d"%rang
		_ecrire(planche,page)
		ordre+=page+"   "+"   ·   ".join(noms.slice(debut_lot,debut_lot+4))+"\n"
		for c: CorpsAnime in groupe: c.free()
	FileAccess.open(dossier.path_join(prefixe+".txt"),FileAccess.WRITE).store_string(ordre)

func _legender(noms: Array) -> CanvasLayer:
	var feuille := CanvasLayer.new()
	add_child(feuille)
	for j in noms.size():
		var etiquette := Label.new()
		etiquette.position=Vector2(360*j,944.)
		etiquette.size=Vector2(360,46)
		etiquette.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
		etiquette.add_theme_font_size_override("font_size",29)
		etiquette.add_theme_color_override("font_color",Color("29221e"))
		var titre := String(noms[j]).replace("_"," ").capitalize()
		etiquette.text={"Heros":"Héros","Lettre":"Lettré","Mere":"Mère","Paysan Berger":"Berger","Porteur Marche":"Porteur marché","Garcon":"Garçon","Eleve 1":"Élève 1","Eleve 2":"Élève 2","Eleve 3":"Élève 3"}.get(titre,titre)
		feuille.add_child(etiquette)
	return feuille

func _nomme(id: String,fiche: Dictionary) -> CorpsAnime:
	if id=="ibn": return Couture.heros()
	var options: Dictionary={}
	var graine: int=fiche.get("apparence",{}).get("graine",id.hash())
	var cercle: Dictionary=preload("res://recit/cercle.gd").PROFILS
	if cercle.has(id):
		var p: Array=cercle[id]
		options={"profil":p[0],"tenue":p[1],"variante":p[2]}
	elif id in ["tamerlan","vieil_ibn","vieux_rachid"]:
		for acteur in preload("res://recit/lieux.gd").lire("damas").personnes:
			if acteur.id==id: return Couture.passant(int(acteur.graine),acteur)
	elif id in ["vieux","abili","gardienne","chef"]:
		options={"profil":"mere","tenue":"foulard","variante":2} if id=="gardienne" else {"profil":"ancien","tenue":"burnous","variante":1 if id=="vieux" else 2}
	elif id.begins_with("soldat"):
		options=preload("res://recit/escorte.gd").HABITS[0]
	elif id=="enfant":
		options={"profil":"fillette"}
	elif id=="boulangere":
		options={"profil":"porteuse","tenue":"haik"}
	elif id=="tisserande":
		options={"profil":"tisseuse"}
	elif id=="berger":
		return Couture.passant(674,{"metier":&"paysan","tenue":&"burnous","femme":false})
	else:
		var role: String=fiche.get("tenue","marchand")
		var type: String={"porteur":"porteur","femme":"porteuse","nomade":"paysan","etudiant":"apprenti"}.get(role,"marchand")
		options=preload("res://recit/acteur.gd").PROFILS.get(role,{"profil":type})
	return Couture.passant(graine,options)

func _apprentis() -> void:
	var a := Couture.passant(7,{"profil":"apprenti","tenue":"ceinte","variante":2})
	var b := Couture.passant(1,{"profil":"apprenti","tenue":"ample","variante":0})
	a.position.x=.39
	b.position.x=-.39
	_preparer(a)
	_preparer(b)
	preload("res://corps/couture/teinture.gd").new().installer(a,true)
	Couture.teindre(b.squelette.get_node(^"Habit"),Color("c5b794").srgb_to_linear())
	_cadre(.18,.836,1.92)
	for i in 35:
		a.animer(Vector3.ZERO,true,DT)
		b.animer(Vector3.ZERO,true,DT)
		await get_tree().process_frame
	var vue := await _photo()
	_ecrire(vue.get_region(Rect2i(256,0,928,1000)),"apprentis")
	a.free()
	b.free()

func _ombre() -> void:
	soleil.visible=false
	_cadre(0.,1.512,.558)
	for i in 4:
		var c := Couture.passant(i,{"profil":"apprenti","variante":i,"tenue":"ceinte"})
		_preparer(c)
		c.echelle=1.
		c.squelette.scale=Vector3.ONE
		c.regarder(camera.global_position)
		await _pas(c,0.,30)
		await _photo("ombre-"+str(i))
		c.free()
