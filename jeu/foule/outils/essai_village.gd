extends Node3D
## node outils/godot.mjs lancer res://foule/outils/essai_village.tscn 200
const Principal := preload("res://principal/principal.tscn")
const Piste := preload("res://terre/outils/piste.gd")
const Abri := preload("res://foule/abri.gd")
var _jeu: Node3D
var _foule: Foule
var _route := Piste.new()
var _erreurs := 0
var _prise: Camera3D
var _apparitions := 0
var _portee := 0.0
var _temoin := "--temoin-foule" in OS.get_cmdline_user_args()

var bref := "--bref" in OS.get_cmdline_user_args()

func _ready() -> void:
	_jouer.call_deferred()

func _jouer() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(9.0)
	_jeu = Principal.instantiate()
	add_child(_jeu)
	await Monde.pret
	_foule = _jeu.get_node(^"Foule")
	_foule.hameaux._hasard.seed = 1347
	_foule.apparu.connect(_apparu)
	_prise = Camera3D.new()
	add_child(_prise)
	if "--route-foule" in OS.get_cmdline_user_args():
		await _route_et_barq()
		get_tree().quit(int(_erreurs > 0))
		return
	var octets := 0
	for chemin in ["res://corps/donnees/tissages.res", "res://corps/donnees/sillons.res"]:
		var planches := load(chemin) as Planches
		for i in planches.images:
			octets += i.get_data().size()
	print("Textures partagées des corps, Mio : ", octets/1048576.0)
	await _pas(180)
	await _mesure("Tunis")
	if not _temoin:
		await _details(false)
	await _placer(_route.centre, PI / 2)
	_voir_ciel()
	await _pas(420)
	await _mesure("village")
	if not _temoin:
		await _details(true)
		var premiere := _distribution()
		await _village()
		await _route_et_barq()
		Heure.regler(9.0)
		await _placer(_route.centre, PI / 2)
		_voir_ciel()
		await _pas(250)
		var retour := _distribution()
		var complet := _foule.hameaux.lieu!=null and retour.size()==_foule.hameaux.lieu.effectif
		_verifier("nouveau tirage au retour", complet and retour.size() >= 10 and retour.size() <= 14 and retour != premiere)
		print("Entrées en vue ", _apparitions, ", portée maximale ", _portee, " m")
		_verifier("portée et apparition", _apparitions == 0 and _portee <= 90.0)
		_ordres_du_matin()
	print("VERDICT village ", "OK" if _erreurs==0 else "ÉCHEC", " ", _erreurs, " écart(s)")
	get_tree().quit(int(_erreurs > 0))

## Bloquer les déplacements et les horaires pendant les trois coupes.
## Le premier dessin doit être juste, sans attendre la prochaine animation.
func _details(village: bool) -> void:
	var lieu := "village" if village else "rue"
	var cible: PassantFoule
	for p in _foule.gens:
		if p.local==village and p.is_visible_in_tree() and p.etat!=PassantFoule.Etat.RESERVE:
			cible = p
			break
	_verifier("passant témoin "+lieu,cible!=null)
	if not cible:
		return
	var ancienne := get_viewport().get_camera_3d()
	var plan := Camera3D.new()
	add_child(plan)
	var c := cible.corps
	var chair := c.squelette.get_node(^"Chair") as MeshInstance3D
	var habit := c.squelette.get_node(^"Habit") as MeshInstance3D
	var base := c._source_proche
	var niveaux: Array = base.get_meta(&"niveaux")
	if not village:
		var identites := 0
		for p in _foule.gens:
			identites += int(p.coiffe==p.corps._source_proche.get_meta(&"coiffe",&""))
		_verifier("coiffes individuelles de la réserve",identites==_foule.gens.size())
	get_tree().paused = true
	plan.global_position = c.global_position+Vector3.BACK*48
	plan.make_current()
	await get_tree().process_frame
	await get_tree().process_frame
	_verifier("plan lointain "+lieu,habit.mesh==niveaux[6])
	plan.global_position = c.global_position+Vector3(0,1.45,2.5)
	await get_tree().process_frame
	_verifier("approche "+lieu,chair.is_visible_in_tree() and chair.mesh==base and habit.is_visible_in_tree() and habit.mesh==niveaux[0])
	plan.global_position += Vector3.BACK*48
	await get_tree().process_frame
	_prise.global_position = c.global_position+Vector3(0,1.4,2.5)
	_prise.make_current()
	await get_tree().process_frame
	_verifier("nouvelle caméra "+lieu,chair.is_visible_in_tree() and chair.mesh==base and habit.is_visible_in_tree() and habit.mesh==niveaux[0])
	if village:
		_voir_ciel()
	ancienne.make_current()
	plan.free()
	get_tree().paused = false

