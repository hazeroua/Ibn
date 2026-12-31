extends RefCounted
## Écrit les mouvements de Barq : allures, arrêt, broute, ébrouement, saut. Les membres sont résolus depuis les sabots,
## donc un pied au sol recule tout droit, à vitesse constante. Repère du jeu : l'avant est -Z.

const A := preload("res://cheval/allures_cheval.gd")
const CLES := 80

var places: Dictionary[StringName, Vector3] = {}
var parents: Dictionary[StringName, StringName] = {}
## Le plus grand manque d'un membre trop court pour atteindre le sol (m) : à garder sous quelques millimètres.
var manque := 0.0
var pire := 0.0
var _ou := ""

var _pose: Dictionary[StringName, Quaternion] = {}
var _monde: Dictionary[StringName, Transform3D] = {}
var _glisse: Dictionary[StringName, Vector3] = {}
var _y := 0.0


func _init() -> void:
	for l: Array in OssatureCheval.plan():
		places[l[0]] = OssatureCheval.place(l[2])
		parents[l[0]] = l[1]


func bibliotheque() -> AnimationLibrary:
	var b := AnimationLibrary.new()
	for i in A.LIGNES.size():
		b.add_animation("allure%d" % i, _ecrire(1.0, CLES, true, _allure.bind(A.LIGNES[i])))
		_noter("allure%d" % i)
	b.add_animation(&"arret", _ecrire(1.0, 1, true, _arret))
	_noter("arret")
	b.add_animation(&"broute", _ecrire(9.0, 72, true, _broute))
	_noter("broute")
	b.add_animation(&"ebroue", _ecrire(1.7, 51, false, _ebroue))
	_noter("ebroue")
	b.add_animation(&"saut", _ecrire(1.0, 30, false, _saut))
	_noter("saut")
	return b


func _ecrire(duree: float, cles: int, boucle: bool, poser: Callable) -> Animation:
	var a := Animation.new()
	a.length = duree
	a.loop_mode = Animation.LOOP_LINEAR if boucle else Animation.LOOP_NONE
	var pistes: Dictionary[StringName, int] = {}
	var translations := {}
	var haut := a.add_track(Animation.TYPE_POSITION_3D)
	a.track_set_path(haut, ^"Os:corps")
	for k in cles + 1:
		_pose.clear()
		_glisse.clear()
		_monde.clear()
		_y = 0.0
		var t := float(k) / cles
		poser.call(0.0 if boucle and k == cles else t)
		a.position_track_insert_key(haut, t * duree, places[&"corps"] + Vector3(0, _y, 0))
		for o in _glisse:
			if not translations.has(o):
				translations[o] = a.add_track(Animation.TYPE_POSITION_3D)
				a.track_set_path(translations[o], NodePath("Os:" + o))
			a.position_track_insert_key(translations[o], t * duree, places[o] - places[parents[o]] + _glisse[o])
		for o in _pose:
			if not pistes.has(o):
				pistes[o] = a.add_track(Animation.TYPE_ROTATION_3D)
				a.track_set_path(pistes[o], NodePath("Os:" + o))
			a.rotation_track_insert_key(pistes[o], t * duree, _pose[o])
	return a


func _tourner(o: StringName, x: float, y := 0.0, z := 0.0) -> void:
	_pose[o] = Quaternion.from_euler(Vector3(x, y, z))


func _place(o: StringName) -> Transform3D:
	if o == &"":
		return Transform3D.IDENTITY
	if not _monde.has(o):
		var p := parents[o]
		var ici := places[o] - (places[p] if p != &"" else Vector3.ZERO)
		ici += _glisse.get(o, Vector3.ZERO)
		if o == &"corps":
			ici.y += _y
		_monde[o] = _place(p) * Transform3D(Basis(_pose.get(o, Quaternion.IDENTITY)), ici)
	return _monde[o]


