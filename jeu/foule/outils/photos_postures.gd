extends "res://foule/outils/photos_vie.gd"
## VUES, --partie=1 (démarches), 2 (virage), 3 (repos), 4 (ruelle à 10 h, Belle).
const METIERS := [27,25,28,30,14,29]
const CHARGES := [&"libre",&"libre",&"baton",&"sac",&"libre",&"libre"]
const VITESSES := [1.84,1.08,.94,1.23,1.62,1.32]
var feuille: Image
var premier := true

func _photos() -> void:
	if not sans_ecran:
		_texture_en_attente()
	if partie==4:
		await _ruelle()
	else:
		await _studio()
		_bloc(Vector3(0,-.1,0),Vector3(10,.2,10),false)
		if partie==2:
			await _virage()
		else:
			await _galerie(partie==3)
	print("VERDICT postures ",partie," ","OK" if echecs==0 and prises>0 else "ÉCHEC"," ",prises," vues, ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(echecs>0 or not prises))

func _bloc(centre: Vector3, taille: Vector3, dessiner: bool) -> void:
	var bloc := StaticBody3D.new()
	bloc.collision_layer = Monde.COUCHE_DECOR
	var collision := CollisionShape3D.new()
	var forme := BoxShape3D.new()
	forme.size = taille
	collision.shape = forme
	bloc.add_child(collision)
	if dessiner:
		var boite := MeshInstance3D.new()
		var volume := BoxMesh.new()
		volume.size = taille
		var couleur := StandardMaterial3D.new()
		couleur.albedo_color = Color("955735")
		volume.material = couleur
		boite.mesh = volume
		bloc.add_child(boite)
	bloc.position = centre
	add_child(bloc)

func _passant(n: int, point: Vector3, objet: StringName) -> PassantFoule:
	var p := PassantFoule.new()
	add_child(p)
	p.preparer(n,preload("res://corps/couture/personne.gd").tenue_de_rue(Foule.PROFILS,n,Foule.METIERS))
	p.paraitre(point,0)
	p.etat = PassantFoule.Etat.MARCHE
	p.poser(&"debout")
	p.geste.equiper(&"",objet)
	p.geste.amorcer()
	return p

func _galerie(repos: bool) -> void:
	var taille := Vector2i(444,720) if repos else Vector2i(464,696)
	var colonnes := 4 if repos else 6
	feuille = Image.create_empty(taille.x*colonnes,taille.y*(2 if repos else 3),false,Image.FORMAT_RGB8)
	var profils := [25,31,16,34,32,28,30,29]
	for i in (8 if repos else 6):
		var p := _passant(profils[i] if repos else METIERS[i],Vector3.ZERO if repos else Vector3(0,0,1.65),&"libre" if repos else CHARGES[i])
		if repos:
			p.etat = PassantFoule.Etat.PAUSE
			p.attente = 60
			p.poser(&"attendre")
			p.geste.repos.changer(p,i,true)
		else:
			p.geste.style.choisir(p,p.geste._charge,i)
		var vitesse: float = 0. if repos else VITESSES[i]
		var intervalle := 1 if repos else maxi(2,roundi(CorpsAnime.foulee(vitesse/p.corps.echelle)*p.corps.echelle/vitesse*5))
		for k in (1 if repos else 3):
			for j in (20 if k==0 else intervalle):
				await get_tree().physics_frame
				p.geste.avancer(.05)
				if repos:
					p._immobile(.05)
				else:
					p._bouger(Vector3.FORWARD*vitesse,.05,true)
			var centre := p.position+Vector3.UP*(.88*p.corps.echelle if repos else .86)
			var axe := Vector3(.25*p.geste.repos._cote,.04,-1.) if repos else Vector3(.96,.026,-.35)
			cadre.fov = 43
			cadre.look_at_from_position(centre+axe.normalized()*(p.corps.echelle*2.74 if repos else 2.98),centre)
			await _prendre(taille,Vector2i(i%colonnes,floori(i/4.) if repos else k))
		p.ranger()
		p.queue_free()
	_fin("attitudes" if repos else "demarches")

func _virage() -> void:
	for fond in get_children():
		if fond is MeshInstance3D and fond.mesh is CylinderMesh:
			fond.scale = Vector3(3,1,3)
	_bloc(Vector3(0,.35,0),Vector3(1.05,.7,1.18),true)
	# Vraie région de navigation, trou et marge pour le rayon du passant.
	var region := NavigationRegion3D.new()
	var nav := NavigationMesh.new()
	nav.vertices = PackedVector3Array([Vector3(-2,0,-4),Vector3(2,0,-4),Vector3(2,0,4),Vector3(-2,0,4),
		Vector3(-1.04,0,-1.13),Vector3(1.04,0,-1.13),Vector3(1.04,0,1.13),Vector3(-1.04,0,1.13)])
	for i in 4:
		var j := (i+1)%4
		nav.add_polygon(PackedInt32Array([i,j,j+4,i+4]))
	region.navigation_mesh = nav
	add_child(region)
	await pas(4)
	var p := _passant(27,Vector3(.1,0,3.15),&"libre")
	p.allure = 1.48
	p.marcher_vers(Vector3(0,0,-3.45))
	p.lien.repos = 9.
	p.lien.allure = 1.
	p.agent.path_desired_distance = .32
	p.agent.target_desired_distance = .22
	var taille := Vector2i(1280,390)
	feuille = Image.create_empty(taille.x*3,taille.y*8,false,Image.FORMAT_RGB8)
	cadre.projection = Camera3D.PROJECTION_ORTHOGONAL
	cadre.keep_aspect = Camera3D.KEEP_HEIGHT
	cadre.size = 5.08
	var avant := p.position
	for k in 12:
		for j in (3 if not k else 8):
			await get_tree().physics_frame
			p.geste.avancer(.05)
			p._suivre_chemin(.05)
			var v := (p.position-avant)*Vector3(1,0,1)
			if v.length()>.006 and v.angle_to(-p.global_basis.z)>deg_to_rad(15):
				echecs += 1
			avant = p.position
		print("Pas ",k," ",p.position," cap ",snappedf(p.rotation_degrees.y,.1))
		for j in 2:
			if j:
				cadre.look_at_from_position(Vector3(4,1.43,-.12),Vector3(0,.84,-.12))
			else:
				cadre.look_at_from_position(Vector3(.5,6,-.12),Vector3(.5,0,-.12),Vector3.LEFT)
			await _prendre(taille,Vector2i(k%3,floori(k/3.)*2+j))
	if p.position.z> -2:
		echecs += 1
	_fin("virage")

func _ruelle() -> void:
	await ouvrir(2)
	print("Ville chargée ",Time.get_ticks_msec()-debut)
	Monde.camera = cadre
	for n: CanvasLayer in jeu.find_children("*","CanvasLayer",true,false):
		if not jeu.get_node(^"Lumiere").is_ancestor_of(n):
			n.hide()
	cadre.near = .05
	cadre.far = 160.
	await installer("ruelle",10)
	print("Ruelle prête ",Time.get_ticks_msec()-debut)
	var vue: Array = plan.get_value("cadrages","ruelle")
	cadre.fov = vue[2]
	cadre.look_at_from_position(_point(vue[0],Vector2.ZERO),_point(vue[1],Vector2.ZERO))
	(jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
	(jeu.get_node(^"Lumiere") as Lumiere)._ouvrir_l_oeil()
	await pas(12)
	var debut_serie := secondes
	feuille = Image.create_empty(TAILLE.x*2,TAILLE.y*2,false,Image.FORMAT_RGB8)
	for i in 4:
		while secondes-debut_serie<i*10-.005:
			await get_tree().physics_frame
		print("Vue à ",snappedf(secondes-debut_serie,.05)," s, ",Time.get_ticks_msec()-debut," ms")
		await _prendre(TAILLE,Vector2i(i%2,i>>1))
	_fin("ruelle")

func _prendre(taille: Vector2i, case: Vector2i) -> void:
	cadre.reset_physics_interpolation()
	await get_tree().process_frame
	prises += 1
	if sans_ecran:
		return
	for k in (2 if premier else 1):
		RenderingServer.force_draw(false,1./60)
	premier = false
	var vue := get_viewport().get_texture().get_image()
	if not vue or vue.is_empty():
		echecs += 1
		return
	vue.convert(Image.FORMAT_RGB8)
	if vue.get_size()!=TAILLE:
		vue.resize(1280,720,Image.INTERPOLATE_LANCZOS)
	feuille.blit_rect(vue,Rect2i((TAILLE-taille)/2,taille),case*taille)

func _fin(nom: String) -> void:
	if not sans_ecran and feuille.save_jpg(dossier.path_join(nom+".jpg"),.97)!=OK:
		echecs += 1