func _distribution() -> PackedInt32Array:
	var numeros := PackedInt32Array()
	var l := _foule.hameaux.lieu
	if l:
		for poste in l.postes:
			for p in poste.gens:
				if p and p.local and p.visible:
					numeros.append(p.numero)
	return numeros

func _placer(p: Vector2, lacet := 0.0) -> void:
	await get_tree().physics_frame
	var h := Monde.heros as Heros
	h.placer(Vector3(p.x, 0, p.y), lacet)
	h.camera.rejoindre(lacet)
	_jeu.call(&"_placer_barq", Vector3(p.x+5, 0, p.y+4))

func _pas(n: int) -> void:
	for i in n:
		await get_tree().physics_frame

func _mesure(nom: String) -> void:
	var temps := PackedInt32Array()
	var precedent := _foule.total_us
	for i in 180:
		await get_tree().physics_frame
		temps.append(_foule.total_us-precedent)
		precedent = _foule.total_us
	var poses := 0
	for p in _foule.gens:
		poses += int(p.visible)
	temps.sort()
	var mailles := Vector2i.ZERO
	for p in _foule.gens:
		if p.visible and p.global_position.distance_squared_to(Monde.heros.global_position) < 8100:
			mailles += _poids(p)
	for n in _foule.get_children():
		if n is Abri and n.global_position.distance_squared_to(Monde.heros.global_position) < 8100:
			mailles += _poids(n)
	print(nom, " corps réserve/visibles ", _foule.gens.size(), "/", poses,
		", CPU foule µs/pas médiane/p90 ", temps[90]/2.0, "/", temps[162]/2.0,
		", triangles/appels soumis avant frustum ", mailles, ", textures propres aux postes 0 Mio")

func _poids(n: Node) -> Vector2i:
	if n is Node3D and not n.is_visible_in_tree():
		return Vector2i.ZERO
	var poids := Vector2i.ZERO
	if n is MeshInstance3D and n.mesh:
		var m: Mesh = n.mesh
		for i in m.get_surface_count():
			var a := m.surface_get_arrays(i)
			var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
			var sommets: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
			@warning_ignore("integer_division")
			poids += Vector2i((indices.size() if not indices.is_empty() else sommets.size())/3, 1)
	for fils in n.get_children():
		poids += _poids(fils)
	return poids

func _voir_ciel() -> void:
	var o := Monde.heros.global_position + Vector3.UP*2.7
	_prise.look_at_from_position(o, o + Vector3(0, 5, 0.1))
	_prise.make_current()

func _apparu(n: Node3D) -> void:
	if n is PassantFoule and n.local:
		_apparitions += int(_foule.protege(n.global_position))
		_portee = maxf(_portee, n.global_position.distance_to(Monde.heros.global_position))

func _verifier(quoi: String, bon: bool) -> void:
	_erreurs += int(not bon)
	print(quoi, " : ", "oui" if bon else "écart")

func _village() -> void:
	var l := _foule.hameaux.lieu
	if not l:
		_verifier("données de lieu", false)
		return
	var carte := get_world_3d().navigation_map
	var sol := Monde.heros.global_position
	var r := 0
	for poste in l.postes:
		for p in poste.place.postes:
			var q := _foule._au_sol(p)
			var chemin := NavigationServer3D.map_get_path(carte, sol, p, true, 1)
			var dernier := chemin[-1] if not chemin.is_empty() else Vector3.INF
			var sain := q.is_finite() and _foule._tient(q) and dernier.distance_to(p) < 2.4
			print(poste.options[&"nom"], " ", q, " volume ", q.is_finite() and _foule._tient(q), " nav ", dernier.distance_to(p))
			if poste.options[&"nom"] == &"banc":
				Heure.regler(13)
				var tete := q + Vector3.UP*1.12
				_verifier("banc ombragé à 13 h", not _foule.attention.libre(tete, tete + Heure.direction_soleil()*30))
			r += int(not sain)
	_verifier("postes atteignables et dégagés", r == 0)
	for heure: float in [9.0, 13.0, 16.0, 17.0, 18.25, 20.0, 22.0]:
		Heure.regler(heure)
		await _pas(210)
		var n := 0
		for poste in l.postes:
			for p in poste.gens:
				n += int(p != null and p.local and p.visible)
		print("À ", heure, " h, effectif ", n, "/", l.effectif)
		_verifier("effectif horaire", n == l.effectif and (n >= 10 and n <= 14 if heure in [9.0,16.0,17.0] else n >= 1 and n <= 6))
	Heure.regler(14.9)
	await _pas(350)
	Heure.priere.emit(&"asr")
	if bref:
		# Même durée de prière. La route et le galop restent à 60 Hz.
		Engine.physics_ticks_per_second = 24
		await _pas(2120)
		Engine.physics_ticks_per_second = 60
	else:
		await _pas(5300)
	var salle: PriereFoule = l.priere
	if not salle:
		_verifier("oratoire", false)
		return
	print("Prière appelés/arrivés ", salle.appeles, "/", salle.arrives)
	for p in salle.gens:
		print("orant ", p.etat, " position ", p.position, " cible ", p.agent.target_position, " différence ", p.position.distance_to(p.poste))
	var qibla := true
	for p in salle.gens:
		if p.etat == PassantFoule.Etat.RANG:
			qibla = qibla and absf(angle_difference(p.rotation.y, _route.lieu.priere().basis.get_euler().y)) < 0.045
	_verifier("oratoire, qibla et occupations maintenues", salle.temps == PriereFoule.Temps.PRIE and salle.arrives >= 2 and salle.arrives < l.effectif and qibla)

