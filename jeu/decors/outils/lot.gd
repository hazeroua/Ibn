class_name LotDecor
## Un maillage en train de se faire : tout y est fondu en une surface, avec trois niveaux de détail choisis à la main.
## Unités : mètres. Une « case » est un numéro d'image dans la planche (voir fabriquer_images.gd).

const BOIS := 5
const LAINE := 6
const CUIR := 7
const TAPIS := 8
const PIERRE := 9
const SATIN := 10
const SABLE := 11
## Côté de la case en mètres : le double du motif de `Matieres.TAILLES`, chaque case le contient quatre fois.
const METRES: Dictionary[int, float] = {5: 2.2, 6: 0.64, 7: 1.2, 8: 1.1, 9: 4.4, 10: 1.0, 11: 3.2}
## Taille de détail (m) qui commande le passage au niveau 1, puis 2 : environ 6 et 20 m sur l'écran de l'auteur.
const SEUILS: Array[float] = [0.0065, 0.021]

var points := PackedVector3Array()
var normales := PackedVector3Array()
var tangentes := PackedFloat32Array()
var couleurs := PackedColorArray()
var uv := PackedVector2Array()
var uv2 := PackedVector2Array()
var niveaux: Array[PackedInt32Array] = [PackedInt32Array(), PackedInt32Array(), PackedInt32Array()]


## Pose un objet scanné. `depart` : niveau de détail vu de près ; `reste` : gardé au loin, sinon il disparaît
## quand ses niveaux sont épuisés (les fruits d'un tas, par exemple : le fond du tas suffit).
func scan(o: ObjetsScannes.Objet, t: Transform3D, teinte := Color.WHITE, depart := 0, reste := true) -> void:
	var gardes: Dictionary[int, int] = {}
	var listes: Array[PackedInt32Array] = []
	for i in 3:
		var n := depart + i
		var l := PackedInt32Array()
		if n <= 2 or reste:
			for k in o.niveaux[mini(n, 2)]:
				if not gardes.has(k):
					gardes[k] = gardes.size()
				l.append(gardes[k])
		listes.append(l)
	var p := PackedVector3Array()
	var n3 := PackedVector3Array()
	var u := PackedVector2Array()
	var c := PackedColorArray()
	var base := t.basis.inverse().transposed()
	for k in gardes:
		p.append(t * o.points[k])
		n3.append((base * o.normales[k]).normalized())
		u.append(o.uv[k])
		c.append(teinte)
	_verser(p, n3, u, c, o.case_image, 0.0, listes)


## Une surface courbe : `f(u, v)` rend un point, u et v de 0 à 1. La normale est dv x du.
## `ferme` : u = 1 rejoint u = 0. `double` : deux faces. `nuance(u, v)` rend un facteur de clarté.
func grille(nu: int, nv: int, f: Callable, image: int, teinte: Color, options := {}) -> void:
	var ferme: bool = options.get("ferme", false)
	var t: Transform3D = options.get("t", Transform3D.IDENTITY)
	var nuance: Callable = options.get("nuance", Callable())
	var p := PackedVector3Array()
	var u := PackedVector2Array()
	var c := PackedColorArray()
	var large := 0.0
	var haut := PackedFloat32Array()
	haut.resize(nu + 1)
	for j in nv + 1:
		var tour := 0.0
		for i in nu + 1:
			var a := 0.0 if ferme and i == nu else float(i) / nu
			var q: Vector3 = t * (f.call(a, float(j) / nv) as Vector3)
			p.append(q)
			if i > 0:
				tour += q.distance_to(p[p.size() - 2])
			if j > 0:
				haut[i] += q.distance_to(p[p.size() - 2 - nu])
			var k: float = nuance.call(a, float(j) / nv) if nuance.is_valid() else 1.0
			c.append(Color(teinte.r * k, teinte.g * k, teinte.b * k))
		large = maxf(large, tour)
	var m: float = METRES[image]
	# Une couture nette sur les formes fermées : un nombre entier de motifs n'est pas utile, la case se répète.
	var decal := Vector2(p[0].x + p[0].z, p[0].y) * 0.37
	var courant := PackedFloat32Array()
	courant.resize(nu + 1)
	for j in nv + 1:
		for i in nu + 1:
			if j > 0:
				courant[i] += p[j * (nu + 1) + i].distance_to(p[(j - 1) * (nu + 1) + i])
			u.append((Vector2(large * i / nu, courant[i]) + decal) / m)
	if options.get("couche", false):
		for i in u.size():
			u[i] = Vector2(u[i].y, u[i].x)
	var n3 := _normales_grille(p, nu, nv, ferme)
	var listes: Array[PackedInt32Array] = []
	var pas: Array = options.get("pas", [1, 2, 4])
	for s: int in pas:
		listes.append(_trame(nu, nv, s) if s > 0 else PackedInt32Array())
	var est_toile := 1.0 if options.get("toile", false) else 0.0
	_verser(p, n3, u, c, image, est_toile, listes)
	if options.get("double", false):
		for i in p.size():
			p[i] -= n3[i] * 0.004
			n3[i] = -n3[i]
		_verser(p, n3, u, c, image, est_toile, listes)


