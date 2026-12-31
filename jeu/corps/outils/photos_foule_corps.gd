extends Node3D
## Ouvrir cette scène seule. Le jeu fournit les lieux, les poses, la monture
## et les maillages. Le serveur sans écran projette ces mêmes maillages.
const Tirage := preload("res://corps/outils/tirage_ville.gd")
const Appuis := preload("res://foule/appuis.gd")
const LIMITE := 95000
const DT := 1.0/30.0
class Partie extends "res://foule/outils/jeu_reportage.gd":
	func _ajouter(n: Node) -> void:
		if _sans_fenetre and n.scene_file_path == "res://ville/ville.tscn":
			n.set_script(preload("res://corps/outils/ville_sans_ecran.gd"))
		super._ajouter(n)

var _debut := Time.get_ticks_msec()
var _dossier := OS.get_environment("VUES")
var _jeu: Partie
var _camera: Camera3D
var _foule: Foule
var _heros: Heros
var _barq: Barq
var _tirage: Tirage
var _sujets: Array[CorpsAnime] = []
var _passants: Array[PassantFoule] = []
var _centre := Vector3.ZERO
var _rue := Vector3.ZERO
var _vues := 0

func _ready() -> void:
	if _dossier.is_empty():
		_dossier = "res://corps/outils/sortie"
	if DirAccess.make_dir_recursive_absolute(_dossier) != OK:
		push_error("Dossier des vues inaccessible")
		get_tree().quit(1)
		return
	_commencer.call_deferred()

func _process(_delta: float) -> void:
	if Time.get_ticks_msec()-_debut >= LIMITE:
		push_error("Temps dépassé après %d tirages" % _vues)
		get_tree().quit(1)

func _commencer() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(10.0)
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.set_script(Partie)
	_jeu = jeu as Partie
	_jeu.depart_reportage = Vector2(Monde.DEPART.x,Monde.DEPART.z)
	add_child(_jeu)
	await Monde.pret
	_foule = _jeu.get_node(^"Foule")
	while not _foule._pret:
		await get_tree().physics_frame
	_foule.set_physics_process(false)
	_heros = Monde.heros as Heros
	_barq = Monde.barq as Barq
	_heros.set_physics_process(false)
	_heros.camera.set_process(false)
	_barq.set_physics_process(false)
	_barq.corps.set_process(false)
	_camera = Camera3D.new()
	add_child(_camera)
	_camera.near = 0.045
	_camera.far = _heros.camera.far
	_camera.make_current()
	Monde.camera = _camera
	if DisplayServer.get_name() == "headless":
		_tirage = Tirage.new()
		_tirage._cartes()
	for p in _foule.gens:
		if p.visible:
			p.ranger()
	if not _trouver_rue():
		push_error("Aucune travée libre dans le souk")
		get_tree().quit(1)
		return
	_heros.visible = false
	_barq.visible = false
	await _tailleur()
	await _trois_quarts()
	await _profil_et_dos()
	await _voisins()
	await _banc()
	await _selle()
	print("Corps dans le jeu, %d/6 vues en %.2f s" % [_vues,(Time.get_ticks_msec()-_debut)*.001])
	get_tree().quit(int(_vues != 6))

func _trouver_rue() -> bool:
	var appui := Appuis.new(_foule)
	for lieu in Lumiere.LIEUX:
		if lieu[5] != "souk":
			continue
		var x := (float(lieu[0])+float(lieu[1]))*.5
		for fraction: float in [.75,.54,.39,.62,.27,.85]:
			var z := lerpf(lieu[2],lieu[3],fraction)
			var p := Vector3(x,Monde.hauteur(x,z),z)
			if appui.sonder(p) != Appuis.Defaut.SAIN:
				continue
			p = appui.niveau
			var oeil := p+Vector3.UP*1.35
			if _foule.attention.libre(oeil+Vector3.FORWARD*4,oeil+Vector3.BACK*4):
				_rue = p
				return true
	return false

