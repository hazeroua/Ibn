extends SkeletonModifier3D
## Dernier réglage des membres avant que le drapé lise les genoux et les poignets.
## La trajectoire du siège est commune à la montée et à la descente, parcourue en sens inverse.

const MAIN := Vector3(0, -0.085, 0)
const SEMELLE := Vector3(0, -0.085, -0.095)
var _h: Heros
var _b: Barq
var _bassin: int
var _torse: int
var _os := PackedInt32Array()
var _cote := -1.0
var _sort := false
var _atteint := 1.0
var _origine := Transform3D.IDENTITY
var _temps := 0.0
var _depart := Transform3D.IDENTITY
var _dos := Transform3D.IDENTITY


func preparer(h: Heros, b: Barq, s: Skeleton3D) -> void:
	_h = h
	_b = b
	_bassin = s.find_bone("bassin")
	_torse = s.find_bone("torse")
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


func monter(de: Transform3D) -> void:
	_depart = de
	_cote = -1.0 if de.origin.x <= 0.0 else 1.0
	_sort = false
	active = true


func descendre() -> void:
	_atteint = _b.progression()
	_origine = _depart
	_sort = true


static func trajet(de: Transform3D, siege: Transform3D, u: float) -> Transform3D:
	var cote := -1.0 if de.origin.x <= 0.0 else 1.0
	var approche := smoothstep(0.0, 0.32, u)
	var flanc := Vector3(cote * 0.59, de.origin.y, 0.09)
	var p := de.origin.lerp(flanc, approche)
	# Le poids passe sur l'étrier avant de franchir le troussequin.
	p = p.lerp(siege.origin, smoothstep(0.42, 0.86, u))
	p.y = lerpf(de.origin.y, siege.origin.y, smoothstep(0.32, 0.71, u))
	p.y += 0.115 * sin(PI * smoothstep(0.42, 1.0, u))
	var axe := de.basis.slerp(siege.basis, smoothstep(0.0, 0.44, u))
	return Transform3D(axe, p)


func _process_modification_with_delta(delta: float) -> void:
	if not is_instance_valid(_b) or _os.size() != 12:
		active = false
		return
	var u := _b.progression()
	if _sort:
		if _h._descente >= 1.0:
			active = false
			return
		u = _atteint * (1.0 - _h._descente)
		var arrivee := _b.global_transform.affine_inverse() * _h._au_sol
		_depart = arrivee if _atteint >= 1.0 else _origine.interpolate_with(arrivee, smoothstep(0.0, 1.0, _h._descente))
		_cote = -1.0 if _depart.origin.x < 0.0 else 1.0
	var s := get_skeleton()
	var ici := s.get_global_transform_interpolated().affine_inverse() * _b.get_global_transform_interpolated()
	var corps := _b.corps
	# Le tronc du cheval roule davantage que la racine du héros.
	_dos = ici * corps.transform * corps.dos()
	var poids := smoothstep(0.0, 0.10, u)
	var assis := smoothstep(0.66, 1.0, u)
	var geste := sin(PI * smoothstep(0.12, 0.95, u))
	var galop := smoothstep(4.0, 9.0, corps.vitesse)
	var trot := smoothstep(1.7, 3.8, corps.vitesse) * (1.0 - galop)
	var a := TAU * corps.phase()
	var bond := sin(PI * corps.saut) if corps.saut >= 0.0 else 0.0
	_temps += delta
	var bassin := s.get_bone_pose_position(_bassin)
	var racine := ici * trajet(_depart, corps.transform * corps.assise(), u) if u < 1.0 else Transform3D.IDENTITY
	var y := 0.96 - 0.132 * smoothstep(0.46, 0.89, u)
	y -= 0.06 * sin(PI * smoothstep(0.16, 0.48, u))
	y += assis * (0.024 * trot * (1.0 - cos(2.0 * a + 0.7)) + galop * (0.067 - 0.032 * cos(a + 0.5)) + 0.055 * bond)
	var but := racine * Vector3(-_cote * geste * 0.055, y, -0.055 * galop - 0.035 * geste)
	s.set_bone_pose_position(_bassin, bassin.lerp(but, poids))
	var inclinaison := Vector3(-0.32 * geste - 0.22 * bond - 0.05 * trot * sin(2.0 * a), 0.0, _cote * 0.26 * geste)
	inclinaison.x -= 0.025 * galop * sin(a) + 0.004 * sin(_temps * 2.8)
	var q := racine.basis.get_rotation_quaternion() * Quaternion.from_euler(inclinaison)
	s.set_bone_pose_rotation(_torse, Quaternion.IDENTITY.slerp(q, poids) * s.get_bone_pose_rotation(_torse))
	for i in 2:
		var c := -1.0 if i == 0 else 1.0
		_jambe(s, i, c, u, ici, poids, galop)
		_bras(s, i, c, u, poids, geste)


