extends Node3D
## Chaque motif du pavage partage un seul tampon, alimenté par petites cases.
## Au changement de case de l'œil, copier des blocs entiers, sans trier les brins.

const COTE := 3.0
const AVANCE := 1.25
const FINS := [9.0, 11.0, 13.0, 22.0]
var _cases := {}
var _lots: Array[MultiMeshInstance3D] = []
var _donnees: Array[PackedFloat32Array] = []
var _oeil := Vector2.INF
var _direction := Vector2.ZERO
var _fin := 0.0


func repartir(decors: Node) -> void:
	name = "Debris"
	var formes := {}
	for i in decors.get_children():
		if not i is MultiMeshInstance3D:
			continue
		var m: MultiMesh = i.multimesh
		if m.mesh.surface_get_material(0) != Ambiance.matiere(&"menu"):
			continue
		if not formes.has(m.mesh):
			formes[m.mesh] = _lots.size()
			var lot := MultiMesh.new()
			lot.transform_format = MultiMesh.TRANSFORM_3D
			lot.use_colors = true
			lot.mesh = m.mesh
			var n := MultiMeshInstance3D.new()
			n.multimesh = lot
			n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			add_child(n)
			_lots.append(n)
			_donnees.append(PackedFloat32Array())
		var rang: int = formes[m.mesh]
		var t: PackedFloat32Array = i.get_meta(&"instances_fixes") if i.has_meta(&"instances_fixes") else m.buffer
		for k in range(0, t.size(), 16):
			t[k + 3] += i.position.x
			t[k + 7] += i.position.y
			t[k + 11] += i.position.z
			var c := Vector2i(floori(t[k + 3] / COTE), floori(t[k + 11] / COTE))
			var ici: Dictionary = _cases.get_or_add(c, {})
			if not ici.has(rang):
				ici[rang] = PackedFloat32Array()
			ici[rang].append_array(t.slice(k, k + 16))
		i.free()


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	process_priority = 112
	Reglages.change.connect(_regler)
	_regler()


func _regler() -> void:
	_fin = FINS[Reglages.qualite]
	Ambiance.matiere(&"menu").set_shader_parameter(&"fin_debris", _fin)
	_oeil = Vector2.INF


func _process(_delta: float) -> void:
	var c := get_viewport().get_camera_3d()
	if not c:
		return
	var p := c.global_position
	var oeil := Vector2(p.x, p.z)
	var avant := -c.global_basis.z
	var direction := Vector2(avant.x, avant.z).normalized() if absf(avant.y) < 0.58 else Vector2.ZERO
	if oeil.distance_squared_to(_oeil) < AVANCE * AVANCE and direction.distance_squared_to(_direction) < 0.025:
		return
	_oeil = oeil
	_direction = direction
	for t in _donnees:
		t.clear()
	# Garde latérale pour les panoramiques et les écrans larges. En plongée,
	# conserver le disque entier, y compris les débris sous la caméra.
	var large := get_viewport().get_visible_rect().size.aspect()
	var cone := 0.31 if large <= 2.1 and c.fov < 70.0 and absf(avant.y) < 0.36 else 0.0
	var limite := _fin + AVANCE + 0.71 * COTE
	var a := Vector2i(((oeil - Vector2.ONE * limite) / COTE).floor())
	var b := Vector2i(((oeil + Vector2.ONE * limite) / COTE).floor())
	for z in range(a.y, b.y + 1):
		for x in range(a.x, b.x + 1):
			var cle := Vector2i(x, z)
			if not _cases.has(cle):
				continue
			var v := (Vector2(cle) + Vector2(0.5, 0.5)) * COTE - oeil
			if v.length_squared() > limite * limite or v.dot(direction) < v.length() * cone - AVANCE - COTE:
				continue
			var ici: Dictionary = _cases[cle]
			for k: int in ici:
				_donnees[k].append_array(ici[k])
	for k in _lots.size():
		var m := _lots[k].multimesh
		var t := _donnees[k]
		var nombre := t.size() >> 4
		_lots[k].visible = nombre > 0
		if nombre == 0:
			continue
		if nombre > m.instance_count:
			m.instance_count = ceili(nombre / 32.0) * 32
		t.resize(16 * m.instance_count)
		m.buffer = t
		m.visible_instance_count = nombre
		m.custom_aabb = AABB(Vector3(oeil.x - limite, 11, oeil.y - limite), Vector3(2 * limite, 2, 2 * limite))
