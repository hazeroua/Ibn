class_name AppuisCheval
extends SkeletonModifier3D
## Tient les sabots : un pied posé garde sa place dans le monde et suit la hauteur du sol sous lui.
## Les leviers du membre sont pliés ici et non par `TwoBoneIK3D` : avec l'interpolation physique, celui-ci lit ses cibles
## une image trop tard, soit 13 cm de glissement au trot et 35 au galop (mesuré par outils/essai_barq.gd).

## Un sabot vient de toucher terre.
signal pose(membre: int)

## Au-delà, le membre se tendrait : le pied se lève et se repose.
const RETENUE := 0.25
## Sous un quart de millimètre, conserver la pose écrite et la même ancre.
const PRECISION := 0.00025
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

var _libre := -1
var _pentes := PackedVector3Array([Vector3.UP, Vector3.UP, Vector3.UP, Vector3.UP])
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
	_libre = -1
	for i in 4:
		poses[i] = false
		_releve[i] = false
		_petit_pas[i] = 0.0
		_ecarts[i] = Vector3.ZERO
		_pentes[i] = Vector3.UP


# Le postérieur déchargé vient sous la masse en deux temps. Changer
# d'ancre seulement après le petit pas, jamais pendant le transfert du poids.
func reposer(cote: float, immobile: bool) -> void:
	var libre := 2 if cote > 0.52 else (3 if cote < -0.52 else -1)
	if libre == _libre:
		return
	if immobile:
		if _libre >= 0:
			soutenir(_libre)
		if libre >= 0:
			soutenir(libre)
	_libre = libre


func soutenir(i: int) -> void:
	if poses[i]:
		_releve[i] = true
		_depart[i] = pinces[i]
		_petit_pas[i] = 0.0


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if s == null or _os.is_empty():
		return
	var ici := s.get_global_transform_interpolated()
	var retour := ici.basis.inverse()
	for i in 4:
		var sabot := _os[i * 4 + 3]
		var pied := s.get_bone_global_pose(sabot)
		var pointe := pied.basis * _PINCE
		_tenir(i, ici, pied.origin + pointe, delta)
		# Sur le dévers, garder la sole parallèle au terrain même si Barq se couche
		# en virage. La correction pivote autour de la pince, jamais autour du boulet.
		var pente := Vector3.UP
		if au_sol and normales[i].y > 0.65:
			var locale := retour * normales[i]
			pente += (locale - Vector3.UP).limit_length(0.35)
		_pentes[i] = _pentes[i].lerp(pente, 1.0 if poses[i] else 1.0 - exp(-13.0 * delta))
		var ecart := retour * _ecarts[i]
		if _pentes[i].distance_squared_to(Vector3.UP) > 0.000004:
			var tour := Basis(Quaternion(Vector3.UP, _pentes[i].normalized()))
			var parent := s.get_bone_global_pose(_os[i * 4 + 2]).basis
			s.set_bone_pose_rotation(sabot, _locale(parent, tour * pied.basis))
			ecart += pointe - tour * pointe
		if ecart.length_squared() > PRECISION * PRECISION:
			_plier(s, i * 4, ecart)
		pinces[i] = ici * (s.get_bone_global_pose(sabot) * _PINCE)


