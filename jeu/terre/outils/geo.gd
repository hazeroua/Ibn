extends RefCounted
## Géographie du dehors : hauteurs, pistes, parcelles, milieux. Sert aux outils de fabrication, jamais pendant le jeu.
## Toujours les mêmes résultats : aucun tirage au hasard, seulement des bruits à graine fixe.

const DEMI := 2000.0
const MUR := Vector2(170.0, 150.0)
## Côté moyen d'une parcelle.
const PARCELLE := 62.0
const PART_BLE := 0.34

enum Culture { FRICHE, BLE, LABOUR, FEVES, VERGER, OLIVIERS, JARDIN, JACHERE }

## Demi-largeur en mètres, puis points de passage.
const TRACES: Dictionary[StringName, Array] = {
	&"carthage": [3.2, [[170, 0], [182, 0], [196, -3], [214, -15], [250, -50], [370, -190], [610, -285], [860, -420], [1010, -600], [1105, -700]]],
	&"ariana": [2.8, [[0, -150], [0, -166], [-10, -230], [-75, -380], [-120, -490], [-165, -590]]],
	&"puits": [3.2, [[0, 150], [0, 166], [-15, 230], [-70, 330], [-170, 440], [-300, 545], [-395, 622], [-520, 670], [-700, 690], [-910, 716]]],
	&"oasis": [3.6, [[170, 0], [182, 0], [196, 4], [212, 22], [235, 80], [270, 240], [325, 410], [420, 560], [510, 740], [590, 870], [740, 1005], [930, 1110], [1095, 1215]]],
	&"oliveraie": [2.2, [[-70, 330], [-190, 318], [-310, 325]]],
	&"lac": [2.0, [[235, 80], [300, 92], [370, 78], [418, 70]]],
	&"ronde": [2.2, [[196, 3], [200, 60], [198, 130], [176, 174], [110, 179], [40, 178], [0, 177], [-60, 178], [-130, 178], [-180, 168], [-198, 130], [-199, 0], [-198, -130], [-176, -174], [-60, -178], [0, -177], [60, -178], [176, -174], [198, -130], [200, -60], [197, -6]]],
	&"montagne": [1.8, [[-700, 690], [-735, 860], [-705, 1060], [-745, 1210], [-880, 1265], [-1010, 1310], [-1085, 1400], [-1035, 1470], [-1005, 1535]]],
	&"cote": [1.8, [[-165, -590], [-230, -720], [-190, -900], [-120, -1080], [-140, -1220]]],
}
## x, z, rayon aplati, hauteur (négative : celle du relief au centre).
const PLATS: Array[Vector4] = [
	Vector4(1150, -750, 90, -1), Vector4(-180, -640, 70, -1), Vector4(-420, 640, 32, -1),
	Vector4(-980, 720, 60, -1), Vector4(374, 459, 16, -1), Vector4(640, 940, 60, -1), Vector4(1180, 1280, 80, 14.0),
]
## Où l'on ne cultive ni ne plante : x, z, rayon.
const RESERVES: Array[Vector3] = [
	Vector3(200, 2, 30), Vector3(84, 222, 44), Vector3(374, 459, 34), Vector3(-420, 640, 40),
	Vector3(-180, -640, 66), Vector3(-980, 720, 60), Vector3(1180, 1280, 130), Vector3(1150, -750, 100), Vector3(640, 940, 70),
]
## Maisons des champs, dans les jardins : x, z et angle. La porte regarde vers -Z tourné de l angle.
const MAISONS: Array[Vector3] = [Vector3(262, -104, 2.4), Vector3(-96, 208, 0.4), Vector3(66, -214, 1.3), Vector3(258, 168, 1.7), Vector3(-238, 226, 0.2)]
const AQUEDUC_DEBUT := Vector2(-160, 230)
const AQUEDUC_FIN := Vector2(-820, 1420)

## Chaque piste, lissée, un point tous les 5 m environ.
var pistes: Dictionary[StringName, PackedVector2Array] = {}
var _plats: Array[Vector4] = []
var _n: Array[FastNoiseLite] = []
var _cretes := FastNoiseLite.new()


