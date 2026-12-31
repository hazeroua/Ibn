extends Node3D
## Quatre vues de chaque foulée à 90° d'écart. Le temps simulé ne dépend pas du débit du rendu.
const ALLURES: Array[float] = [0.0, Barq.PAS, Barq.TROT, Barq.GALOP]
const DEBUT := Vector3(300, 0, 94)
const PAS := 24
const DEPART := 0.18
@onready var _b: Barq = $Barq
@onready var _h: Heros = $Heros
@onready var _c: CorpsCheval = _b.corps
@onready var _camera: Camera3D = _h.camera
var _dossier := OS.get_environment("VUES")
var _debut := Time.get_ticks_msec()
var _numero := 0
const Profil := preload("res://cheval/outils/profil.gd")
var _profil: Profil
var _sans_ecran := DisplayServer.get_name() == "headless"


func _ready() -> void:
	if _dossier.is_empty() or DirAccess.make_dir_recursive_absolute(_dossier) != OK:
		push_error("Définir VUES avec le chemin du dossier des vues de Barq.")
		get_tree().quit(1)
		return
	Heure.regler(10.0)
	Heure.set_process(false)
	_b.set_physics_process(false)
	_b._projections._hasard.seed = 1347
	_h.set_physics_process(false)
	_camera.set_process(false)
	_camera.set_process_unhandled_input(false)
	_camera.fov = 35.0
	_camera.make_current()
	_c.set_process(false)
	_b.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_h.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_c.vie.hasard.seed = 1347
	_b._poser_a(DEBUT, 0.0)
	_h.position = DEBUT + Vector3.LEFT
	_h.monture = _b
	_b.recevoir(_h)
	_h._basculer(Heros.Etat.EN_SELLE)
	if _sans_ecran:
		_profil = Profil.new()
		_b._projections.observer = _profil.jeter
		_profil.preparer(_c.os, (_h.corps as CorpsAnime).squelette)
	_filmer.call_deferred()


func _filmer() -> void:
	for v in ALLURES:
		var dt := (4.25 if v == 0.0 else 1.0 / AlluresCheval.cadence(v)) / PAS
		_c.oublier()
		_c._phase = DEPART - 1.0 / PAS if v > 0.0 else DEPART
		_c.vitesse = v
		_b._allure = v
		# Une foulée d'élan pour asseoir le cavalier, stabiliser les mèches et amorcer la poussière.
		for i in range(-PAS, 3 * PAS / 4 + 1):
			if Time.get_ticks_msec() - _debut > 55000:
				push_error("Délai du film dépassé après %d vues" % _numero)
				get_tree().quit(1)
				return
			await get_tree().process_frame
			_avancer(v, dt, i)
			if i < 0 or i % (PAS / 4) != 0:
				continue
			_numero += 1
			var fichier := _dossier.path_join("barq-%d.jpg" % _numero)
			var vue: Image
			if _sans_ecran:
				await get_tree().process_frame
				vue = _profil.dessiner(_b.global_position, v)
				_profil.projections(_b._projections._temps, _b.global_position)
			else:
				await RenderingServer.frame_post_draw
				vue = get_viewport().get_texture().get_image()
			if not vue or vue.save_jpg(fichier, 0.95) != OK:
				push_error("Écriture impossible de " + fichier)
				get_tree().quit(1)
				return
			var appuis := ""
			for j in 4:
				if _c.appuis.poses[j]:
					var libre := j == 2 and _c.vie.repos > 0.8 or j == 3 and _c.vie.repos < -0.8
					appuis += " " + String(OssatureCheval.MEMBRES[j]) + (" (pince au repos)" if libre else "")
			print("Barq %d, %.1f m/s, phase %.3f,%s" % [_numero, v, _c.phase_vue, " suspension" if appuis.is_empty() else appuis])
	print("16 vues en %.2f s" % ((Time.get_ticks_msec() - _debut) * 0.001))
	get_tree().quit()


func _avancer(v: float, dt: float, i: int) -> void:
	var p := DEBUT + Vector3.FORWARD * (v * dt * i)
	p.y = Monde.hauteur(p.x, p.z)
	_b.global_position = p
	var devant := Monde.hauteur(p.x, p.z - 0.5)
	var derriere := Monde.hauteur(p.x, p.z + 0.5)
	_c.rotation.x = atan(devant - derriere)
	for j in 4:
		var q := _c.appuis.pinces[j]
		_c.appuis.sols[j] = Monde.hauteur(q.x, q.z) if i > -PAS else p.y
		_c.appuis.normales[j] = _c.basis.y
	_c.avancer(v, dt)
	_c._phase_avant = _c._phase
	_c._process(dt)
	_b._projections.set_process(false)
	_b._projections._process(dt)
	_b.selle.transform = _c.transform * _c.assise()
	_h.global_transform = _b.selle.global_transform
	(_h.corps as CorpsAnime).animer(Vector3.FORWARD * v, true, dt)
	_camera.global_transform = Transform3D(Basis(Vector3.UP, PI * 0.5), p + Vector3(5, 1.26, -0.07))
