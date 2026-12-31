extends RefCounted
## Accumule les triangles de la ville, rangés par couche, par îlot et par matière.
## Les formes se dessinent dans `repere` ; un quadrilatère se donne dans le sens inverse des aiguilles, vu de dehors.

## GROS : murs et toits des maisons, jusqu'à une centaine de mètres ; LOIN les remplace au-delà, en simple.
## MASSIF : monuments, rempart et sol, toujours là. MOYEN : portes, volets, étoffes. FIN : clous, lattes, vus de près.
enum Couche { GROS, MOYEN, FIN, MASSIF, LOIN }

const PAS: Array[float] = [34.0, 34.0, 17.0, 34.0, 34.0]


class Lot:
	var couche := 0
	var case := Vector2i.ZERO
	var matiere := &""
	var points := PackedVector3Array()
	var normales := PackedVector3Array()
	var tangentes := PackedFloat32Array()
	var teintes := PackedColorArray()
	var uv := PackedVector2Array()
	var indices := PackedInt32Array()


var lots: Dictionary[String, Lot] = {}
var repere := Transform3D.IDENTITY
## Ampleur des irrégularités des murs, en mètres : rien n'est tiré au cordeau.
var gondole := 0.035
## Ce qui se dessine en GROS part-il dans MASSIF ?
var massif := false

var _ancre := Vector2.ZERO
var _couche := 0
var _matiere := &"chaux"
var _lot: Lot


## Choisit l'îlot qui recevra la suite.
func ici(x: float, z: float) -> void:
	_ancre = Vector2(x, z)
	_ouvrir()


func viser(couche: int, matiere: StringName) -> void:
	_couche = Couche.MASSIF if massif and couche == Couche.GROS else couche
	_matiere = matiere
	_ouvrir()


func _ouvrir() -> void:
	var pas := PAS[_couche]
	var c := Vector2i(floori(_ancre.x / pas), floori(_ancre.y / pas))
	var cle := "%d/%d/%d/%s" % [_couche, c.x, c.y, _matiere]
	if not lots.has(cle):
		var l := Lot.new()
		l.couche = _couche
		l.case = c
		l.matiere = _matiere
		lots[cle] = l
	_lot = lots[cle]


## Place d'un point du repère dans le monde, ondulation comprise. Ondes longues : les raccords restent fermés.
func monde(p: Vector3) -> Vector3:
	var q := repere * p
	if gondole > 0.0:
		var a := q.x * 0.61 + q.z * 0.37 + q.y * 0.45
		var b := q.z * 0.67 - q.x * 0.31 + q.y * 0.39
		q.x += sin(b) * gondole
		q.z += sin(a) * gondole
		q.y += sin(a * 0.8 + 1.3) * gondole * clampf((q.y - 12.5) * 0.4, 0.0, 1.0)
	return q


func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, bas: Color, haut := bas) -> void:
	var n := (c - a).cross(d - b)
	if n.length_squared() < 1e-10:
		return
	var axe := n.abs()
	var ma := monde(a)
	var mb := monde(b)
	var mc := monde(c)
	var md := monde(d)
	var nm := (mc - ma).cross(md - mb).normalized()
	var t: Vector3
	var k := _lot.points.size()
	if axe.y > axe.x and axe.y > axe.z:
		var s := signf(n.y)
		t = repere.basis.x
		_lot.uv.append_array([Vector2(a.x, a.z * s), Vector2(b.x, b.z * s), Vector2(c.x, c.z * s), Vector2(d.x, d.z * s)])
	elif axe.z >= axe.x:
		var s := signf(n.z)
		t = repere.basis.x * s
		_lot.uv.append_array([Vector2(a.x * s, -a.y), Vector2(b.x * s, -b.y), Vector2(c.x * s, -c.y), Vector2(d.x * s, -d.y)])
	else:
		var s := -signf(n.x)
		t = repere.basis.z * s
		_lot.uv.append_array([Vector2(a.z * s, -a.y), Vector2(b.z * s, -b.y), Vector2(c.z * s, -c.y), Vector2(d.z * s, -d.y)])
	t = (t - nm * nm.dot(t)).normalized()
	_lot.points.append_array([ma, mb, mc, md])
	_lot.normales.append_array([nm, nm, nm, nm])
	_lot.tangentes.append_array([t.x, t.y, t.z, 1.0, t.x, t.y, t.z, 1.0, t.x, t.y, t.z, 1.0, t.x, t.y, t.z, 1.0])
	_lot.teintes.append_array([bas, bas, haut, haut])
	_lot.indices.append_array([k, k + 2, k + 1, k, k + 3, k + 2])