func _init() -> void:
	for i in 8:
		var b := FastNoiseLite.new()
		b.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
		b.fractal_type = FastNoiseLite.FRACTAL_NONE
		b.seed = 1347 + i * 31
		b.frequency = 1.0
		_n.append(b)
	_cretes.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	_cretes.fractal_type = FastNoiseLite.FRACTAL_RIDGED
	_cretes.fractal_octaves = 4
	_cretes.fractal_gain = 0.45
	_cretes.seed = 77
	_cretes.frequency = 1.0
	for nom: StringName in TRACES:
		pistes[nom] = _lisser(TRACES[nom][1])
	for p in PLATS:
		var q := p
		if q.w < 0.0:
			q.w = roundf(_rivages(p.x, p.y, _brut(p.x, p.y)) * 8.0) / 8.0
		_plats.append(q)


func _lisser(points: Array) -> PackedVector2Array:
	var c := Curve2D.new()
	for i in points.size():
		var avant := _v(points[maxi(i - 1, 0)])
		var apres := _v(points[mini(i + 1, points.size() - 1)])
		var ici := _v(points[i])
		var t := (apres - avant).normalized()
		c.add_point(ici, -t * ici.distance_to(avant) / 3.0, t * ici.distance_to(apres) / 3.0)
	c.bake_interval = 5.0
	return c.get_baked_points()


static func _v(a: Array) -> Vector2:
	return Vector2(a[0], a[1])


func bruit(k: int, x: float, z: float, taille: float) -> float:
	return _n[k].get_noise_2d(x / taille, z / taille)


## Distance au mur d'enceinte : négative dans la ville.
static func distance_mur(x: float, z: float) -> float:
	var q := Vector2(absf(x), absf(z)) - MUR
	return Vector2(maxf(q.x, 0.0), maxf(q.y, 0.0)).length() + minf(maxf(q.x, q.y), 0.0)


## Distance à la mer : positive à terre.
func rivage(x: float, z: float) -> float:
	var dn := z + 1330.0 - 90.0 * bruit(0, x, 3.7, 520.0) - 26.0 * bruit(1, x, 8.1, 150.0)
	var de := 1465.0 + 70.0 * bruit(0, 900.0, z, 460.0) + 22.0 * bruit(1, 700.0, z, 140.0) + smoothstep(480.0, 1150.0, z) * 5000.0 - x
	var h := clampf(0.5 + 0.5 * (de - dn) / 150.0, 0.0, 1.0)
	return lerpf(de, dn, h) - 150.0 * h * (1.0 - h)


func rive_lac(x: float, z: float) -> float:
	var d := Vector2((x - 620.0) / 190.0, (z - 40.0) / 150.0).length()
	return 600.0 if d > 4.0 else (d * (1.0 + 0.08 * bruit(2, x, z, 120.0)) - 1.0) * 168.0


## 1 au bord du sel, moins dedans.
func sebkha(x: float, z: float) -> float:
	var d := Vector2(x + 750.0, z + 520.0).length()
	return 9.0 if d > 520.0 else d / 258.0 * (1.0 + 0.08 * bruit(2, x, z, 130.0))


func dunes(x: float, z: float) -> float:
	var s := x * 0.62 + z * 0.785 + 60.0 * bruit(3, x, z, 360.0)
	return smoothstep(1130.0, 1420.0, s) * smoothstep(380.0, 760.0, x + 50.0 * bruit(3, 77.0, z, 280.0))


func massifs(x: float, z: float) -> float:
	var o := smoothstep(1420.0, 2700.0, -x + 110.0 * bruit(4, 21.0, z, 470.0))
	var s := smoothstep(1720.0, 2900.0, z + 110.0 * bruit(4, x, 33.0, 470.0)) * (1.0 - smoothstep(350.0, 1100.0, x))
	return maxf(o, s) * smoothstep(-1500.0, -950.0, z)


func djebel(x: float, z: float) -> float:
	var d := Vector2(x + 1000.0, (z - 1550.0) * 1.08)
	var l := d.length()
	if l > 760.0:
		return 0.0
	var u := d / maxf(l, 1.0)
	return clampf(1.0 - l / (610.0 + 90.0 * bruit(5, u.x * 1.4, u.y * 1.4, 1.0)), 0.0, 1.0)


## Barkhanes : pente douce au vent, versant raide sous le vent.
func _vague(x: float, z: float, longueur: float, cote: float) -> float:
	var p := (x * 0.86 + z * 0.51) / longueur + cote * bruit(6, x, z, longueur * 3.4)
	var f := p - floorf(p)
	return pow(f / 0.7, 1.35) if f < 0.7 else pow(1.0 - (f - 0.7) / 0.3, 1.15)


