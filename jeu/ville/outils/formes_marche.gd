extends RefCounted
## Géométrie locale en mètres. Même codage des couleurs que les décors de Tunis.
const BOIS := Color("755037")
const CLAIR := Color("af8053")
const CORDE := Color("c29b67")
const FER := Color("4e4036")
const LIN := Color("ceb483")
const TERRE := Color("b76238")
const BLEU := Color("315369")
const ROUGE := Color("993f32")
const OCRES := [Color("dc9035"), Color("a13d25"), Color("899047"), Color("d3b057"), Color("673a2b")]

var points := PackedVector3Array()
var normales := PackedVector3Array()
var couleurs := PackedColorArray()
var uv := PackedVector2Array()
var indices := PackedInt32Array()
var pres := true
var hasard := RandomNumberGenerator.new()


func finir(proches: PackedInt32Array) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	a[Mesh.ARRAY_COLOR] = couleurs
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_INDEX] = proches
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {0.022: indices}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
	m.surface_set_name(0, "marche")
	return m


func couleur(c: Color, mat: int) -> Color:
	var t := c.srgb_to_linear()
	return Color(sqrt(t.r / 3.0), sqrt(t.g / 3.0), sqrt(t.b / 3.0), mat / 255.0)


func sommet(p: Vector3, n: Vector3, u: Vector2, c: Color) -> void:
	points.append(p)
	normales.append(n)
	uv.append(u)
	couleurs.append(c)


func face(a: Vector3, b: Vector3, c: Vector3, d: Vector3, ton: Color, mat: int,
		de := Vector2.ZERO, a_uv := Vector2.ZERO) -> void:
	var n := (d - a).cross(b - a).normalized()
	var fin := a_uv if a_uv != Vector2.ZERO else Vector2(a.distance_to(b), a.distance_to(d))
	var t := couleur(ton, mat)
	var k := points.size()
	sommet(a, n, de, t)
	sommet(b, n, Vector2(fin.x, de.y), t)
	sommet(c, n, fin, t)
	sommet(d, n, Vector2(de.x, fin.y), t)
	indices.append_array([k, k+1, k+2, k, k+2, k+3])


func boite(p: Vector3, taille: Vector3, ton: Color, mat := 8, axes := Basis.IDENTITY) -> void:
	for i in 3:
		var x := (i + 1) % 3
		var y := (i + 2) % 3
		for sens: int in [-1, 1]:
			var q := p + axes[i] * (taille[i] * 0.5 * sens)
			var u := axes[x] * (taille[x] * 0.5)
			var v := axes[y] * (-taille[y] * 0.5 * sens)
			face(q-u-v, q+u-v, q+u+v, q-u+v, ton, mat)


func latte(a: Vector3, b: Vector3, e: float, ton := BOIS, mat := 8) -> void:
	var d := (b - a).normalized()
	var axes := Basis.looking_at(d, Vector3.RIGHT if absf(d.y) > 0.95 else Vector3.UP)
	boite((a + b) * 0.5, Vector3(e, e, a.distance_to(b)), ton, mat, axes)


## Profils (rayon, hauteur), du pied à la lèvre, puis retour à l'intérieur.
func tour(p: Vector3, profil: Array, ton: Color, mat: int, n: int, axes := Basis.IDENTITY) -> void:
	var k := points.size()
	var t := couleur(ton, mat)
	for j in profil.size():
		var r: float = profil[j][0]
		var h: float = profil[j][1]
		var avant: Array = profil[maxi(0, j-1)]
		var apres: Array = profil[mini(j+1, profil.size()-1)]
		for i in n+1:
			var a := TAU * i / n
			var d := Vector3(cos(a), 0, sin(a))
			var normale: Vector3 = (d * (apres[1] - avant[1]) - Vector3.UP * (apres[0] - avant[0])).normalized()
			sommet(p + axes * (d * r + Vector3.UP * h), axes * normale, Vector2(a * profil[0][0], h), t)
			if i and j:
				var b := k + j * (n + 1) + i
				var a0 := b - n - 2
				if profil[j-1][0] > 0:
					indices.append_array([a0, a0+1, b])
				if r > 0:
					indices.append_array([a0, b, b-1])


func jarre(p: Vector3, h: float, ton: Color) -> void:
	var r := h * 0.29
	var n := 16 if pres else 8
	var forme := [[r*0.52,0], [r,h*0.54], [r*0.96,h*0.69], [r*0.49,h*0.86], [r*0.46,h], [r*0.32,h], [r*0.27,h*0.73]]
	tour(p, forme, ton, 6, n)
	tour(p, [[r*0.28,h*0.74], [0,h*0.73]], ton.darkened(0.65), 6, n)
	if pres:
		tour(p, [[r*0.49,h*0.94], [r*0.54,h*0.97], [r*0.49,h], [r*0.42,h]], ton.lightened(0.12), 6, n)
		tour(p, [[r*1.01,h*0.53], [r*1.01,h*0.57]], LIN, 6, n)
		for s: int in [-1, 1]:
			var a := p + Vector3(s*r*0.47, h*0.9, 0)
			var b := p + Vector3(s*r*1.04, h*0.84, 0)
			latte(a, b, 0.047*h, ton, 6)
			latte(b, p + Vector3(s*r*0.95,h*0.67,0), 0.049*h, ton, 6)


func panier(p: Vector3, r: float, ton: Color, grain: bool) -> void:
	var h := r * 0.85
	var n := 14 if pres else 7
	tour(p, [[r*0.63,0], [r*0.86,h*0.37], [r,h], [r*0.9,h]], CORDE, 7, n)
	if pres:
		for y: float in [0.46, 0.84]:
			var a := r * (0.8 + y * 0.23)
			tour(p, [[a,h*y], [a*1.01,h*(y+0.07)]], BOIS, 7, n)
	tour(p, [[r*0.92,h*0.94], [r*0.68,h*1.12], [0,h*(1.73 if grain else 1.36)]], ton, 13, n)
	if pres and not grain:
		for i in 17:
			var d := sqrt(i / 17.0)
			var q := p + Vector3(cos(i*2.4)*r*d*0.81,h*(1.36-d*0.3),sin(i*2.4)*r*d*0.81)
			var a := r * (0.14 + 0.06 * sin(i*4.3))
			tour(q, [[a,-a*0.3], [a, a*0.32], [0,a]], ton.darkened(0.08 + 0.08*cos(i)), 6, 5)


func tonneau(p: Vector3, h: float) -> void:
	var r := h * 0.4
	var n := 14 if pres else 8
	tour(p, [[r*0.86,0], [r,h*0.5], [r*0.86,h], [0,h]], CLAIR, 8, n)
	for y: float in [0.1, 0.76]:
		var a := r * (0.9 if y < 0.5 else 0.94)
		tour(p, [[a,y*h], [a*1.045,(y+0.045)*h], [a,(y+0.09)*h]], FER, 17, n)


func ballot(p: Vector3, a: float, ton: Color) -> void:
	var axes := Basis(Vector3.UP, a)
	boite(p + Vector3.UP * 0.21, Vector3(0.78,0.42,0.53), ton, 5, axes)
	for x: float in [-0.24, 0.21]:
		boite(p + axes * Vector3(x,0.21,0), Vector3(0.033,0.443,0.55), BOIS, 7, axes)
	boite(p + Vector3.UP * 0.24, Vector3(0.795,0.035,0.544), BOIS, 7, axes)
