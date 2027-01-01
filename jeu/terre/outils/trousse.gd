extends RefCounted
## Formes simples pour bâtir hors les murs : une surface par matière, images en mètres, teinte par sommet.
## `solide` ajoute la collision de même taille. Tout est donné dans le repère du lieu.

var formes: Dictionary[StringName, Array] = {}
## Transform3D, puis Vector3 (boîte) ou Vector2 (rayon, hauteur).
var solides: Array[Array] = []
var hasard := RandomNumberGenerator.new()


func _surface(nom: StringName) -> Array:
	if not formes.has(nom):
		formes[nom] = [PackedVector3Array(), PackedVector3Array(), PackedVector2Array(), PackedColorArray(), PackedInt32Array()]
	return formes[nom]


## Quatre coins dans le sens des aiguilles, vus de dehors.
func carre(nom: StringName, a: Vector3, b: Vector3, c: Vector3, d: Vector3, teinte: Color, normale := Vector3.ZERO) -> void:
	var s := _surface(nom)
	var o: int = s[0].size()
	var n := (c - a).cross(b - a)
	if n.length_squared() < 1e-9:
		n = (d - a).cross(c - a)
	n = n.normalized() if normale == Vector3.ZERO else normale
	var u := Vector3.UP.cross(n).normalized() if absf(n.y) < 0.9 else Vector3.RIGHT
	var v := n.cross(u)
	for p: Vector3 in [a, b, c, d]:
		s[0].append(p)
		s[1].append(n)
		s[2].append(Vector2(p.dot(u), -p.dot(v)))
		s[3].append(teinte)
	s[4].append_array([o, o + 1, o + 2, o, o + 2, o + 3])


## Boîte posée sur son dessous. `fruit` : retrait du haut, en mètres.
func boite(nom: StringName, t: Transform3D, taille: Vector3, teinte: Color, solide := false, fruit := 0.0, dessous := false) -> void:
	var p: Array[Vector3] = []
	for y: float in [0.0, 1.0]:
		var x := taille.x * 0.5 - fruit * y
		var z := taille.z * 0.5 - fruit * y
		for c: Vector2 in [Vector2(-x, -z), Vector2(x, -z), Vector2(x, z), Vector2(-x, z)]:
			p.append(t * Vector3(c.x, y * taille.y, c.y))
	for k in 4:
		var q := (k + 1) % 4
		carre(nom, p[k], p[q], p[q + 4], p[k + 4], teinte.darkened(0.03 * (k % 2)))
	carre(nom, p[4], p[5], p[6], p[7], teinte.lightened(0.03))
	if dessous:
		carre(nom, p[3], p[2], p[1], p[0], teinte.darkened(0.12))
	if solide:
		solides.append([t.translated_local(Vector3.UP * taille.y * 0.5), taille])


func tube(nom: StringName, t: Transform3D, bas: float, haut: float, hauteur: float, cotes: int, teinte: Color, couvercle := true, solide := false) -> void:
	for k in cotes:
		var a := TAU * k / cotes
		var b := TAU * (k + 1) / cotes
		var da := Vector3(cos(a), 0, sin(a))
		var db := Vector3(cos(b), 0, sin(b))
		carre(nom, t * (da * bas), t * (db * bas), t * (db * haut + Vector3.UP * hauteur), t * (da * haut + Vector3.UP * hauteur), teinte)
		if couvercle:
			carre(nom, t * (Vector3.UP * hauteur), t * (da * haut + Vector3.UP * hauteur), t * (db * haut + Vector3.UP * hauteur), t * (Vector3.UP * hauteur), teinte)
	if solide:
		solides.append([t.translated_local(Vector3.UP * hauteur * 0.5), Vector2(maxf(bas, haut), hauteur)])


func coupole(nom: StringName, t: Transform3D, rayon: float, teinte: Color, cotes := 20, rangs := 7) -> void:
	var peau := PackedVector3Array()
	for j in rangs:
		var f0 := PI / 2.0 * j / rangs
		var f1 := PI / 2.0 * (j + 1) / rangs
		for k in cotes:
			var p: Array[Vector3] = []
			for q: Vector2 in [Vector2(k, f0), Vector2(k + 1, f0), Vector2(k + 1, f1), Vector2(k, f1)]:
				var a := TAU * q.x / cotes
				p.append(Vector3(cos(a) * cos(q.y), sin(q.y), sin(a) * cos(q.y)))
			var s := _surface(nom)
			var o: int = s[0].size()
			for v in p:
				s[0].append(t * (v * rayon))
				s[1].append((t.basis * v).normalized())
				s[2].append(Vector2(atan2(v.z, v.x) * rayon, -asin(clampf(v.y, -1, 1)) * rayon))
				s[3].append(teinte)
			# Au sommet les deux derniers sommets se rejoignent.
			var indices := [o, o + 1, o + 2]
			if j < rangs - 1:
				indices.append_array([o, o + 2, o + 3])
			for indice: int in indices:
				s[4].append(indice)
				peau.append(s[0][indice])
			if j == 0:
				# Fermer au nu du tambour et employer exactement les mêmes
				# triangles pour les pieds sur le toit et pour la vue.
				var centre: int = s[0].size()
				s[0].append(t.origin)
				s[1].append(-t.basis.y.normalized())
				s[2].append(Vector2.ZERO)
				s[3].append(teinte)
				for indice: int in [centre, o + 1, o]:
					s[4].append(indice)
					peau.append(s[0][indice])
	var coque := ConcavePolygonShape3D.new()
	coque.set_faces(peau)
	solides.append([Transform3D.IDENTITY, coque])


