class_name TuilesSol
extends Node3D
## Affiche le relief par tuiles : petites près de la caméra, deux fois plus grandes à chaque anneau.
## Le nuanceur sol.gdshader prend les hauteurs dans la carte et raccorde les tuiles entre elles.
## Toutes les tuiles partent en un seul lot, sans celles qui sont derrière la caméra.

const QUADS := 16
const NIVEAUX := 8
const COTE_TUILE := QUADS * DonneesRelief.PAS
## Déplacement de la caméra avant de refaire le choix ; sol.gdshader garde la même marge (JEU).
const JEU := 3.0

var relief: DonneesRelief
var matiere: ShaderMaterial
var etendue := 3.2

var _lot := MultiMesh.new()
var _tampon := PackedFloat32Array()
var _nombre := 0
var _oeil := Vector2(INF, INF)
var _regard := Vector2.RIGHT


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_lot.transform_format = MultiMesh.TRANSFORM_3D
	_lot.mesh = _mailler()
	# Chaque niveau raffine au plus 6 × 6 parents, donc 1 + 7 × 36 × 3 feuilles.
	_lot.instance_count = 1 + (NIVEAUX - 1) * 36 * 3
	_tampon.resize(_lot.instance_count * 12)
	for k in _lot.instance_count:
		_tampon[k * 12 + 5] = 1.0
	var n := MultiMeshInstance3D.new()
	n.multimesh = _lot
	n.material_override = matiere
	# Le relief est doux : son ombre portée coûterait cher et ramperait.
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.custom_aabb = AABB(Vector3(-DonneesRelief.DEMI, -30.0, -DonneesRelief.DEMI), Vector3(DonneesRelief.DEMI * 2.0, 400.0, DonneesRelief.DEMI * 2.0))
	add_child(n)
	Reglages.change.connect(_regler)
	_regler()


func _regler() -> void:
	etendue = clampf(3.2 * float(Reglages.niveau()["distance"]), 2.8, 4.2)
	matiere.set_shader_parameter(&"etendue", etendue)
	_oeil = Vector2(INF, INF)


func suivre(p: Vector3, avant: Vector3) -> void:
	var ici := Vector2(p.x, p.z)
	var regard := Vector2(avant.x, avant.z).normalized()
	if maxf(absf(ici.x - _oeil.x), absf(ici.y - _oeil.y)) < JEU and regard.dot(_regard) > 0.985:
		return
	_oeil = ici
	_regard = regard
	_nombre = 0
	_choisir(NIVEAUX - 1, 0, 0)
	_lot.buffer = _tampon
	_lot.visible_instance_count = _nombre


func _choisir(niveau: int, i: int, j: int) -> void:
	var cote := COTE_TUILE * (1 << niveau)
	var x := i * cote - DonneesRelief.DEMI
	var z := j * cote - DonneesRelief.DEMI
	# Distance mesurée au carré : la plus grande des deux directions, comme dans le nuanceur.
	var d := maxf(maxf(x - _oeil.x, _oeil.x - x - cote), maxf(z - _oeil.y, _oeil.y - z - cote))
	if niveau > 0 and d < etendue * cote * 0.5:
		for e in 4:
			_choisir(niveau - 1, i * 2 + (e & 1), j * 2 + (e >> 1))
		return
	var v := Vector2(x + cote * 0.5, z + cote * 0.5) - _oeil
	if d > 40.0 and v.dot(_regard) < v.length() * SemisTerre.CONE - cote * 0.71:
		return
	var pas := (1 << niveau) * DonneesRelief.PAS
	var k := _nombre * 12
	_tampon[k] = pas
	_tampon[k + 3] = x
	_tampon[k + 10] = pas
	_tampon[k + 11] = z
	_nombre += 1


## Une grille plate ; la coupe des carrés est celle de la collision.
func _mailler() -> ArrayMesh:
	var points := PackedVector3Array()
	var indices := PackedInt32Array()
	var l := QUADS + 1
	for j in l:
		for i in l:
			points.append(Vector3(i, 0.0, j))
	for j in QUADS:
		for i in QUADS:
			var a := j * l + i
			indices.append_array([a, a + 1, a + l, a + 1, a + l + 1, a + l])
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t)
	return m


func compter(_vue: Callable) -> Vector2i:
	return Vector2i(_lot.visible_instance_count * QUADS * QUADS * 2, 1)