## Pose un membre : place de l'articulation du sabot, angle du paturon, angle du sabot (dans le monde).
func _membre(m: int, but: Vector3, paturon: float, sabot: float, tenue := 0.0, mene := 0.0) -> void:
	var n := OssatureCheval.MEMBRES[m]
	var avant := m < 2
	var haut := StringName("haut" + n)
	var boulet := StringName("boulet" + n)
	var pied := StringName("sabot" + n)
	var course := places[pied].z - but.z
	if avant:
		# L'omoplate précède le pied au soutien. Le coude revient sous le garrot à la verticale.
		var bras := clampf(0.72 * course + mene, -0.41, 0.47)
		_tourner(StringName("epaule" + n), bras, 0.0, signf(but.x) * bras * 0.045)
	var p := _place(parents[haut])
	var hanche := p * (places[haut] - places[parents[haut]])
	var fin := but + Basis(Vector3.RIGHT, paturon) * (places[boulet] - places[pied])
	var v := p.basis.inverse() * (fin - hanche)
	var glisse := Vector3(0, 0, -course * (0.035 if avant else 0.10))
	v -= glisse
	var cote := atan2(v.x, -v.y)
	v = Basis(Vector3.BACK, -cote) * v
	var genou := places[StringName("milieu" + n)]
	var e := genou - places[haut]
	var b := places[boulet] - genou
	if not avant:
		var jarret := places[StringName("canon" + n)]
		e += places[boulet] - jarret
		b = jarret - genou
	var la := Vector2(e.y, e.z).length()
	var lb := Vector2(b.y, b.z).length()
	var d := Vector2(v.y, v.z).length()
	# Un carpe chargé est presque droit. La sangle musculaire suspend le tronc entre
	# les omoplates, le coude peut donc remonter pendant la compression du boulet.
	# À l'arrière, garder le jarret en retrait même à l'extension du levier composé.
	var limite := (la + lb) * (0.9988 if avant else 0.977)
	var exces := d - limite
	var jeu := 0.5 * (exces + sqrt(exces * exces + 0.000025))
	if avant:
		var droit := 0.998 - 0.0025 * smoothstep(0.05, 0.55, absf(course))
		jeu = lerpf(jeu, d - (la + lb) * droit, tenue)
	jeu = clampf(jeu, -0.17, 0.174 if avant else 0.102)
	_glisse[haut] = glisse + Basis(Vector3.BACK, cote) * v.normalized() * jeu
	d -= jeu
	if d - (la + lb) * 0.9995 > manque:
		manque = d - (la + lb) * 0.9995
		_ou = "%s, %.2f devant" % [n, places[pied].z - but.z]
	d = clampf(d, absf(la - lb) + 0.01, (la + lb) * 0.9995)
	var dir := atan2(-v.z, -v.y)
	var t1 := dir + acos(clampf((la * la + d * d - lb * lb) / (2.0 * la * d), -1.0, 1.0)) - atan2(-e.z, -e.y)
	var t2 := dir - acos(clampf((lb * lb + d * d - la * la) / (2.0 * lb * d), -1.0, 1.0)) - atan2(-b.z, -b.y)
	_pose[haut] = Quaternion(Basis(Vector3.BACK, cote) * Basis(Vector3.RIGHT, t1))
	_tourner(StringName("milieu" + n), t2 - t1)
	if not avant:
		_tourner(StringName("canon" + n), t1 - t2)
	var dernier := _place(parents[boulet]).basis
	_pose[boulet] = Quaternion(dernier.inverse() * Basis(Vector3.RIGHT, paturon))
	_tourner(pied, sabot - paturon)


## Articulation du sabot quand il tourne autour de sa pince, posée au sol en z.
func _sur_pince(pied: Vector3, z: float, angle: float) -> Vector3:
	var pince := Vector3(pied.x, 0.0, z - OssatureCheval.PINCE)
	return pince - Basis(Vector3.RIGHT, angle) * Vector3(0, -pied.y, -OssatureCheval.PINCE)