## Mur percé d'un arc en plein cintre, centré sur X, épais selon Z. `jambe` : hauteur où l'arc commence.
func arche(nom: StringName, t: Transform3D, large: float, haut: float, epais: float, rayon: float, jambe: float, teinte: Color, pans := 12) -> void:
	var e := epais * 0.5
	var bord := large * 0.5
	for s: float in [-1.0, 1.0]:
		# De part et d'autre de l'ouverture, puis au-dessus de l'arc.
		var z := e * s
		for c: float in [-1.0, 1.0]:
			if jambe > 0.0:
				_face(nom, t, [Vector2(c * bord, 0), Vector2(c * rayon, 0), Vector2(c * rayon, jambe), Vector2(c * bord, jambe)], z, s, teinte)
			_face(nom, t, [Vector2(c * bord, jambe), Vector2(c * rayon, jambe), Vector2(c * rayon, haut), Vector2(c * bord, haut)], z, s, teinte)
		for k in pans:
			var a := PI * k / pans
			var b := PI * (k + 1) / pans
			var p := Vector2(cos(a) * rayon, jambe + sin(a) * rayon)
			var q := Vector2(cos(b) * rayon, jambe + sin(b) * rayon)
			_face(nom, t, [p, q, Vector2(q.x, haut), Vector2(p.x, haut)], z, s, teinte)
	for k in pans:
		var a := PI * k / pans
		var b := PI * (k + 1) / pans
		var p := Vector3(cos(a) * rayon, jambe + sin(a) * rayon, 0)
		var q := Vector3(cos(b) * rayon, jambe + sin(b) * rayon, 0)
		var z := Vector3(0, 0, e)
		var n := t.basis * -Vector3(cos((a + b) * 0.5), sin((a + b) * 0.5), 0)
		_oriente(nom, t * (p - z), t * (q - z), t * (q + z), t * (p + z), teinte.darkened(0.08), n)
	for c: float in [-1.0, 1.0]:
		var x := Vector3(c * bord, 0, 0)
		var z := Vector3(0, 0, e)
		var y := Vector3(0, haut, 0)
		_oriente(nom, t * (x - z), t * (x + z), t * (x + z + y), t * (x - z + y), teinte, t.basis * Vector3(c, 0, 0))
		# La tête d'une pile ne couvre pas forcément toute la portée,
		# notamment en pente ou au droit d'une travée ruinée.
		var r := Vector3(c * rayon, 0, 0)
		_oriente(nom, t * (x-z), t * (x+z), t * (r+z), t * (r-z), teinte.darkened(.08), t.basis * Vector3.DOWN)
		if jambe > 0.0:
			var j := Vector3(0, jambe, 0)
			_oriente(nom, t * (r - z), t * (r + z), t * (r + z + j), t * (r - z + j), teinte.darkened(0.06), t.basis * Vector3(-c, 0, 0))
	var h := Vector3(0, haut, 0)
	var l := Vector3(bord, 0, 0)
	var f := Vector3(0, 0, e)
	_oriente(nom, t * (h - l - f), t * (h + l - f), t * (h + l + f), t * (h - l + f), teinte, t.basis * Vector3.UP)


func _face(nom: StringName, t: Transform3D, p: Array, z: float, s: float, teinte: Color) -> void:
	var v: Array[Vector3] = []
	for q: Vector2 in p:
		v.append(t * Vector3(q.x, q.y, z))
	_oriente(nom, v[0], v[1], v[2], v[3], teinte, t.basis * Vector3(0, 0, s))


## Pose un carré du bon côté, quel que soit l'ordre des coins.
func _oriente(nom: StringName, a: Vector3, b: Vector3, c: Vector3, d: Vector3, teinte: Color, dehors: Vector3) -> void:
	if (c - a).cross(b - a).dot(dehors) >= 0.0:
		carre(nom, a, b, c, d, teinte)
	else:
		carre(nom, d, c, b, a, teinte)


## Le nom de la surface est celui de la matière : terre.gd y met la matière commune.
func maille() -> ArrayMesh:
	var m := ArrayMesh.new()
	for nom in formes:
		var s := formes[nom]
		var t := []
		t.resize(Mesh.ARRAY_MAX)
		t[Mesh.ARRAY_VERTEX] = s[0]
		t[Mesh.ARRAY_NORMAL] = s[1]
		t[Mesh.ARRAY_TEX_UV] = s[2]
		t[Mesh.ARRAY_COLOR] = s[3]
		t[Mesh.ARRAY_INDEX] = s[4]
		var st := SurfaceTool.new()
		st.create_from_arrays(t)
		st.generate_tangents()
		st.commit(m)
		m.surface_set_name(m.get_surface_count() - 1, nom)
	return m
