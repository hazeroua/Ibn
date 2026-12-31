class_name AppuisCheval
extends SkeletonModifier3D
## Tient les sabots : un pied posé garde sa place dans le monde et suit la hauteur du sol sous lui.
## Les deux os du membre sont pliés ici et non par `TwoBoneIK3D` : avec l'interpolation physique, celui-ci lit ses cibles
## une image trop tard, soit 13 cm de glissement au trot et 35 au galop (mesuré par outils/essai_barq.gd).

## Un sabot vient de toucher terre.
signal pose(membre: int)

## Au-delà, le membre se tendrait : le pied se lève et se repose.
const RETENUE := 0.25
const _PINCE := Vector3(0.0, -0.075, -OssatureCheval.PINCE)

var au_sol := true
## Vitesse de rotation, et durée d'un appui : en virage, le pied se pose en avance de la moitié de ce que le corps va tourner.
var lacet := 0.0
var duree := 0.3
## Quel sabot porte, d'après la phase de l'allure : la hauteur seule tromperait, un pied qui se pose rase déjà le sol.
var porte: Array[bool] = [true, true, true, true]
## Hauteur du sol sous chaque sabot, mesurée pendant la physique.
var normales := PackedVector3Array([Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP])
var sols := PackedFloat32Array([0, 0, 0, 0])
## Où sont les pinces une fois tout corrigé, dans le monde : c'est ce que l'on voit, donc ce que l'on mesure.
var pinces := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
var poses: Array[bool] = [false, false, false, false]

var _ancres := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
## Pied relevé avant la fin de son appui parce qu'il ne pouvait plus tenir : il refait un petit pas.
var _releve: Array[bool] = [false, false, false, false]
var _petit_pas := PackedFloat32Array([0, 0, 0, 0])
var _depart := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
var _ecarts := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
## Pour chaque membre : os du haut, os du milieu, boulet, sabot.
var _os := PackedInt32Array()


func preparer(s: Skeleton3D) -> void:
	for i in 4:
		var n := OssatureCheval.MEMBRES[i]
		for nom: String in (["haut", "milieu", "boulet", "sabot"] if i < 2 else ["milieu", "canon", "boulet", "sabot"]):
			_os.append(s.find_bone(nom + n))


## Oublie les appuis : après un déplacement d'un coup.
func oublier() -> void:
	for i in 4:
		poses[i] = false
		_releve[i] = false
		_petit_pas[i] = 0.0
		_ecarts[i] = Vector3.ZERO


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if s == null or _os.is_empty():
		return
	var ici := s.get_global_transform_interpolated()
	var retour := ici.basis.inverse()
	for i in 4:
		var pince := s.get_bone_global_pose(_os[i * 4 + 3]) * _PINCE
		_tenir(i, ici, pince, delta)
		if _ecarts[i].length_squared() > 1e-8:
			_plier(s, i * 4, retour * _ecarts[i])
		pinces[i] = ici * (s.get_bone_global_pose(_os[i * 4 + 3]) * _PINCE)