func tri(a: Vector3, b: Vector3, c: Vector3, teinte: Color) -> void:
	_facette([a, b, c], teinte)


func _facette(p: Array[Vector3], teinte: Color) -> void:
	var m := monde(p[0])
	var n := (monde(p[1]) - m).cross(monde(p[2]) - m).normalized()
	if n == Vector3.ZERO:
		return
	var t := Vector3.UP.cross(n) if absf(n.y) < 0.9 else Vector3.RIGHT
	t = (t - n * n.dot(t)).normalized()
	var h := n.cross(t)
	var k := _lot.points.size()
	for q in p:
		var w := monde(q)
		_lot.points.append(w)
		_lot.normales.append(n)
		_lot.tangentes.append_array([t.x, t.y, t.z, 1.0])
		_lot.teintes.append(teinte)
		_lot.uv.append(Vector2(w.dot(t), -w.dot(h)))
	_lot.indices.append_array([k, k + 2, k + 1])


## Dessus plat d'un contour (x, z) du repère.
func dalle(contour: PackedVector2Array, y: float, teinte: Color) -> void:
	var ids := Geometry2D.triangulate_polygon(contour)
	for i in range(0, ids.size(), 3):
		var a := contour[ids[i]]
		var b := contour[ids[i + 1]]
		var c := contour[ids[i + 2]]
		if (b - a).cross(c - a) > 0.0:
			var e := b
			b = c
			c = e
		_facette([Vector3(a.x, y, a.y), Vector3(b.x, y, b.y), Vector3(c.x, y, c.y)], teinte)


## Boîte posée en (x, y, z), centrée en x et z. `sans` : lettres des faces absentes parmi D G V R H B (droite, gauche, avant +Z, arrière, haut, bas).
func boite(x: float, y: float, z: float, l: float, h: float, p: float, bas: Color, haut := bas, sans := "B") -> void:
	var a := x - l / 2.0
	var b := x + l / 2.0
	var c := z - p / 2.0
	var d := z + p / 2.0
	var g := y + h
	if not sans.contains("V"):
		quad(Vector3(a, y, d), Vector3(b, y, d), Vector3(b, g, d), Vector3(a, g, d), bas, haut)
	if not sans.contains("R"):
		quad(Vector3(b, y, c), Vector3(a, y, c), Vector3(a, g, c), Vector3(b, g, c), bas, haut)
	if not sans.contains("D"):
		quad(Vector3(b, y, d), Vector3(b, y, c), Vector3(b, g, c), Vector3(b, g, d), bas, haut)
	if not sans.contains("G"):
		quad(Vector3(a, y, c), Vector3(a, y, d), Vector3(a, g, d), Vector3(a, g, c), bas, haut)
	if not sans.contains("H"):
		quad(Vector3(a, g, d), Vector3(b, g, d), Vector3(b, g, c), Vector3(a, g, c), haut)
	if not sans.contains("B"):
		quad(Vector3(a, y, c), Vector3(b, y, c), Vector3(b, y, d), Vector3(a, y, d), bas)


## Boîte aux arêtes hautes rabattues : maçonnerie usée. `fruit` élargit le pied.
func bloc(x: float, y: float, z: float, l: float, h: float, p: float, bas: Color, haut := bas, use := 0.06, fruit := 0.0) -> void:
	var g := y + h
	var r := minf(use, h * 0.45)
	var e: Array[Vector3] = []
	for k: Array in [[l / 2.0 + fruit, y, p / 2.0 + fruit], [l / 2.0, g - r, p / 2.0], [l / 2.0 - r, g, p / 2.0 - r]]:
		for s: Array in [[-1, 1], [1, 1], [1, -1], [-1, -1]]:
			e.append(Vector3(x + k[0] * s[0], k[1], z + k[2] * s[1]))
	for j in 2:
		for i in 4:
			var m := (i + 1) % 4
			quad(e[j * 4 + i], e[j * 4 + m], e[j * 4 + 4 + m], e[j * 4 + 4 + i], bas if j == 0 else haut, haut)
	quad(e[8], e[9], e[10], e[11], haut)


