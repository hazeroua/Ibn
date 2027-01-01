extends "res://corps/couture/outils/photos_couture.gd"
## Quatre groupes dans la même rue, le repos puis les deux ports du héros.
## Placer les pieds sur le sol du jeu. Tous les écarts sont relatifs au groupe.
const GROUPES := [
	[["marchand",.0,-12],["porteur",1.17,21],["porteuse",.0,12],["apprenti",1.26,-29]],
	[["forgeron",.0,17],["boulanger",.89,-27],["paysan",1.3,36]],
	[["mere",.79,18],["fillette",.0,6],["tisseuse",1.12,-29]],
	[["ancien",.69,23],["garcon",1.41,31],["lettre",0.0,-19]]
]

func _programme() -> void:
	for i in GROUPES.size():
		await _groupe(i)
	await _repos()
	await _rue_vivante()
	await _passage()
	print("Huit groupes en %.2f s"%((Time.get_ticks_msec()-_debut)*.001))
	get_tree().quit(int(_vues!=8))

func _poser(nom: String,lieu: Vector3,cap: float,vitesse: float,etat: StringName=&"debout") -> CorpsAnime:
	var c := Fabrique.creer(nom)
	c._manuel=true
	c.phase=.23+.139*_sujets.size()
	c.transform=Transform3D(Basis(Vector3.UP,cap),lieu)
	add_child(c)
	c.poser(etat)
	if etat==&"debout":
		c.regarder(lieu-c.global_basis.z*3.1+Vector3.UP*(c.echelle*1.63))
	_avancer(c,c,vitesse,41+_sujets.size()*4)
	_sujets.append(c)
	return c

func _groupe(i: int) -> void:
	var cap := _assis_cap
	var droite := Vector3.RIGHT.rotated(Vector3.UP,cap)
	var face := Vector3.FORWARD.rotated(Vector3.UP,cap)
	var groupe: Array=GROUPES[i]
	var champ := 2.26 if groupe.size()==4 else 2.14
	if i==2:
		champ=1.986
	_cadre(_rue+Vector3.UP*(.83 if i==2 else .898),face+Vector3.UP*.101,3.8,champ)
	for j in groupe.size():
		var fiche: Array=groupe[j]
		var ecart := (.5*(groupe.size()-1)-j)*(.846 if groupe.size()==4 else .954)
		var lieu := _rue+droite*ecart+face*(.08 if j%2 else -.094)
		var sol := Monde.sol_sous(lieu+Vector3.UP*.22,.68)
		if absf(sol-lieu.y)<.2:
			lieu.y=sol
		_poser(fiche[0],lieu,cap+deg_to_rad(fiche[2]),fiche[1])
	await _sauver(i+1)

func _repos() -> void:
	var cap := _assis_cap
	var droite := Vector3.RIGHT.rotated(Vector3.UP,cap)
	var face := Vector3.FORWARD.rotated(Vector3.UP,cap)
	_siege.visible=true
	_cadre(_rue+Vector3.UP*.69+face*.22,face+Vector3.UP*.31,3.26,1.919)
	_poser("ancien",_banc_g,cap+.07,0,&"assis_siege")
	_poser("tisseuse",_banc_d,cap-.12,0,&"assis_siege")
	_poser("apprenti",_rue+droite*1.115+face*.391,cap+.26,0,&"assis")
	_poser("garcon",_rue-droite*1.122+face*.28,cap-.34,0,&"assis")
	await _sauver(5)
	_siege.visible=false

func _place_ouverte() -> Vector3:
	var origine := Monde.DEPART
	origine.y=Monde.sol_sous(Vector3(origine.x,Monde.hauteur(origine.x,origine.z),origine.z),3)
	return origine

func _rue_vivante() -> void:
	var lieu := _place_ouverte()
	var hasard := RandomNumberGenerator.new()
	hasard.seed=324879
	var vus := {}
	_cadre(lieu+Vector3.UP*.976,Vector3(1,.154,.0),5.64,5.02)
	for essai in 300:
		var c := Fabrique.passant(hasard.randi())
		var coupe: String=c.get_meta(&"couture")
		if vus.has(coupe):
			c.free()
			continue
		var i := vus.size()
		vus[coupe]=c.get_meta(&"identite")
		var p := lieu+Vector3(.169*sin(i*3.71),0,(5.5-i)*.678)
		p.y=Monde.sol_sous(p+Vector3.UP*.29,.8)
		c.transform=Transform3D(Basis(Vector3.UP,-PI/2+hasard.randf_range(-.47,.47)),p)
		add_child(c)
		c.regarder(p+Vector3.UP*(1.59*c.echelle)-c.basis.z*3.3)
		_avancer(c,c,hasard.randf_range(.85,1.35) if i%3 else .0,35+i*3)
		_sujets.append(c)
		if vus.size()==12:
			break
	if vus.size()!=12:
		push_error("Douze coupes distinctes attendues")
		return
	print("Passants tirés ",vus)
	await _sauver(7)

