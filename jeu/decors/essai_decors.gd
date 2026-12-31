extends Node3D
## Une rue d'essai avec ses propres repères, en attendant la ville : dix-huit étals face à face, des coins,
## une place avec fontaine et puits. `node outils/godot.mjs lancer res://decors/essai_decors.tscn 5`

const SOL := 12.0
const DEMI_RUE := 3.4


func _ready() -> void:
	if get_tree().get_nodes_in_group(&"heros").is_empty():
		_sol()
	for i in 9:
		for cote: float in [-1.0, 1.0]:
			# Le vendeur est contre son mur et regarde la rue.
			var p := Vector3(-14.0 + i * 3.4, SOL, (DEMI_RUE + 0.3) * cote)
			_repere(&"etal", p, 0.0 if cote > 0.0 else PI).set_meta(&"metier", EtalsDecor.METIERS[(i + (4 if cote > 0.0 else 0)) % 9])
	var tailles: Array[float] = [1.0, 1.6, 2.7]
	for i in 14:
		var t := tailles[i % 3]
		_repere(&"coin", Vector3(-26.0 - (i / 2) * 5.0, SOL, (DEMI_RUE + 0.6 - t * 0.5) * (1.0 if i % 2 else -1.0)), 0.0 if i % 2 else PI).set_meta(&"taille", t)
	_repere(&"fontaine", Vector3(24, SOL, 0), 0.0)
	_repere(&"puits", Vector3(24, SOL, 9), 0.6)
	add_child((load("res://decors/decors.tscn") as PackedScene).instantiate())
	var camera := Camera3D.new()
	camera.position = Vector3(-19, SOL + 1.7, 0)
	camera.rotation.y = -PI / 2.0
	camera.fov = 60.0
	add_child(camera)


func _repere(groupe: StringName, p: Vector3, cap: float) -> Marker3D:
	var m := Marker3D.new()
	m.position = p
	m.rotation.y = cap
	m.add_to_group(groupe)
	add_child(m)
	return m


func _sol() -> void:
	for l: Array in [[Vector3(0, SOL - 0.5, 0), Vector3(200, 1, 60)], [Vector3(-12, SOL + 2, DEMI_RUE + 1.4), Vector3(96, 4, 1)], [Vector3(-12, SOL + 2, -DEMI_RUE - 1.4), Vector3(96, 4, 1)]]:
		var c := StaticBody3D.new()
		var f := CollisionShape3D.new()
		var b := BoxShape3D.new()
		b.size = l[1]
		f.shape = b
		c.position = l[0]
		c.add_child(f)
		add_child(c)
