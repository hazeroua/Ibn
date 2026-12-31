extends SceneTree
## Sème arbres, haies, murets et rochers d'après les parcelles et les milieux : `donnees/semis.res`.
##   node outils/godot.mjs script res://terre/outils/fabriquer_semis.gd
## Puis fabriquer_route.gd sur ce tirage et le relief de départ, avant les lieux.

const GeoTerre := preload("res://terre/outils/geo.gd")
const DONNEES := "res://terre/donnees/"
const Culture := GeoTerre.Culture
## Rayon du tronc à taille 1 ; absent : on passe à travers.
const TRONCS: Dictionary[StringName, float] = {
	&"olivier_a": 0.36, &"olivier_b": 0.36, &"pistachier": 0.2, &"caroubier": 0.4, &"figuier": 0.2, &"pin": 0.2,
	&"cypres": 0.22, &"palmier_a": 0.24, &"palmier_b": 0.24, &"bloc_a": 1.05, &"bloc_c": 0.62,
}

var _geo := GeoTerre.new()
var _relief: DonneesRelief
var _r := RandomNumberGenerator.new()
var _semis := DonneesSemis.new()
var _murets := 0


func _initialize() -> void:
	var t0 := Time.get_ticks_msec()
	_r.seed = 1347
	_relief = load(DONNEES + "relief.res") as DonneesRelief
	for j in range(-15, 16):
		for i in range(-15, 16):
			_parcelle(i, j)
	_friches()
	_rives()
	_lieux()
	_combler()
	_oliveraie_lac()
	_renforts()
	_bocage()
	_silhouettes()
	_piemont()
	var total := 0
	for nom in _semis.places:
		var n := _semis.places[nom].size() / 12
		total += n
		print("  %s : %d" % [nom, n])
	print("semis : %d plantes et pierres, %d troncs, %d coins, %s, %d ms" % [total, _semis.troncs.size(), _semis.coins.size(),
		error_string(ResourceSaver.save(_semis, DONNEES + "semis.res", ResourceSaver.FLAG_COMPRESS)), Time.get_ticks_msec() - t0])
	quit()


## Blé sous les oliviers. Après les autres semis pour préserver leurs tirages.
func _oliveraie_lac() -> void:
	var origine := Vector2(240, 40)
	var axe := Vector2.from_angle(_geo.rang(3, 0) * PI / 32.0)
	for j in range(-2, 4):
		for i in range(-6, 4):
			var p := origine + axe * (i * 8.5 - 2.8) + axe.orthogonal() * (j * 8.0 - 1.4)
			p += Vector2(_r.randf_range(-0.7, 0.7), _r.randf_range(-0.7, 0.7))
			if p.y > 54.0 or not _libre(p.x, p.y, 2.0) or p.distance_to(origine) < 8.0:
				continue
			var libre := true
			for tronc in _semis.troncs:
				if p.distance_squared_to(Vector2(tronc.x, tronc.z)) < 25.0:
					libre = false
					break
			if libre:
				_poser(&"olivier_a" if _r.randf() < 0.5 else &"olivier_b", p.x, p.y, _r.randf_range(0.85, 1.26))


func _sols(x: float, z: float) -> Color:
	var i := clampi(roundi((x + 2000.0) / DonneesRelief.PAS), 0, DonneesRelief.COTE - 1)
	var j := clampi(roundi((z + 2000.0) / DonneesRelief.PAS), 0, DonneesRelief.COTE - 1)
	return _relief.sols.get_pixel(i, j)


func _piste(x: float, z: float) -> float:
	return _sols(x, z).r * 17.0 - 4.0


## Rien sur les pistes, au pied des murs, sous l'aqueduc ni dans les lieux réservés.
func _libre(x: float, z: float, marge: float) -> bool:
	if maxf(absf(x), absf(z)) > 1960.0 or GeoTerre.distance_mur(x, z) < 15.0 + marge or _piste(x, z) < 1.2 + marge:
		return false
	for r: Vector3 in GeoTerre.RESERVES:
		if Vector2(x - r.x, z - r.y).length() < r.z:
			return false
	for m: Vector3 in GeoTerre.MAISONS:
		if Vector2(x - m.x, z - m.y).length() < 11.0:
			return false
	return GeoTerre.distance_aqueduc(x, z) > 5.0 + marge


