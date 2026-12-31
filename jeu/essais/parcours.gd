extends EssaiBase
## Un marcheur puis un cavalier parcourent la ville par ses trajets, puis les champs tout droit.
## Coincé, passé à travers un mur, tombé dans un trou, rentré dans quelqu'un : tout est compté.

const TRAJETS := 5
## La ville est l'endroit où l'on se coince : on y va bien plus.
const TRAJETS_VILLE := 24
const DUREE := 7.0

var _murs := 0
var _trous := 0
var _gens := 0
var _pas := 0
var _contacts: Array[String] = []
var _bloques: Array[String] = []
var _metres := 0.0
var _avant := Vector3.ZERO


func jouer() -> void:
	var h := Monde.heros as Heros
	if sabote:
		_saboter()
	var reperes := _reperes()
	if reperes.size() < 2:
		absent("rues de Tunis (aucun repère posé)")
	else:
		if _partie("pied"):
			await _ville(h, reperes, false)
			_bilan("à pied en ville")
		if Monde.barq and _partie("galop"):
			await _ville(h, reperes, true)
			_bilan("au galop en ville")
	if _partie("dehors"):
		await _champs(h, false)
		_bilan("en courant dehors")
		if Monde.barq:
			await _champs(h, true)
			_bilan("au galop dehors")


## PARTIE=pied, galop ou dehors : un morceau à la fois, pour les lancer côte à côte. Sans rien, tout y passe.
func _partie(nom: String) -> bool:
	return OS.get_environment("PARTIE") in ["", nom]


## Fait passer le coureur à travers un mur, au-dessus du vide et dans quelqu'un, puis fige Barq : tout doit être vu.
func _saboter() -> void:
	var m := bloc(Vector3(0, -50, 0), Vector3(6, 4, 0.1))
	var quelqu_un := Node3D.new()
	quelqu_un.add_to_group(&"passant")
	add_child(quelqu_un)
	get_tree().physics_frame.connect(func() -> void:
		var h := Monde.heros as Heros
		var qui: CharacterBody3D = Monde.barq if h.etat == Heros.Etat.EN_SELLE else h
		var t := Engine.get_physics_frames() % 60
		if t == 0:
			m.global_transform = Transform3D(qui.global_basis, qui.global_position - qui.global_basis.z * 0.6)
			quelqu_un.global_position = h.global_position - h.global_basis.z * 0.2
		elif t == 3:
			qui.global_position -= qui.global_basis.z * 1.2
		elif t == 30:
			qui.global_position.y += 8.0
		if h.etat == Heros.Etat.EN_SELLE:
			Monde.barq.set_physics_process(false))


func _reperes() -> Array[Vector3]:
	var r: Array[Vector3] = []
	for g: StringName in [&"flanerie", &"etal", &"fontaine", &"coin"]:
		for n in get_tree().get_nodes_in_group(g):
			var p := (n as Node3D).global_position
			# Le repère d'une fontaine est au milieu de l'eau : on va au bord.
			if g == &"fontaine":
				p += Vector3(2.6, 0.0, 0.0)
			if absf(p.x) < 175.0 and absf(p.z) < 155.0:
				r.append(p)
	return r


func _ville(h: Heros, reperes: Array[Vector3], a_cheval: bool) -> void:
	var carte := h.get_world_3d().navigation_map
	if NavigationServer3D.map_get_regions(carte).is_empty():
		absent("trajets en ville (aucune navigation)")
		return
	var faits := 0
	for essai in 400:
		if faits >= TRAJETS_VILLE:
			return
		var a := reperes[hasard.randi() % reperes.size()]
		var b := reperes[hasard.randi() % reperes.size()]
		if a_plat(a, b) < 20.0 or a_plat(a, b) > 70.0:
			continue
		var chemin := NavigationServer3D.map_get_path(carte, a, b, true, 2 if a_cheval else 1)
		if chemin.size() < 2:
			continue
		faits += 1
		if chemin[-1].distance_to(b) > 4.0 and not a_cheval:
			_bloques.append("repère sans accès %s" % b.round())
		if await _partir(h, chemin[0], chemin[1], a_cheval):
			await _suivre(h, chemin)
	if faits == 0:
		absent("trajets " + ("à cheval" if a_cheval else "à pied") + " (aucun chemin trouvé)")


func _partir(h: Heros, p: Vector3, vers: Vector3, a_cheval: bool) -> bool:
	lacher()
	if h.etat == Heros.Etat.EN_SELLE:
		Monde.barq.call(&"liberer")
		h.monture = null
		h._changer(Heros.Etat.A_PIED)
		await pas(2)
	var d := vers - p
	h.global_position = p + Vector3.UP * 0.15
	h.velocity = Vector3.ZERO
	h.reset_physics_interpolation()
	if a_cheval:
		var b := Monde.barq
		b.global_transform = Transform3D(Basis(Vector3.UP, atan2(-d.x, -d.z)), p + Vector3.UP * 0.15)
		b.velocity = Vector3.ZERO
		b.reset_physics_interpolation()
		# En selle d'office : la montée est jugée par pieges.gd, et ici un mur peut gêner à côté.
		h.monture = b
		b.call(&"recevoir", h)
		h._changer(Heros.Etat.EN_SELLE)
		await pas(2)
		if h.etat != Heros.Etat.EN_SELLE:
			_bloques.append("impossible de monter en %s" % p.round())
			return false
	await pas(2)
	_avant = h.global_position
	_pas = 0
	return true