## Met à jour l'écart voulu entre le mouvement écrit et la place du pied dans le monde.
func _tenir(i: int, ici: Transform3D, pince: Vector3, delta: float) -> void:
	var w := ici * pince
	var precedente := pinces[i]
	var ecart := _ecarts[i]
	var relief := clampf(sols[i] - (ici * Vector3(pince.x, 0.0, pince.z)).y, -0.22, 0.22) if au_sol else 0.0
	if not porte[i]:
		_releve[i] = false
		_petit_pas[i] = 0.0
	elif poses[i] and Vector2(_ancres[i].x - w.x, _ancres[i].z - w.z).length() > RETENUE:
		_releve[i] = true
		_depart[i] = precedente
	if _releve[i]:
		# Même si la phase s'arrête pendant un demi-tour, achever le petit pas.
		_petit_pas[i] = minf(_petit_pas[i] + delta / 0.19, 1.0)
		if _petit_pas[i] >= 1.0:
			_releve[i] = false
			_petit_pas[i] = 0.0
			ecart = Vector3.ZERO
	if au_sol and porte[i] and not _releve[i]:
		if not poses[i]:
			# Il se pose là où il est, écart restant compris : aucun à-coup.
			_ancres[i] = w + ecart
			poses[i] = true
			pinces[i] = _ancres[i]
			pose.emit(i)
		var l := Vector2(_ancres[i].x - w.x, _ancres[i].z - w.z)
		ecart.x = l.x
		ecart.z = l.y
		# La sonde a lu la dernière position dessinée. Projeter le nouvel appui sur
		# ce plan évite un pas de retard sur une pente et compense le roulis.
		var n := normales[i]
		var trajet := _ancres[i] - precedente
		if n.y > 0.6:
			relief = clampf(sols[i] - (n.x * trajet.x + n.z * trajet.z) / n.y - w.y, -0.22, 0.22)
	else:
		poses[i] = false
		var reste := exp(-14.0 * delta)
		var avance := ici.basis * Vector3(pince.z, 0.0, -pince.x) * (lacet * duree * 0.5) if au_sol else Vector3.ZERO
		avance = avance.limit_length(RETENUE * 0.9)
		if _releve[i]:
			var pas := _petit_pas[i]
			var vers := _depart[i].lerp(w + avance * 0.5, smoothstep(0.0, 1.0, pas))
			ecart.x = vers.x - w.x
			ecart.z = vers.z - w.z
			relief += 0.095 * sin(PI * pas)
		else:
			ecart.x = lerpf(avance.x, ecart.x, reste)
			ecart.z = lerpf(avance.z, ecart.z, reste)
			# Au départ, l'allure est encore fondue avec le repos. Dégager la pince
			# avant de la ramener sous le corps, même pour une très petite foulée.
			if au_sol:
				relief = maxf(relief, clampf(sols[i] + 0.055 - w.y, 0.0, 0.12))
	if poses[i] and absf(relief - ecart.y) < 0.12:
		ecart.y = relief
	else:
		ecart.y = lerpf(ecart.y, relief, 1.0 - exp(-22.0 * delta))
	_ecarts[i] = ecart


## Déplace le boulet de `ecart` en pliant les deux os du dessus dans leur plan ; le sabot garde son orientation.
func _plier(s: Skeleton3D, k: int, ecart: Vector3) -> void:
	var haut := s.get_bone_global_pose(_os[k])
	var milieu := s.get_bone_global_pose(_os[k + 1])
	var bout := s.get_bone_global_pose(_os[k + 2])
	var u := milieu.origin - haut.origin
	var v := bout.origin - milieu.origin
	var a := u.length()
	var b := v.length()
	var vers := bout.origin + ecart - haut.origin
	var manque := vers.length() - (a + b) * 0.9998
	var d := clampf(vers.length(), absf(a - b) + 0.01, (a + b) * 0.9998)
	vers = vers.normalized()
	var cote := u - vers * u.dot(vers)
	if cote.length_squared() < 1e-5:
		cote = Vector3(0.0, 0.0, -1.0 if k < 8 else 1.0)
		cote -= vers * cote.dot(vers)
	var x := (a * a - b * b + d * d) / (2.0 * d)
	var u2 := vers * x + cote.normalized() * sqrt(maxf(a * a - x * x, 0.0))
	var v2 := vers * d - u2
	var b1 := Basis(Quaternion(u / a, u2 / a)) * haut.basis
	var b2 := Basis(Quaternion(v / b, v2.normalized())) * milieu.basis
	var parent := s.get_bone_global_pose(s.get_bone_parent(_os[k])).basis
	s.set_bone_pose_rotation(_os[k], _locale(parent, b1))
	s.set_bone_pose_rotation(_os[k + 1], _locale(b1, b2))
	# En extension complète, le jeu de l'épaule ou de la hanche absorbe les derniers millimètres.
	if manque > 0.0:
		s.set_bone_pose_position(_os[k], s.get_bone_pose_position(_os[k]) + parent.inverse() * vers * minf(manque, 0.035))
	s.set_bone_pose_rotation(_os[k + 2], _locale(b2, bout.basis))


static func _locale(parent: Basis, b: Basis) -> Quaternion:
	return (parent.inverse() * b).orthonormalized().get_rotation_quaternion()