## La durée du chargement peut décaler le premier poste servi. Rejouer
## tous les départs avec le même tirage et le vrai filtre anti-sosies.
## À faire en dernier, car chaque départ vide et remplit la réserve.
func _ordres_du_matin() -> void:
	var h := _foule.hameaux
	var lieu := h.lieu
	if not lieu:
		_verifier("retour au village",false)
		return
	var complets := 0
	for debut in lieu.ordre.size():
		for p in _foule.gens:
			if p.etat!=PassantFoule.Etat.RESERVE:
				h._ranger(p)
		for poste in lieu.postes:
			poste.dernier.fill(-1)
			poste.reprises.fill(0.)
		lieu.ordre.assign(lieu.postes)
		h._hasard.seed = 1347
		lieu.bande = -1
		# Même fenêtre de 210 pas qu'au contrôle horaire.
		for i in 35:
			h._tour = 6*(i+debut)
			h._peupler_lieu()
		if _distribution().size()==lieu.effectif:
			complets += 1
		else:
			for poste in lieu.postes:
				if poste.voulu and poste.gens.has(null):
					print("Départ ",debut," poste vide ",poste.options[&"nom"])
	_verifier("effectif à 9 h pour les %d départs" % lieu.ordre.size(),complets==lieu.ordre.size() and complets>0)

func _route_et_barq() -> void:
	var s := _route.longueur*0.52
	await _placer(_route.point(s, 12.0))
	_voir_ciel()
	await _pas(160)
	var n := 0
	var p: PassantFoule
	var direction := 1.0
	var plus_pres := INF
	for r in _foule.hameaux.rencontres:
		if r.p:
			n += 1
			var d: float = r.p.global_position.distance_squared_to(Monde.heros.global_position)
			if d < plus_pres:
				plus_pres = d
				p = r.p
				direction = r.sens
	_verifier("route, deux à quatre", n >= 2 and n <= 4)
	if not p:
		return
	var b := Monde.barq as Barq
	var q := p.global_position
	var u := _route.projection(Vector2(q.x,q.z))
	var tangente := _route.tangente(u.x)*direction
	var axe := Vector3(tangente.x,0,tangente.y)
	await get_tree().physics_frame
	var depart := _route.point(u.x-direction*13.0, u.y)
	_jeu.call(&"_placer_barq", Vector3(depart.x,0,depart.y))
	b.rotation.y = atan2(-axe.x,-axe.z)
	b.reset_physics_interpolation()
	b.cavalier = Monde.heros as Heros
	b._allure = 8.5
	b.conduire(axe, true, false)
	var choc := false
	var vu := false
	var ecart := 0.0
	var croisement := false
	var vitesse := 0.0
	var travers := Vector3(-axe.z,0,axe.x)
	for i in 360:
		await get_tree().physics_frame
		var ici := Vector2(b.position.x,b.position.z)
		var projection := _route.projection(ici)
		var devant := _route.point(projection.x+direction*7.0, u.y)
		var a := ici.direction_to(devant)
		b.conduire(Vector3(a.x,0,a.y), true, false)
		vitesse = maxf(vitesse, b.velocity.length())
		vu = vu or p.s_ecarte()
		if vu:
			ecart = maxf(ecart, absf(travers.dot(p.global_position-q)))
		croisement = croisement or (b.global_position-p.global_position).dot(axe) > 0.5
		for k in b.get_slide_collision_count():
			choc = choc or b.get_slide_collision(k).get_collider() == p
		if croisement and vu:
			break
	b.cavalier = null
	print("Galop Barq, atteint/écart/contact/vitesse ", croisement, "/", snappedf(ecart,0.01), " m/", choc, "/", vitesse)
	print("Trajet cheval ", b.position, " et passant ", p.position, " depuis ", depart, " et ", q)
	_verifier("croisement galop", vu and croisement and not choc)