func _poser(nom: StringName, x: float, z: float, taille: float, angle := INF, enfoncer := 0.06, penche := 0.0) -> void:
	var a := _r.randf() * TAU if is_inf(angle) else angle
	# Tirer l’angle avant le filtre pour conserver les autres plantations.
	if TRONCS.has(nom) and not String(nom).begins_with("bloc"):
		if _piste(x, z) < 3.2 * taille or Vector2(x, z).distance_to(Vector2(240, 40)) < 8.0:
			return
	var b := Basis(Vector3.UP, a) * Basis(Vector3.BACK, penche)
	b = b.scaled(Vector3.ONE * taille)
	var y := _relief.hauteur(x, z) - enfoncer * taille
	if not _semis.places.has(nom):
		_semis.places[nom] = PackedFloat32Array()
	_semis.places[nom].append_array([b.x.x, b.y.x, b.z.x, x, b.x.y, b.y.y, b.z.y, y, b.x.z, b.y.z, b.z.z, z])
	if TRONCS.has(nom):
		_semis.troncs.append(Vector4(x, y, z, TRONCS[nom] * taille))


func _parcelle(i: int, j: int) -> void:
	var c := GeoTerre.centre_parcelle(i, j)
	var quoi := _geo.plantation(i, j)
	if _geo.cultivable(c.x, c.y) > 0.35:
		_limites(i, j, c)
	if quoi in [Culture.OLIVIERS, Culture.VERGER, Culture.JARDIN]:
		var a := _geo.rang(i, j) * PI / 32.0
		var u := Vector2(cos(a), sin(a))
		var pas := 8.0 if quoi == Culture.OLIVIERS else (6.5 if quoi == Culture.VERGER else 13.0)
		var fruit: StringName = &"figuier" if GeoTerre.hasard(i, j, 7.0) < 0.55 else &"pistachier"
		for b in range(-7, 8):
			for k in range(-7, 8):
				var p := c + (u * k + Vector2(-u.y, u.x) * b) * pas + Vector2(_r.randf_range(-0.6, 0.6), _r.randf_range(-0.6, 0.6))
				var ici := _geo.parcelle(p.x, p.y)
				if int(ici.x) != i or int(ici.y) != j or ici.z < 3.2 or _r.randf() < 0.08 or not _libre(p.x, p.y, 1.5) or _geo.cultivable(p.x, p.y) < 0.6:
					continue
				if quoi == Culture.OLIVIERS:
					_poser(&"olivier_a" if _r.randf() < 0.55 else &"olivier_b", p.x, p.y, _r.randf_range(0.95, 1.35))
				elif quoi == Culture.VERGER:
					_poser(fruit, p.x, p.y, _r.randf_range(1.25, 1.6) if fruit == &"figuier" else _r.randf_range(0.75, 1.0))
				elif _r.randf() < 0.5:
					_poser([&"palmier_a", &"figuier", &"palmier_b", &"pistachier"][_r.randi() % 4], p.x, p.y, _r.randf_range(0.85, 1.15))
	elif quoi != Culture.FRICHE and _geo.cultivable(c.x, c.y) > 0.6 and _r.randf() < 0.45:
		# Un arbre d'ombre laissé au milieu du champ, ou des pierres rassemblées à la main.
		var p := c + Vector2(_r.randf_range(-9, 9), _r.randf_range(-9, 9))
		if _libre(p.x, p.y, 3.0):
			if _r.randf() < 0.6:
				_poser([&"caroubier", &"olivier_b", &"pistachier"][_r.randi() % 3], p.x, p.y, _r.randf_range(1.2, 1.6))
			else:
				for k in 9:
					var q := p + Vector2(_r.randfn(0, 0.9), _r.randfn(0, 0.9))
					_poser([&"pierre_a", &"pierre_b", &"bloc_d"][k % 3], q.x, q.y, _r.randf_range(0.8, 1.5), INF, 0.03)


