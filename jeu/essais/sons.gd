extends EssaiBase
## Douze sons au plus, de vrais enregistrements, chacun près de sa cause ; l'appel à la prière reste intact.

const SONS_MAX := 12
const PRES := 4.0
## Empreinte de l'enregistrement de Marrakech tel qu'il a été reçu.
const ADHAN := "marrakech"
const EMPREINTE := "1a47d3ceb2064d2e2191c9dcbcf6c0a072160df546af00f504750de195be3b4a"

var _causes: Array[Node3D] = []
var _plantes := PlantesEssai.lieux()


func jouer() -> void:
	if sabote:
		_saboter()
	if tous(get_tree().root, &"AudioStreamPlayer3D").is_empty() and tous(get_tree().root, &"AudioStreamPlayer").is_empty():
		absent("sons (aucun lecteur)")
		return
	var pire := 0
	var calcules: Dictionary[String, bool] = {}
	var orphelins: Dictionary[String, bool] = {}
	for ou: Vector3 in [Vector3(200, 12, 4), Vector3(0, 12, 0), Vector3(-350, 12, 330)]:
		(Monde.heros as Heros).placer(ou)
		await secondes(1.0)
		_chercher_causes()
		for k in 10:
			await secondes(0.3)
			pire = maxi(pire, _ecouter(calcules, orphelins))
	voir("douze sons au plus à la fois", pire <= SONS_MAX, pire)
	voir("que de vrais enregistrements", calcules.is_empty(), calcules.keys())
	voir("chaque son a sa cause à moins de %d m" % int(PRES), orphelins.is_empty(), orphelins.keys())
	await _adhan()


func _saboter() -> void:
	for k in 14:
		var l := AudioStreamPlayer3D.new()
		l.name = "Faux%d" % k
		l.stream = AudioStreamGenerator.new()
		add_child(l)
		l.global_position = Vector3(200, 60, 4)
		l.play()


func _joue(n: Node) -> bool:
	return bool(n.get(&"playing")) and not bool(n.get(&"stream_paused"))


func _ecouter(calcules: Dictionary[String, bool], orphelins: Dictionary[String, bool]) -> int:
	var n := 0
	for l in tous(get_tree().root, &"AudioStreamPlayer3D"):
		if not _joue(l):
			continue
		n += 1
		_origine(l, calcules)
		if not _cause(l as Node3D):
			orphelins[String(l.name)] = true
	for l in tous(get_tree().root, &"AudioStreamPlayer"):
		if _joue(l):
			n += 1
			_origine(l, calcules)
	return n


func _origine(l: Node, calcules: Dictionary[String, bool]) -> void:
	var s := l.get(&"stream") as AudioStream
	if s is AudioStreamRandomizer:
		s = (s as AudioStreamRandomizer).get_stream(0)
	if s == null or s is AudioStreamGenerator or s is AudioStreamSynchronized or s.resource_path.is_empty():
		calcules[String(l.name)] = true


func _chercher_causes() -> void:
	_causes.clear()
	for g: StringName in [&"heros", &"monture", &"bete", &"passant", &"feu", &"fontaine", &"puits", &"etal", &"lampe"]:
		for n in get_tree().get_nodes_in_group(g):
			if n is Node3D:
				_causes.append(n as Node3D)


## Une chose vivante, un feu, une fontaine... ou n'importe quel objet affiché tout près.
func _cause(l: Node3D) -> bool:
	for c in _causes:
		if is_instance_valid(c) and c.global_position.distance_to(l.global_position) < PRES:
			return true
	# Une rumeur est au milieu des gens, pas sur l'un d'eux ; un oiseau est dans un arbre, au-dessus de son pied.
	var gens := 0
	for c in _causes:
		if is_instance_valid(c) and c.is_in_group(&"passant") and c.global_position.distance_to(l.global_position) < 15.0:
			gens += 1
	if gens >= 3:
		return true
	for q in _plantes:
		if a_plat(q, l.global_position) < 2.0 and absf(q.y - l.global_position.y) < 8.0:
			return true
	for m in tous(get_tree().root, &"MeshInstance3D"):
		var g := m as MeshInstance3D
		if g.mesh and g.is_visible_in_tree():
			var b := g.global_transform * g.get_aabb()
			if b.size.length() < 30.0 and b.grow(PRES * 0.5).has_point(l.global_position):
				return true
	return false


func _adhan() -> void:
	Heure.regler(12.595)
	var trouve: Node = null
	for k in 40:
		await secondes(0.25)
		for l in tous(get_tree().root, &"AudioStreamPlayer3D") + tous(get_tree().root, &"AudioStreamPlayer"):
			var s := l.get(&"stream") as AudioStream
			if _joue(l) and s and s.resource_path.containsn(ADHAN):
				trouve = l
		if trouve:
			break
	voir("l'appel s'entend à l'heure de dhuhr", trouve != null, trouve.name if trouve else "rien")
	if trouve == null:
		return
	voir("appel ni accéléré ni ralenti", is_equal_approx(float(trouve.get(&"pitch_scale")), 1.0), trouve.get(&"pitch_scale"))
	var chemin := (trouve.get(&"stream") as AudioStream).resource_path
	voir("enregistrement intact", FileAccess.get_sha256(chemin) == EMPREINTE, chemin)
	await secondes(5.0)
	voir("appel jamais coupé", _joue(trouve), "après 5 s")
