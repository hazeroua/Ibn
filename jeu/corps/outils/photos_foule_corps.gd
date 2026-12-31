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
	await _souk()
	await _porteur()
	await _forgeron()
	await _banc()
	await _marche()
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

func _souk() -> void:
	_cadre(_rue+Vector3.UP*.94,Vector3(.33,.145,1),3,2.23)
	var a := _passant(&"marchand",&"ceinte",_rue,PI-.24)
	var b := _passant(&"tisseuse",&"haik",_rue+Vector3(-.92,0,-.48),PI+.38)
	var c := _passant(&"lettre",&"ample",_rue+Vector3(.95,0,-.28),PI-.45,1)
	a.poser(&"debout")
	b.poser(&"ecouter")
	c.poser(&"debout")
	for p in _passants:
		_avancer(p,p.corps,0,20)
	await _tirer(1)

func _porteur() -> void:
	_cadre(_rue+Vector3.UP*.96,Vector3(.47,.1,1),2.85,2.16)
	var p := _passant(&"porteur",&"ceinte",_rue,PI-.23)
	p.poser(&"debout")
	_avancer(p,p.corps,1.48,24)
	await _tirer(2)

func _forgeron() -> void:
	var position_forge := _rue
	var cap := PI+.29
	for pl in _foule.places:
		if not pl.vendeur or pl.metier not in [&"cuivres",&"forgeron"] or pl.postes.is_empty():
			continue
		var face := Vector3.FORWARD.rotated(Vector3.UP,pl.caps[0])
		var centre := pl.postes[0]+Vector3.UP*1.05
		if _foule.attention.libre(centre,centre+face*2.7+Vector3.UP*.45):
			position_forge = pl.postes[0]
			cap = pl.caps[0]
			break
	var axe := Vector3.FORWARD.rotated(Vector3.UP,cap-.34)
	_cadre(position_forge+Vector3.UP*.94,axe+Vector3.UP*.18,2.55,2.05)
	var p := _passant(&"forgeron",&"tablier",position_forge,cap)
	p.poser(&"debout")
	_avancer(p,p.corps,0,23)
	# L'étal peut ouvrir à l'est ou à l'ouest. Éclairer l'épaule côté caméra.
	var heure := Heure.heure
	Heure.regler(15.7 if axe.x < 0 else 8.3)
	await _tirer(3)
	Heure.regler(heure)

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
			var milieu := gauche.lerp(voisin,.5)+Vector3.UP*.76
			for angle: float in [.36,-.36,.74,-.74]:
				var direction := face.rotated(Vector3.UP,angle)+Vector3.UP*.20
				var oeil := milieu+direction.normalized()*2.9
				if not _foule.attention.libre(milieu,oeil) or not _foule.attention.libre(gauche+Vector3.UP*1.06,oeil) or not _foule.attention.libre(voisin+Vector3.UP*1.06,oeil):
					continue
				_cadre(milieu,direction,2.9,1.92)
				for i in 2:
					var lieu := gauche if i==0 else voisin
					var p := _passant([&"ancien",&"marchand"][i],[&"burnous",&"ceinte"][i],lieu,cap,i)
					p.tenir(pl,lieu,cap,true)
					_avancer(p,p.corps,0,27)
				await _tirer(4)
				return
	push_error("Aucun banc dégagé")

func _marche() -> void:
	_cadre(_rue+Vector3.UP*.97,Vector3(-.42,.155,1),3.12,2.18)
	_heros.visible = true
	_heros.global_transform = Transform3D(Basis.IDENTITY,_rue)
	var c := _heros.corps as CorpsAnime
	_sujets.append(c)
	c._manuel = true
	_avancer(_heros,c,1.36,26)
	await _tirer(5)

func _selle() -> void:
	var lieu := Monde.DEPART
	lieu.y = Monde.sol_sous(Vector3(lieu.x,Monde.hauteur(lieu.x,lieu.z),lieu.z),3)
	var cote := Vector3(.94,.155,.38)
	if not _foule.attention.libre(lieu+Vector3.UP*1.5,lieu+Vector3.UP*1.5+cote*4.8):
		lieu = _rue
		cote = Vector3(.25,.12,1)
	_cadre(lieu+Vector3.UP*1.29,cote,4.7,3.04)
	_barq.visible = true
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
		_tirage.commencer()
		if i==6:
			_tirage.monture(_barq.corps.os)
		for c in _sujets:
			var pose := []
			var s := c.squelette
			s.skeleton_updated.connect(_tirage._lier.bind(s,c._drape.maille.skin,pose),CONNECT_ONE_SHOT)
			s.advance(DT)
			_tirage.dessiner(c,pose)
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
