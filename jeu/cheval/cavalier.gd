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
	_phase = 1.0
	influence = 1.0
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
	if _phase<1.0:
		_passage(s)
		return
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


## Coordonnées de la selle. Le côté porteur s'inverse si le flanc gauche est bloqué.
var _phase := 1.0
var _cote := -1.0
var _sol := Vector3.ZERO

func transition(t: float, cote: float, sol: Vector3) -> void:
	_phase = t
	_cote = cote
	_sol = sol
	active = t>0.0
	influence = smoothstep(0,.15,t)
	if _en_selle:
		var mat := _en_selle if t>.25 else _a_pied
		if _maille.material_override!=mat:
			_maille.material_override = mat

func _passage(s: Skeleton3D) -> void:
	var t := _phase
	var leve := smoothstep(.34,.605,t)
	var tourne := smoothstep(.39,.76,t)
	var assis := smoothstep(.70,.865,t)
	var prend := smoothstep(.78,.97,t)
	var face := _cote*1.14
	var bas := _dos.affine_inverse()*(s.get_global_transform_interpolated().affine_inverse()*_sol)
	var hanche := bas + Vector3(0,.921-.055*smoothstep(.19,.325,t),0)
	hanche = hanche.lerp(Vector3(_cote*.32,1.687,.032),leve)
	hanche.x *= 1.0-smoothstep(.51,.77,t)
	hanche = hanche.lerp(CorpsCheval.SIEGE+Vector3.UP*.084,assis)
	hanche.y -= .019*sin(PI*clampf((t-.805)/.18,0,1))
	var penche := .247+.293*smoothstep(.29,.585,t)
	penche *= 1.0-smoothstep(.65,.92,t)
	var oriente := _dos.basis.orthonormalized()
	s.set_bone_pose_position(_bassin,_dos*hanche)
	s.set_bone_pose_rotation(_bassin,(oriente*Basis.from_euler(Vector3(-.5*penche,face*(1-tourne),_cote*.09*sin(PI*t)))).get_rotation_quaternion())
	s.set_bone_pose_rotation(_ventre,Quaternion(Vector3.RIGHT,-.32*penche-.024))
	s.set_bone_pose_rotation(_torse,Quaternion(Vector3.RIGHT,-.18*penche))
	s.set_bone_pose_rotation(_cou,Quaternion(Vector3.RIGHT,.29*penche))
	for i in 2:
		var c := -1.0 if i==0 else 1.0
		var proche := c==_cote
		var fer := Vector3(c*.32,.815,-.09)
		var talon := bas + Basis(Vector3.UP,face)*Vector3(c*.11,0,-.095)
		var pied := Basis.from_euler(Vector3(.12,-c*.1,0))
		var cible := fer
		var genou := Vector3(c*.78,0,-1)
		if proche:
			var lever := smoothstep(.13,.33,t)
			cible = talon.lerp(fer,lever)
			cible.x += c*.08*sin(PI*lever)
			cible.y += .093*sin(PI*lever)
			pied = Basis(Vector3.UP,face).slerp(pied,smoothstep(.15,.55,t))
		else:
			# Passer le talon par derrière, en gardant le genou hors du troussequin.
			var poussee := smoothstep(.34,.58,t)
			var arc := smoothstep(.515,.815,t)
			var descend := smoothstep(.71,.91,t)
			var libre := Vector3(c*lerpf(-.53,.47,arc),1.34+.31*sin(PI*arc),.56+.21*sin(PI*arc))
			cible = talon.lerp(libre,poussee).lerp(fer,descend)
			pied = Basis.from_euler(Vector3(-.78*sin(PI*poussee)-.86*poussee,face*(1-arc),0)).slerp(pied,descend)
			genou = Vector3(lerpf(_cote,c,arc),.85*sin(PI*arc),-.6).lerp(genou,descend)
		var orientation := oriente*pied
		_plier(s,i*3,_dos*cible-orientation*SEMELLE,oriente*genou,orientation)
		var paume := Vector3(_cote*.09,1.625,-.292) if proche else Vector3(_cote*.16,1.50,.157)
		var rene := Vector3(c*.03,1.655,-.19)+Vector3(0,-.085,.028).lerp(_b.corps.main,_b.corps.prise)
		var ramene := prend if proche else smoothstep(.56,.855,t)
		paume = paume.lerp(rene,ramene)
		paume.y += (.046 if proche else .131)*sin(PI*ramene)
		# La paume s'oriente vers le cuir, sans rallonger l'avant-bras.
		var epaule := s.get_bone_global_pose(_os[6+i*3]).origin
		var vers := (_dos*paume-epaule).normalized()
		var main := Basis(Quaternion(Vector3.DOWN,vers))
		var finale := s.get_bone_global_pose(_os[8+i*3]).basis
		main = main.slerp(finale,smoothstep(.82,1,t))
		_plier(s,6+i*3,_dos*paume-main*MAIN,oriente*Vector3(c*.65,-.55,1),main)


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
