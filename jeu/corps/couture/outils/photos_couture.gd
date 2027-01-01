extends "res://corps/outils/photos_foule_corps.gd"
## VUES indique le dossier de tirage. Identité, temps, trajectoire, cadrage
## et heure sont fixés pour chaque paire. Les deux rendus utilisent la même place.
# Caméras fixes dans le marché. Laisser de côté les lots d'objets
# secondaires et les plantes qui masquaient le banc.
class Rue extends "res://ville/ville.gd":
	# La séance ne change jamais de secteur. Préserver les quartiers,
	# les étals, les obstacles et le bâti importé.
	func _ready() -> void:
		var lies := LIES.duplicate()
		for nom in MORCEAUX:
			if nom in ["series","decors"]:
				continue
			var fichier := Ambiance.FABRIQUE+nom+".scn"
			if nom in lies:
				var assemble := "res://ville/"+str(lies[nom])+".scn"
				if ResourceLoader.exists(assemble):
					fichier=assemble
			var morceau := (load(fichier) as PackedScene).instantiate()
			if nom=="reperes":
				for region in morceau.find_children("*","NavigationRegion3D",true,false):
					region.free()
			add_child(morceau)
		add_child((load("res://ville/marche.scn") as PackedScene).instantiate())
		var etals := preload("res://ville/etals.scn").instantiate()
		add_child(etals)
		for table in etals.get_children():
			if table is StaticBody3D:
				table.add_to_group(&"petit_etal")
		Ambiance.habiller(self)
		_simple=Ambiance.matiere(&"serie_loin")
		var ressources := load("res://ville/reliefs.res") as Planches
		_poser_rues(ressources.images[0])
		_regler()
		for region: NavigationRegion3D in find_children("*","NavigationRegion3D",true,false):
			NavigationServer3D.region_set_use_async_iterations(region.get_rid(),false)

	# Générer l'anneau du même pavage à partir de la plaque du jeu. Demander
	# les sommets à PlaneMesh après le transfert gèle certains pilotes.
	func _couronne(plaque: PlaneMesh) -> ArrayMesh:
		var nx := plaque.subdivide_width+1
		var nz := plaque.subdivide_depth+1
		var points := PackedVector3Array()
		var normales := PackedVector3Array()
		var indices := PackedInt32Array()
		for z in nz+1:
			for x in nx+1:
				points.append(Vector3(plaque.size.x*(float(x)/nx-.5),0,plaque.size.y*(float(z)/nz-.5)))
				normales.append(Vector3.UP)
				if x==nx or z==nz:
					continue
				var bord := nx/4+5
				if mini(x,nx-1-x)>=bord and mini(z,nz-1-z)>=bord:
					continue
				var i := z*(nx+1)+x
				indices.append_array(PackedInt32Array([i,i+1,i+nx+1,i+1,i+nx+2,i+nx+1]))
		var a := []
		a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX]=points
		a[Mesh.ARRAY_NORMAL]=normales
		a[Mesh.ARRAY_INDEX]=indices
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
		m.surface_set_material(0,plaque.material)
		return m

class Proximite extends "res://corps/distances.gd":
	# Le témoin est toujours en gros plan. Garder la maille fine chargée par
	# CorpsAnime et son drapé, sans bâtir les six réductions de foule.
	func _ready() -> void:
		set_process(false)
		set_physics_process(false)

	func inscrire(_c: CorpsAnime,_chair: MeshInstance3D,_source: ArrayMesh,_rang: bool) -> void:
		pass

class AppuiSol extends "res://terre/terre.gd":
	# Depuis la travée, conserver le relief et les collisions sans mettre à
	# jour le couvert végétal, les troupeaux et les champs hors de la ville.
	func _ready() -> void:
		set_process(false)
		set_physics_process(false)
		relief=load(DONNEES+"relief.res") as DonneesRelief
		Monde.hauteur_terrain=relief.hauteur
		_poser_collision()

class Distribution extends Foule:
	# La photo n'emploie que les personnes appelées pour la vue. Conserver
	# les tests d'appui, de dégagement et de visibilité du jeu.
	func _ready() -> void:
		set_physics_process(false)
		add_child(_visibilite)
		_sondes()
		attention.preparer(self)
		_pret=true

class Seance extends Partie:
	func _installer(nom: StringName) -> bool:
		if nom in [&"faune",&"sons"]:
			return true
		return await super._installer(nom)

	func _ajouter(n: Node) -> void:
		if n.scene_file_path=="res://terre/terre.tscn":
			n.set_script(AppuiSol)
		if n.scene_file_path=="res://foule/foule.tscn":
			n.set_script(Distribution)
		if not _sans_fenetre and n.scene_file_path=="res://ville/ville.tscn":
			var nappe: Vector2=n.get(&"nappe_rues")
			var etendue: Vector2=n.get(&"demi_emprise")
			n.set_script(Rue)
			n.set(&"nappe_rues",nappe)
			n.set(&"demi_emprise",etendue)
		super._ajouter(n)


	# La scène de reportage n'a pas d'écran de chargement à animer.
	# Éviter de consommer tout le nombre de pas pendant une lecture différée.
	func _charger(chemin: String) -> PackedScene:
		return load(chemin) as PackedScene