## Faire parcourir la trajectoire du jeu dans les deux sens. Aucun os
## n'est posé par la caméra. Conserver les appuis du dernier pas joué.
func _passage() -> void:
	var lieu := _place_ouverte()
	_barq.visible=true
	_heros.visible=true
	var c := _heros.corps as CorpsAnime
	c._manuel=true
	c.squelette.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	_barq.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_OFF
	_heros.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_OFF
	var axe := Basis(Vector3.UP,PI)
	_barq._poser_a(lieu+Vector3.UP*.012,PI)
	_heros.global_transform=Transform3D(axe,lieu+axe*Vector3(-1.16,.012,.12))
	_heros.reset_physics_interpolation()
	await get_tree().physics_frame
	for b: CharacterBody3D in [_barq,_heros]:
		b.velocity=Vector3.DOWN*2.0
		b.move_and_slide()
		b.apply_floor_snap()
		b.velocity=Vector3.ZERO
	var cheval := _barq.corps
	var planche := Image.create_empty(1600,900,false,Image.FORMAT_RGB8)
	var direction := [Vector3(-.715,-.094,-.709),Vector3(-.83,.367,.6),Vector3(-1,.11,-.37),Vector3(-.92,.1,-.38)]
	for i in 4:
		if i==0 or i==3:
			await get_tree().physics_frame
			if not _heros.passage.commencer(_heros,_barq,i==0):
				push_error("Flanc de Barq inaccessible, étape "+str(i))
				return
		var cible: float=[.447,.641,1.,.205][i]
		var pas := 0
		while pas<88 and _heros.passage.actif:
			cheval.avancer(0,DT)
			cheval._process(DT)
			_barq.selle.transform=cheval.transform*cheval.assise()
			_heros.passage.avancer(_heros,DT)
			_heros.gestes.suivre(true,0,DT)
			c.animer(_heros.global_basis.inverse()*_heros.velocity,true,DT)
			pas+=1
			if pas%3==0:
				await get_tree().process_frame
			if ((_heros.passage.phase>=cible) if i<3 else (_heros.passage.phase<=cible)):
				break
		if i==2:
			for j in 9:
				c.animer(Vector3.ZERO,true,DT)
		print("Transfert ",i," phase ",_heros.passage.phase," état ",_heros.etat)
		var vise := lieu+axe*Vector3(-.21 if i!=2 else 0.,1.345 if i in [1,2] else 1.07,0)
		_cadre(vise,axe*(direction[i] as Vector3),4.1,3.012 if i==1 else (2.927 if i==2 else 2.41))
		_sujets.append(c)
		var vue := await _prendre(8)
		vue.resize(800,450,Image.INTERPOLATE_LANCZOS)
		planche.blit_rect(vue,Rect2i(0,0,800,450),Vector2i(i%2*800,i/2*450))
		_sujets.clear()
		if i==2:
			# Garder l'assise obtenue par la montée, avec les deux étriers.
			_cadre(lieu+Vector3.UP*1.249+axe.z*.442,Vector3(1,.125,.09),4.76,3.024)
			_sujets.append(c)
			_poser("heros",lieu+axe.z*2.03+Vector3.RIGHT*.24,-1.082,1.12)
			await _sauver(6)
	for j in 90:
		if not _heros.passage.actif:
			break
		_heros.passage.avancer(_heros,DT)
	await _ecrire(8,planche)

func _sauver(numero: int) -> void:
	var photo := await _prendre(numero)
	await _ecrire(numero,photo)

func _prendre(numero: int) -> Image:
	(_jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
	for j in 3:
		await get_tree().process_frame
	var photo: Image
	if _epreuve:
		_epreuve.cadrer_large(_jeu.get_node(^"Ville"),_camera,_centre)
		_epreuve.commencer()
		if numero==6 or numero==8:
			_epreuve.monture(_barq.corps.os)
		var poses: Array[Array]=[]
		for c in _sujets:
			var m := c.get_node(^"Squelette/Habit") as MeshInstance3D
			var pose := []
			poses.append(pose)
			c.squelette.skeleton_updated.connect(_epreuve._lier.bind(c.squelette,m.skin,pose),CONNECT_ONE_SHOT)
			c.squelette.advance(DT)
		await get_tree().process_frame
		await get_tree().process_frame
		for i in _sujets.size():
			_epreuve.cousu(_sujets[i],poses[i])
		photo=_epreuve.image.duplicate() as Image
		photo.convert(Image.FORMAT_RGB8)
	else:
		get_window().disable_3d=false
		await RenderingServer.frame_post_draw
		photo=get_viewport().get_texture().get_image()
		get_window().disable_3d=true
		photo.resize(1600,900,Image.INTERPOLATE_LANCZOS)
		photo.convert(Image.FORMAT_RGB8)
	return photo

func _ecrire(numero: int,photo: Image) -> void:
	var nom := "tou-%d.jpg"%numero
	if photo.save_jpg(_dossier.path_join(nom),.97)!=OK:
		push_error("Écriture impossible "+nom)
		get_tree().quit(1)
		return
	print(nom," ",Time.get_ticks_msec()-_debut," ms")
	_vues+=1
	for c in _sujets:
		if c!=_heros.corps:
			c.queue_free()
	_sujets.clear()
	await get_tree().process_frame
