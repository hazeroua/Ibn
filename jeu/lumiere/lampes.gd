class_name Lampes
extends Node3D
## Les lampes du groupe `lampe`. Huit vraies lumières suivent le joueur, les autres ne sont qu'un halo.
## Une lumière sans ombre passe à travers les murs : chaque lampe reçoit donc une portée qui s'arrête avant
## le premier endroit caché derrière un mur, mesurée une fois au début.

const NOMBRE := 8
const TEINTE := Color("ffb066")
## La lueur des feux est déjà dans le volume `feux` : la vraie lampe ne fait que l’accent.
const ENERGIE := 1.0
const PORTEE := 10.0
const PORTEE_MINI := 1.0
const CHUTE := 1.4
## Devant le repère : une lumière dans le mur n'éclaire rien. Une lampe suspendue reste où elle est.
const ECART := 0.35
## Contourner un angle de moins que cela n'est pas traverser un mur : la vraie lumière y rebondit.
const DETOUR := 1.2
const FONDU := 0.7

## 0 éteintes, 1 allumées. Posé par lumiere.gd.
var allumage := 0.0

var _lumieres: Array[OmniLight3D] = []
var _points := PackedVector3Array()
var _portees := PackedFloat32Array()
var _voulue := PackedByteArray()
var _servie := PackedByteArray()
var _emploi := PackedInt32Array()
var _forces := PackedFloat32Array()
var _proches := PackedInt32Array()
var _distances := PackedFloat32Array()
var _attente := 0.0
var _temps := 0.0
var _rayon := PhysicsRayQueryParameters3D.new()
var _endroit := PhysicsPointQueryParameters3D.new()

@onready var _halos: MultiMeshInstance3D = $Halos


func huile(salle: AABB, poids: float) -> void:
	var feu := _halos.multimesh.mesh.surface_get_material(0) as ShaderMaterial
	var limites := Vector4(salle.position.x, salle.position.z, salle.end.x, salle.end.z)
	feu.set_shader_parameter(&"enceinte", limites)
	feu.set_shader_parameter(&"huile", poids)


func _ready() -> void:
	_rayon.collision_mask = Monde.COUCHE_DECOR
	_endroit.collision_mask = Monde.COUCHE_DECOR
	for i in NOMBRE:
		var l := OmniLight3D.new()
		l.light_color = TEINTE
		l.omni_range = PORTEE
		l.omni_attenuation = CHUTE
		l.light_specular = 0.4
		# Ces accents sans ombres ont déjà leur halo et ne doivent pas traverser les murs.
		l.light_volumetric_fog_energy = 0.0
		l.shadow_enabled = false
		l.visible = false
		add_child(l)
		_lumieres.append(l)
	_emploi.resize(NOMBRE)
	_emploi.fill(-1)
	_forces.resize(NOMBRE)
	_proches.resize(NOMBRE)
	_distances.resize(NOMBRE)
	Monde.pret.connect(recenser)
	Heure.heure_ronde.connect(_a_l_heure)


func _a_l_heure(_h: int) -> void:
	if get_tree().get_node_count_in_group(&"lampe") != _points.size():
		recenser()


## Relit les repères `lampe`. À rappeler si une ville en pose après le début.
func recenser() -> void:
	_points.clear()
	_portees.clear()
	for n in get_tree().get_nodes_in_group(&"lampe"):
		var m := n as Node3D
		if m:
			var p := m.global_position
			# Mesurée à la fabrication : des centaines de milliers de rayons, plusieurs secondes au chargement sinon.
			if m.has_meta(&"portee"):
				_points.append(p)
				_portees.append(float(m.get_meta(&"portee")))
				continue
			if not m.has_meta(&"suspendue"):
				p = _devant(p, -m.global_basis.z.normalized())
			elif _plein(p):
				p = _sortir(p)
			_points.append(p)
			_portees.append(_portee_libre(p))
	_voulue.resize(_points.size())
	_voulue.fill(0)
	_servie.resize(_points.size())
	_servie.fill(0)
	_emploi.fill(-1)
	_forces.fill(0.0)
	for l in _lumieres:
		l.visible = false
	var mm := _halos.multimesh
	mm.instance_count = _points.size()
	for i in _points.size():
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, _points[i]))
	_attente = 0.0


## Devant le repère ; s'il est trop profond ou tourné vers le mur, le premier endroit libre autour.
func _devant(p: Vector3, avant: Vector3) -> Vector3:
	for k: int in [1, 2, 3, 4, 0, -1, -2]:
		var q := p + avant * (ECART * k)
		if not _plein(q):
			return q
	return p + avant * ECART