const Fabrique := preload("res://corps/couture/personne.gd")
const Comparatif := preload("res://corps/couture/outils/epreuve.gd")
const CADRES := [
	["marchand",0.0,1.98,.893,0.0],
	["marchand",180.0,1.98,.893,0.0],
	["marchand",88.0,2.01,.898,1.27],
	["marchand",24.0,.62,1.38,0.0],
	["porteuse",0.0,1.98,.89,0.0],
	["porteuse",-37.0,2.01,.897,1.27],
	["porteuse",-17.0,.65,1.45,0.0]
]
var _epreuve: Comparatif
var _banc_g := Vector3.ZERO
var _banc_d := Vector3.ZERO
var _assis_cap := 0.0

func _ready() -> void:
	if _dossier.is_empty():
		_dossier=ProjectSettings.globalize_path("res://../.moteur/revue/couture")
	if DirAccess.make_dir_recursive_absolute(_dossier)!=OK:
		get_tree().quit(1)
		return
	if DisplayServer.get_name()!="headless":
		# La séance s'exécute seule. Ne pas rendre les images d'amorçage
		# du monde ni les dizaines de poses intermédiaires de la marche.
		var gros_plan := Proximite.new()
		add_child(gros_plan)
		get_viewport().set_meta(&"details_corps",gros_plan)
		get_window().disable_3d=true
		get_window().mode=Window.MODE_WINDOWED
		get_window().size=Vector2i(1600,900)
		get_window().scaling_3d_mode=Viewport.SCALING_3D_MODE_BILINEAR
		get_window().scaling_3d_scale=1.0
	_commencer.call_deferred()

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-_debut>164000:
		push_error("Temps de pose dépassé")
		get_tree().quit(1)

func _commencer() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(10.0)
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.set_script(Seance)
	_jeu=jeu as Partie
	_jeu.depart_reportage=Vector2(Monde.DEPART.x,Monde.DEPART.z)
	add_child(_jeu)
	await Monde.pret
	_foule=_jeu.get_node(^"Foule")
	while not _foule._pret:
		await get_tree().physics_frame
	_foule.set_physics_process(false)
	_heros=Monde.heros as Heros
	_barq=Monde.barq as Barq
	_heros.set_physics_process(false)
	_heros.camera.set_process(false)
	_barq.set_physics_process(false)
	_barq.corps.set_process(false)
	_heros.visible=false
	_barq.visible=false
	_camera=Camera3D.new()
	add_child(_camera)
	_camera.near=.045
	_camera.far=minf(_heros.camera.far,34.0)
	_camera.make_current()
	Monde.camera=_camera
	if DisplayServer.get_name()=="headless":
		_epreuve=Comparatif.new()
		_epreuve._cartes()
	for p in _foule.gens:
		if p.visible:
			p.ranger()
	if not _trouver_rue() or not _trouver_banc():
		push_error("Rue ou banc sans place disponible")
		get_tree().quit(1)
		return
	await _programme()

func _programme() -> void:
	for numero in range(1,9):
		await _comparer(numero)
	print("Huit paires en %.2f s"%((Time.get_ticks_msec()-_debut)*.001))
	get_tree().quit(int(_vues!=8))

var _siege: Node3D
func _trouver_banc() -> bool:
	# La même travée que les vues debout a une ligne de vue libre. Amener
	# un banc mobile sur le dallage, sans changer les places du quartier.
	_assis_cap=PI-.78
	var droite := Vector3.RIGHT.rotated(Vector3.UP,_assis_cap)
	_banc_g=_rue-droite*.351
	_banc_d=_rue+droite*.351
	_siege=Node3D.new()
	_jeu.get_node(^"Ville").add_child(_siege)
	_siege.global_transform=Transform3D(Basis(Vector3.UP,_assis_cap),_rue)
	_siege.visible=false
	for i in 3:
		_planche(Vector3(0,.399,.144*(i-1)),Vector3(1.55,.058,.141))
	for x: float in [-.626,.626]:
		for z: float in [-.144,.144]:
			_planche(Vector3(x,.189,z),Vector3(.078,.39,.073))
		_planche(Vector3(x,.329,0),Vector3(.086,.08,.401))
	_planche(Vector3(0,.202,.115),Vector3(1.32,.08,.057))
	return true