## Un corps tourné : `profil` donne (rayon, hauteur) du bas vers le haut ; `bruit` le rend irrégulier.
func tour(profil: PackedVector2Array, cotes: int, t: Transform3D, image: int, teinte: Color, bruit := 0.0, options := {}) -> void:
	var graine := t.origin.x * 7.3 + t.origin.z * 11.9 + t.origin.y * 3.1
	var f := func(a: float, v: float) -> Vector3:
		var x := v * (profil.size() - 1)
		var i := mini(int(x), profil.size() - 2)
		var q := profil[i].lerp(profil[i + 1], x - i)
		var an := a * TAU
		var r := q.x * (1.0 + bruit * (sin(an * 2.0 + graine) + 0.6 * sin(an * 5.0 + graine * 2.0 + q.y * 9.0)))
		return Vector3(cos(an) * r, q.y, sin(an) * r)
	var o := options.duplicate()
	o["ferme"] = true
	o["t"] = t
	grille(cotes, profil.size() - 1, f, image, teinte, o)


## Une perche, une corde, un rouleau : un tube de `a` à `b`, courbé, plus fin au bout si on veut.
func tube(a: Vector3, b: Vector3, ra: float, rb: float, image: int, teinte: Color, courbe := Vector3.ZERO, cotes := 8, anneaux := 4, bouts := true) -> void:
	var axe := (b - a).normalized()
	var x := axe.cross(Vector3.FORWARD if absf(axe.z) < 0.8 else Vector3.RIGHT).normalized()
	var y := x.cross(axe)
	var f := func(u: float, v: float) -> Vector3:
		var an := u * TAU
		var bosse := 1.0 + 0.05 * sin(v * 17.0 + a.x * 9.0) + 0.04 * sin(an * 3.0 + a.z)
		return a.lerp(b, v) + courbe * (4.0 * v * (1.0 - v)) + (x * cos(an) + y * sin(an)) * lerpf(ra, rb, v) * bosse
	grille(cotes, anneaux, f, image, teinte, {"ferme": true})
	if bouts:
		for bout: Array in [[a, ra, -1.0], [b, rb, 1.0]]:
			var sens: float = bout[2]
			var g := func(u: float, v: float) -> Vector3:
				var an := u * TAU * sens
				return (bout[0] as Vector3) + (x * cos(an) + y * sin(an)) * (bout[1] as float) * (1.0 - v)
			grille(cotes, 1, g, image, teinte.lightened(0.12), {"ferme": true, "pas": [1, 2, 4]})


## Une planche aux arêtes rabotées, longueur selon x. Le fil du bois suit la longueur.
func planche(t: Transform3D, taille: Vector3, image: int, teinte: Color, chanfrein := 0.007) -> void:
	var h := taille * 0.5
	var c := minf(chanfrein, minf(h.y, h.z) * 0.5)
	var coins: Array[Vector2] = [
		Vector2(h.y, -h.z + c), Vector2(h.y, h.z - c), Vector2(h.y - c, h.z), Vector2(-h.y + c, h.z),
		Vector2(-h.y, h.z - c), Vector2(-h.y, -h.z + c), Vector2(-h.y + c, -h.z), Vector2(h.y - c, -h.z)]
	var p := PackedVector3Array()
	var n := PackedVector3Array()
	var u := PackedVector2Array()
	var listes: Array[PackedInt32Array] = [PackedInt32Array(), PackedInt32Array(), PackedInt32Array()]
	var m: float = METRES[image]
	# Une lame de la photo fait environ 13 cm : chaque planche en prend une autre.
	var lame := floorf(fposmod(t.origin.x * 3.7 + t.origin.z * 9.1 + t.origin.y * 5.3, 8.0)) * 0.13
	for k in 8:
		var q := coins[k]
		var r := coins[(k + 1) % 8]
		var d := (r - q).normalized()
		var nn := t.basis.orthonormalized() * Vector3(0.0, d.y, -d.x)
		var i := p.size()
		for e: Array in [[-h.x, q, 0.0], [h.x, q, 0.0], [h.x, r, 1.0], [-h.x, r, 1.0]]:
			p.append(t * Vector3(e[0], e[1].x, e[1].y))
			n.append(nn)
			u.append(Vector2(lame + (e[2] as float) * q.distance_to(r), e[0]) / m)
		for s in 3:
			if s == 0 or k % 2 == 0:
				listes[s].append_array(PackedInt32Array([i, i + 1, i + 2, i, i + 2, i + 3]))
	for sens: float in [-1.0, 1.0]:
		var i := p.size()
		for q in coins:
			p.append(t * Vector3(h.x * sens, q.x, q.y))
			n.append(t.basis.orthonormalized() * Vector3(sens, 0, 0))
			u.append((Vector2(q.y, q.x) + Vector2(lame, 0)) / m)
		for k in 6:
			listes[0].append_array(PackedInt32Array([i, i + k + 1, i + k + 2]))
		for s in [1, 2]:
			listes[s].append_array(PackedInt32Array([i, i + 2, i + 4, i, i + 4, i + 6]))
	var couleur := PackedColorArray()
	couleur.resize(p.size())
	couleur.fill(teinte)
	_verser(p, n, u, couleur, image, 0.0, listes)