## Une lampe que Three.js accroche au ras d'un mur peut tomber dedans : on la décolle.
func _sortir(p: Vector3) -> Vector3:
	for d: float in [0.25, 0.5, 0.8]:
		for a in 8:
			var q := p + Vector3.RIGHT.rotated(Vector3.UP, a * TAU / 8.0) * d
			if not _plein(q):
				return q
	return p


## Distance du premier endroit libre qu'un mur sépare de la lampe.
func _portee_libre(p: Vector3) -> float:
	var r := 0.5
	# Près du sol, et à hauteur d'un visage
	var pied := minf(2.2, p.y - Monde.SOL_TUNIS - 0.2)
	while r < PORTEE:
		for a in 120:
			var dir := Vector3.RIGHT.rotated(Vector3.UP, a * TAU / 120.0) * r
			for bas: float in [pied, pied - 1.4]:
				if separe(p, p + dir + Vector3.DOWN * bas):
					return r - 0.4
		r += 0.5
	return PORTEE


## Vrai si `q` est un endroit libre, caché de la lampe même en se décalant un peu.
func separe(p: Vector3, q: Vector3) -> bool:
	if _voit(p, q) or _plein(q):
		return false
	var cote := (q - p).cross(Vector3.UP).normalized() * DETOUR
	for d: Vector3 in [cote, -cote]:
		if _voit(p, p + d) and _voit(p + d, q):
			return false
		if _voit(q, q + d) and _voit(p, q + d):
			return false
	return true


func _voit(a: Vector3, b: Vector3) -> bool:
	_rayon.from = a
	_rayon.to = b
	return get_world_3d().direct_space_state.intersect_ray(_rayon).is_empty()


func _plein(q: Vector3) -> bool:
	_endroit.position = q
	return not get_world_3d().direct_space_state.intersect_point(_endroit, 1).is_empty()


func nombre() -> int:
	return _points.size()


func point(i: int) -> Vector3:
	return _points[i]


func portee(i: int) -> float:
	return _portees[i]


func allumees() -> int:
	var n := 0
	for l in _lumieres:
		n += int(l.visible)
	return n


func _process(delta: float) -> void:
	var actif := allumage > 0.002 and not _points.is_empty()
	_halos.visible = actif
	if not actif:
		for l in _lumieres:
			l.visible = false
		return
	_temps += delta
	_attente -= delta
	if _attente <= 0.0:
		_attente = 0.3
		_choisir()
	for i in NOMBRE:
		_servir(i, delta)


## Les huit plus proches. Une lampe déjà servie garde un avantage, pour ne pas hésiter entre deux.
func _choisir() -> void:
	var ici := Monde.heros.global_position if Monde.heros else Vector3.ZERO
	_proches.fill(-1)
	_distances.fill(INF)
	for i in _points.size():
		# Trop près d'une cloison mince : sa lueur est déjà dans le volume des feux, la vraie lampe traverserait.
		if _portees[i] < PORTEE_MINI:
			continue
		var d := ici.distance_squared_to(_points[i]) * (0.75 if _servie[i] else 1.0)
		if d >= _distances[NOMBRE - 1]:
			continue
		var k := NOMBRE - 1
		while k > 0 and _distances[k - 1] > d:
			_distances[k] = _distances[k - 1]
			_proches[k] = _proches[k - 1]
			k -= 1
		_distances[k] = d
		_proches[k] = i
	_voulue.fill(0)
	for i in _proches:
		if i >= 0:
			_voulue[i] = 1


func _servir(i: int, delta: float) -> void:
	var l := _lumieres[i]
	var qui := _emploi[i]
	var veut := qui >= 0 and _voulue[qui] == 1
	_forces[i] = move_toward(_forces[i], 1.0 if veut else 0.0, delta / FONDU)
	if qui >= 0 and not veut and _forces[i] <= 0.0:
		_servie[qui] = 0
		_emploi[i] = -1
		qui = -1
	if qui < 0:
		for p in _proches:
			if p >= 0 and _servie[p] == 0:
				_servie[p] = 1
				_emploi[i] = p
				l.position = _points[p]
				l.omni_range = _portees[p]
				break
	l.visible = _forces[i] > 0.0
	var vacille := 0.94 + 0.04 * sin(_temps * 7.0 + i * 1.7) + 0.02 * sin(_temps * 17.3 + i * 4.1)
	l.light_energy = ENERGIE * smoothstep(0.0, 1.0, _forces[i]) * allumage * vacille