func _cadre(cible: Vector3, direction: Vector3, distance: float, champ: float) -> void:
	for p in _passants:
		p.ranger()
	_passants.clear()
	_sujets.clear()
	_centre = cible
	_camera.size = champ
	_camera.fov = rad_to_deg(2*atan(.5*champ/distance))
	_camera.look_at_from_position(cible+direction.normalized()*distance,cible)
	_camera.make_current()
	Monde.camera = _camera

func _passant(nom: StringName, tenue: StringName, lieu: Vector3, cap: float, variante := 0) -> PassantFoule:
	var p := PassantFoule.new()
	_foule.add_child(p)
	p.preparer(120+_vues*4+_passants.size(),{"profil":nom,"tenue":tenue,"variante":variante})
	p.paraitre(lieu,cap)
	_sujets.append(p.corps)
	_passants.append(p)
	return p

func _avancer(p: Node3D, c: CorpsAnime, allure: float, pas: int) -> void:
	var but := p.global_position
	for i in pas:
		p.global_position = but+p.global_basis.z*(pas-1-i)*allure*DT
		c.animer(Vector3.FORWARD*allure,true,DT)

func _tailleur() -> void:
	_cadre(_rue+Vector3.UP*.455,Vector3(0,.33,1),2.5,1.29)
	_heros.visible = true
	_heros.global_transform = Transform3D(Basis(Vector3.UP,PI),_rue)
	var c := _heros.corps as CorpsAnime
	_sujets.append(c)
	c._manuel = true
	c.poser(&"assis")
	_avancer(_heros,c,0,36)
	await _tirer(1)
	_heros.visible = false

func _trois_quarts() -> void:
	_cadre(_rue+Vector3.UP*.43,Vector3(.72,.49,1),2.5,1.18)
	var p := _passant(&"apprenti",&"ceinte",_rue,PI-.12,2)
	p.poser(&"assis")
	_avancer(p,p.corps,0,39)
	await _tirer(2)

func _profil_et_dos() -> void:
	_cadre(_rue+Vector3.UP*.455,Vector3(0,.29,1),2.6,1.23)
	var profil := _passant(&"apprenti",&"ceinte",_rue+Vector3.LEFT*.51,PI*.5,2)
	var dos := _passant(&"marchand",&"ceinte",_rue+Vector3.RIGHT*.48,0,1)
	for p in [profil,dos]:
		p.poser(&"assis")
		_avancer(p,p.corps,0,36)
	await _tirer(3)

func _voisins() -> void:
	_cadre(_rue+Vector3.UP*.475,Vector3(0,.34,1),2.0,1.24)
	for i in 2:
		var p := _passant(&"marchand" if i==0 else &"apprenti",&"ceinte",_rue+Vector3((i-.5)*.995,0,0),PI+(i-.5)*.43,2-i)
		p.corps.vente_assise = i==0
		p.poser(&"assis")
		_avancer(p,p.corps,0,36)
	await _tirer(4)

