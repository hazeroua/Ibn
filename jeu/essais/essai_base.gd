class_name EssaiBase
extends Node
## Socle des essais : charge le vrai jeu, joue, compte, rend un verdict.
## `node outils/godot.mjs lancer res://essais/<essai>.tscn 60` ; `--saboter` casse exprès ce qui est mesuré :
## l'essai doit alors rater, sinon c'est lui qui ne vaut rien.
## Un module absent donne « sans objet », jamais « bon ».

const GRAINE := 1347

var hasard := RandomNumberGenerator.new()
var sabote := "--saboter" in OS.get_cmdline_user_args()

var _bons := 0
var _rates := 0
var _sans_objet := 0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	seed(GRAINE)
	hasard.seed = GRAINE
	_derouler.call_deferred()


func _derouler() -> void:
	add_child((load("res://principal/principal.tscn") as PackedScene).instantiate())
	if not is_instance_valid(Monde.heros) or not Monde.heros.is_node_ready():
		await Monde.pret
	# La navigation se construit sur un autre fil : ici on l'attend, sinon aucun trajet n'existe.
	await _attendre_navigation()
	await pas(10)
	@warning_ignore("redundant_await")
	await jouer()
	finir()


## Le fil de navigation travaille en temps réel, le jeu simulé va bien plus vite : on compte en vraies secondes.
func _attendre_navigation() -> void:
	var regions := tous(get_tree().root, &"NavigationRegion3D")
	if regions.is_empty():
		return
	var carte := Monde.heros.get_world_3d().navigation_map
	var debut := Time.get_ticks_msec()
	while Time.get_ticks_msec() - debut < 15000:
		await get_tree().physics_frame
		OS.delay_msec(4)
		if NavigationServer3D.map_get_closest_point_owner(carte, Vector3(0, Monde.SOL_TUNIS, 100)).is_valid():
			break
	print("  navigation prête en %.1f s réelles" % ((Time.get_ticks_msec() - debut) / 1000.0))


## À écrire dans chaque essai.
func jouer() -> void:
	pass


func finir() -> void:
	var nom := (get_script() as GDScript).resource_path.get_file().get_basename()
	print("VERDICT %s%s : %d bon(s), %d raté(s), %d sans objet" % [nom, " saboté" if sabote else "", _bons, _rates, _sans_objet])
	get_tree().quit(1 if _rates else 0)


func voir(quoi: String, bon: bool, valeur: Variant) -> void:
	if bon:
		_bons += 1
		print("  bon    ", quoi, " : ", valeur)
	else:
		_rates += 1
		printerr("ERREUR essai, ", quoi, " : ", valeur)


func absent(quoi: String) -> void:
	_sans_objet += 1
	print("  sans objet  ", quoi)


## Attend n pas de physique.
func pas(n: int) -> void:
	for i in n:
		await get_tree().physics_frame


func secondes(s: float) -> void:
	await pas(ceili(s * Engine.physics_ticks_per_second))


func lacher() -> void:
	for a: StringName in [&"avancer", &"reculer", &"gauche", &"droite", &"courir", &"sauter", &"monter", &"asseoir", &"siffler"]:
		Input.action_release(a)


func appuyer(a: StringName) -> void:
	Input.action_press(a)
	await pas(3)
	Input.action_release(a)
	await pas(3)


## Tourne la caméra pour que « avancer » mène vers le point.
func viser(p: Vector3) -> void:
	var h := Monde.heros as Heros
	var d := p - h.global_position
	h.camera.lacet = atan2(-d.x, -d.z)


static func a_plat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


func espace() -> PhysicsDirectSpaceState3D:
	return get_viewport().world_3d.direct_space_state


## Le décor touché entre deux points, ou un dictionnaire vide.
func rayon(a: Vector3, b: Vector3, couches := Monde.COUCHE_DECOR) -> Dictionary:
	return espace().intersect_ray(PhysicsRayQueryParameters3D.create(a, b, couches))


## Bloc de décor pour les montages d'essai. `centre` est au milieu du bloc.
func bloc(centre: Vector3, taille: Vector3, penche := 0.0) -> StaticBody3D:
	var c := StaticBody3D.new()
	c.collision_layer = Monde.COUCHE_DECOR
	var f := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = taille
	f.shape = b
	c.add_child(f)
	add_child(c)
	c.global_position = centre
	c.rotation.x = penche
	return c


## Tous les nœuds d'un type sous une racine.
static func tous(racine: Node, type: StringName) -> Array[Node]:
	return racine.find_children("*", type, true, false)


## Le dossier qui a posé ce nœud : « ville », « decors »...
static func module(n: Node) -> String:
	var k := n
	while k:
		if k.scene_file_path.begins_with("res://"):
			var d := k.scene_file_path.get_slice("/", 2)
			if d != "principal" and d != "essais":
				return d
		k = k.get_parent()
	return "?"


## Origines des répétitions, dans le monde. Le tampon est la seule chose fiable sans fenêtre.
static func origines(i: MultiMeshInstance3D) -> PackedVector3Array:
	var r := PackedVector3Array()
	var m := i.multimesh
	if m == null or m.instance_count == 0 or m.transform_format != MultiMesh.TRANSFORM_3D:
		return r
	var t := m.buffer
	@warning_ignore("integer_division")
	var large := t.size() / m.instance_count
	var n := m.instance_count if m.visible_instance_count < 0 else m.visible_instance_count
	if large >= 12:
		for k in n:
			var o := k * large
			r.append(i.global_transform * Vector3(t[o + 3], t[o + 7], t[o + 11]))
	return r