func _allure(t: float, l: PackedFloat32Array) -> void:
	var a := TAU * t
	var c := A.corps_ligne(l, t)
	_y = c.x
	_tourner(&"corps", c.y, 0.0, c.z)
	var g := l[A.GALOP]
	var trot := smoothstep(2.322, 3.078, l[A.VITESSE])
	var rein := lerpf(0.023 * sin(2.0 * a - 1.0), -0.115 * sin(a - TAU * 0.15), g)
	var roue := l[A.ROULIS] * sin(a - 0.52)
	_tourner(&"bassin", rein, roue, -roue * 0.38)
	_tourner(&"poitrail", -rein * 0.42, -roue * 0.7, roue * 0.65)
	# Le pas appelle un grand balancier. Au trot, la nuque stabilise le regard.
	var hoche := lerpf(lerpf(0.095, 0.027, trot) * sin(2.0 * a + 0.58), 0.115 * sin(a - TAU * 0.32), g)
	var retard := lerpf(0.022 * cos(2.0 * a + 0.58), 0.047 * cos(a - TAU * 0.32), g)
	_tourner(&"cou1", 0.083 + 0.064 * trot - 0.276 * g - c.y * 0.48 - hoche)
	_tourner(&"cou2", -0.057 - 0.107 * g - 0.42 * hoche + retard)
	_tourner(&"tete", -0.189 - 0.035 * trot + 0.335 * g + 0.88 * hoche - 1.38 * retard, 0.0, -c.z * 0.6)
	for m in 4:
		_foulee(m, l, fposmod(t - A.instant_poser(l, m), 1.0))


func _foulee(m: int, l: PackedFloat32Array, u: float) -> void:
	var avant := m < 2
	var pied := places[StringName("sabot" + OssatureCheval.MEMBRES[m])]
	var g := l[A.GALOP]
	pied.x *= lerpf(0.92, 0.77, g) if avant else lerpf(1.04, 1.06, g)
	var appui := l[A.APPUI]
	var course := l[A.FOULEE] * appui
	var centre := pied.z - lerpf(0.014 if avant else -0.055, -0.01 if avant else 0.035, g)
	var devant := centre - 0.5 * course
	const LEVE := -0.67
	var attaque := course * (0.29 if avant else 0.34)
	if u < appui:
		var s := u / appui
		var pousse := smoothstep(0.76, 1.05, s)
		var q := LEVE * pousse / smoothstep(0.76, 1.05, 1.0)
		var charge := sin(PI * s)
		var pli := attaque * (1.0 - 2.0 * s) + (0.205 + 0.15 * g) * charge + q * 0.78
		_membre(m, _sur_pince(pied, devant + course * s, q), pli, q, 1.0)
		return
	var t := (u - appui) / (1.0 - appui)
	var p := _sur_pince(pied, devant + course, LEVE)
	var f := _sur_pince(pied, devant, 0.0)
	var elan := l[A.FOULEE] * (1.0 - appui)
	var levee := l[A.LEVEE_ANT if avant else A.LEVEE_POST]
	# Le pied finit sa poussée derrière, passe plié sous le corps, s'ouvre
	# avant le poser et revient déjà vers l'arrière à la vitesse du sol.
	var ferme := smoothstep(0.0, 0.37, t)
	var ouvre := smoothstep(0.32, 0.76 if avant else 0.88, t)
	var pli := lerpf(-attaque + LEVE * 0.78, -1.63 if avant else -1.23, ferme)
	pli = lerpf(pli, attaque + 0.09 * (1.0 - t), ouvre)
	var q := lerpf(lerpf(LEVE, -1.24 if avant else -0.99, ferme), 0.0, ouvre)
	# Le diagonal en l'air se déploie de l'avant vers l'arrière. Le postérieur
	# n'entre dans la trace de l'antérieur qu'une fois le fer dégagé.
	var vague := sin(PI * t)
	var retour := t + (0.035 if avant else -0.053) * vague * vague
	var hauteur := lerpf(p.y, f.y, smoothstep(0.0, 1.0, t)) + levee * sin(PI * pow(t, 0.81 if avant else 1.02))
	var z := _hermite(p.z, f.z, elan * 0.31, elan * (0.59 if avant else 0.36), retour)
	# Pendant les derniers centièmes, rejoindre la vitesse exacte de la pince.
	z += elan * (0.41 if avant else 0.64) * (t - 1.0) * smoothstep(0.945, 1.0, t)
	var but := Vector3(pied.x, hauteur, z)
	var tenue := 1.0 - smoothstep(0.0, 0.10, t) + smoothstep(0.62, 0.865, t)
	_membre(m, but, pli, q, tenue, 0.095 * sin(PI * t))


static func _hermite(a: float, b: float, ma: float, mb: float, t: float) -> float:
	var t2 := t * t
	var t3 := t2 * t
	return (2.0 * t3 - 3.0 * t2 + 1.0) * a + (t3 - 2.0 * t2 + t) * ma + (3.0 * t2 - 2.0 * t3) * b + (t3 - t2) * mb