func _planche(p: Vector3, dimensions: Vector3) -> void:
	var forme := BoxMesh.new()
	forme.size=dimensions
	if not _epreuve:
		var texture := ShaderMaterial.new()
		texture.shader=preload("res://corps/couture/outils/bois.gdshader")
		forme.material=texture
		var latte := MeshInstance3D.new()
		latte.mesh=forme
		_siege.add_child(latte)
		latte.position=p
		return
	var a := forme.get_mesh_arrays()
	var couleur := PackedColorArray()
	for v: Vector3 in a[Mesh.ARRAY_VERTEX]:
		couleur.append(Color("80513a")*(.88+.12*sin(119*v.y+27*v.z+11*v.x)))
	a[Mesh.ARRAY_COLOR]=couleur
	var bois := StandardMaterial3D.new()
	bois.vertex_color_use_as_albedo=true
	bois.vertex_color_is_srgb=true
	bois.roughness=.92
	var piece := ArrayMesh.new()
	piece.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	piece.surface_set_material(0,bois)
	var m := MeshInstance3D.new()
	m.mesh=piece
	_siege.add_child(m)
	m.position=p

func _modele(nom: String,nouveau: bool,p: Vector3,cap: float,assis: bool,vitesse: float) -> CorpsAnime:
	var tenue := "burnous" if nom=="marchand" else "haik"
	var c := Fabrique.creer(nom) if nouveau else Corps.passant(42,{"profil":nom,"tenue":tenue,"variante":0}) as CorpsAnime
	c.phase=.62
	c.echelle=.995 if nom=="marchand" else .988
	c._manuel=true
	c.transform=Transform3D(Basis(Vector3.UP,cap),p)
	add_child(c)
	c.poser(&"assis_siege" if assis else &"debout")
	c.regarder(p-c.global_basis.z*3.4+Vector3.UP*(1.35 if assis else 1.83))
	var pas := 40 if nom=="marchand" else 37
	_avancer(c,c,vitesse,48 if assis else (pas if vitesse>0.0 else 21))
	_sujets.append(c)
	return c

func _comparer(numero: int) -> void:
	var banc := numero==8
	_siege.visible=banc
	var vue: Array = CADRES[0 if banc else numero-1]
	var axe := -.78
	var cap := PI+axe+deg_to_rad(float(vue[1]))
	if banc:
		var face := Vector3.FORWARD.rotated(Vector3.UP,_assis_cap)
		var milieu := _banc_g.lerp(_banc_d,.5)+Vector3.UP*.698+face*.17
		_cadre(milieu,face+Vector3.UP*.266,2.66,1.838)
	else:
		_cadre(_rue+Vector3.UP*float(vue[3]),Vector3(0,.099,1).rotated(Vector3.UP,axe),2.6 if vue[2]>1 else 1.36,vue[2])
	(_jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
	for j in 3:
		await get_tree().process_frame
	if _epreuve:
		_epreuve.cadrer(_jeu.get_node(^"Ville"),_camera,_centre)
	var duo := Image.create_empty(1600,900,false,Image.FORMAT_RGB8)
	for moitie in 2:
		_sujets.clear()
		if banc:
			_modele("marchand",moitie==1,_banc_g,_assis_cap,true,0)
			_modele("porteuse",moitie==1,_banc_d,_assis_cap,true,0)
		else:
			_modele(vue[0],moitie==1,_rue,cap,false,vue[4])
		var photo: Image
		if _epreuve:
			_epreuve.commencer()
			var poses: Array[Array]=[]
			for c in _sujets:
				var m := c.get_node(^"Squelette/Habit") as MeshInstance3D if moitie else c._drape.maille
				var pose := []
				poses.append(pose)
				c.squelette.skeleton_updated.connect(_epreuve._lier.bind(c.squelette,m.skin,pose),CONNECT_ONE_SHOT)
				c.squelette.advance(DT)
			await get_tree().process_frame
			await get_tree().process_frame
			for i in _sujets.size():
				if moitie:
					_epreuve.cousu(_sujets[i],poses[i])
				else:
					_epreuve.dessiner(_sujets[i],poses[i])
			photo=_epreuve.image
		else:
			await get_tree().process_frame
			get_window().disable_3d=false
			await RenderingServer.frame_post_draw
			var ecran := get_viewport().get_texture().get_image()
			get_window().disable_3d=true
			var l := int(ecran.get_height()*8.0/9.0)
			photo=ecran.get_region(Rect2i((ecran.get_width()-l)/2,0,l,ecran.get_height()))
			photo.resize(800,900,Image.INTERPOLATE_LANCZOS)
			photo.convert(Image.FORMAT_RGB8)
		duo.blit_rect(photo,Rect2i(0,0,800,900),Vector2i(moitie*800,0))
		for c in _sujets:
			c.queue_free()
		await get_tree().process_frame
	_sujets.clear()
	var nom := "cou-%d.jpg"%numero
	if duo.save_jpg(_dossier.path_join(nom),.97)!=OK:
		push_error("Écriture impossible "+nom)
		get_tree().quit(1)
		return
	print(nom," ",Time.get_ticks_msec()-_debut," ms")
	_vues+=1
