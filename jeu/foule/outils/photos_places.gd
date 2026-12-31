extends Node3D
## Ouvrir seule. Les sujets viennent de la réserve du jeu. Sans écran,
## les six prises contrôlent seulement la géométrie et le champ.
const Reportage := preload("res://foule/outils/jeu_reportage.gd")
const Appuis := preload("res://foule/appuis.gd")
const PROFONDEURS := [10.0, 25.0, 45.0]
var _jeu: Reportage
var _f: Foule
var _camera: Camera3D
var _lumiere: Lumiere
var _mesure: Appuis
var _dossier := OS.get_environment("VUES")
var _sans_image := DisplayServer.get_name() == "headless"
var _debut := -1
var _prises := 0
var _sujets: Array[PassantFoule] = []

func _ready() -> void:
	if not _sans_image and (_dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK):
		push_error("Définir VUES pour les six tirages.")
		get_tree().quit(1)
		return
	_reportage.call_deferred()

func _process(_dt: float) -> void:
	if _debut >= 0 and Time.get_ticks_msec() - _debut >= 60000:
		push_error("Délai dépassé après %d vues" % _prises)
		get_tree().quit(1)

func _depart() -> void:
	_debut = Time.get_ticks_msec()

func _reportage() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(11.0)
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.set_script(Reportage)
	_jeu = jeu as Reportage
	_jeu.depart_reportage = Vector2(Monde.DEPART.x, Monde.DEPART.z)
	Monde.pret.connect(_depart, CONNECT_ONE_SHOT)
	add_child(_jeu)
	await Monde.pret
	_f = _jeu.get_node(^"Foule")
	_lumiere = _jeu.get_node(^"Lumiere")
	while not _f._pret:
		await get_tree().physics_frame
	var fluide := _f.ouverture.bilan(_f)
	_camera = Camera3D.new()
	add_child(_camera)
	_camera.near = 0.045
	_camera.far = 4200.0
	_camera.make_current()
	Monde.camera = _camera
	_mesure = Appuis.new(_f)
	var bancs: Array[PlaceFoule] = []
	var groupes: Array[PlaceFoule] = []
	for pl in _f.places + _f._quartiers.foyers:
		if pl.postes.size() < 2:
			continue
		if pl.assis[0] and not pl.au_sol:
			bancs.append(pl)
		elif not pl.assis[0]:
			groupes.append(pl)
	for pl in bancs:
		if _prises >= 2:
			break
		var face := Vector3.FORWARD.rotated(Vector3.UP, pl.caps[0])
		if _cadrer(pl, pl.postes[0]+face*0.25, face, true):
			await _tirer(_prises+1)
	var dernier := Vector3.INF
	for etal: Node3D in get_tree().get_nodes_in_group(&"petit_etal"):
		if _prises >= 4:
			break
		if etal.global_position.distance_to(dernier) < 4:
			continue
		var p := etal.global_position
		var choix: PlaceFoule
		var distance := 4.7
		for pl in groupes:
			var d := pl.centre.distance_to(p)
			if d < distance and pl.centre.distance_to(dernier) > 3:
				choix = pl
				distance = d
		if not choix:
			continue
		var avant := p.direction_to(choix.centre)
		avant.y = 0.0
		var cible := choix.centre.lerp(p, 0.28)
		if _cadrer(choix, cible, avant.normalized(), false):
			groupes.erase(choix)
			dernier = p
			await _tirer(_prises+1)
	if _souk():
		await _tirer(5)
		Heure.regler(9.0)
		await _tirer(6)
	print("Photos places ", _prises, "/6 en ", Time.get_ticks_msec()-_debut, " ms, ",
		"cadrages sans pixels" if _sans_image else _dossier)
	get_tree().quit(int(not fluide or _prises != 6 or Time.get_ticks_msec()-_debut >= 60000))

func _libre(a: Vector3, b: Vector3) -> bool:
	return _f.attention.libre(a,b)

func _installer(oeil: Vector3, cible: Vector3, angle: float) -> void:
	_camera.fov = angle
	_camera.look_at_from_position(oeil,cible)
	var loin := oeil - (cible-oeil).normalized()*4.5
	(Monde.heros as Heros).placer(loin)
	_camera.make_current()
	for p in _f.gens:
		if p.visible:
			p.ranger()
	_f._trier()
	_sujets.clear()

func _poser(pl: PlaceFoule) -> void:
	for i in pl.postes.size():
		var p := _f.gens[(_sujets.size()+_prises*3)%14+16]
		p.tenir(pl, pl.postes[i], pl.caps[i], pl.assis[i])
		pl.gens.append(p)
		_sujets.append(p)
		_f.apparu.emit(p)
	_f._trier()

func _cadrer(pl: PlaceFoule, centre: Vector3, face: Vector3, banc: bool) -> bool:
	var cible := centre + Vector3.UP * (0.78 if banc else 1.06)
	for angle: float in [0.94,-0.94,1.22,-1.22,0.65,-0.65]:
		var cote := face.rotated(Vector3.UP,angle)
		var oeil := centre + cote*(2.8 if banc else 4.45) + Vector3.UP*(1.32 if banc else 1.67)
		if not _libre(cible, oeil+cote*0.24):
			continue
		var bon := true
		for q in pl.postes:
			if not _libre(oeil,q+Vector3.UP*1.12) or not _libre(oeil,q+Vector3.UP*0.57):
				bon = false
		if bon:
			_installer(oeil,cible,42 if banc else 52)
			_poser(pl)
			return true
	return false

func _souk() -> bool:
	var zone := Lumiere.LIEUX[0]
	var axe := Vector3.FORWARD
	var oeil := Vector3((zone[0]+zone[1])*0.5, Monde.SOL_TUNIS+1.58, zone[3]-5.0)
	_installer(oeil, oeil+axe*20+Vector3.UP*0.72, 49.0)
	for i in 3:
		var cote := [-1.0,1.0,-0.25][i] as float
		var p := oeil + Vector3.RIGHT*cote
		p.y = Monde.SOL_TUNIS
		p += axe*sqrt(PROFONDEURS[i]*PROFONDEURS[i]-cote*cote)
		if _mesure.sonder(p) != Appuis.Defaut.SAIN or not _libre(oeil,p+Vector3.UP*1.25):
			push_error("Axe occupé à %d m" % PROFONDEURS[i])
			return false
		var pl := PlaceFoule.new()
		pl.centre = _mesure.niveau
		pl.spectateur = true
		pl._ajouter(pl.centre, PI if i != 1 else 0.0, false)
		_poser(pl)
	return true

func _tirer(i: int) -> void:
	_lumiere._tout_refaire(Heure.heure)
	for j in 6:
		await get_tree().process_frame
	for p in _sujets:
		if not p.visible or not _camera.is_position_in_frustum(p.tete()) or not _libre(_camera.global_position,p.tete()):
			push_error("Sujet masqué au cadre %d" % i)
			return
		if i >= 5:
			var distance := (_camera.global_position-p.global_position)*Vector3(1,0,1)
			if absf(distance.length()-PROFONDEURS[_sujets.find(p)]) > 0.1:
				push_error("Distance incorrecte dans le souk")
				return
	if i <= 2 and not _sujets[0].assis:
		return
	if not _sans_image:
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		if not image or image.is_empty() or image.save_jpg(_dossier.path_join("pla-%d.jpg" % i),0.96) != OK:
			push_error("Tirage impossible pour pla-%d" % i)
			return
	print("pla-",i," à ",Heure.heure," h, ",_sujets.size()," sujets, œil ",_camera.global_position)
	_prises += 1
