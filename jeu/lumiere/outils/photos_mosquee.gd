extends Node3D
## Ville, lumière et prière du jeu. Tous les cadres sont relatifs au repère de l'imam.
const TAILLE := Vector2i(1600, 900)

class Rangs extends Foule:
	func _ready() -> void:
		set_physics_process(false)
		add_child(_visibilite)
		_sondes()
		attention.preparer(self)
		priere = PriereFoule.new()
		add_child(priere)
		priere.preparer(self)

var _attente := 0
var _tirages: Array[Image] = []
var _debut := Time.get_ticks_msec()
var _dossier := OS.get_environment("VUES")
var _l: Lumiere
var _salle: PriereFoule
var _origine: Vector3
@onready var _cam: Camera3D = $Camera


func _ready() -> void:

	Heure.set_process(false)
	get_tree().physics_interpolation = false
	RenderingServer.render_loop_enabled = false
	get_window().mode = Window.MODE_WINDOWED
	get_window().size = TAILLE
	Reglages.qualite = clampi(int(OS.get_environment("QUALITE")), 0, 3) if OS.has_environment("QUALITE") else 2
	Reglages.appliquer(false)
	get_window().scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	get_window().scaling_3d_scale = 1.0
	_prendre.call_deferred()


func _echec(cause: String) -> void:
	print("VERDICT ÉCHEC ", cause)
	get_tree().quit(1)


func _prendre() -> void:

	if _dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK:
		_echec("Dossier VUES inaccessible")
		return
	Heure.regler(12.0)
	Monde.camera = _cam
	Monde.heros = $Observateur
	_l = load("res://lumiere/lumiere.tscn").instantiate()
	add_child(_l)
	_l.process_mode = Node.PROCESS_MODE_DISABLED
	_l._meteo._graine.seed = 1347

	await get_tree().process_frame
	var bati := Node3D.new()
	add_child(bati)
	for morceau in ["fabrique/mosquees", "ville/assises", "fabrique/reperes", "ville/quartiers_lies", "fabrique/ecrans"]:
		var lot: Node = load("res://%s.scn" % morceau).instantiate()

		Ambiance.habiller(lot)
		bati.add_child(lot)

	_l._lampes.recenser()
	for repere: Node3D in get_tree().get_nodes_in_group(&"priere"):
		if repere.get_meta(&"imam", false):
			_origine = repere.global_position
	if _origine.is_zero_approx():
		_echec("Repère de l'imam absent")
		return

	_cam.position = _origine + get_meta(&"cadres")[7][0]
	Monde.heros.position = _cam.position
	seed(1347)
	var foule := Rangs.new()
	add_child(foule)
	foule.process_mode = Node.PROCESS_MODE_DISABLED
	_salle = foule.priere
	await get_tree().physics_frame
	await get_tree().physics_frame
	_salle.appeler([])
	_salle._depuis = PriereFoule.ATTENTE_MIN
	for k in 24:
		_salle._physics_process(1.0 / 60.0)
	print("Prière ", _salle.presents(), " personnes")
	if _salle.temps != PriereFoule.Temps.PRIE or _salle.presents() != PriereFoule.ORANTS:
		_echec("Rangs incomplets")
		return
	_origine.y = _salle.orants[0].global_position.y
	for m in _salle.meneurs:
		m.prier(7.0)
		m.animer(Vector3.ZERO, true, 1.0 / 60.0)
	_l._ouvrir_l_oeil()

	if DisplayServer.get_name() == "headless":
		_echec("Rendu réel requis")
		return
	await get_tree().process_frame
	_tirages.resize(16)
	for i in [7, 0, 1, 2, 3, 4, 5, 6]:
		if not await _cadre(i):
			return
	for j in 8:
		if _attente == 0:
			break
		RenderingServer.force_draw(false, 0.0)
		await get_tree().process_frame
	if _attente:
		_echec("Lecture incomplète")
		return
	for i in 8:
		var nom := "mos-%d.jpg" % (i + 1)
		var avant := _tirages[2*i]
		var apres := _tirages[2*i+1]
		if not avant or not apres or apres.save_jpg(_dossier.path_join(nom), 0.96) != OK:
			_echec("Écriture " + nom)
			return
		print(nom, " luminance %.6f -> %.6f" % [_moyenne(avant), _moyenne(apres)])
		if i == 7:
			print("Cour identique ", avant.get_data() == apres.get_data(), " ", avant.compute_image_metrics(apres, false))
	print("VERDICT ",Time.get_ticks_msec()-_debut," ms")
	get_tree().quit()