func _jambe(s: Skeleton3D, i: int, c: float, u: float, ici: Transform3D, poids: float, galop: float) -> void:
	var fer := _dos * Vector3(c * 0.32, 0.815, -0.09)
	var cible := fer
	var libre := c != _cote
	var passe := 0.0
	if u < 1.0:
		# Le pied d'appel prend appui au flanc pendant que l'autre quitte le sol.
		var avance := smoothstep(0.025, 0.27, u) if libre else smoothstep(0.12, 0.34, u)
		var sol := ici * (_depart.origin.lerp(Vector3(_cote * 0.59, _depart.origin.y, 0.09), avance)
			+ Vector3(c * 0.11, 0.075 * sin(PI * avance), -0.09))
		if libre:
			# La botte libre décrit un arc derrière le dos du cavalier.
			var dessus := _dos * Vector3(0.0, 1.73, 0.69)
			var leve := smoothstep(0.34, 0.70, u)
			var baisse := smoothstep(0.70, 0.98, u)
			passe = leve - baisse
			cible = sol.lerp(dessus, leve).lerp(fer, baisse)
			cible += _dos.basis.x * _cote * 0.22 * sin(TAU * smoothstep(0.34, 0.98, u))
		else:
			var leve := smoothstep(0.13, 0.36, u)
			cible = sol.lerp(fer, leve) + Vector3.UP * 0.09 * sin(PI * leve)
	var pied := _dos.basis * Basis.from_euler(Vector3(0.12 + 0.06 * galop - passe * 1.1, -c * 0.1, 0.0))
	var genou := Vector3(c * 0.78, 0.0, -1.0).lerp(Vector3(c * 0.4, 1.0, 0.2), passe)
	_plier(s, i * 3, cible - pied * SEMELLE, genou, pied, poids)


func _bras(s: Skeleton3D, i: int, c: float, u: float, poids: float, geste: float) -> void:
	var prise := _dos * Vector3(c * 0.043, 1.66, -0.194)
	if c != _cote:
		prise = prise.lerp(_dos * Vector3(_cote * 0.125, 1.565, 0.23), geste)
	var main := s.get_bone_global_pose(_os[8 + i * 3]).basis
	var coude := Vector3(c * 0.65, -0.55, 1.0)
	_plier(s, 6 + i * 3, prise - main * MAIN, coude, main, poids * smoothstep(0.02, 0.26, u))


## Deux segments de longueur constante. Le plan du pli suit le genou ou le coude.
func _plier(s: Skeleton3D, k: int, cible: Vector3, pole: Vector3, bout: Basis, poids: float) -> void:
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
	var q := _orienter(s, haut, premier, poids, s.get_bone_global_pose(s.get_bone_parent(haut)).basis.get_rotation_quaternion())
	var r := _orienter(s, milieu, axe * d - premier, poids, q)
	s.set_bone_pose_rotation(fin, s.get_bone_pose_rotation(fin).slerp(r.inverse() * bout.get_rotation_quaternion(), poids))


func _orienter(s: Skeleton3D, i: int, vers: Vector3, poids: float, parent: Quaternion) -> Quaternion:
	var ancien := s.get_bone_pose_rotation(i)
	var monde := parent * ancien
	var but := Quaternion(monde * Vector3.DOWN, vers.normalized()) * monde
	s.set_bone_pose_rotation(i, ancien.slerp(parent.inverse() * but, poids))
	return but
