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
var repos_force := 0.
var maintien := 0.
var allure := Vector4(0,1,0,1)
var geste := &""
var vente := false
var _offre := 0.0
var _appui := 0.0
var appui_prefere := 0.0
var _bras := 0.0
var _retard := 0.0
var _os := PackedInt32Array()
var _pieds: PiedsAuSol
var passant: CorpsAnime
var _plat := false
var _sonde := 0
var decalage_sonde := 0.0
var _origine := Vector3.INF
var _stable := 0.0

# Les cycles sont déjà posés sur le plan des semelles. Vérifier le terrain
# avant de réutiliser cet appui, y compris devant le prochain pas.
func _sur_plan(s: Skeleton3D, delta: float) -> bool:
	var position := s.global_position
	# Dans le rayon d'une rencontre, garder les ancres monde dès l'approche.
	var proche := Monde.heros and position.distance_squared_to(Monde.heros.global_position)<6.25
	if proche or maintien>0 or not _pieds.active or _pieds.recuperation>=0 or choc>0 or passant.equilibre._reprise>0 or epaule!=0 or absf(virage)>.025 or absf(elan)>.04 or absf(_pieds.cote)>.01 or depart>0:
		_plat = false
		_stable = 0
		_sonde = 0
		return false
	_stable += delta
	if _stable<.58+decalage_sonde:
		return false
	_sonde -= 1
	if _pieds.sonder and (_sonde<=0 or absf(position.y-_origine.y)>.005 or position.distance_squared_to(_origine)>.04):
		_origine = position
		_sonde = 8 if marche>.01 else 19
		_plat = true
		var rayon := _pieds._rayon
		for i in (3 if marche>.01 else 2):
			var ici := position+s.global_basis*(Vector3(.1 if i==0 else -.1,0,0) if i<2 else Vector3(0,0,-.43))
			rayon.global_position = ici+Vector3.UP*.58
			rayon.force_raycast_update()
			if rayon.is_colliding() and (absf(rayon.get_collision_point().y-position.y)>.009 or rayon.get_collision_normal().y<.999):
				_plat = false
				break
	return _plat and absf(position.y-_origine.y)<.01


func preparer(s: Skeleton3D, pieds: PiedsAuSol) -> void:
	_pieds = pieds
	for nom: String in ["piedG", "piedD", "ventre", "torse", "cou", "tete", "brasG", "brasD", "avantBrasG", "avantBrasD", "mainG", "mainD", "bassin"]:
		_os.append(s.find_bone(nom))
	s.add_child(self)
	s.move_child(self, pieds.get_index())