func _cadre(i: int) -> bool:
	var v: Array = get_meta(&"cadres")[i]
	_cam.fov = v[2]
	var cible: Vector3 = _origine + v[1]
	var depuis: Vector3 = _origine + v[0]
	if i == 1:
		cible = _salle.orants[10].global_position + v[1]
		depuis = cible + v[0]
	if i == 4:
		for m in _salle.meneurs:
			m.arbre.advance(21.3)
			m.animer(Vector3.ZERO, true, 1.0 / 60.0)
	_cam.look_at_from_position(depuis, cible)
	Monde.heros.position = _cam.position - Vector3.UP * 1.55
	var h := 12.0
	if i == 5:
		h = Heure.PRIERES[&"fajr"]
	elif i == 6:
		h = Heure.PRIERES[&"isha"]
	Heure.regler(h)
	_l._tout_refaire(h)
	for j in 20:
		_l._lampes._process(0.1)
	await get_tree().process_frame
	var nom := "mos-%d.jpg" % (i+1)
	var volume := _l._salle.volume
	var vp := get_viewport()
	if i == 7:
		for j in 2:
			RenderingServer.force_draw(false, 0.0)
	for k in 2:
		_l._salle.volume = AABB() if k == 0 else volume
		if i == 3:
			_franchir(depuis, cible)
		else:
			_l._tout_refaire(h)
			_l._ouvrir_l_oeil()

		RenderingServer.force_draw(false, 0.0)
		_attente += 1
		RenderingServer.call_on_render_thread(_lire.bind(vp.get_texture().get_rid(), i*2+k))
		print(nom, " pose ", _l.pose, " lampes ",_l._lampes.allumees(),
			" tris ",vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME),
			" appels ", vp.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME),
			" textures ",RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED),
			" temps ",Time.get_ticks_msec()-_debut)
	return true


## Rejouer au même pas les deux entrées à pied, en partant de la cour.
## L'œil effectue ses vraies mesures espacées de 250 ms, sans accélérer le fondu.
func _franchir(depuis: Vector3, cible: Vector3) -> void:
	var depart := depuis + Vector3.FORWARD * 8.0
	_cam.look_at_from_position(depart, cible)
	_l._temps = 0.0
	_l._tout_refaire(Heure.heure)
	_l._ouvrir_l_oeil()
	for j in 120:
		_cam.look_at_from_position(depart.lerp(depuis, (j+1) / 120.0), cible)
		_l._physics_process(1.0/30.0)
		_l._process(1.0/30.0)


func _lire(source: RID, indice: int) -> void:
	var rd := RenderingServer.get_rendering_device()
	var texture := RenderingServer.texture_get_rd_texture(source)
	if rd.texture_get_data_async(texture, 0, _recevoir.bind(indice)) != OK:
		_echec.call_deferred("Lecture du rendu impossible")


func _recevoir(pixels: PackedByteArray, indice: int) -> void:
	_conserver.call_deferred(pixels, indice)


func _conserver(pixels: PackedByteArray, indice: int) -> void:
	if pixels.size() != TAILLE.x * TAILLE.y * 4:
		_echec("Format du rendu inattendu")
		return
	_tirages[indice] = Image.create_from_data(TAILLE.x, TAILLE.y, false, Image.FORMAT_RGBA8, pixels)
	_attente -= 1


func _moyenne(image: Image) -> float:
	var y := 0.0
	for j in range(2, image.get_height(), 4):
		for i in range(2, image.get_width(), 4):
			y += image.get_pixel(i,j).srgb_to_linear().get_luminance()
	return 16.0 * y / (image.get_width() * image.get_height())