func triangles(niveau: int) -> int:
	return niveaux[niveau].size() / 3


func maille(matiere: Material) -> ArrayMesh:
	var m := ArrayMesh.new()
	if points.is_empty():
		return m
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_NORMAL] = normales
	t[Mesh.ARRAY_TANGENT] = tangentes
	t[Mesh.ARRAY_COLOR] = couleurs
	t[Mesh.ARRAY_TEX_UV] = uv
	t[Mesh.ARRAY_TEX_UV2] = uv2
	t[Mesh.ARRAY_INDEX] = niveaux[0]
	var loin := {}
	for i in 2:
		if niveaux[i + 1].size() > 0:
			loin[SEUILS[i]] = niveaux[i + 1]
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t, [], loin)
	m.surface_set_material(0, matiere)
	return m


func _normales_grille(p: PackedVector3Array, nu: int, nv: int, ferme: bool) -> PackedVector3Array:
	var n := PackedVector3Array()
	n.resize(p.size())
	var w := nu + 1
	for j in nv:
		for i in nu:
			var a := j * w + i
			var b := a + 1
			var c := a + w
			var d := c + 1
			var f := (p[c] - p[a]).cross(p[b] - p[a])
			var g := (p[c] - p[d]).cross(p[b] - p[d]) * -1.0
			for k in [a, b, c]:
				n[k] += f
			for k in [d, c, b]:
				n[k] += g
	if ferme:
		for j in nv + 1:
			var s := n[j * w] + n[j * w + nu]
			n[j * w] = s
			n[j * w + nu] = s
	# Aux pôles, tous les points sont au même endroit : une seule normale.
	for j: int in [0, nv]:
		if p[j * w].distance_to(p[j * w + nu / 2]) < 1e-5 and p[j * w].distance_to(p[j * w + nu / 3]) < 1e-5:
			var s := Vector3.ZERO
			for i in w:
				s += n[j * w + i]
			for i in w:
				n[j * w + i] = s
	for i in n.size():
		n[i] = n[i].normalized() if n[i].length_squared() > 1e-16 else Vector3.UP
	return n


func _trame(nu: int, nv: int, s: int) -> PackedInt32Array:
	var l := PackedInt32Array()
	var us := _pas(nu, s if nu >= s * 3 else maxi(1, nu / 3))
	var vs := _pas(nv, s)
	var w := nu + 1
	for j in vs.size() - 1:
		for i in us.size() - 1:
			var a := vs[j] * w + us[i]
			var b := vs[j] * w + us[i + 1]
			var c := vs[j + 1] * w + us[i]
			var d := vs[j + 1] * w + us[i + 1]
			l.append_array(PackedInt32Array([a, b, c, b, d, c]))
	return l


func _pas(n: int, s: int) -> PackedInt32Array:
	var l := PackedInt32Array()
	for i in range(0, n, s):
		l.append(i)
	l.append(n)
	return l


## Ajoute des sommets, oriente chaque triangle d'après ses normales et calcule les tangentes.
func _verser(p: PackedVector3Array, n: PackedVector3Array, u: PackedVector2Array, c: PackedColorArray, image: int, toile: float, listes: Array[PackedInt32Array]) -> void:
	var base := points.size()
	var tu := PackedVector3Array()
	var tv := PackedVector3Array()
	tu.resize(p.size())
	tv.resize(p.size())
	for s in 3:
		var l := listes[s]
		for i in range(0, l.size(), 3):
			var a := l[i]
			var b := l[i + 1]
			var d := l[i + 2]
			var e1 := p[b] - p[a]
			var e2 := p[d] - p[a]
			var face := e1.cross(e2)
			if face.length_squared() < 1e-16:
				continue
			# Godot montre la face dont les sommets tournent dans le sens des aiguilles d'une montre.
			if face.dot(n[a] + n[b] + n[d]) > 0.0:
				niveaux[s].append_array(PackedInt32Array([base + a, base + d, base + b]))
			else:
				niveaux[s].append_array(PackedInt32Array([base + a, base + b, base + d]))
			var d1 := u[b] - u[a]
			var d2 := u[d] - u[a]
			var det := d1.cross(d2)
			if absf(det) < 1e-12:
				continue
			var pu := (e1 * d2.y - e2 * d1.y) / det
			var pv := (e2 * d1.x - e1 * d2.x) / det
			for k in [a, b, d]:
				tu[k] += pu
				tv[k] += pv
	for i in p.size():
		var t := tu[i] - n[i] * n[i].dot(tu[i])
		if t.length_squared() < 1e-14:
			t = n[i].cross(Vector3.UP if absf(n[i].y) < 0.9 else Vector3.RIGHT)
		t = t.normalized()
		tangentes.append_array(PackedFloat32Array([t.x, t.y, t.z, -1.0 if n[i].cross(t).dot(tv[i]) > 0.0 else 1.0]))
		uv2.append(Vector2(image, toile))
	points.append_array(p)
	normales.append_array(n)
	uv.append_array(u)
	couleurs.append_array(c)
