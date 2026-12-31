extends "res://ville/outils/atelier.gd"
## Les lanternes des rues, à bout de potence. Chaque place possible est essayée dans la ville solide : on garde
## celles qui éclairent le plus de rue pavée encore noire, soit une tous les 14 m environ. Bien plus rares ailleurs.
## Celles des portes, de la Zitouna, du souk et de la Kasbah sont posées avec leur monument.

const Parcelles := preload("res://ville/outils/parcelles.gd")
const ESSAIS := 1.5
const BRAS: Array[float] = [0.6, 1.1, 1.6, 2.1]
const RUES_MAX := 100
## Une lanterne de plus doit sortir de la nuit au moins tant de points, un tous les deux mètres.
const GAIN := 2
## Réglages de `lumiere/lampes.gd`, pour juger d'une place comme le jeu la verra.
const PORTEE := 10.0
const DETOUR := 1.2
const LISIBLE := 0.024
const HAUT := 3.3
## Deux lanternes de rue ne se serrent pas plus que cela.
const ECART := 7.0
## Ruelles : une lampe de porte par ce nombre de mètres, au plus.
const ECART_RUELLE := 27.0
## Bords de la place, qui ne sont pas des rues du plan.
const BORDS: Array[Array] = [[52.5, -22.0, 52.5, 20.0], [18.0, -24.5, 48.0, -24.5]]

## Lanternes des rues pavées, lampes de porte des ruelles, points de rue pavée éclairés et comptés.
var pavees := 0
var ruelles := 0
var clairs := 0
var points := 0


class Place:
	var mur := Vector2.ZERO
	var normale := Vector2.ZERO
	var bras := 0.0
	var voit := PackedInt32Array()


var espace: PhysicsDirectSpaceState3D
var _rayon := PhysicsRayQueryParameters3D.new()
var _endroit := PhysicsPointQueryParameters3D.new()
var _rue := PackedVector3Array()
var _clair := PackedByteArray()
var _places: Array[Place] = []
var _murs: Dictionary[Vector2i, Array] = {}
var _gardes: Array[Vector3] = []


func _ranger(e: Parcelles.Arete) -> void:
	var b := Rect2(e.a, Vector2.ZERO).expand(e.b).grow(6.0)
	for x in range(floori(b.position.x / 16.0), floori(b.end.x / 16.0) + 1):
		for z in range(floori(b.position.y / 16.0), floori(b.end.y / 16.0) + 1):
			var c := Vector2i(x, z)
			if not _murs.has(c):
				_murs[c] = []
			_murs[c].append(e)


func batir(p: Parcelles) -> void:
	depart()
	for q in p.maisons:
		for e in q.aretes:
			if e.rue:
				_ranger(e)
	var axes: Array[PackedVector2Array] = []
	for r in Plan.RUES:
		if r[1]:
			axes.append(Plan.points(r))
	for b in BORDS:
		axes.append(PackedVector2Array([Vector2(b[0], b[1]), Vector2(b[2], b[3])]))
	for a in axes:
		_semer(a)
	_clair.resize(_rue.size())
	points = _rue.size()
	for r in s.reperes:
		if r["groupe"] == &"lampe":
			_gardes.append(r["p"])
			for i in _eclaires(r["p"]):
				_clair[i] = 1
	for a in axes:
		_essayer(a)
	_choisir()
	for c in _clair:
		clairs += c
	_ruelles()


func _semer(pts: PackedVector2Array) -> void:
	for k in pts.size() - 1:
		var n := maxi(1, int(pts[k].distance_to(pts[k + 1]) / 2.0))
		for j in n:
			var q := pts[k].lerp(pts[k + 1], float(j) / n)
			_rue.append(Vector3(q.x, Plan.SOL + 1.5, q.y))


func _essayer(pts: PackedVector2Array) -> void:
	for k in pts.size() - 1:
		var l := pts[k].distance_to(pts[k + 1])
		var u := (pts[k + 1] - pts[k]) / l
		for j in int(l / ESSAIS):
			for c: float in [-1.0, 1.0]:
				_accrocher(pts[k] + u * (j + 0.5) * ESSAIS, u.orthogonal() * c)


func _accrocher(o2: Vector2, v: Vector2) -> void:
	var mur := Vector2.INF
	var normale := Vector2.ZERO
	for e: Parcelles.Arete in _murs.get(Vector2i(floori(o2.x / 16.0), floori(o2.y / 16.0)), []):
		var t: Variant = Geometry2D.segment_intersects_segment(o2, o2 + v * 5.0, e.a, e.b)
		if t != null and o2.distance_to(t) < o2.distance_to(mur) and minf(e.a.distance_to(t), e.b.distance_to(t)) > 0.4:
			mur = t
			normale = (e.b - e.a).normalized().orthogonal()
	if mur == Vector2.INF or o2.distance_to(mur) < 1.2:
		return
	if normale.dot(v) > 0.0:
		normale = -normale
	for bras in BRAS:
		if bras > o2.distance_to(mur) + 0.2 or not _libre(mur + normale * bras, HAUT, ECART):
			continue
		var a := Place.new()
		a.mur = mur
		a.normale = normale
		a.bras = bras
		var q := mur + normale * bras
		a.voit = _eclaires(Vector3(q.x, Plan.SOL + HAUT, q.y))
		if a.voit.size() >= GAIN:
			_places.append(a)


