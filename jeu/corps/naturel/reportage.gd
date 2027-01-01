extends "res://foule/outils/photos_vie.gd"
## Seule la caméra change de point de vue. Les lieux, la distribution et
## les horaires sont ceux du jeu. L'horloge physique tourne pendant la prise.
var args := OS.get_cmdline_user_args()
var hasard := RandomNumberGenerator.new()
var soleil: Lumiere
var detail := 0
var vus := {}
var debut_plan := 0
var nb := 0
var angle := 0
var attente := 2.
var main_visible := Vector3.INF

func _photos() -> void:
	hasard.seed=2857
	for a in args:
		if a.begins_with("--de="): debut_plan=a.get_slice("=",1).to_int()
		if a.begins_with("--nb="): nb=a.get_slice("=",1).to_int()
		if a.begins_with("--angle="): angle=a.get_slice("=",1).to_int()
		if a.begins_with("--attente="): attente=a.get_slice("=",1).to_float()
	_texture_en_attente()
	Engine.physics_ticks_per_second=48
	await ouvrir(2)
	get_window().mode=Window.MODE_WINDOWED
	get_window().position=Vector2i(-4000,-4000)
	get_window().content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
	get_window().size=Vector2i(1280,720) if "--film" in args else Vector2i(1600,900)
	get_window().position=Vector2i(-4000,-4000)
	await get_tree().process_frame
	var camera_jeu := Monde.camera
	Monde.camera=cadre
	soleil=jeu.get_node(^"Lumiere")
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false): n.hide()
	cadre.near=.034
	cadre.far=1500.
	cadre.fov=43.
	print("Jeu ouvert ",Time.get_ticks_msec()-debut)
	if "--mosquee" in args:
		await _priere()
	elif "--film" in args:
		await _lieu("ruelle")
		await _filmer()
	else:
		var lieux := ["ruelle","souk","place","village"]
		for i in lieux.size():
			var lieu: String=lieux[i]
			if "--tout" not in args and not ("--"+lieu) in args: continue
			await _lieu(lieu)
			_photo(["rue","souk","fontaine","village"][i])
			if "--mains" in args:
				detail=i*5
				# En macro, la caméra ne filme plus le héros à l'épaule.
				Monde.camera=camera_jeu
				await _mains(i)
				Monde.camera=cadre
	print("Fin ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit()

func _lieu(lieu: String) -> void:
	await installer(lieu,10. if lieu=="ruelle" else -1.)
	var visee: Array=plan.get_value("cadrages",lieu)
	var origine := Vector2.ZERO if lieu!="village" else Monde.IFRIQIYA.centre
	var oeil := _point(visee[0],origine)
	var cible := _point(visee[1],origine)
	cadre.fov=visee[2]-6.
	cadre.look_at_from_position(oeil,cible)
	var axe := -cadre.basis.z
	var rive := cadre.basis.x
	if lieu=="souk" and angle==0:
		cadre.look_at_from_position(oeil+axe*1.72-rive*.16,cible+rive*.04)
		cadre.fov=36.
	elif lieu=="place":
		cadre.look_at_from_position(oeil+axe*.7-rive*.38,cible)
		cadre.fov=35.
	elif lieu=='village':
		cadre.look_at_from_position(oeil+rive*2.48-axe*.08,cible)
		cadre.fov=49.
	elif angle==1:
		cadre.look_at_from_position(oeil+axe*1.92+rive*1.76+Vector3.UP*.15,cible-rive*.29)
		cadre.fov=37.
	elif angle==2:
		cadre.look_at_from_position(oeil+axe*3.-rive*.85,cible-rive*.18)
		cadre.fov=41.
	elif angle==4:
		cadre.look_at_from_position(cible+axe*4.43+rive*1.35+Vector3.UP*.71,oeil)
		cadre.fov=43.
	elif angle==3:
		cadre.look_at_from_position(cible+axe*3.+Vector3.UP*.46,oeil)
		cadre.fov=38.
	cadre.reset_physics_interpolation()
	soleil._tout_refaire(Heure.heure)
	await pas(roundi(48*attente))
	print(lieu," ",cadre.position," ",Time.get_ticks_msec()-debut)
	for p in foule.gens:
		if p.visible and p.global_position.distance_to(oeil)<14.:
			print("Habitant ",p.numero," ",p.profil," ",cadre.to_local(p.global_position)," ",p.corps.pose," ",p.geste._charge)

func _voir() -> Image:
	soleil._ouvrir_l_oeil()
	RenderingServer.force_draw(false,1./24)
	var im := get_viewport().get_texture().get_image()
	im.convert(Image.FORMAT_RGB8)
	return im

func _photo(nom: String,eclairci:=false) -> void:
	cadre.reset_physics_interpolation()
	RenderingServer.force_draw(false,1./24)
	var im := _voir()
	if eclairci:
		var teinte := im.get_pixel(im.get_width()/2,im.get_height()/2).get_luminance()
		im.adjust_bcs(clampf(.57/maxf(.16,teinte),1.08,1.62),.94,1.02)
		if im.get_height()>944: im.resize(1600,900,Image.INTERPOLATE_LANCZOS)
		var taille := mini(960,im.get_width())
		im=im.get_region(Rect2i((im.get_width()-taille)/2,0,taille,im.get_height()))
	if im.get_height()>1080: im.resize(1600,1000,Image.INTERPOLATE_LANCZOS)
	if im.save_jpg(dossier.path_join(nom+".jpg"),.98)!=OK: push_error("Écriture interrompue "+nom)

func _priere() -> void:
	var salle := foule.priere
	var base := salle.places[0]
	Heure.regler(14.9)
	(Monde.heros as Heros).placer(salle.salle+base.basis.z*9.,0.)
	cadre.make_current()
	cadre.look_at_from_position(salle.salle+Vector3.UP*2.,salle.salle+Vector3.UP*4.+Vector3.BACK*.1)
	soleil._tout_refaire(Heure.heure)
	await pas(48)
	Heure.priere.emit(&"asr")
	Engine.physics_ticks_per_second=18
	Engine.time_scale=6.
	for k in 1620:
		if salle.temps==PriereFoule.Temps.PRIE: break
		await get_tree().physics_frame
	Engine.time_scale=1.
	print("Rangs ",salle.temps," ",salle.presents()," ",salle.places.size()," ",base)
	if salle.temps!=PriereFoule.Temps.PRIE:
		push_error("La prière n'a pas débuté")
		return
	var premier := base
	for o in salle.orants:
		if o.visible:
			premier=o.global_transform
			break
	var cible := premier*Vector3(-.25,.78,1.5)
	var oeil := premier*Vector3(2.67,1.49,-2.84)
	cadre.look_at_from_position(oeil,cible)
	cadre.fov=52.
	for k in range(0,320):
		await get_tree().physics_frame
		if k in [12,96,152,214,287]:
			_photo("priere-%03d"%k)
			print("Prière ",k," ",salle._depuis," ",Time.get_ticks_msec()-debut)

func _mains(site: int) -> void:
	var candidats: Array[PassantFoule]=[]
	for p in foule.gens:
		if p.visible and p.position.distance_to(cadre.position)<(18. if site==3 else 12.) and not p.corps.rang and not vus.has(p.numero):
			candidats.append(p)
	if "--objets" in args:
		candidats=candidats.filter(func(a): return a.geste._charge in [&"gobelet",&"livre"])
	var debut_site := detail
	while candidats.size()>0 and detail-debut_site<5:
		var index := hasard.randi_range(0,candidats.size()-1)
		var p := candidats[index]
		candidats.remove_at(index)
		var cote := 1 if hasard.randf()>.5 else -1
		if '--objets' in args: cote=p.geste.fixe.cote
		var os := 36 if cote>0 else 12
		var s := p.corps.squelette
		var direction := Vector3(cote*.56,.22,-.36)
		if p.geste._charge in [&"legume",&"seau"]: direction=Vector3(cote*.29,.16,-.6)
		if p.assis: direction=Vector3(cote*.57,.32,-.46)
		var point := p.position+Vector3.UP*(.61 if p.assis else .95)
		cadre.look_at_from_position(point+p.basis*direction,point)
		cadre.fov=58.
		await pas(10)
		if not p.visible or p.corps.partage: continue
		main_visible=Vector3.INF
		var suivre := func(): main_visible=s.to_global(s.get_bone_global_pose(os)*Vector3(0,-.078,0))
		s.skeleton_updated.connect(suivre)
		await pas(4)
		if not main_visible.is_finite() or not p.visible or p.corps._hors_champ:
			s.skeleton_updated.disconnect(suivre)
			continue
		var cible := main_visible
		var oeil := cible+p.basis*direction*maxf(1.,p.corps.echelle)
		if not foule.attention.libre(oeil,cible):
			s.skeleton_updated.disconnect(suivre)
			continue
		cadre.fov=31.
		cadre.look_at_from_position(oeil,cible)
		cadre.reset_physics_interpolation()
		
		await get_tree().process_frame
		await get_tree().process_frame
		s.skeleton_updated.disconnect(suivre)
		cible=main_visible
		cadre.look_at_from_position(cible+p.basis*direction*maxf(1.,p.corps.echelle),cible)
		cadre.force_update_transform()
		detail+=1
		vus[p.numero]=true
		print("Main ",detail," site ",site," personne ",p.numero," côté ",cote," ",p.geste.nom," ",p.geste._charge)
		_photo(("prise-%02d" if "--objets" in args else "tirage-%02d")%detail,true)

func _filmer() -> void:
	DirAccess.make_dir_recursive_absolute(dossier.path_join("ruban"))
	for k in nb:
		await get_tree().process_frame
		var im := _voir()
		if k==0: print('Dimensions ',im.get_size())
		if im.save_jpg(dossier.path_join("ruban/%04d.jpg"%(debut_plan+k)),.94)!=OK:
			push_error("Écriture interrompue")
			return
		if k%48==0: print("Image ",debut_plan+k," ",Time.get_ticks_msec()-debut)
		if Time.get_ticks_msec()-debut>53500: return