## Met à jour l'écart voulu entre le mouvement écrit et la place du pied dans le monde.
func _tenir(i: int, ici: Transform3D, pince: Vector3, delta: float) -> void:
	var w := ici * pince
	var precedente := pinces[i]
	var ecart := _ecarts[i]
	var n := normales[i]
	var sol := sols[i]
	if au_sol and n != Vector3.UP and n.y > 0.6 and w.distance_squared_to(precedente) < 1.0:
		sol -= Vector2(n.x, n.z).dot(Vector2(w.x - precedente.x, w.z - precedente.z)) / n.y
	var levee := pince.y
	var relief := clampf(sol - (w.y - ici.basis.y.y * levee), -0.22, 0.22) if au_sol else 0.0
	# Le fondu vers le repos peut laisser la pince au sol au-delà de
	# l'appui écrit. Garder la même empreinte jusqu'au dégagement réel.
	# La double limite évite deux posers sur une seule battue.
	var contact := porte[i] or levee < (0.014 if poses[i] else 0.007)
	if not contact:
		_releve[i] = false
		_petit_pas[i] = 0.0
	elif poses[i] and Vector2(_ancres[i].x - w.x, _ancres[i].z - w.z).length_squared() > RETENUE * RETENUE:
		_releve[i] = true
		_depart[i] = precedente
	if _releve[i]:
		# Même si la phase s'arrête pendant un demi-tour, achever le petit pas.
		_petit_pas[i] = minf(_petit_pas[i] + delta / 0.19, 1.0)
		if _petit_pas[i] >= 1.0:
			_releve[i] = false
			_petit_pas[i] = 0.0
			ecart = -ici.basis.z * 0.115 if i == _libre else Vector3.ZERO
	if au_sol and contact and not _releve[i]:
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
		var trajet := _ancres[i] - precedente
		if n.y > 0.6:
			relief = clampf(sols[i] - (n.x * trajet.x + n.z * trajet.z) / n.y - w.y, -0.22, 0.22)
	else:
		poses[i] = false
		var reste := exp(-14.0 * delta)
		var avance := Vector3.ZERO
		if au_sol and lacet != 0.0:
			avance = ici.basis * Vector3(pince.z, 0.0, -pince.x) * (lacet * duree * 0.5)
			avance = avance.limit_length(RETENUE * 0.9)
		if _releve[i]:
			var pas := _petit_pas[i]
			var but := w + avance * 0.5
			if i == _libre:
				but -= ici.basis.z * 0.115
			var vers := _depart[i].lerp(but, smoothstep(0.0, 1.0, pas))
			ecart.x = vers.x - w.x
			ecart.z = vers.z - w.z
			var soutien := sin(PI * pas)
			levee = (0.095 if i < 2 else 0.06) * soutien
			relief += levee
			ecart -= ici.basis.z * ((0.075 if i < 2 else 0.012) * soutien)
		else:
			ecart.x = lerpf(avance.x, ecart.x, reste)
			ecart.z = lerpf(avance.z, ecart.z, reste)

	if poses[i] and absf(relief - ecart.y) < 0.12:
		ecart.y = relief
	else:
		ecart.y = lerpf(ecart.y, relief, 1.0 - exp(-22.0 * delta))
	# Le plan doit passer sous la pince corrigée, y compris pendant
	# un petit pas en dévers. Le filtre vertical ne doit pas l'enterrer.
	if au_sol and not poses[i] and n.y > 0.6:
		var sous := sol - (n.x * ecart.x + n.z * ecart.z) / n.y
		ecart.y = maxf(ecart.y, clampf(sous - w.y + levee, -0.22, 0.22))
	_ecarts[i] = ecart


## Même levier composé qu'à la fabrication. Une correction latérale tourne le plan
## entier du membre. Recalculer le pôle depuis la cible ferait vriller un carpe tendu.
func _plier(s: Skeleton3D, k: int, ecart: Vector3) -> void:
	var avant := k < 8
	var sommet := _os[k] if avant else s.get_bone_parent(_os[k])
	var haut := s.get_bone_global_pose(sommet)
	var milieu := s.get_bone_global_pose(_os[k + 1] if avant else _os[k])
	var bout := s.get_bone_global_pose(_os[k + 2])
	var u := milieu.origin - haut.origin
	var v := bout.origin - milieu.origin
	var canon := Transform3D.IDENTITY
	if not avant:
		canon = s.get_bone_global_pose(_os[k + 1])
		u += bout.origin - canon.origin
		v = canon.origin - milieu.origin
	var a := u.length()
	var b := v.length()
	var axe := u + v
	var vers := axe + ecart
	var longueur := vers.length()
	if longueur < 0.01:
		return
	vers /= longueur
	var d := clampf(longueur, absf(a - b) + 0.01, (a + b) * (0.999 if avant else 0.978))
	if avant:
		# Sur le pied porteur, la correction de hauteur revient au coude.
		# Relâchement progressif dès que le carpe commence à fléchir.
		var verrou := smoothstep(0.94, 0.997, axe.length() / (a + b))
		d = lerpf(d, axe.length(), verrou)
	var jeu := clampf(longueur - d, -0.095, 0.115)
	d = clampf(longueur - jeu, absf(a - b) + 0.01, (a + b) * (0.999 if avant else 0.978))
	var pivot := Basis(Quaternion(axe.normalized(), vers))
	var pole := (pivot * haut.basis.x).cross(vers).normalized()
	var x := (a * a + d * d - b * b) / (2.0 * d)
	var u2 := vers * x + pole * sqrt(maxf(0.0, a * a - x * x))
	var v2 := vers * d - u2
	var rotation := Basis(Quaternion(u / a, u2.normalized()))
	var b1 := rotation * haut.basis
	var b2 := Basis(Quaternion(v / b, v2.normalized())) * milieu.basis
	var parent := s.get_bone_global_pose(s.get_bone_parent(sommet)).basis
	s.set_bone_pose_rotation(sommet, _locale(parent, b1))
	s.set_bone_pose_rotation(_os[k + 1] if avant else _os[k], _locale(b1, b2))
	if not avant:
		var b3 := rotation * canon.basis
		s.set_bone_pose_rotation(_os[k + 1], _locale(b2, b3))
		b2 = b3
	if absf(jeu) > 0.00001:
		s.set_bone_pose_position(sommet, s.get_bone_pose_position(sommet) + parent.inverse() * vers * jeu)
	s.set_bone_pose_rotation(_os[k + 2], _locale(b2, bout.basis))


static func _locale(parent: Basis, b: Basis) -> Quaternion:
	return (parent.inverse() * b).orthonormalized().get_rotation_quaternion()
