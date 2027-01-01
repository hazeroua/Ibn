class_name TuilesSol
extends Node3D
## Affiche le relief par tuiles : petites près de la caméra, deux fois plus grandes à chaque anneau.
## Le nuanceur sol.gdshader prend les hauteurs dans la carte et raccorde les tuiles entre elles.
## Le disque entier reste prêt. La rotation ne change pas les tuiles.

const QUADS := 16
const NIVEAUX := 8
const COTE_TUILE := QUADS * DonneesRelief.PAS
## Déplacement de la caméra avant de refaire le choix ; sol.gdshader garde la même marge (JEU).
const JEU := 3.0

var relief: DonneesRelief
var matiere: ShaderMaterial
var etendue := 3.2

# Le cœur contient toujours le sol de la caméra. Huit secteurs contigus
# permettent au moteur de rejeter l'arrière sans consultation du regard.
class Secteur:
	var lot := MultiMesh.new()
	var noeud := MultiMeshInstance3D.new()
	var poses := PackedFloat32Array()
	var nombre := 0
	var boite := AABB()

var _secteurs: Array[Secteur] = []
var _grilles: Array[Mesh] = []
var _pas := 1
var _lot: MultiMesh
var _oeil := Vector2(INF, INF)


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_grilles = [_mailler(1),_mailler(2)]
	for i in 9:
		var s := Secteur.new()
		s.lot.transform_format = MultiMesh.TRANSFORM_3D
		s.lot.mesh = _grilles[0]
		# Chaque niveau raffine au plus 6 × 6 parents.
		s.lot.instance_count = 1 + (NIVEAUX - 1) * 36 * 3
		s.poses.resize(s.lot.instance_count * 12)
		for k in s.lot.instance_count:
			s.poses[k * 12 + 5] = 1.0
		s.noeud.multimesh = s.lot
		s.noeud.material_override = matiere
		s.noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(s.noeud)
		_secteurs.append(s)
	_lot = _secteurs[0].lot
	Reglages.change.connect(_regler)
	_regler()


func _regler() -> void:
	etendue = clampf(3.2 * float(Reglages.niveau()["distance"]), 2.8, 4.2)
	matiere.set_shader_parameter(&"etendue", etendue)
	# Doubler le pas des anneaux sur les petites configurations. Les
	# deux tuiles d'une couture lisent les mêmes sommets de la carte.
	_pas = 2 if Reglages.profil<2 else 1
	for s in _secteurs: s.lot.mesh = _grilles[_pas-1]
	matiere.set_shader_parameter(&"pas_relief",float(_pas))
	_oeil = Vector2(INF, INF)


func suivre(p: Vector3, _avant: Vector3) -> void:
	var ici := Vector2(p.x, p.z)
	if maxf(absf(ici.x - _oeil.x), absf(ici.y - _oeil.y)) < JEU:
		return
	_oeil = ici
	for s in _secteurs: s.nombre = 0
	_choisir(NIVEAUX - 1, 0, 0)
	for s in _secteurs:
		s.lot.visible_instance_count = s.nombre
		if s.nombre:
			s.noeud.custom_aabb = s.boite.grow(.5)
			s.lot.buffer = s.poses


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
	var pas := (1 << niveau) * DonneesRelief.PAS
	var relatif := Vector2(x+cote*.5,z+cote*.5)-_oeil
	var s := _secteurs[0 if d<=JEU else 1+(roundi(relatif.angle()*4./PI)&7)]
	var k := s.nombre * 12
	s.poses[k] = pas
	s.poses[k + 3] = x
	s.poses[k + 10] = pas
	s.poses[k + 11] = z
	var b := AABB(Vector3(x,-30.,z),Vector3(cote,400.,cote))
	s.boite = s.boite.merge(b) if s.nombre else b
	s.nombre += 1


## Une grille plate ; la coupe des carrés est celle de la collision.
func _mailler(pas: int) -> ArrayMesh:
	var points := PackedVector3Array()
	var indices := PackedInt32Array()
	var cote := QUADS / pas
	var l := cote + 1
	for j in l:
		for i in l:
			points.append(Vector3(i*pas, 0.0, j*pas))
	for j in cote:
		for i in cote:
			var a := j * l + i
			indices.append_array([a, a + 1, a + l, a + 1, a + l + 1, a + l])
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t)
	return m


func compter(vue: Callable) -> Vector2i:
	var total := Vector2i.ZERO
	for s in _secteurs:
		if s.nombre and vue.call(s.noeud.custom_aabb):
			total += Vector2i(s.nombre*QUADS*QUADS*2/(_pas*_pas),1)
	return total
