extends Node3D
## Ouvrir cette scène seule avec VUES dans l'environnement.
## Sans fenêtre, la même suite de cadres tourne sans lire de pixels.
const Principal := preload("res://principal/principal.tscn")
const Estive := preload("res://terre/estive.gd")
var dossier := OS.get_environment("VUES")
var sans_image := DisplayServer.get_name() == "headless"
var depart := Time.get_ticks_msec()
var echec := false
var chambre: Camera3D
var estive: Estive


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if not sans_image and (dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier) != OK):
		push_error("Dossier VUES absent ou inaccessible.")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - depart > 39000:
		push_error("Délai de prise de vues dépassé.")
		get_tree().quit(1)


func _prendre() -> void:
	var jeu := Principal.instantiate()
	jeu.set(&"reportage", true)
	Heure.set_process(false)
	Heure.regler(10.0)
	add_child(jeu)
	await Monde.pret
	await get_tree().process_frame
	var menu := jeu.get_node(^"Menu") as Menu
	menu.jouer()
	menu.veille.fermer()
	estive = jeu.get_node(^"Terre/Estive") as Estive
	chambre = Camera3D.new()
	chambre.far = 4500.0
	chambre.near = 0.045
	chambre.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(chambre)
	chambre.make_current()
	Monde.camera = chambre
	var lac := estive._troupeaux[1].global_position
	var brebis := _pose(3, 3)
	var chevre := _pose(4, 1)
	await _vue(1, lac + Vector3.UP * 0.58, Vector3(0.01, 0.16, 1), 6, 54)
	await _vue(2, brebis * Vector3(0, 0.5, 0.07), -brebis.basis.x + 0.08 * Vector3.UP, 2, 35)
	await _vue(3, brebis * Vector3(0, 0.85, 0.53), -brebis.basis.x + 0.74 * brebis.basis.z, 1, 31)
	await _vue(4, chevre * Vector3(0, 0.56, 0.08), chevre.basis.x + 0.38 * chevre.basis.z, 2, 39)
	# Pendant la veille, le chien est assis sur la tangente, tête tournée vers les brebis.
	estive._temps = 0.0
	estive._ronde(1, 6.7)
	var chien := _pose(5, 0)
	await _vue(5, chien * Vector3(0, 0.45, -0.081), chien.basis.x + 0.47 * chien.basis.z + Vector3.UP * 0.12, 2, 32)
	Heure.regler(17.5)
	await _vue(6, lac + Vector3.UP * 0.55, Vector3(1, 0.23, -0.18), 6, 55)
	Heure.regler(10.0)
	# Instant debout, avant que les postérieurs reviennent sous le bassin.
	estive.set_process(false)
	estive._ronde(1, 0.0)
	chien = _pose(5, 0)
	await _vue(7, chien * Vector3(0, 0.45, -0.105), chien.basis.x, 2, 34)
	var mere := _pose(3, 1)
	var petit := _pose(3, 2)
	var axe := petit.origin - mere.origin
	var profil := axe.cross(Vector3.UP).normalized()
	if profil.dot(mere.basis.z) < 0:
		profil = -profil
	var milieu := (mere.origin + petit.origin) * 0.5 + Vector3.UP * 0.49
	await _vue(8, milieu, profil + 0.17 * Vector3.UP + 0.19 * axe.normalized(), 2.5, 33)
	estive.set_process(true)
	if "--bilan" in OS.get_cmdline_user_args():
		_bilan(estive)
	print("Photos bêtes en ", Time.get_ticks_msec() - depart, " ms, ", "sans pixels" if sans_image else dossier)
	get_tree().quit(int(echec))


func _pose(lot: int, rang: int) -> Transform3D:
	var l := estive._betes[lot]
	return l.global_transform * l.poses[rang]


func _vue(numero: int, cible: Vector3, direction: Vector3, distance: float, angle: float) -> void:
	await get_tree().physics_frame
	var oeil := cible + distance * direction.normalized()
	# L'approche réelle du témoin fait relever les têtes. Il reste derrière l'objectif.
	var h := Monde.heros as Heros
	h.placer(oeil + direction.normalized() * 0.39, atan2(direction.x, direction.z))
	chambre.fov = angle
	chambre.look_at_from_position(oeil, cible)
	chambre.make_current()
	await get_tree().create_timer(0.72 if numero == 1 or numero == 6 else 0.38, true, false, true).timeout
	await get_tree().process_frame
	var valide := chambre.is_current() and estive._troupeaux[1].visible and absf(oeil.distance_to(cible) - distance) < 0.002
	valide = valide and chambre.global_position.y > Monde.hauteur(oeil.x, oeil.z) + 0.1
	valide = valide and is_equal_approx(Heure.heure, 17.5 if numero == 6 else 10.0)
	print("Photo ", numero, " à ", Heure.heure, " h, ", distance, " m, cadre ", valide)
	echec = echec or not valide
	if not sans_image:
		await RenderingServer.frame_post_draw
		var chemin := dossier.path_join("betes-%d.jpg" % numero)
		var image := get_viewport().get_texture().get_image()
		if image == null or image.is_empty() or image.save_jpg(chemin, 0.96) != OK:
			push_error("Prise impossible " + chemin)
			echec = true


func _bilan(e: Estive) -> void:
	var p := e._troupeaux[1].position + Vector3(0, 1, 5)
	for m in e._catalogue.betes:
		print(m.surface_get_array_index_len(0) / 3, " triangles ", m.surface_get_array_len(0), " sommets")
	var reglages := e._matieres[0].shader.get_shader_uniform_list()
	print("Réglages du nuanceur ", reglages.size())
	echec = echec or reglages.is_empty()
	var temps: Array[float] = []
	for k in 21:
		var t := Time.get_ticks_usec()
		for j in 300:
			e.suivre(p, p)
			e._process(1.0 / 60.0)
			e._physics_process(1.0 / 60.0)
		temps.append((Time.get_ticks_usec() - t) / 300.0)
	temps.sort()
	print("µs suivi et physique ", temps[10], " p90 ", temps[18])
	_appuis(e)


# Recomposer les quatre points de contact dans le monde, en utilisant les
# corrections envoyées au nuanceur. Hors de l'appui, la patte est en l'air.
func _appuis(e: Estive) -> void:
	var precedent := PackedVector3Array()
	precedent.resize(4)
	var ecart := 0.0
	var glissement := 0.0
	var nombre := 0
	for i in 2:
		var lot := e._betes[3 * i + 2]
		for k in 540:
			var phase := 2.0 + k / 30.0
			e._ronde(i, Estive.REPOS + phase * Estive.PERIODE)
			for j in 4:
				var decalage := 0.0 if j == 0 or j == 3 else 0.5
				var fraction := fposmod(phase + decalage, 1.0)
				if fraction >= 0.49:
					continue
				var valeur: Variant = lot.get_instance_shader_parameter(Estive.PATTES[j])
				if valeur == null:
					push_error("Empreinte du chien absente.")
					echec = true
					return
				var delta: Vector4 = valeur
				var pied: Vector3 = lot.global_transform * (Estive.EMPREINTES[j] + Vector3(delta.x, delta.y, delta.z))
				if fraction > 0.02:
					glissement = maxf(glissement, pied.distance_to(precedent[j]))
				ecart = maxf(ecart, absf(pied.y - Monde.hauteur(pied.x, pied.z)))
				precedent[j] = pied
				nombre += 1
	print(nombre, " appuis au trot, écart et glissement maxi en mm ", ecart * 1000, " / ", glissement * 1000)
	echec = echec or maxf(ecart, glissement) > 0.001
