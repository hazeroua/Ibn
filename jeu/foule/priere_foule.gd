class_name PriereFoule
extends Node3D
## La prière à la Zitouna : des gens quittent leur place, se rangent, prient ensemble, puis repartent.
## La salle est pleine sans rien coûter : quelques meneurs sont animés, les autres orants portent leur propre visage
## et leurs propres habits mais suivent le squelette d'un meneur. Tous prient du même geste, comme en vrai.

enum Temps { RIEN, APPEL, PRIE, APRES }

const ORANTS := 54
## Rangs serrés derrière l'imam plutôt qu'étirés d'un mur à l'autre.
const DEMI_LARGEUR := 6.6
## Une suite de gestes, debout à debout (la durée du geste `priere` de corps).
const SUITE := 40.0
const SUITES := 2
const ATTENTE_MIN := 25.0
const ATTENTE_MAX := 85.0

var temps := Temps.RIEN
var places: Array[Transform3D] = []
var orants: Array[StaticBody3D] = []
var meneurs: Array[CorpsAnime] = []
var salle := Vector3.INF
var nattes := -INF
var gens: Array[PassantFoule] = []
## Pour les mesures.
var appeles := 0
var arrives := 0

var foule: Foule
var _clef: Dictionary[StringName, CorpsAnime] = {}
var _poses: Array[bool] = []
var _depuis := 0.0
var _tours := 0
var _suivant := 0
var _decalage := 0
var _protections := PackedByteArray()
var _reserve := BoxShape3D.new()
var _lieu := ShapeCast3D.new()
var _limites := PackedVector2Array()
var _ilots: Array[Rect2] = []
var _cadre := Transform3D.IDENTITY
var _modifier := true

# L'espace nécessaire pour se prosterner ne sert qu'à sonder une place.
# Aucun solide devant les fidèles. Pour la marche on regroupe les rangs
# contigus et on longe leur bord, en gardant les passages entre deux îlots.
func _contours() -> void:
	_modifier = false
	_ilots.clear()
	var devant := 1.52 if temps==Temps.PRIE else .44
	for i in _protections.size():
		if not _protections[i]:
			continue
		var r := Rect2(_limites[i]-Vector2(.44,devant),Vector2(.88,devant+.4))
		var j := 0
		while j<_ilots.size():
			if r.grow(.76).intersects(_ilots[j]):
				r = r.merge(_ilots[j])
				_ilots.remove_at(j)
				j = 0
			else:
				j += 1
		_ilots.append(r)

func freiner(p: Vector3, v: Vector3, frein: float) -> Vector3:
	if temps==Temps.RIEN or p.distance_squared_to(salle)>625 or v.is_zero_approx():
		return v
	var relatif := _cadre*p
	if absf(relatif.y)>1.85:
		return v
	if _modifier:
		_contours()
	var ici := Vector2(relatif.x,relatif.z)
	var local := _cadre.basis*v
	var marche := Vector2(local.x,local.z)
	for r in _ilots:
		if not r.grow(2.6).has_point(ici):
			continue
		var bord := ici.clamp(r.position,r.end)
		var ecart := ici-bord
		var d := ecart.length()
		var cote := ici-r.get_center()
		var n := ecart.normalized()
		if d<.001:
			# Un rang a pu se former près d'un joueur arrêté. Laisser
			# toute sortie libre et guider vers le bord le plus proche.
			var marge := r.size*.5-cote.abs()
			n = Vector2.RIGHT*signf(cote.x) if marge.x<marge.y else Vector2.DOWN*signf(cote.y)
			if n==Vector2.ZERO:
				n = Vector2.RIGHT
		var vers := -marche.dot(n)
		if vers<=0:
			continue
		var tangent := n.orthogonal()
		var lateral := marche.dot(tangent)
		var sens := signf(lateral) if absf(lateral)>.18 else signf(cote.dot(tangent))
		if sens==0:
			sens = 1
		var dist := maxf(0,d-.34)
		var vitesse := marche.length()
		var plafond := minf(sqrt(2*frein*dist),dist*5)
		var fraction := 1-smoothstep(.0,.85+minf(1.25,vers*.28),dist)
		var longe := minf(1.65,vitesse*.82)*fraction
		# Une diagonale naturelle et un pas ralenti au lieu d'un arrêt.
		marche = tangent*sens*maxf(absf(lateral),longe)-n*minf(vers,plafond)
		marche = marche.limit_length(vitesse)
	return _cadre.basis.transposed()*Vector3(marche.x,local.y,marche.y)