func _banc() -> void:
	var appui := Appuis.new(_foule)
	for pl in _foule.places + _foule._quartiers.foyers:
		if pl.postes.is_empty() or not pl.assis[0] or pl.au_sol or pl.vendeur:
			continue
		# La place de conversation en face du banc est debout. Chercher
		# deux assises sur le plateau réel et vérifier les pieds de chacun.
		var cap := pl.caps[0]
		var face := Vector3.FORWARD.rotated(Vector3.UP,cap)
		var droite := Vector3.RIGHT.rotated(Vector3.UP,cap)
		for decalage: float in [0.0,.22,-.22,.42,-.42]:
			var centre := pl.postes[0]+droite*decalage
			if not appui.siege(centre-droite*.43,cap):
				continue
			var gauche := appui.niveau
			if not appui.siege(centre+droite*.43,cap):
				continue
			var voisin := appui.niveau
			var milieu := gauche.lerp(voisin,.5)+Vector3.UP*.86+face*.26+droite*.29
			for angle: float in [.42,.27,-.32,-.48]:
				var direction := face.rotated(Vector3.UP,angle)+Vector3.UP*.20
				var oeil := milieu+direction.normalized()*2.9
				if not _foule.attention.libre(milieu,oeil) or not _foule.attention.libre(gauche+Vector3.UP*1.06,oeil) or not _foule.attention.libre(voisin+Vector3.UP*1.06,oeil):
					continue
				_cadre(milieu,direction,2.9,2.1)
				for i in 2:
					var lieu := gauche if i==0 else voisin
					var p := _passant([&"ancien",&"marchand"][i],[&"burnous",&"ceinte"][i],lieu,cap,i)
					p.tenir(pl,lieu,cap,true)
					_avancer(p,p.corps,0,27)
				var orant := _passant(&"porteur",&"ceinte",voisin+face*.69+droite*.68,cap,2)
				orant.poser(&"priere")
				orant.corps.prier(28.1)
				_avancer(orant,orant.corps,0,24)
				await _tirer(5)
				return
	push_error("Aucun banc dégagé")

func _selle() -> void:
	var lieu := Monde.DEPART
	lieu.y = Monde.sol_sous(Vector3(lieu.x,Monde.hauteur(lieu.x,lieu.z),lieu.z),3)
	var cote := Vector3(1,.11,.08)
	if not _foule.attention.libre(lieu+Vector3.UP*1.5,lieu+Vector3.UP*1.5+cote*4.8):
		lieu = _rue
		cote = Vector3(1,.12,.08)
	_cadre(lieu+Vector3.UP*1.29,cote,4.7,3.04)
	_barq.visible = true
	_heros.visible = true
	_barq._poser_a(lieu,0)
	_heros.global_position = lieu+Vector3.LEFT
	_heros.monture = _barq
	_barq.recevoir(_heros)
	_heros._basculer(Heros.Etat.EN_SELLE)
	var c := _heros.corps as CorpsAnime
	_sujets.append(c)
	var cheval := _barq.corps
	for i in 20:
		cheval.avancer(0,DT)
		cheval._process(DT)
		_barq.selle.transform = cheval.transform*cheval.assise()
		_heros.global_transform = _barq.selle.global_transform
		c.animer(Vector3.ZERO,true,DT)
	await _tirer(6)

func _tirer(i: int) -> void:
	(_jeu.get_node(^"Lumiere") as Lumiere)._tout_refaire(Heure.heure)
	for j in 3:
		await get_tree().process_frame
	var vue: Image
	if _tirage:
		_tirage.installer(_jeu.get_node(^"Ville"),_camera,_centre)
		_tirage.ombre = true
		_tirage.palette.hemi *= 1.65
		_tirage.commencer()
		if i==6:
			_tirage.monture(_barq.corps.os)
		var poses: Array[Array] = []
		for c in _sujets:
			var pose := []
			poses.append(pose)
			var s := c.squelette
			s.skeleton_updated.connect(_tirage._lier.bind(s,c._drape.maille.skin,pose),CONNECT_ONE_SHOT)
			s.advance(DT)
		await get_tree().process_frame
		await get_tree().process_frame
		for j in _sujets.size():
			var c := _sujets[j]
			_tirage.dessiner(c,poses[j])
		vue = _tirage.image
	else:
		await RenderingServer.frame_post_draw
		vue = get_viewport().get_texture().get_image()
	if vue == null or vue.is_empty() or vue.save_jpg(_dossier.path_join("cor-%d.jpg" % i),.96) != OK:
		push_error("Échec du tirage %d" % i)
		get_tree().quit(1)
		return
	_vues += 1
	print("cor-",i," en ",Time.get_ticks_msec()-_debut," ms")
