extends "res://corps/couture/outils/photos_tous.gd"
## Désactiver le dessin entre les prises. Un pas du contrôleur par pose,
## y compris les poses non photographiées du freinage.
func _ready() -> void:
	if _dossier.is_empty() or DisplayServer.get_name()=="headless":
		get_tree().quit(1)
		return
	if "--basse" in OS.get_cmdline_user_args():
		Reglages.qualite=0
		Reglages.appliquer(false)
	super._ready()
	get_window().position=Vector2i(-14000,-14000)
	get_tree().physics_interpolation=false
	RenderingServer.render_loop_enabled=false

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-_debut>35000:
		get_tree().quit(1)

func _prendre(_numero: int) -> Image:
	await get_tree().process_frame
	get_window().disable_3d=false
	RenderingServer.render_loop_enabled=true
	await RenderingServer.frame_post_draw
	var vue := get_viewport().get_texture().get_image()
	RenderingServer.render_loop_enabled=false
	get_window().disable_3d=true
	vue.convert(Image.FORMAT_RGB8)
	return vue

func _programme() -> void:
	(_jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
	var c := _heros.corps as CorpsAnime
	c._manuel=true
	c.squelette.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var lieu := _place_ouverte()
	_heros.visible=true
	_heros.global_transform=Transform3D(Basis.IDENTITY,lieu)
	c.poser(&"debout")
	c.regarder(lieu+Vector3.UP*1.61+Vector3.FORWARD*4.)
	await _pas(c,0.,26)
	await _vue(1,lieu,Vector3(1,.045,.02))
	c.ne_plus_regarder()
	_heros.rotation.y=PI/2
	await _vue(2,lieu,Vector3(1,.075,0))
	_heros.rotation.y=-PI/2
	await _vue(3,lieu,Vector3(1,.065,0))
	_heros.rotation.y=0
	await _pas(c,1.34,26)
	await _vue(4,lieu,Vector3(.87,.094,.45))
	await _pas(c,5.8,29)
	await _vue(5,lieu,Vector3(1,.04,.16))
	var planche := Image.create_empty(2400,1080,false,Image.FORMAT_RGB8)
	_cadre(lieu+Vector3.UP*.898+Vector3.BACK*.14,Vector3(1,.04,.0),3.7,2.1)
	for i in 10:
		await _pas(c,0.,3)
		var prise := await _prendre(1)
		var profil := prise.get_region(Rect2i(400,0,800,900))
		profil.resize(480,540,Image.INTERPOLATE_LANCZOS)
		planche.blit_rect(profil,Rect2i(0,0,480,540),Vector2i(i%5*480,i/5*540))
	if planche.save_jpg(_dossier.path_join("arret.jpg"),.97)!=OK:
		get_tree().quit(1)
		return
	for i in 10:
		_heros.rotate_y(PI/12.)
		await _pas(c,2.1,1)
	await _vue(6,lieu,Vector3(1,.16,-.1))
	_heros.visible=false
	await _rue_vivante()
	if "--coupes" in OS.get_cmdline_user_args():
		await _quatre(lieu)
	await _selle()
	print("Vues de contrôle ",_vues)
	get_tree().quit(int(_vues!=8))

func _rue_vivante() -> void:
	var lieu := _place_ouverte()
	var droite := Vector3.BACK
	_cadre(lieu+Vector3.UP*.94,Vector3(1,.125,.02),5.64,4.71)
	var vus := {}
	var nombre := 0
	for i in 12:
		var j: int=[0,11,26,3,12,5,20,9,8,13,16,4][i]
		var c := Fabrique.passant(j,Fabrique.tenue_de_rue(Foule.PROFILS,j,Foule.METIERS))
		var coupe: String=c.get_meta("dessus")
		if coupe!="":
			nombre+=1
			assert(not vus.has(coupe))
			vus[coupe]=true
		var point := lieu+droite*((i-5.5)*.636)+Vector3.RIGHT*(.33*sin(i*2.7))
		point.y=Monde.sol_sous(point+Vector3.UP*.31,.8)
		c.transform=Transform3D(Basis(Vector3.UP,-PI/2+.63*sin(i*1.35)),point)
		add_child(c)
		_avancer(c,c,1.22 if i%3 else .0,22+i)
		_sujets.append(c)
	assert(nombre<=2)
	print("Dans la rue ",vus)
	await _sauver(7)

func _pas(c: CorpsAnime,v: float,n: int) -> void:
	for i in n:
		c.animer(Vector3.FORWARD*v,true,DT)
		if n<=3 or Reglages.qualite==0 or i%2==1 or i==n-1:
			await get_tree().process_frame

func _vue(i: int,p: Vector3,direction: Vector3) -> void:
	_cadre(p+Vector3.UP*.887,direction,3.8,2.01)
	_sujets.append(_heros.corps)
	await _sauver(i)

func _tirer(_i: int) -> void:
	await _sauver(8)

func _ecrire(numero: int,photo: Image) -> void:
	var nom := "cape-%d.jpg"%numero
	if photo.save_jpg(_dossier.path_join(nom),.97)!=OK:
		get_tree().quit(1)
		return
	print(nom," ",Time.get_ticks_msec()-_debut," ms")
	_vues+=1
	for c in _sujets:
		if c!=_heros.corps:
			c.queue_free()
	_sujets.clear()
	await get_tree().process_frame

func _quatre(lieu: Vector3) -> void:
	for cote in 2:
		_cadre(lieu+Vector3.UP*.891,Vector3(1,.066,.0),4.6,2.13)
		for i in 4:
			var p := lieu+Vector3.BACK*((i-1.5)*.881)
			var nom: String=["ancien","marchand","lettre","paysan_berger"][i]
			_poser(nom,p,PI*(.5 if cote else -.5)+.07,0.)
		var photo := await _prendre(1)
		photo.save_jpg(_dossier.path_join("coupes-%d.jpg"%cote),.97)
		for c in _sujets: c.queue_free()
		_sujets.clear()
		await get_tree().process_frame