func _brut(x: float, z: float) -> float:
	var h := 20.0 + 9.0 * bruit(0, x, z, 620.0) + 4.5 * bruit(1, x, z, 280.0) + 3.0 * bruit(2, x, z, 130.0) + 0.7 * bruit(3, x, z, 42.0)
	h += 30.0 * smoothstep(420.0, 90.0, Vector2(x - 1150.0, z + 750.0).length())
	h += 9.0 * smoothstep(130.0, 22.0, Vector2(x - 374.0, z - 459.0).length())
	var pd := dunes(x, z)
	if pd > 0.0:
		var g := 0.5 + 0.5 * bruit(4, x, z, 330.0)
		h = lerpf(h, 13.0 + _vague(x, z, 128.0, 0.9) * (7.0 + 17.0 * g) + _vague(x + 300.0, z, 46.0, 0.6) * 1.6, pd)
	var pm := massifs(x, z)
	if pm > 0.0:
		h += pm * (90.0 + 170.0 * (1.0 + _cretes.get_noise_2d(x / 900.0, z / 900.0))) + sqrt(pm) * 12.0 * bruit(4, x, z, 95.0)
	var pj := djebel(x, z)
	if pj > 0.0:
		var d := Vector2(x + 1000.0, z - 1550.0)
		# Les ravins divergent depuis la crête. En étirant le bruit dans la
		# direction de la pente, les petits affluents rejoignent le même talweg.
		var v := d * (0.32 + 240.0 / (d.length() + 85.0))
		v += Vector2(bruit(0, x, z, 110.0), bruit(3, x, z, 150.0)) * 12.0
		var arete := _cretes.get_noise_2d(v.x / 185.0 + 11.0, v.y / 185.0 + 3.0)
		var ravin := 1.0 - smoothstep(0.0, 0.24, absf(bruit(7, v.x, v.y, 135.0)))
		var flanc := sin(PI * pj) * smoothstep(0.0, 0.22, pj)
		var corps := 258.0 * pow(pj, 1.55) + flanc * (54.0 * arete - 20.0 * ravin)
		# Échine oblique, interrompue au col. Garder la plate-forme du sommet.
		var dos := absf(d.x + 0.56 * d.y + 13.0 * bruit(6, x, z, 82.0))
		corps += (1.0 - smoothstep(4.0, 72.0, dos)) * smoothstep(0.32, 0.8, pj) * (31.0 + 19.0 * bruit(1, x, z, 85.0))
		h = lerpf(h + corps, 281.0, smoothstep(62.0, 12.0, d.length()))
	# Couloir de l'aqueduc : une pente régulière pour porter les arches.
	var axe := AQUEDUC_FIN - AQUEDUC_DEBUT
	var v := Vector2(x, z) - AQUEDUC_DEBUT
	var t := v.dot(axe) / axe.length_squared()
	if t > -0.06 and t < 1.08:
		var da := absf(v.cross(axe)) / axe.length()
		if da < 95.0:
			var tc := clampf(t, 0.0, 1.0)
			var profil := 15.0 + 9.0 * smoothstep(0.0, 0.75, tc) + 62.0 * pow(smoothstep(0.68, 1.12, tc), 1.4) + 1.1 * bruit(2, x, z, 80.0)
			h = lerpf(h, profil, smoothstep(95.0, 22.0, da) * smoothstep(-0.06, 0.02, t) * smoothstep(1.08, 1.0, t))
	return h


## Raccord au relief jouable, puis deux plis larges aux pieds décalés.
func horizon(x: float, z: float) -> float:
	var h := hauteur(x, z)
	var dehors := maxf(absf(x), absf(z)) - DEMI
	var terre := smoothstep(0.0, 500.0, rivage(x, z))
	if dehors <= 0.0 or terre <= 0.0:
		return h
	var u := x + 120.0 * bruit(2, x, z, 1300.0)
	var v := z + 100.0 * bruit(0, x, z, 1100.0)
	var ouest := -u + 0.21 * v
	var sud := v - 0.14 * u
	var pied := maxf(_pli(ouest, 3340, 1180), _pli(sud, 3620, 1210))
	var fond := maxf(_pli(ouest, 5470, 1650), _pli(sud, 5620, 1540))
	var dos := pied * (116.0 + 62.0 * bruit(0, u, v, 1850.0))
	dos += fond * (282.0 + 114.0 * bruit(1, u, v, 2150.0))
	dos *= 1.0 - smoothstep(900.0, 2900.0, x)
	# Bou Kornine au sud-est, deux sommets inégaux sur un socle commun.
	var a := 0.8 * x - 0.6 * z
	var b := 0.6 * x + 0.8 * z
	var cornes := 205.0 * _pli(a, -310, 540) + 171.0 * _pli(a, 330, 510)
	dos += _pli(b, 5020, 1250) * (253.0 * _pli(a, 0, 1920) + cornes)
	var ravins := _cretes.get_noise_2d(u / 610.0, v / 610.0)
	var colline := 24.0 + 14.0 * bruit(3, x, z, 760.0)
	return lerpf(h, colline + dos * (1.0 + 0.095 * ravins), terre * smoothstep(0.0, 660.0, dehors))