## Poutre carrée d'un point à l'autre.
func poutre(a: Vector3, b: Vector3, e: float, teinte: Color) -> void:
	var d := (b - a).normalized()
	var u := (Vector3.UP if absf(d.y) < 0.9 else Vector3.RIGHT).cross(d).normalized() * e / 2.0
	var v := d.cross(u).normalized() * e / 2.0
	var c: Array[Vector3] = [-u - v, u - v, u + v, -u + v]
	for i in 4:
		var m := (i + 1) % 4
		quad(a + c[i], a + c[m], b + c[m], b + c[i], teinte)
	quad(b + c[0], b + c[1], b + c[2], b + c[3], teinte)
	quad(a + c[3], a + c[2], a + c[1], a + c[0], teinte)


## Forme tournée autour de Y : profil de (rayon, hauteur), du bas vers le haut, ombrage lisse.
func tour(o: Vector3, profil: PackedVector2Array, n: int, bas: Color, haut := bas, cotes := 0.0) -> void:
	var m := profil.size()
	var k := _lot.points.size()
	var y0 := profil[0].y
	var dy := maxf(profil[m - 1].y - y0, 0.01)
	var long := 0.0
	for j in m:
		var avant := profil[maxi(j - 1, 0)]
		var apres := profil[mini(j + 1, m - 1)]
		var pente := (apres - avant).normalized()
		if j > 0:
			long += profil[j].distance_to(profil[j - 1])
		var c := bas.lerp(haut, (profil[j].y - y0) / dy)
		for i in n + 1:
			var a := TAU * i / n
			var r := profil[j].x * (1.0 + cotes * (0.5 + 0.5 * cos(a * n / 2.0)))
			var d := Vector3(sin(a), 0.0, cos(a))
			var nm := (repere.basis * Vector3(d.x * pente.y, -pente.x, d.z * pente.y)).normalized()
			var t := (repere.basis * Vector3(d.z, 0.0, -d.x)).normalized()
			_lot.points.append(monde(o + d * r + Vector3.UP * profil[j].y))
			_lot.normales.append(nm)
			_lot.tangentes.append_array([t.x, t.y, t.z, 1.0])
			_lot.teintes.append(c)
			_lot.uv.append(Vector2(a * profil[0].x, -long))
	for j in m - 1:
		for i in n:
			var p := k + j * (n + 1) + i
			_lot.indices.append_array([p, p + n + 2, p + 1, p, p + n + 1, p + n + 2])


## Étoffe tendue entre quatre coins, qui pend de `creux` au milieu ; bandes de deux couleurs.
func etoffe(a: Vector3, b: Vector3, c: Vector3, d: Vector3, creux: float, une: Color, autre: Color, nu := 6, nv := 4) -> void:
	for j in nv:
		for i in nu:
			var p: Array[Vector3] = []
			for k: Array in [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]:
				var u := float(k[0]) / nu
				var v := float(k[1]) / nv
				var q := a.lerp(b, u).lerp(d.lerp(c, u), v)
				q.y -= creux * 4.0 * u * (1.0 - u) * (0.6 + 1.6 * v * (1.0 - v))
				p.append(q)
			quad(p[0], p[1], p[2], p[3], une if i % 2 == 0 else autre)


## Courbe d'un arc, de gauche à droite. `forme` : 1 plein cintre, plus haut en ogive ; `outre` rentre les naissances.
static func arc(l: float, naissance: float, n: int, forme := 1.0, outre := 0.0) -> PackedVector2Array:
	var pts := PackedVector2Array()
	var a0 := PI + outre
	var a1 := -outre
	for i in n + 1:
		var a := lerpf(a0, a1, float(i) / n)
		pts.append(Vector2(cos(a) * l / 2.0 / maxf(cos(outre), 0.5) * 1.0, naissance + (sin(a) + sin(outre)) * l / 2.0 * forme))
	pts[0].x = -l / 2.0
	pts[n].x = l / 2.0
	return pts