## Limites entre parcelles voisines : muret, haie ou simple talus, avec un passage pour Barq au milieu.
func _limites(i: int, j: int, c: Vector2) -> void:
	for dj in range(-1, 3):
		for di in range(-2, 3):
			if dj < 0 or (dj == 0 and di <= 0):
				continue
			var v := GeoTerre.centre_parcelle(i + di, j + dj)
			var milieu := (c + v) * 0.5
			var n := (v - c).normalized()
			var t := Vector2(-n.y, n.x)
			var bornes := Vector2(-80.0, 80.0)
			for bj in range(-2, 5):
				for bi in range(-4, 5):
					if (bi == 0 and bj == 0) or (bi == di and bj == dj):
						continue
					var w := GeoTerre.centre_parcelle(i + bi, j + bj)
					var m := (c + w) * 0.5
					var d := (w - c).dot(t)
					var reste := (m - milieu).dot(w - c)
					if absf(d) < 0.001:
						if reste < 0.0:
							bornes = Vector2.ZERO
					elif d > 0.0:
						bornes.y = minf(bornes.y, reste / d)
					else:
						bornes.x = maxf(bornes.x, reste / d)
			if bornes.y - bornes.x < 14.0:
				continue
			var sorte := GeoTerre.hasard(i * 7 + di, j * 5 + dj, 3.0)
			var passage := lerpf(bornes.x, bornes.y, 0.35 + 0.3 * GeoTerre.hasard(i, j, sorte))
			var coin := milieu + t * (bornes.x + 3.0) + n * 2.2
			if _libre(coin.x, coin.y, 1.0) and _semis.coins.size() < 60 and GeoTerre.distance_mur(coin.x, coin.y) < 420.0:
				_semis.coins.append(Vector4(coin.x, _relief.hauteur(coin.x, coin.y), coin.y, atan2(-n.x, -n.y)))
			var s := bornes.x + 1.5
			while s < bornes.y - 1.5:
				var p := milieu + t * s
				if absf(s - passage) > 3.6 and _libre(p.x, p.y, 1.6) and _geo.cultivable(p.x, p.y) > 0.45:
					_limite(p, t, sorte)
				s += 2.9


func _limite(p: Vector2, t: Vector2, sorte: float) -> void:
	if sorte < 0.42:
		if _r.randf() < 0.07:
			# Un pan écroulé : ses pierres sont restées là.
			for k in 6:
				var q := p + Vector2(_r.randfn(0, 0.8), _r.randfn(0, 0.8))
				_poser([&"pierre_a", &"bloc_d", &"pierre_b"][k % 3], q.x, q.y, _r.randf_range(0.7, 1.2), INF, 0.03)
			return
		var monte := _relief.hauteur(p.x + t.x * 1.45, p.y + t.y * 1.45) - _relief.hauteur(p.x - t.x * 1.45, p.y - t.y * 1.45)
		_poser(&"muret", p.x, p.y, _r.randf_range(0.95, 1.08), atan2(-t.y, t.x), 0.08, atan(monte / 2.9))
		_murets += 1
	elif sorte < 0.78:
		var q := p + Vector2(_r.randf_range(-0.7, 0.7), _r.randf_range(-0.7, 0.7))
		var h := _r.randf()
		if h < 0.5:
			_poser(&"lentisque_a" if h < 0.25 else &"lentisque_c", q.x, q.y, _r.randf_range(0.7, 1.15))
		elif h < 0.62:
			_poser(&"epineux_a", q.x, q.y, _r.randf_range(1.0, 1.6))
		elif h < 0.67:
			_poser([&"figuier", &"caroubier", &"olivier_b"][_r.randi() % 3], q.x, q.y, _r.randf_range(1.0, 1.35))
	elif _r.randf() < 0.2:
		_poser([&"bloc_d", &"pierre_a", &"epineux_a"][_r.randi() % 3], p.x, p.y, _r.randf_range(0.8, 1.4))