func _suivre(h: Heros, chemin: PackedVector3Array) -> void:
	var i := 1
	var dernier := h.global_position
	var immobile := 0
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for t in int(DUREE * 60.0):
		await get_tree().physics_frame
		while i < chemin.size() and a_plat(h.global_position, chemin[i]) < 1.0:
			i += 1
		if i >= chemin.size():
			break
		viser(chemin[i])
		_surveiller(h)
		if t % 90 == 89:
			immobile = immobile + 1 if a_plat(dernier, h.global_position) < 0.6 else 0
			dernier = h.global_position
			if immobile >= 1:
				_bloques.append("arrêté en %s par %s" % [h.global_position.snappedf(0.1), _obstacle(h, chemin[i])])
				break
	lacher()


## Ce que le corps touche au moment où il n'avance plus, et la place qu'il reste.
func _obstacle(h: Heros, vers: Vector3) -> String:
	var c: CharacterBody3D = h.monture if h.etat == Heros.Etat.EN_SELLE else h
	var noms: Array[String] = []
	for k in c.get_slide_collision_count():
		var o := c.get_slide_collision(k).get_collider() as Node
		if o and absf(c.get_slide_collision(k).get_normal().y) < 0.6:
			var nom := "%s/%s" % [module(o), o.name]
			if nom not in noms:
				noms.append(nom)
	return "%s, cap %d°, prochain point %s à %.1f m et %+.1f m de haut" % [noms, roundi(rad_to_deg(c.rotation.y)), vers.snappedf(0.1), a_plat(c.global_position, vers), vers.y - c.global_position.y]


func _champs(h: Heros, a_cheval: bool) -> void:
	for k in TRAJETS:
		var angle := hasard.randf() * TAU
		var p := Vector3(cos(angle), 0, sin(angle)) * hasard.randf_range(240.0, 560.0)
		p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 6.0)
		var vers := p + Vector3(hasard.randf_range(-1, 1), 0, hasard.randf_range(-1, 1)).normalized() * 200.0
		if not await _partir(h, p, vers, a_cheval):
			continue
		await _droit(h, vers)


## Tout droit ; contre un obstacle, une des huit directions doit suffire à repartir.
func _droit(h: Heros, vers: Vector3) -> void:
	var dernier := h.global_position
	var fuites := 0
	viser(vers)
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for t in int(DUREE * 60.0):
		await get_tree().physics_frame
		_surveiller(h)
		if t % 60 == 59:
			if a_plat(dernier, h.global_position) < 0.5:
				fuites += 1
				h.camera.lacet += PI * 0.75
				if fuites >= 5:
					_bloques.append("pris sans issue en %s" % h.global_position.round())
					break
			else:
				fuites = 0
			dernier = h.global_position
	lacher()


func _surveiller(h: Heros) -> void:
	_pas += 1
	# Les vingt premiers pas ne comptent pas : l'essai vient de poser le joueur là, peut-être sur quelqu'un.
	var p := h.global_position
	_metres += a_plat(_avant, p)
	var haut := Vector3.UP * 0.9
	if _avant.distance_to(p) < 1.5 and _avant.distance_to(p) > 0.001 and not rayon(_avant + haut, p + haut).is_empty():
		_murs += 1
	if rayon(p + haut, p + Vector3.DOWN * 5.0).is_empty():
		_trous += 1
	for n in get_tree().get_nodes_in_group(&"passant") if _pas > 20 else []:
		var c := n as Node3D
		if c and c.is_visible_in_tree() and absf(c.global_position.y - p.y) < 1.0 and a_plat(c.global_position, p) < 0.3:
			_gens += 1
			_contacts.append("%d pas après le départ, en %s, état %s, à %.1f m/s" % [_pas, p.snappedf(0.1), c.get("etat"), h.velocity.length()])
	_avant = p


func _bilan(ou: String) -> void:
	voir("%s : rien traversé" % ou, _murs == 0, "%d pas dans un mur sur %.0f m" % [_murs, _metres])
	voir("%s : aucun trou" % ou, _trous == 0, "%d pas au-dessus du vide" % _trous)
	voir("%s : personne traversé" % ou, _gens == 0, "%d pas dans quelqu'un %s" % [_gens, "\n     ".join(_contacts.slice(0, 6))])
	voir("%s : jamais coincé" % ou, _bloques.is_empty(), "%d fois %s" % [_bloques.size(), "\n     ".join(_bloques.slice(0, 12))])
	voir("%s : on avance vraiment" % ou, _metres > 60.0, "%.0f m" % _metres)
	_murs = 0
	_trous = 0
	_gens = 0
	_contacts.clear()
	_metres = 0.0
	_bloques.clear()