func _pli(x: float, centre: float, largeur: float) -> float:
	return 1.0 - smoothstep(0.0, largeur, absf(x - centre))


func _rivages(x: float, z: float, h: float) -> float:
	var c := rivage(x, z)
	if c < 420.0:
		h = lerpf(maxf(-20.0, c * 0.075) if c < 0.0 else c * 0.05, h, smoothstep(14.0, 330.0 + 50.0 * bruit(1, x, z, 130.0), c))
	var l := rive_lac(x, z)
	if l < 175.0:
		h = lerpf(maxf(-4.5, l * 0.07) if l < 0.0 else l * 0.045, h, smoothstep(4.0, 170.0, l))
	var s := sebkha(x, z)
	if s < 1.75:
		h = lerpf(2.1, h, smoothstep(0.98, 1.7, s))
	return h


## Relief naturel, sans pistes ni ville.
func hauteur(x: float, z: float) -> float:
	var h := _rivages(x, z, _brut(x, z))
	for p in _plats:
		var portee := p.z * 1.45 + 42.0
		var d := Vector2(x - p.x, z - p.y).length()
		if d < portee:
			h = lerpf(p.w, h, smoothstep(p.z, portee, d))
	h -= 1.9 * smoothstep(22.0, 7.0, Vector2(x - 1180.0, z - 1280.0).length())
	return h


## Bosses et creux de quelques pas de large : le sol n'est jamais plat.
func bosses(x: float, z: float) -> float:
	return 0.34 * bruit(5, x, z, 17.0) + 0.13 * bruit(6, x, z, 7.5)


## Raccorde au pied des murs : 12 m exactement jusqu'à 14 m dehors, 1 m plus bas sous la ville.
static func border_ville(x: float, z: float, h: float) -> float:
	var d := distance_mur(x, z)
	if d < -1.0:
		return 11.0
	return 12.0 if d <= 14.0 else lerpf(12.0, h, smoothstep(14.0, 95.0, d))


func oliviers(x: float, z: float) -> float:
	var p := smoothstep(260.0, 130.0, Vector2(x + 350.0, z - 330.0).length())
	p = maxf(p, smoothstep(190.0, 80.0, Vector2(x + 60.0, z + 440.0).length()) * 0.9)
	p = maxf(p, smoothstep(170.0, 70.0, Vector2(x + 420.0, z + 60.0).length()) * 0.9)
	return maxf(p, smoothstep(190.0, 90.0, Vector2(x - 330.0, z + 420.0).length()) * 0.8)


## Part de terre cultivée possible ici, de 0 à 1.
func cultivable(x: float, z: float) -> float:
	var d := distance_mur(x, z)
	if d < 20.0 or d > 760.0:
		return 0.0
	var c := smoothstep(20.0, 26.0, d) * smoothstep(620.0, 480.0, d + 60.0 * bruit(1, x, z, 200.0))
	c = maxf(c, smoothstep(240.0, 170.0, Vector2(x + 180.0, z + 640.0).length()))
	c *= smoothstep(34.0, 60.0, rive_lac(x, z)) * smoothstep(60.0, 120.0, rivage(x, z)) * smoothstep(1.15, 1.3, sebkha(x, z))
	for r in RESERVES:
		c *= smoothstep(r.z, r.z + 6.0, Vector2(x - r.x, z - r.y).length())
	return c * smoothstep(9.0, 13.0, distance_aqueduc(x, z))


static func distance_aqueduc(x: float, z: float) -> float:
	var p := Vector2(x, z)
	return p.distance_to(Geometry2D.get_closest_point_to_segment(p, AQUEDUC_DEBUT, AQUEDUC_FIN))


static func hasard(a: float, b: float, c := 0.0) -> float:
	var s := sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
	return s - floorf(s)


static func centre_parcelle(i: int, j: int) -> Vector2:
	return Vector2(i + 0.5 + 0.62 * (hasard(i, j) - 0.5), j + 0.5 + 0.62 * (hasard(i, j, 1.0) - 0.5)) * PARCELLE