## Hors des champs : garrigue, arbres isolés, rochers. Plus serré là où l'on passe.
func _friches() -> void:
	for j in range(-122, 123):
		for i in range(-122, 123):
			var x := i * 16.0 + _r.randf_range(-7, 7)
			var z := j * 16.0 + _r.randf_range(-7, 7)
			if not _libre(x, z, 0.8):
				continue
			var s := _sols(x, z)
			if s.g * 17.0 - 4.0 > 0.0 or s.a > 0.1:
				continue
			var h := _relief.hauteur(x, z)
			if h < 0.8:
				continue
			var proche := maxf(smoothstep(900.0, 350.0, GeoTerre.distance_mur(x, z)), smoothstep(13.0, 11.0, s.r * 17.0 - 4.0))
			var m := _relief.milieux.get_pixel(clampi(roundi((x + 2000.0) / DonneesRelief.PAS / 2.0), 0, 1024), clampi(roundi((z + 2000.0) / DonneesRelief.PAS / 2.0), 0, 1024))
			var t := _r.randf()
			var pres := _r.randf()
			if m.g > 0.3 and t < 0.35:
				_poser(&"bloc_a" if pres < 0.45 else &"bloc_c", x, z, _r.randf_range(0.7, 2.2), INF, 0.25)
				continue
			if m.r > 0.55:
				if t < 0.03:
					_poser(&"tamaris" if pres < 0.6 else &"epineux_a", x, z, _r.randf_range(0.8, 1.5))
				continue
			if t > (0.16 + 0.46 * proche) * (0.4 + m.b):
				continue
			if pres < 0.09:
				_poser([&"caroubier", &"olivier_b", &"pin", &"pistachier"][_r.randi() % 4], x, z, _r.randf_range(1.0, 1.7))
			elif pres < 0.17:
				_poser(&"bloc_c" if pres < 0.14 else &"bloc_a", x, z, _r.randf_range(0.6, 1.2), INF, 0.25)
			else:
				# Les buissons vont par deux ou trois, d'âges différents.
				for k in 1 + _r.randi() % 3:
					var q := Vector2(x + _r.randfn(0, 1.4), z + _r.randfn(0, 1.4))
					_poser([&"lentisque_a", &"lentisque_c", &"epineux_a", &"lentisque_c"][_r.randi() % 4], q.x, q.y, _r.randf_range(0.55, 1.2))


## Roseaux par bancs au bord du lac, avec des trous pour voir l'eau ; tamaris et lauriers en retrait.
func _rives() -> void:
	for k in 2600:
		var a := _r.randf() * TAU
		var e := _r.randf_range(0.93, 1.16)
		var x := 620.0 + cos(a) * 190.0 * e
		var z := 40.0 + sin(a) * 150.0 * e
		var l := _geo.rive_lac(x, z)
		if _piste(x, z) < 5.0 or Vector2(x - 418.0, z - 70.0).length() < 16.0:
			continue
		var banc := _geo.bruit(3, x, z, 38.0)
		if l > -7.0 and l < 2.5 and banc > 0.05:
			_poser(&"roseau", x, z, _r.randf_range(0.75, 1.2), INF, 0.0)
		elif l > 5.0 and l < 22.0 and banc > 0.25 and _r.randf() < 0.3:
			_poser(&"tamaris" if _r.randf() < 0.6 else &"laurier", x, z, _r.randf_range(1.0, 1.7))


func _lieux() -> void:
	# Cimetière : deux oliviers et un cyprès, en lisière.
	for p: Array in [[&"olivier_a", 58, 206, 1.35], [&"cypres", 112, 244, 0.95], [&"olivier_b", 108, 204, 1.15], [&"cypres", 60, 246, 0.8]]:
		_poser(p[0], p[1], p[2], p[3])
	# Marabout : un vieux caroubier et sa pierre plate.
	_poser(&"caroubier", 386, 470, 1.7)
	_poser(&"bloc_d", 383, 466, 1.5, 0.4, 0.2)
	# Puits : trois palmiers.
	for p: Array in [[&"palmier_a", -431, 634, 1.05], [&"palmier_b", -429, 648, 0.85], [&"palmier_a", -409, 651, 0.95]]:
		_poser(p[0], p[1], p[2], p[3])
	# Village : figuiers, oliviers, un palmier au milieu.
	for p: Array in [[&"figuier", -205, -655, 1.5], [&"olivier_a", -160, -668, 1.2], [&"palmier_b", -186, -634, 1.1], [&"figuier", -150, -622, 1.4], [&"olivier_b", -214, -612, 1.1]]:
		_poser(p[0], p[1], p[2], p[3])
	# Oasis : une palmeraie serrée autour de la source.
	for k in 330:
		var a := _r.randf() * TAU
		var d := 24.0 + 92.0 * sqrt(_r.randf())
		var x := 1180.0 + cos(a) * d
		var z := 1280.0 + sin(a) * d
		if _piste(x, z) < 2.5 or (d > 70.0 and _geo.bruit(3, x, z, 40.0) < 0.0):
			continue
		_poser(&"palmier_a" if _r.randf() < 0.55 else &"palmier_b", x, z, _r.randf_range(0.65, 1.2))
	for k in 70:
		var a := _r.randf() * TAU
		var x := 1180.0 + cos(a) * _r.randf_range(17.0, 23.0)
		var z := 1280.0 + sin(a) * _r.randf_range(17.0, 23.0)
		_poser(&"roseau" if k % 3 else &"laurier", x, z, _r.randf_range(0.7, 1.1), INF, 0.0)
	for h: Array in [[-300, 318, 0.0], [392, 476, 1.2], [-414, 652, 0.6], [409, 62, -1.5], [230, 96, -1.2], [70, 190, 3.1], [-40, 262, 2.6], [-14, -214, 0.2], [-172, -612, 0.4]]:
		_semis.haltes.append(Vector4(h[0], _relief.hauteur(h[0], h[1]), h[1], h[2]))


