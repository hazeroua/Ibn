class_name ReliefProche
extends Node3D
## Grille fine de la campagne, instanciée autour de l'œil. Les places ne changent qu'au franchissement d'un carreau.

const CARREAU := 4.0
const DIVISIONS := 20
const COTE := 5

var matiere: ShaderMaterial
var _lot := MultiMesh.new()
var _noeud: MultiMeshInstance3D
var _tampon := PackedFloat32Array()
var _centre := Vector2i(1 << 20, 1 << 20)


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_lot.transform_format = MultiMesh.TRANSFORM_3D
	_lot.mesh = _mailler()
	_lot.instance_count = COTE * COTE
	_tampon.resize(_lot.instance_count * 12)
	_noeud = MultiMeshInstance3D.new()
	_noeud.multimesh = _lot
	_noeud.material_override = matiere
	_noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_noeud)


func suivre(p: Vector3) -> void:
	var centre := Vector2i(roundi(p.x / CARREAU), roundi(p.z / CARREAU))
	if centre == _centre:
		return
	_centre = centre
	for j in COTE:
		for i in COTE:
			var k := (j * COTE + i) * 12
			_tampon[k] = 1.0
			_tampon[k + 1] = 0.0
			_tampon[k + 2] = 0.0
			_tampon[k + 3] = (centre.x + i - COTE / 2) * CARREAU
			_tampon[k + 4] = 0.0
			_tampon[k + 5] = 1.0
			_tampon[k + 6] = 0.0
			_tampon[k + 7] = 0.0
			_tampon[k + 8] = 0.0
			_tampon[k + 9] = 0.0
			_tampon[k + 10] = 1.0
			_tampon[k + 11] = (centre.y + j - COTE / 2) * CARREAU
	_lot.buffer = _tampon
	var coin := Vector3((centre.x - COTE / 2) * CARREAU, -35.0, (centre.y - COTE / 2) * CARREAU)
	_noeud.custom_aabb = AABB(coin, Vector3(COTE * CARREAU, 440.0, COTE * CARREAU))


func _mailler() -> ArrayMesh:
	var points := PackedVector3Array()
	var indices := PackedInt32Array()
	var n := DIVISIONS + 1
	for j in n:
		for i in n:
			points.append(Vector3(float(i) * CARREAU / DIVISIONS, 0.0, float(j) * CARREAU / DIVISIONS))
	for j in DIVISIONS:
		for i in DIVISIONS:
			var a := j * n + i
			indices.append_array([a, a + 1, a + n, a + 1, a + n + 1, a + n])
	var tableaux := []
	tableaux.resize(Mesh.ARRAY_MAX)
	tableaux[Mesh.ARRAY_VERTEX] = points
	tableaux[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux)
	return m


func compter(vue: Callable) -> Vector2i:
	return Vector2i(COTE * COTE * DIVISIONS * DIVISIONS * 2, 1) if vue.call(_noeud.custom_aabb) else Vector2i.ZERO