func _tourner(s: Skeleton3D, i: int, x: float, y: float, z: float) -> void:
	var os := _os[i]
	s.set_bone_pose_rotation(os, Quaternion.from_euler(Vector3(x, y, z)) * s.get_bone_pose_rotation(os))


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if passant and _sur_plan(s,delta):
		if _pieds._pose[0] or _pieds._pose[1]:
			_pieds.oublier()
		_pieds.active = false
		passant._jambes.active = false
		passant._redresser.active = false
	var g := s.get_bone_global_pose(_os[0]).origin
	var d := s.get_bone_global_pose(_os[1]).origin
	var libre := geste == &"sol"
	var pas := marche if libre else 0.0
	var arret := 1.0 - pas
	var respire := sin(temps * 1.86 + 0.27 * sin(temps * 0.61))
	var repos := tanh(appui_prefere + (2.45 if passant else 3.2) * sin(temps * 0.53 + 0.42 * sin(temps * 0.39)))
	if repos_force!=0.:
		repos = lerpf(repos,signf(repos_force),absf(repos_force))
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
	var incline := _appui * amplitude * lerpf(1.,allure.w,pas)
	var souffle := arret * respire
	var ordinaire := pas * (1.0 - smoothstep(1.95, 2.85, _pieds.vitesse))
	var torsion := lerpf(.052,.012,ordinaire) * avance * amplitude * allure.y
	var anticipation := 0.0
	var bascule := allure.x*pas
	_offre = move_toward(_offre, 1.0 if vente else 0.0, delta * 3.2)
	if libre:
		_pieds.poids = Vector3(0.018 * incline, -0.008 * absf(elan) - 0.004 * absf(incline) + 0.004 * souffle, -0.019 * elan)
		# Le transfert et le roulis du pas sont déjà dans le film. Les
		# ajouter deux fois fait perdre plusieurs centimètres à la jambe.
		_pieds.poids *= 1. - ordinaire
		_pieds.roulis = -0.028 * incline * (1. - ordinaire)
		incline *= 1. - .82 * ordinaire
		anticipation = 0.10 * virage
		if passant and pas>.001:
			# Le talon gauche avance avec le bras droit. La tête compense
			# la flexion du buste et le bassin revient sous le pied porteur.
			_tourner(s,6,-allure.z*avance,0.,0.)
			_tourner(s,7,allure.z*avance,0.,0.)
		_tourner(s, 2, -bascule - 0.04 * elan, torsion * 0.45, 0.018 * incline)
		_tourner(s, 3, -0.016 * souffle - 0.03 * elan, torsion + anticipation, 0.035 * incline + virage * 0.054)
		for i in (2 if bras else 0):
			var sens := 1.0 if i == 0 else -1.0
			var balancier := sens * amplitude * (1. - .8 * ordinaire)
			var retour := balancier * (_bras - _retard)
			var avant := 0.0
			if heros:
				# L'épaule repart d'abord. Le coude s'ouvre au retour du bras
				# et le poignet finit l'arc sans entraîner toute la manche.
				avant = (1. - .82 * ordinaire) * smoothstep(-0.2, 0.8, -sens * _bras) * pas * (1.0 - smoothstep(2.0, 3.4, _pieds.vitesse))
			_tourner(s, 6 + i, -0.095 * balancier * _bras + avant * 0.047, 0.0, -0.012 * balancier * souffle - sens*0.06*absf(epaule))
			_tourner(s, 8 + i, -0.08 * balancier * _retard + 0.035 * pas - avant * (0.105 + 0.16 * retour), 0.0, 0.0)
			_tourner(s, 10 + i, 0.14 * retour - avant * (0.09 - 0.24 * retour), -0.075 * sens * avant, 0.02 * balancier * souffle)
	else:
		# Laisser les mains sur l'outil. Les gestes de parole ponctuent le souffle.
		if bras and _offre > 0.0 and geste == &"assis":
			_vendre(s)
		var parole := geste == &"parler" or geste == &"vendre"
		var accent := pow(maxf(0.0, sin(temps * 2.4 + sin(temps))), 4.0)
		if parole and bras:
			_tourner(s, 9, 0.15 * accent * amplitude, -0.065 * accent, 0.0)
			_tourner(s, 11, -0.11 * accent, 0.12 * accent, 0.0)
		if parole or geste == &"ecouter" or geste == &"attendre":
			_tourner(s, 3, -0.013 * souffle, 0.037 * repos, 0.018 * incline)
			_tourner(s, 5, -0.061 * accent, 0.0, -0.022 * incline)
		if _pieds.active:
			_pieds.poids = Vector3(0.012*incline,0,0)
			_pieds.roulis = -0.015*incline
	if maintien>0.:
		# Un seul transfert de masse, au-dessus du talon. Le vieux film
		# décalait déjà le bassin puis on y ajoutait deux inclinaisons.
		var centre := Vector3(.087*repos_force,.948+.0015*respire,.002)
		var bassin := _os[12]
		var q := Quaternion.from_euler(Vector3(-.04,0,.022*repos_force))
		s.set_bone_pose_rotation(bassin,s.get_bone_pose_rotation(bassin).slerp(q,maintien))
		var depart_bassin := s.get_bone_pose_position(bassin)
		s.set_bone_pose_position(bassin,depart_bassin.lerp(centre,maintien))
		_pieds.poids *= 1.-maintien
		_pieds.roulis *= 1.-maintien
		_pieds.repos = maintien
	if choc>0 or epaule!=0:
		_tourner(s, 3, -0.155*choc*direction.y, -0.20944*epaule, -0.14*choc*direction.x)
		if heros:
			for i in 2:
				_tourner(s,6+i,0.24*choc,0,(-0.31 if i==0 else 0.31)*choc)
				_tourner(s,8+i,0.32*choc,0,0)
	_tourner(s, 4, bascule*.77 + 0.011 * souffle, anticipation - torsion * 0.55, -0.012 * incline)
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