## Où que l'on soit à moins d'un kilomètre des murs, l'œil trouve quelque chose à moins de quinze mètres :
## un buisson, un tas d'épierrage, une grosse pierre laissée là par la charrue.
func _combler() -> void:
	var cases := {}
	for nom in _semis.places:
		var p := _semis.places[nom]
		for i in range(0, p.size(), 12):
			_noter(cases, Vector2(p[i + 3], p[i + 11]))
	var ajouts := 0
	for j in range(-104, 105):
		for i in range(-104, 105):
			var c := Vector2(i, j) * 9.0
			if c.length() > 925.0 or _pres(cases, c, 14.0):
				continue
			for essai in 8:
				var q := c + Vector2.from_angle(_r.randf() * TAU) * _r.randf_range(0.0, 3.0 + essai)
				if not _libre(q.x, q.y, 0.8) or _relief.hauteur(q.x, q.y) < 0.6:
					continue
				var h := _r.randf()
				if h < 0.4:
					_poser([&"lentisque_a", &"lentisque_c", &"epineux_a"][_r.randi() % 3], q.x + _r.randfn(0, 0.9), q.y + _r.randfn(0, 0.9), _r.randf_range(0.5, 1.1))
				elif h < 0.72:
					for k in 3:
						_poser([&"pierre_a", &"pierre_b", &"bloc_d"][k % 3], q.x + _r.randfn(0, 0.7), q.y + _r.randfn(0, 0.7), _r.randf_range(0.7, 1.4), INF, 0.03)
				else:
					_poser(&"bloc_c", q.x, q.y, _r.randf_range(0.5, 1.0), INF, 0.25)
				_noter(cases, q)
				ajouts += 1
				break
	print("étendues comblées : %d" % ajouts)
	var nus := 0
	for k in 1000:
		var p := Vector2.from_angle(_r.randf() * TAU) * _r.randf_range(230.0, 900.0)
		if p.distance_to(Vector2(620, 40)) > 200.0 and not _pres(cases, p, 14.0):
			nus += 1
	print("points sans rien à 14 m : %d sur 1000, pistes et lieux compris" % nus)


func _noter(cases: Dictionary, p: Vector2) -> void:
	var c := Vector2i((p / 14.0).floor())
	if not cases.has(c):
		cases[c] = PackedVector2Array()
	cases[c].append(p)


func _pres(cases: Dictionary, p: Vector2, rayon: float) -> bool:
	var c := Vector2i((p / 14.0).floor())
	for dj in range(-1, 2):
		for di in range(-1, 2):
			for q: Vector2 in cases.get(c + Vector2i(di, dj), PackedVector2Array()):
				if q.distance_to(p) < rayon:
					return true
	return false


## Après les plantations pour ne déplacer ni les rangs ni les haies existantes.
func _renforts() -> void:
	_r.seed = 987
	# Petites colonies au niveau de l'eau réel, racines dans la vase.
	for k in 540:
		var a := _r.randf() * TAU
		var p := Vector2(620, 40) + Vector2.from_angle(a) * Vector2(190, 150) * _r.randf_range(0.90, 1.10)
		if _piste(p.x, p.y) < 4.0 or _geo.bruit(3, p.x, p.y, 38.0) < -0.07:
			continue
		for j in 4:
			var q := p + Vector2(_r.randfn(0, 1.6), _r.randfn(0, 1.6))
			var h := _relief.hauteur(q.x, q.y)
			if h > -0.36 and h < 0.22 and _piste(q.x, q.y) > 3.0:
				_poser(&"roseau", q.x, q.y, _r.randf_range(0.58, 1.0), INF, 0.0)
	# Dans les combes, des lentisques. Au débouché des ravins, des éboulis.
	for k in 6200:
		var p := Vector2(_r.randf_range(-1930, 0), _r.randf_range(920, 1930))
		if _relief.hauteur(p.x, p.y) < 44.0 or not _libre(p.x, p.y, 3.0):
			continue
		var v := ((p + Vector2.ONE * 2000.0) / DonneesRelief.PAS).round()
		var relief := _relief.normales.get_pixel(int(v.x), int(v.y))
		var pierre := relief.b < 0.46 or _geo.bruit(1, p.x, p.y, 42.0) > 0.18
		for j in 3:
			var q := p + Vector2(_r.randfn(0, 2.2), _r.randfn(0, 2.2))
			if not _libre(q.x, q.y, 1.2):
				continue
			if pierre:
				_poser(&"bloc_d" if j == 0 else &"pierre_b", q.x, q.y, _r.randf_range(0.82, 1.7), INF, 0.11)
			else:
				_poser(&"lentisque_c" if j == 0 else &"epineux_a", q.x, q.y, _r.randf_range(0.6, 1.05), INF, 0.12)