func disponible(p: Vector3, cap: float, sauf: PassantFoule = null) -> bool:
	_lieu.global_transform = Transform3D(Basis(Vector3.UP,cap),p).translated_local(Vector3(0,0.87,-0.5))
	if sauf:
		_lieu.add_exception(sauf)
	_lieu.force_shapecast_update()
	if sauf:
		_lieu.remove_exception(sauf)
	for i in _lieu.get_collision_count():
		var corps := _lieu.get_collider(i) as Node
		if corps and not corps.is_in_group(&"orant") and not (corps is PassantFoule and corps.protege()):
			return false
	return true

func proteger(i: int, t: Transform3D) -> void:
	var centre := _cadre*t.origin
	_protections[i] = 1
	_limites[i] = Vector2(centre.x,centre.z)
	_modifier = true

func preparer(f: Foule, rangs: Array[Transform3D] = []) -> void:
	foule = f
	_reserve.size = Vector3(1.18,1.52,2.3)
	_lieu.max_results = 48
	_lieu.shape = _reserve
	_lieu.collision_mask = Monde.COUCHE_HEROS | Monde.COUCHE_BETES | Monde.COUCHE_PASSANTS
	_lieu.target_position = Vector3.ZERO
	_lieu.enabled = false
	add_child(_lieu)
	if not rangs.is_empty():
		places.assign(rangs)
		salle = rangs[0].origin
		_preparer_protections(places.size())
		return
	var l: Array[Node3D] = []
	for n in get_tree().get_nodes_in_group(&"priere"):
		l.append(n as Node3D)
	if l.is_empty():
		return
	var axe := l[0].global_position.x
	for n in l:
		if n.get_meta(&"imam", false):
			axe = n.global_position.x
	l = l.filter(func(n: Node3D) -> bool: return absf(n.global_position.x - axe) < DEMI_LARGEUR)
	l.sort_custom(func(a: Node3D, b: Node3D) -> bool:
		var ra := int(a.get_meta(&"rang", 99))
		var rb := int(b.get_meta(&"rang", 99))
		return ra < rb if ra != rb else absf(a.global_position.x - axe) < absf(b.global_position.x - axe))
	for n in l:
		# Personne n'est au cordeau : quelques centimètres et un ou deux degrés.
		var t := n.global_transform.rotated_local(Vector3.UP, randf_range(-0.03, 0.03))
		places.append(t.translated(Vector3(randf_range(-0.04, 0.04), 0.0, randf_range(-0.06, 0.06))))
	salle = places[mini(places.size() - 1, 40)].origin
	_preparer_protections(mini(ORANTS+Foule.RESERVE,places.size()))
	for i in mini(ORANTS, places.size()):
		_fabriquer(i)
	f.add_child(preload("res://corps/naturel/dechaussement.gd").new())


func _preparer_protections(nombre: int) -> void:
	_protections.resize(nombre)
	_limites.resize(nombre)
	if nombre:
		_cadre = places[0].affine_inverse()

## Toujours par la fabrique : on garde la personne, et on lui prête le squelette d'un meneur de même carrure.
func _fabriquer(i: int) -> void:
	var options := {"femme": false, "age": &"vieux"} if i == 0 else {"femme": false, "age": 40 if i % 3 else 24}
	var c := preload("res://corps/couture/personne.gd").passant(500 + i, options) as CorpsAnime
	# Le support des paumes dépend aussi de la coupe du giron.
	var qui := StringName(str(c.get_meta(&"couture"),"/",c.get_meta(&"dessus","")))
	var o := StaticBody3D.new()
	o.collision_layer = 0
	o.collision_mask = 0
	o.visible = false
	o.add_to_group(&"orant")
	var f := CollisionShape3D.new()
	var k := CapsuleShape3D.new()
	k.radius = 0.25
	k.height = 1.5
	f.shape = k
	f.position.y = 0.77
	o.add_child(f)
	add_child(o)
	if _clef.has(qui):
		var os := _clef[qui].squelette
		for nom: NodePath in [^"Squelette/Chair", ^"Squelette/Habit"]:
			var m := c.get_node(nom) as MeshInstance3D
			m.owner = null
			m.get_parent().remove_child(m)
			m.scale = Vector3.ONE * c.echelle
			o.add_child(m)
			m.skeleton = m.get_path_to(os)
			if nom == ^"Squelette/Chair" and not c.get_node(^"Squelette/Habit").visible:
				_clef[qui].partager_appuis(m)
		c.free()
	else:
		c.phase = 0.0
		preload("res://foule/gestes/donnees/foulee.gd").installer(c)
		o.add_child(c)
		preload("res://corps/naturel/relais.gd").new().installer(c)
		_clef[qui] = c
		meneurs.append(c)
	orants.append(o)
	_poses.append(false)