## Parcelle d'un point : x et y sa case, z distance à sa limite.
func parcelle(x: float, z: float) -> Vector3:
	var p := Vector2(x, z)
	var i0 := floori(x / PARCELLE)
	var j0 := floori(z / PARCELLE)
	var pres := Vector2.ZERO
	var case := Vector2i.ZERO
	var d := INF
	for j in range(j0 - 1, j0 + 2):
		for i in range(i0 - 1, i0 + 2):
			var c := centre_parcelle(i, j)
			var e := p.distance_squared_to(c)
			if e < d:
				d = e
				pres = c
				case = Vector2i(i, j)
	var bord := INF
	for j in range(case.y - 2, case.y + 3):
		for i in range(case.x - 2, case.x + 3):
			if i != case.x or j != case.y:
				var c := centre_parcelle(i, j)
				bord = minf(bord, ((c + pres) * 0.5 - p).dot((c - pres).normalized()))
	return Vector3(case.x, case.y, bord)


## Plantation permanente, pour les arbres et leurs collisions.
func plantation(i: int, j: int) -> Culture:
	var c := centre_parcelle(i, j)
	if cultivable(c.x, c.y) < 0.35:
		return Culture.FRICHE
	if oliviers(c.x, c.y) > 0.4:
		return Culture.OLIVIERS
	var t := hasard(i, j, 5.0)
	if distance_mur(c.x, c.y) < 95.0:
		return Culture.JARDIN if t < 0.5 else (Culture.VERGER if t < 0.75 else Culture.FEVES)
	if t < PART_BLE:
		return Culture.BLE
	if t < 0.48:
		return Culture.LABOUR
	if t < 0.61:
		return Culture.FEVES
	if t < 0.74:
		return Culture.VERGER
	return Culture.JACHERE if t < 0.86 else Culture.FRICHE


## Le blé pousse aussi entre les arbres espacés près des murs. On garde les
## planches maraîchères autour des maisons et le même tirage de blé qu'au large.
func culture(i: int, j: int) -> Culture:
	var arbres := plantation(i, j)
	if arbres != Culture.JARDIN or hasard(i, j, 5.0) >= PART_BLE:
		return arbres
	var c := centre_parcelle(i, j)
	for m in MAISONS:
		if c.distance_to(Vector2(m.x, m.y)) < PARCELLE:
			return Culture.JARDIN
	return Culture.BLE


## Sens des rangs d'une parcelle, de 0 à 31 (32 pas dans un demi-tour).
func rang(i: int, j: int) -> int:
	return 3 if culture(i, j) == Culture.OLIVIERS else int(hasard(i, j, 9.0) * 32.0) % 32


## Milieu : sable, roche, vert, humide, chacun de 0 à 1.
func milieu(x: float, z: float, h: float, pente: float) -> Color:
	var c := rivage(x, z)
	var l := rive_lac(x, z)
	var pd := dunes(x, z)
	var g := bruit(1, x, z, 90.0)
	var sable := maxf(maxf(pd, smoothstep(110.0, 30.0, c + 30.0 * g)), smoothstep(16.0, 5.0, l + 5.0 * g))
	var haut := maxf(massifs(x, z) * 2.2, smoothstep(0.16, 0.5, djebel(x, z)))
	var roche := clampf(smoothstep(0.42, 0.8, pente + 0.12 * g) + haut * (0.35 + 0.5 * g), 0.0, 1.0) * (1.0 - pd)
	var source := Vector2(x - 1180.0, z - 1280.0).length()
	var humide := maxf(maxf(smoothstep(14.0, 1.0, l), smoothstep(12.0, 0.0, c)), smoothstep(45.0, 24.0, source))
	var vert := 0.62 + 0.34 * bruit(0, x + 400.0, z, 210.0) + 0.2 * bruit(2, x, z, 60.0)
	vert = maxf(vert, 0.95 * smoothstep(60.0, 12.0, absf(l - 14.0)))
	vert *= (1.0 - sable * 0.9) * (1.0 - roche * 0.75) * smoothstep(0.95, 1.35, sebkha(x, z)) * (1.0 - 0.7 * smoothstep(900.0, 1500.0, z))
	vert = maxf(vert, smoothstep(120.0, 60.0, source) * 0.8)
	if h < 0.05:
		vert = 0.0
	return Color(clampf(sable, 0.0, 1.0), roche, clampf(vert, 0.0, 1.0), clampf(humide, 0.0, 1.0))
