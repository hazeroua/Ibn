extends SkeletonModifier3D
## Dernier réglage des membres avant que le drapé lise les genoux et les poignets.
## Les repères du cuir viennent de l'image dessinée, même entre deux pas de physique.

const MAIN := Vector3(0, -0.085, 0)
const SEMELLE := Vector3(0, -0.085, -0.095)
var _maille: MeshInstance3D
var _a_pied: ShaderMaterial
var _en_selle: ShaderMaterial
var _b: Barq
var _bassin: int
var _ventre: int
var _torse: int
var _cou: int
var _os := PackedInt32Array()
var _temps := 0.0
var _dos := Transform3D.IDENTITY


func preparer(h: Heros, b: Barq, s: Skeleton3D) -> void:
	_b = b
	_bassin = s.find_bone("bassin")
	_ventre = s.find_bone("ventre")
	_torse = s.find_bone("torse")
	_cou = s.find_bone("cou")
	for nom: String in ["piedG", "piedD", "mainG", "mainD"]:
		var bout := s.find_bone(nom)
		if bout < 0:
			return
		var pli := s.get_bone_parent(bout)
		_os.append(s.get_bone_parent(pli))
		_os.append(pli)
		_os.append(bout)
	s.add_child(self)
	# Le drapé est le dernier modificateur du corps habillé.
	if h.corps is CorpsAnime:
		var tissu := (h.corps as CorpsAnime)._drape
		if tissu and tissu.get_parent() == s:
			s.move_child(self, tissu.get_index())
			_habiller(tissu.maille)


# Variante privée du même tissu. Garder les planches et l'éclairage communs au héros à pied.
func _habiller(m: MeshInstance3D) -> void:
	_maille = m
	_a_pied = m.material_override as ShaderMaterial
	if not _a_pied:
		return
	var source := _a_pied.shader.code
	var debut := source.find("vec3 draper(")
	var fin := source.find("void vertex()", debut)
	if debut < 0 or fin <= debut:
		return
	var coupe := Shader.new()
	coupe.code = source.left(debut) + preload("res://cheval/robe.gdshaderinc").code + "\n" + source.substr(fin)
	_en_selle = _a_pied.duplicate() as ShaderMaterial
	_en_selle.shader = coupe
	_en_selle.set_shader_parameter(&"tissages", _a_pied.get_shader_parameter(&"tissages"))
	_en_selle.set_shader_parameter(&"sillons", _a_pied.get_shader_parameter(&"sillons"))


func chevaucher(oui: bool) -> void:
	active = oui
	if _en_selle:
		_maille.material_override = _en_selle if oui else _a_pied


func _process_modification_with_delta(delta: float) -> void:
	if not is_instance_valid(_b) or _os.size() != 12:
		active = false
		return
	var s := get_skeleton()
	var corps := _b.corps
	_dos = s.get_global_transform_interpolated().affine_inverse() * corps.get_global_transform_interpolated() * corps.dos()
	var galop := corps.galop_vu
	var trot := smoothstep(2.32, 3.08, corps.vitesse_vue) * (1.0 - galop)
	var a := TAU * corps.phase_vue
	var bond := sin(PI * corps.saut) if corps.saut >= 0.0 else 0.0
	_temps += delta
	# Un seul rythme pour l'assiette et la colonne. L'animation générique
	# du héros avance sur sa propre horloge et ne connaît pas les diagonaux.
	var pas := AlluresCheval.allant(corps.vitesse_vue) * (1.0 - trot - galop)
	var charge := smoothstep(9.86, 12.0, corps.vitesse_vue)
	var enleve := smoothstep(-0.15, 0.95, sin(a - 0.57)) * trot
	var suspension := 0.059 * enleve + galop * (0.03 - 0.026 * cos(a + 0.59) + 0.022 * charge)
	var avance := -0.035 * enleve - galop * (0.046 + 0.017 * sin(a)) - 0.014 * pas * sin(2.0 * a)
	s.set_bone_pose_position(_bassin, _dos * (CorpsCheval.SIEGE + Vector3(0, 0.084 + suspension + 0.055 * bond, avance)))
	var assiette := -0.043 * pas * sin(2.0 * a) - 0.083 * trot - galop * (0.226 + 0.105 * charge + 0.055 * sin(a))
	var roule := 0.03 * pas * sin(a)
	var penche := -0.23 * bond - 0.084 * galop - 0.038 * enleve + 0.01 * sin(_temps * 1.63)
	var amorti := 0.032 * pas * sin(2.0 * a - 0.44) + 0.048 * galop * sin(a + 0.28)
	amorti -= 0.64 * corps.dos().basis.get_euler().x * (1.0 - bond)
	s.set_bone_pose_rotation(_bassin, _dos.basis.orthonormalized().get_rotation_quaternion() * Quaternion.from_euler(Vector3(assiette, 0, roule)))
	s.set_bone_pose_rotation(_ventre, Quaternion.from_euler(Vector3(-0.024 - 0.084 * galop + amorti, 0, -roule)))
	s.set_bone_pose_rotation(_torse, Quaternion(Vector3.RIGHT, penche))
	s.set_bone_pose_rotation(_cou, Quaternion(Vector3.RIGHT, 0.049 * trot + 0.121 * galop + 0.13 * bond))
	for i in 2:
		var c := -1.0 if i == 0 else 1.0
		var fer := _dos * Vector3(c * 0.32, 0.815, -0.09)
		var pied := _dos.basis * Basis.from_euler(Vector3(0.12 + 0.06 * galop, -c * 0.1, 0.0))
		_plier(s, i * 3, fer - pied * SEMELLE, Vector3(c * 0.78, 0, -1), pied)
		var prise := _dos * (Vector3(c * 0.03, 1.655, -0.19) + corps.main)
		var main := s.get_bone_global_pose(_os[8 + i * 3]).basis
		_plier(s, 6 + i * 3, prise - main * MAIN, Vector3(c * 0.65, -0.55, 1), main)


## Deux segments de longueur constante. Le plan du pli suit le genou ou le coude.
func _plier(s: Skeleton3D, k: int, cible: Vector3, pole: Vector3, bout: Basis) -> void:
	var haut := _os[k]
	var milieu := _os[k + 1]
	var fin := _os[k + 2]
	var origine := s.get_bone_global_pose(haut).origin
	var axe := cible - origine
	var l := axe.length()
	if l < 0.001:
		return
	axe /= l
	var a := s.get_bone_rest(milieu).origin.length()
	var b := s.get_bone_rest(fin).origin.length()
	var d := clampf(l, absf(a - b) + 0.001, a + b - 0.001)
	var x := (a * a - b * b + d * d) / (2.0 * d)
	var pli := (pole - axe * pole.dot(axe)).normalized()
	var premier := axe * x + pli * sqrt(maxf(0.0, a * a - x * x))
	var q := _orienter(s, haut, premier, s.get_bone_global_pose(s.get_bone_parent(haut)).basis.get_rotation_quaternion())
	var r := _orienter(s, milieu, axe * d - premier, q)
	s.set_bone_pose_rotation(fin, r.inverse() * bout.get_rotation_quaternion())


func _orienter(s: Skeleton3D, i: int, vers: Vector3, parent: Quaternion) -> Quaternion:
	var ancien := s.get_bone_pose_rotation(i)
	var monde := parent * ancien
	var but := Quaternion(monde * Vector3.DOWN, vers.normalized()) * monde
	s.set_bone_pose_rotation(i, parent.inverse() * but)
	return but