## Des arbres isolés parmi les grandes cultures.
func _bocage() -> void:
	for j in range(-19, 28):
		for i in range(-27, 21):
			var p := GeoTerre.centre_parcelle(i, j)
			if p.length() < 810.0 or not _libre(p.x, p.y, 3.5):
				continue
			if _geo.dunes(p.x, p.y) > 0.2 or _geo.sebkha(p.x, p.y) < 1.2:
				continue
			var h := _relief.hauteur(p.x, p.y)
			if h < 4.0 or h > 42.0 or _geo.rive_lac(p.x, p.y) < 22.0:
				continue
			if _r.randf() < (0.42 if p.x > 800 and absf(p.y) < 440 else 0.19):
				_poser(&"caroubier" if _r.randf() < 0.45 else &"olivier_b", p.x, p.y, _r.randf_range(1.2, 1.7))


## Au-delà des derniers lots en volume, deux triangles par arbre de la plaine.
func _silhouettes() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var nombre := 0
	for nom: StringName in [&"olivier_b", &"caroubier", &"pin", &"pistachier"]:
		var t := _semis.places[nom]
		for k in range(0, t.size(), 12):
			var pied := Vector3(t[k + 3], t[k + 7], t[k + 11])
			if Vector2(pied.x, pied.z).length() < 755.0 or pied.y > 55.0:
				continue
			var taille := t[k + 5]
			var haut := (5.8 if nom == &"pin" else 4.4) * taille
			var large := (1.7 if nom == &"pin" else 2.6) * taille
			var ton := Color(_r.randf(), _r.randf(), _r.randf())
			for coin: Vector2 in [Vector2.ZERO, Vector2.RIGHT, Vector2.ONE, Vector2.DOWN]:
				st.set_color(ton)
				st.set_uv(coin)
				st.set_uv2(Vector2(large, haut))
				st.add_vertex(pied)
			for i: int in [0, 1, 2, 0, 2, 3]:
				st.add_index(nombre * 4 + i)
			nombre += 1
	print("silhouettes : %d arbres, %s" % [nombre, error_string(ResourceSaver.save(st.commit(), DONNEES + "silhouettes.res", ResourceSaver.FLAG_COMPRESS))])



func _plaine(p: Vector2) -> bool:
	var sol := _sols(p.x, p.y)
	return sol.g * 17.0 < 4.0 and sol.a < 0.1 and _relief.hauteur(p.x, p.y) < 43.0 and _libre(p.x, p.y, 1.8)


## Des langues de friche au pied du djebel, coupées par les anciennes terrasses.
func _piemont() -> void:
	_r.seed = 19384
	for i in 2350:
		var p := Vector2(_r.randf_range(-1390, -315), _r.randf_range(565, 1410))
		if not _plaine(p):
			continue
		var axe := Vector2.from_angle(0.44 + _geo.bruit(1, p.x, p.y, 105.0) * 1.7)
		var mur := _r.randf() < 0.065
		if mur:
			for j in range(-3, _r.randi_range(2, 7)):
				var q := p + axe * (j * 2.9)
				if _plaine(q):
					_limite(q, axe, 0.1)
			p += axe.orthogonal() * 2.6
		var buissons := _r.randi_range(0, 3)
		for j in _r.randi_range(4, 10):
			var q := p + axe * _r.randfn(0, 3.8) + axe.orthogonal() * _r.randfn(0, 1.15)
			if not _plaine(q):
				continue
			if j < buissons:
				_poser(&"lentisque_a" if _r.randf() < 0.4 else &"lentisque_c", q.x, q.y, _r.randf_range(0.64, 1.27))
			else:
				_poser(&"asphodeles", q.x, q.y, _r.randf_range(0.6, 1.24), INF, 0.035)