## Mur percé d'un arc, centré en x, faces en z = ±e/2.
func mur_arc(l: float, h: float, e: float, ouv: float, naissance: float, bas: Color, haut := bas, n := 10, forme := 1.0) -> void:
	var o := ouv / 2.0
	for s: float in [1.0, -1.0]:
		var z := s * e / 2.0
		for c: float in [-1.0, 1.0]:
			var x0 := minf(c * o, c * l / 2.0)
			var x1 := maxf(c * o, c * l / 2.0)
			for y: Vector2 in [Vector2(0.0, naissance), Vector2(naissance, h)]:
				_face(x0, x1, y.x, y.y, z, s, bas.lerp(haut, y.x / h), bas.lerp(haut, y.y / h))
	var a := arc(ouv, naissance, n, forme)
	for i in n:
		var p := a[i]
		var q := a[i + 1]
		for s: float in [1.0, -1.0]:
			var z := s * e / 2.0
			var g := [Vector3(p.x, p.y, z), Vector3(q.x, q.y, z), Vector3(q.x, h, z), Vector3(p.x, h, z)]
			if s > 0.0:
				quad(g[0], g[1], g[2], g[3], bas.lerp(haut, 0.6), haut)
			else:
				quad(g[1], g[0], g[3], g[2], bas.lerp(haut, 0.6), haut)
		quad(Vector3(p.x, p.y, -e / 2.0), Vector3(q.x, q.y, -e / 2.0), Vector3(q.x, q.y, e / 2.0), Vector3(p.x, p.y, e / 2.0), bas * 0.9)
	for c: float in [-1.0, 1.0]:
		quad(Vector3(c * o, 0, c * e / 2.0), Vector3(c * o, 0, -c * e / 2.0), Vector3(c * o, naissance, -c * e / 2.0), Vector3(c * o, naissance, c * e / 2.0), bas * 0.9) if c < 0.0 else quad(Vector3(o, 0, -e / 2.0), Vector3(o, 0, e / 2.0), Vector3(o, naissance, e / 2.0), Vector3(o, naissance, -e / 2.0), bas * 0.9)
		var x := c * l / 2.0
		quad(Vector3(x, 0, c * e / 2.0), Vector3(x, 0, -c * e / 2.0), Vector3(x, h, -c * e / 2.0), Vector3(x, h, c * e / 2.0), bas, haut)
	quad(Vector3(-l / 2.0, h, e / 2.0), Vector3(l / 2.0, h, e / 2.0), Vector3(l / 2.0, h, -e / 2.0), Vector3(-l / 2.0, h, -e / 2.0), haut)


func _face(x0: float, x1: float, y0: float, y1: float, z: float, s: float, bas: Color, haut: Color) -> void:
	if x1 - x0 < 0.01 or y1 - y0 < 0.01:
		return
	if s > 0.0:
		quad(Vector3(x0, y0, z), Vector3(x1, y0, z), Vector3(x1, y1, z), Vector3(x0, y1, z), bas, haut)
	else:
		quad(Vector3(x1, y0, z), Vector3(x0, y0, z), Vector3(x0, y1, z), Vector3(x1, y1, z), bas, haut)


## Claveaux d'un arc, en relief de `ep` sur le nu z.
func claveaux(ouv: float, naissance: float, large: float, z: float, ep: float, une: Color, autre: Color, n := 11, forme := 1.0) -> void:
	var a := arc(ouv, naissance, n, forme)
	var b := arc(ouv + large * 2.0, naissance, n, forme * (ouv + large * 1.7) / (ouv + large * 2.0))
	for i in n:
		var c := une if i % 2 == 0 else autre
		quad(Vector3(a[i].x, a[i].y, z + ep), Vector3(a[i + 1].x, a[i + 1].y, z + ep), Vector3(b[i + 1].x, b[i + 1].y, z + ep), Vector3(b[i].x, b[i].y, z + ep), c)
		quad(Vector3(b[i].x, b[i].y, z + ep), Vector3(b[i + 1].x, b[i + 1].y, z + ep), Vector3(b[i + 1].x, b[i + 1].y, z), Vector3(b[i].x, b[i].y, z), c)
		quad(Vector3(a[i].x, a[i].y, z), Vector3(a[i + 1].x, a[i + 1].y, z), Vector3(a[i + 1].x, a[i + 1].y, z + ep), Vector3(a[i].x, a[i].y, z + ep), c)