## La place qui éclaire le plus de points encore noirs, puis la suivante.
func _choisir() -> void:
	while pavees < RUES_MAX:
		var mieux: Place
		var gain := GAIN - 1
		for a in _places:
			var g := 0
			for i in a.voit:
				g += 1 - _clair[i]
			if g > gain and _libre(a.mur + a.normale * a.bras, HAUT, ECART):
				gain = g
				mieux = a
		if mieux == null:
			return
		_places.erase(mieux)
		if not _poser(mieux.mur, mieux.normale, mieux.bras, HAUT, 0.0):
			continue
		pavees += 1
		for i in mieux.voit:
			_clair[i] = 1


## Points de rue qu'une lampe placée là sort de la nuit.
func _eclaires(p: Vector3) -> PackedInt32Array:
	var r := PackedInt32Array()
	if _plein(p):
		return r
	var portee := _portee(p)
	for i in _rue.size():
		var d := p.distance_to(_rue[i])
		if d < portee and _eclat(d, portee) > LISIBLE and _voit(p, _rue[i]):
			r.append(i)
	return r


func _eclat(d: float, portee: float) -> float:
	return 1.17 * pow(1.0 - pow(d / portee, 4.0), 2.0) * pow(d, -1.4)


## Même contrôle que `lampes_ville` : sous d'autres angles, la lumière passe-t-elle derrière un mur ?
func _fuit(p: Vector3, portee: float) -> bool:
	for a in 40:
		var dir := Vector3.RIGHT.rotated(Vector3.UP, a * TAU / 40.0)
		var d := 1.0
		while d < portee:
			for bas: float in [0.8, 2.2]:
				var q := p + dir * d + Vector3.DOWN * bas
				if _eclat(p.distance_to(q), portee) >= 0.018 and _separe(p, q):
					return true
			d += 0.5
	return false


func _portee(p: Vector3) -> float:
	var r := 1.0
	while r < PORTEE:
		for a in 72:
			var dir := Vector3.RIGHT.rotated(Vector3.UP, a * TAU / 72.0) * r
			for bas: float in [0.8, 2.2]:
				if _separe(p, p + dir + Vector3.DOWN * bas):
					return maxf(1.0, r - 0.4)
		r += 0.5
	return PORTEE


func _separe(p: Vector3, q: Vector3) -> bool:
	if _voit(p, q) or _plein(q):
		return false
	var cote := (q - p).cross(Vector3.UP).normalized() * DETOUR
	for d: Vector3 in [cote, -cote]:
		if (_voit(p, p + d) and _voit(p + d, q)) or (_voit(q, q + d) and _voit(p, q + d)):
			return false
	return true


func _voit(a: Vector3, b: Vector3) -> bool:
	_rayon.from = a
	_rayon.to = b
	return espace.intersect_ray(_rayon).is_empty()


func _plein(q: Vector3) -> bool:
	_endroit.position = q
	return not espace.intersect_point(_endroit, 1).is_empty()


## Rien ne gêne : ni auvent, ni toile, ni balcon, ni voisine trop proche.
func _libre(q: Vector2, haut: float, ecart: float) -> bool:
	var p := Vector3(q.x, Plan.SOL + haut, q.y)
	for g in _gardes:
		if absf(g.y - p.y) < 6.0 and g.distance_to(p) < ecart:
			return false
	for a in o.saillies:
		if Vector2(a.x, a.z).distance_to(q) < a.y + 0.3:
			return false
	return true


func _poser(mur: Vector2, normale: Vector2, bras: float, haut: float, ecart: float) -> bool:
	var q := mur + normale * bras
	var p := Vector3(q.x, Plan.SOL + haut, q.y)
	if not _libre(q, haut, ecart) or _plein(p) or _fuit(p, _portee(p)):
		return false
	pose(mur.x, 0, mur.y, atan2(normale.x, normale.y))
	ici(0, 0.3)
	lampe(0, haut, bras, 0.32, bras)
	fin()
	_gardes.append(p)
	return true


func _ruelles() -> void:
	var portes := s.reperes.filter(func(r: Dictionary) -> bool: return r["groupe"] == &"lampe_porte")
	s.reperes = s.reperes.filter(func(r: Dictionary) -> bool: return r["groupe"] != &"lampe_porte")
	for r: Dictionary in portes:
		var p: Vector3 = r["p"]
		var a: float = r["angle"]
		# Le repère regarde la rue : son avant est la normale du mur
		ruelles += int(_poser(Vector2(p.x, p.z), Vector2(-sin(a), -cos(a)), 0.55, 2.75, ECART_RUELLE))