func _debout() -> void:
	for m in 4:
		var pied := places[StringName("sabot" + OssatureCheval.MEMBRES[m])]
		# Arrêt ouvert : le bipède proche encadre celui du fond.
		pied.z += (-0.065 if m % 2 else 0.059) * (1.0 if m < 2 else -1.25)
		_membre(m, pied, 0.0, 0.0, 1.0)


# Pose de référence uniquement. Les décisions de Barq sont prises en jeu.
func _arret(_t: float) -> void:
	_y = -0.008
	_tourner(&"cou1", 0.1)
	_tourner(&"cou2", -0.06)
	_tourner(&"tete", -0.183)
	_debout()


## Le nez au ras de l'herbe : l'encolure descend jusqu'à ce que le bout du nez soit à 4 cm du sol.
func _broute(t: float) -> void:
	var a := TAU * t
	_y = -0.02
	_tourner(&"corps", -0.05)
	var bas := 0.0
	var haut := 1.0
	for i in 18:
		var k := (bas + haut) * 0.5
		_encolure(k, t)
		var nez := _place(&"tete") * (OssatureCheval.place(Vector3(0, 1.39, 1.23)) - places[&"tete"])
		if nez.y > 0.04 + 0.015 * maxf(0.0, sin(a * 4.0)):
			bas = k
		else:
			haut = k
	_tourner(&"machoire", -0.05 + 0.05 * sin(a * 12.0))

	_debout()


func _encolure(k: float, t: float) -> void:
	for o: StringName in [&"poitrail", &"cou1", &"cou2", &"tete"]:
		_monde.erase(o)
	var cherche := 0.12 * sin(TAU * t)
	_tourner(&"poitrail", -0.25 * k)
	_tourner(&"cou1", -1.75 * k, cherche)
	_tourner(&"cou2", -0.4 * k, cherche * 0.8)
	_tourner(&"tete", 1.6 * k + 0.05 * sin(TAU * t * 4.0), 0.0, cherche)


func _ebroue(t: float) -> void:
	var fort := sin(PI * t) ** 1.5
	var s := sin(TAU * 6.0 * t) * fort
	_tourner(&"cou1", -0.35 * fort, 0.0, 0.08 * s)
	_tourner(&"cou2", -0.1 * fort, 0.0, 0.22 * s)
	_tourner(&"tete", 0.1 * fort, 0.12 * s, 0.35 * s)


## Saut : appel, groupé, détente vers la réception. Le corps suit la trajectoire de la physique, ici on ne plie que les membres.
func _saut(t: float) -> void:
	var tangage := A.tangage_saut(t)
	_tourner(&"corps", tangage)
	_tourner(&"bassin", 0.16 * sin(PI * t))
	_tourner(&"cou1", -0.35 * sin(PI * t) - tangage * 0.5)
	_tourner(&"cou2", -0.1 * sin(PI * t))
	_tourner(&"tete", 0.3 * sin(PI * t))

	for m in 4:
		var avant := m < 2
		var pied := places[StringName("sabot" + OssatureCheval.MEMBRES[m])]
		pied.x *= 0.75
		var h := places[&"corps"] + Vector3(0, _y, 0)
		var libre := Basis(Vector3.RIGHT, tangage) * (pied - h) + h
		var plie := sin(PI * smoothstep(0.0, 0.8, t)) if avant else sin(PI * smoothstep(0.12, 1.0, t))
		libre.y += (0.42 if avant else 0.36) * plie
		libre.z += (-0.08 - 0.22 * smoothstep(0.55, 0.95, t) if avant else lerpf(0.42, -0.25, smoothstep(0.1, 0.95, t)))
		# Jamais sous terre : au départ et à la fin, le corps est encore ou déjà près du sol.
		libre.y = maxf(libre.y, pied.y + 0.02 - 5.4 * t * (1.0 - t))
		_membre(m, libre, -1.0 * plie + tangage, -1.15 * plie + tangage)


## Dit, mouvement par mouvement, ce qui manque au membre le plus court.
func _noter(nom: String) -> void:
	if manque > 0.001:
		print("  %s : il manque %.1f mm (%s)" % [nom, manque * 1000.0, _ou])
	pire = maxf(pire, manque)
	manque = 0.0
