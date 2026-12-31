extends SkeletonModifier3D
## Le film donne le geste principal. Les écarts suivent les pieds effectivement
## animés, y compris au raccord entre deux allures et quand on recule.

var depart := 0.0
var choc := 0.0
var direction := Vector2.ZERO
var epaule := 0.0
var bras := true
var marche := 0.0
var heros := false
var virage := 0.0
var elan := 0.0
var temps := 0.0
var amplitude := 1.0
var geste := &""
var vente := false
var _offre := 0.0
var _appui := 0.0
var _bras := 0.0
var _retard := 0.0
var _os := PackedInt32Array()
var _index_d: int
var _majeur_d: int
var _petit_d: int
var _pieds: PiedsAuSol


func preparer(s: Skeleton3D, pieds: PiedsAuSol) -> void:
	_pieds = pieds
	_index_d = s.find_bone("index1D")
	_majeur_d = s.find_bone("majeur3D")
	_petit_d = s.find_bone("auriculaire3D")
	for nom: String in ["piedG", "piedD", "ventre", "torse", "cou", "tete", "brasG", "brasD", "avantBrasG", "avantBrasD", "mainG", "mainD"]:
		_os.append(s.find_bone(nom))
	s.add_child(self)
	s.move_child(self, pieds.get_index())


func _tourner(s: Skeleton3D, i: int, x: float, y: float, z: float) -> void:
	var os := _os[i]
	s.set_bone_pose_rotation(os, Quaternion.from_euler(Vector3(x, y, z)) * s.get_bone_pose_rotation(os))


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	var g := s.get_bone_global_pose(_os[0]).origin
	var d := s.get_bone_global_pose(_os[1]).origin
	var libre := geste == &"sol"
	var pas := marche if libre else 0.0
	var arret := 1.0 - pas
	var respire := sin(temps * 1.86 + 0.27 * sin(temps * 0.61))
	var repos := tanh(3.2 * sin(temps * 0.53 + 0.42 * sin(temps * 0.39)))
	var avance := clampf((d.z - g.z) * 1.75, -1.0, 1.0) * pas
	# Le droit monte : tout le poids passe à gauche (abscisse négative).
	var cible := clampf((g.y - d.y) * 16.0, -1.0, 1.0) * pas + repos * arret
	if _pieds.active and _pieds._pose[0] != _pieds._pose[1]:
		cible = -1 if _pieds._pose[0] else 1
	elif depart>0:
		cible = -1 if _pieds.cycle<0.5 else 1
	_appui = move_toward(_appui,cible,delta/0.09)
	_bras = lerpf(_bras, avance, 1.0 - exp(-delta/0.065))
	_retard = lerpf(_retard, _bras, 1.0 - exp(-delta/0.10))
	var incline := _appui * amplitude
	var souffle := arret * respire
	var torsion := 0.052 * avance * amplitude
	var anticipation := 0.0
	_offre = move_toward(_offre, 1.0 if vente else 0.0, delta * 3.2)
	if libre:
		_pieds.poids = Vector3(0.018 * incline, -0.008 * absf(elan) - 0.004 * absf(incline) + 0.004 * souffle, -0.019 * elan)
		_pieds.roulis = -0.028 * incline
		anticipation = 0.10 * virage
		_tourner(s, 2, -0.04 * elan, torsion * 0.45, 0.018 * incline)
		_tourner(s, 3, -0.016 * souffle - 0.03 * elan, torsion + anticipation, 0.035 * incline + virage * 0.054)
		for i in (2 if bras else 0):
			var sens := 1.0 if i == 0 else -1.0
			var balancier := sens * amplitude
			var retour := balancier * (_bras - _retard)
			var avant := 0.0
			if heros:
				# L'épaule repart d'abord. Le coude s'ouvre au retour du bras
				# et le poignet finit l'arc sans entraîner toute la manche.
				avant = smoothstep(-0.2, 0.8, -sens * _bras) * pas * (1.0 - smoothstep(2.0, 3.4, _pieds.vitesse))
			_tourner(s, 6 + i, -0.095 * balancier * _bras + avant * 0.047, 0.0, -0.012 * balancier * souffle - sens*0.06*absf(epaule))
			_tourner(s, 8 + i, -0.08 * balancier * _retard + 0.035 * pas - avant * (0.105 + 0.16 * retour), 0.0, 0.0)
			_tourner(s, 10 + i, 0.14 * retour - avant * (0.09 - 0.24 * retour), -0.075 * sens * avant, 0.02 * balancier * souffle)
	else:
		# Laisser les mains sur l'outil. Les gestes de parole ponctuent le souffle.
		if geste == &"marteler":
			# La pose du film est un poing fermé. Réserver le diamètre du
			# manche sans défaire l'opposition du pouce à l'index.
			for i in range(_index_d, _petit_d + 1):
				var pli := 0.655 if i <= _majeur_d else 0.56
				var rotation := s.get_bone_pose_rotation(i)
				s.set_bone_pose_rotation(i, Quaternion.IDENTITY.slerp(rotation, pli))
		if _offre > 0.0 and geste == &"assis":
			_vendre(s)
		var parole := geste == &"parler" or geste == &"vendre"
		var accent := pow(maxf(0.0, sin(temps * 2.4 + sin(temps))), 4.0)
		if parole:
			_tourner(s, 9, 0.15 * accent * amplitude, -0.065 * accent, 0.0)
			_tourner(s, 11, -0.11 * accent, 0.12 * accent, 0.0)
		if parole or geste == &"ecouter" or geste == &"attendre":
			_tourner(s, 3, -0.013 * souffle, 0.037 * repos, 0.018 * incline)
			_tourner(s, 5, -0.061 * accent, 0.0, -0.022 * incline)
		if _pieds.active:
			_pieds.poids = Vector3(0.012*incline,0,0)
			_pieds.roulis = -0.015*incline
	if choc>0 or epaule!=0:
		_tourner(s, 3, -0.155*choc*direction.y, -0.20944*epaule, -0.14*choc*direction.x)
		if heros:
			for i in 2:
				_tourner(s,6+i,0.24*choc,0,(-0.31 if i==0 else 0.31)*choc)
				_tourner(s,8+i,0.32*choc,0,0)
	_tourner(s, 4, 0.011 * souffle, anticipation - torsion * 0.55, -0.012 * incline)
	_tourner(s, 5, 0.033 * elan, anticipation - torsion * 0.45, -0.02 * incline)


## Sous le parasol, se pencher vers le panier, présenter une poignée,
## puis ramener la paume sur les genoux. L'assise reste celle du film.
func _vendre(s: Skeleton3D) -> void:
	var cycle := fposmod(temps + 0.37 * sin(temps * 0.53), 6.7)
	var prendre := smoothstep(0.0, 0.95, cycle) * (1.0 - smoothstep(1.05, 2.1, cycle)) * _offre
	var montrer := smoothstep(1.2, 2.3, cycle) * (1.0 - smoothstep(3.2, 4.3, cycle)) * _offre
	_tourner(s, 2, -0.19 * prendre, -0.11 * prendre, -0.055 * prendre)
	_tourner(s, 3, -0.12 * prendre, 0.18 * montrer, 0.0)
	_tourner(s, 5, -0.21 * prendre + 0.08 * montrer, -0.18 * prendre, 0.0)
	_tourner(s, 7, 0.21 * prendre + 0.43 * montrer, -0.12 * prendre, 0.13 * prendre)
	_tourner(s, 9, -0.22 * prendre + 0.29 * montrer, 0.0, 0.0)
	_tourner(s, 11, -0.25 * montrer, 0.16 * montrer, -0.51 * montrer)