func _physics_process(delta: float) -> void:
	if temps == Temps.RIEN:
		return
	_depuis += delta
	for m in meneurs:
		m.animer(Vector3.ZERO, true, delta)
	match temps:
		Temps.APPEL:
			_emplir()
			if _depuis > ATTENTE_MAX or (_depuis > ATTENTE_MIN and arrives >= ceili(gens.size() * 0.9)):
				temps = Temps.PRIE
				_depuis = 0.0
				_tours = 0
				_prier()
		Temps.PRIE:
			_emplir()
			if _depuis >= SUITE:
				_depuis -= SUITE
				_tours += 1
				if _tours >= SUITES:
					_finir()
				else:
					_prier()
		Temps.APRES:
			_vider()


func appeler(l: Array[PassantFoule]) -> void:
	if temps != Temps.RIEN or places.is_empty():
		return
	temps = Temps.APPEL
	_depuis = 0.0
	arrives = 0
	gens.clear()
	# Le joueur est déjà dans la salle : les premiers rangs reviennent à ceux qu'il verra entrer.
	var dedans := Monde.heros.global_position.distance_to(salle) < 20.0
	_decalage = l.size() if dedans else 0
	var premier := 0 if dedans else orants.size()
	for p in l:
		if premier + gens.size() >= places.size():
			break
		p.appele = true
		p.recueillir()
		p.attente = randf_range(1.0, 14.0)
		p.set_meta(&"rang", premier + gens.size())
		gens.append(p)
	appeles = gens.size()


## Où va cette personne une fois appelée.
func rang_de(p: PassantFoule) -> Transform3D:
	return places[int(p.get_meta(&"rang"))]


func _emplir() -> void:
	if orants.is_empty():
		return
	for essai in 3:
		_suivant = (_suivant + 1) % orants.size()
		var ou := _suivant + _decalage
		if _poses[_suivant] or ou >= places.size():
			continue
		var t := places[ou]
		if ou>=_protections.size() or not disponible(t.origin,t.basis.get_euler().y) or t.origin.distance_to(Monde.heros.global_position) < 3.0 or foule.vu(t.origin):
			continue
		# Posé au sol de la salle, et seulement là où l'on ne regarde pas.
		var o := orants[_suivant]
		t.origin.y = maxf(nattes,Monde.sol_sous(t.origin,1.,2.))
		o.global_transform = t
		o.reset_physics_interpolation()
		o.visible = true
		o.collision_layer = Monde.COUCHE_PASSANTS
		proteger(ou,t)
		_poses[_suivant] = true
		foule.apparu.emit(o)


func compter_arrives() -> void:
	arrives = 0
	for p in gens:
		if p.etat == PassantFoule.Etat.RANG:
			arrives += 1


func presents() -> int:
	return _poses.count(true) + arrives if temps != Temps.RIEN else 0


## Tous au même instant ; un retardataire attend debout le début de la suite d'après.
func _prier() -> void:
	_modifier = true
	for m in meneurs:
		m.prier()
	for p in gens:
		if p.etat == PassantFoule.Etat.RANG:
			p.corps.prier()


func _finir() -> void:
	_modifier = true
	temps = Temps.APRES
	for m in meneurs:
		m.poser(&"assis")
	for p in gens:
		p.appele = false
		if p.etat!=PassantFoule.Etat.RANG:
			liberer_place(p)
		if p.etat == PassantFoule.Etat.RANG:
			p.poser(&"assis")
			p.attente = randf_range(3.0, 25.0)
	foule.liberer(gens)


## Les autres restent assis un moment ; ils ne sont plus là quand on revient.
func liberer_place(p: PassantFoule) -> void:
	_protections[int(p.get_meta(&"rang"))] = 0
	_modifier = true

func _vider() -> void:
	if not orants.is_empty():
		_suivant = (_suivant + 1) % orants.size()
		var o := orants[_suivant]
		if _poses[_suivant] and not foule.vu(o.global_position):
			foule.disparu.emit(o)
			o.visible = false
			o.collision_layer = 0
			_protections[_suivant+_decalage] = 0
			_modifier = true
			_poses[_suivant] = false
	if not _poses.has(true):
		temps = Temps.RIEN
		gens.clear()
		for m in meneurs:
			m.poser(&"debout")


func retirer(p: PassantFoule) -> void:
	if p in gens or p.etat == PassantFoule.Etat.RANG:
		liberer_place(p)
		gens.erase(p)