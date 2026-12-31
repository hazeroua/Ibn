extends RefCounted
## Assemble les sommets de Barq : peau, harnais, crins. Tout s'écrit tête vers +Z et se tourne à la sortie.
## Couleur : teinte linéaire, creux dans l'alpha. UV2.x : la matière lue par `cheval.gdshader`.

const Chair := preload("res://cheval/outils/chair.gd")
enum { POIL, CUIR, LAINE, METAL, OEIL }

var chair: Chair
var rang := OssatureCheval.rangs()
var p := PackedVector3Array()
var n := PackedVector3Array()
var c := PackedColorArray()
var uv := PackedVector2Array()
var uv2 := PackedVector2Array()
var repos := PackedFloat32Array()
var os := PackedInt32Array()
var poids := PackedFloat32Array()
var t := PackedInt32Array()


func _init(ch: Chair) -> void:
	chair = ch


func sommet(q: Vector3, g: Vector3, teinte: Color, u: Vector2, v: Vector2, w: Dictionary) -> int:
	p.append(OssatureCheval.place(q))
	n.append(OssatureCheval.place(g))
	c.append(teinte.linear_to_srgb())
	uv.append(u)
	uv2.append(v)
	repos.append_array(PackedFloat32Array([q.x, q.y, q.z]))
	var liste := w.keys()
	liste.sort_custom(func(a: StringName, b: StringName) -> bool: return w[a] > w[b])
	var somme := 0.0
	for i in mini(4, liste.size()):
		somme += w[liste[i]]
	for i in 4:
		os.append(rang[liste[i]] if i < liste.size() else 0)
		poids.append(w[liste[i]] / somme if i < liste.size() else 0.0)
	return p.size() - 1


## Une nappe de (ni + 1) × (nj + 1) points. `point(i, j)` donne la place, `pesee(q)` les os.
## `centre` dit où est le dedans ; z infini : au milieu de la même tranche. envers : la nappe se voit des deux côtés.
func nappe(ni: int, nj: int, point: Callable, teinte: Callable, matiere: int, pesee: Callable, centre: Vector3, envers := false) -> void:
	var q := PackedVector3Array()
	for i in ni + 1:
		for j in nj + 1:
			q.append(point.call(i, j))
	var m := nj + 1
	var rond := q[0].distance_to(q[nj]) < 0.0005
	for face: float in ([1.0, -1.0] if envers else [1.0]):
		var debut := p.size()
		var long := 0.0
		for i in ni + 1:
			if i > 0:
				long += q[i * m + nj / 2].distance_to(q[(i - 1) * m + nj / 2])
			var large := 0.0
			for j in m:
				var ici := q[i * m + j]
				var a := q[mini(i + 1, ni) * m + j] - q[maxi(i - 1, 0) * m + j]
				var jp := (j + 1) % nj if rond else mini(j + 1, nj)
				var jm := (j - 1 + nj) % nj if rond else maxi(j - 1, 0)
				var g := a.cross(q[i * m + jp] - q[i * m + jm])
				var dehors := ici - Vector3(centre.x, centre.y, ici.z if is_inf(centre.z) else centre.z)
				if g.length_squared() < 1e-14:
					g = dehors
				g = g.normalized() * (1.0 if g.dot(dehors) > 0.0 else -1.0) * face
				if j > 0:
					large += ici.distance_to(q[i * m + j - 1])
				sommet(ici, g, teinte.call(i, j), Vector2(large, long), Vector2(matiere, 0.0), pesee.call(ici))
		for i in ni:
			for j in nj:
				var a := debut + i * m + j
				_face(a, a + 1, a + m + 1)
				_face(a, a + m + 1, a + m)


func _face(a: int, b: int, d: int) -> void:
	var g := (p[b] - p[a]).cross(p[d] - p[a])
	if g.length_squared() < 1e-14:
		return
	if g.dot(n[a] + n[b] + n[d]) > 0.0:
		t.append_array(PackedInt32Array([a, d, b]))
	else:
		t.append_array(PackedInt32Array([a, b, d]))


## Un cordon le long d'un chemin ; rayon et aplatissement (vers `plat`) à chaque point.
func cordon(chemin: PackedVector3Array, rayons: PackedFloat32Array, cotes: int, teinte: Color, matiere: int, pesee: Callable, plat := Vector3.ZERO, aplat := 1.0) -> void:
	var debut := p.size()
	var m := chemin.size()
	var cote := Vector3.RIGHT
	var long := 0.0
	for i in m:
		var axe := (chemin[mini(i + 1, m - 1)] - chemin[maxi(i - 1, 0)]).normalized()
		if plat != Vector3.ZERO:
			cote = plat
		elif absf(axe.dot(cote)) > 0.95:
			cote = Vector3.FORWARD
		var a := (cote - axe * axe.dot(cote)).normalized()
		var b := axe.cross(a)
		if i > 0:
			long += chemin[i].distance_to(chemin[i - 1])
		for j in cotes + 1:
			var w := TAU * j / cotes
			var d := a * cos(w) * aplat + b * sin(w)
			var g := (a * cos(w) / aplat + b * sin(w)).normalized()
			sommet(chemin[i] + d * rayons[i], g, teinte, Vector2(w * rayons[i], long), Vector2(matiere, 0.0), pesee.call(chemin[i]))
	for i in m - 1:
		for j in cotes:
			var a := debut + i * (cotes + 1) + j
			_face(a, a + 1, a + cotes + 2)
			_face(a, a + cotes + 2, a + cotes + 1)
	for bout: int in [0, m - 1]:
		var axe := (chemin[bout] - chemin[1 if bout == 0 else m - 2]).normalized()
		var k := sommet(chemin[bout] + axe * rayons[bout] * 0.3, axe, teinte, Vector2.ZERO, Vector2(matiere, 0.0), pesee.call(chemin[bout]))
		for j in cotes:
			var a := debut + bout * (cotes + 1) + j
			_face(k, a, a + 1)


func boule(o: Vector3, r: Vector3, ni: int, nj: int, teinte: Color, matiere: int, pesee: Callable) -> void:
	var debut := p.size()
	for i in ni + 1:
		for j in nj + 1:
			var a := PI * i / ni
			var b := TAU * j / nj
			# Le pôle regarde de côté : l'iris se peint autour de lui.
			var d := Vector3(cos(a), sin(a) * cos(b), sin(a) * sin(b))
			var q := d * r
			sommet(o + q, (d / r).normalized(), teinte, Vector2(d.z, d.y), Vector2(matiere, absf(d.x)), pesee.call(o + q))
	for i in ni:
		for j in nj:
			var a := debut + i * (nj + 1) + j
			_face(a, a + 1, a + nj + 2)
			_face(a, a + nj + 2, a + nj + 1)


func tableaux() -> Array:
	var r := []
	r.resize(Mesh.ARRAY_MAX)
	r[Mesh.ARRAY_VERTEX] = p
	r[Mesh.ARRAY_NORMAL] = n
	r[Mesh.ARRAY_COLOR] = c
	r[Mesh.ARRAY_TEX_UV] = uv
	r[Mesh.ARRAY_TEX_UV2] = uv2
	r[Mesh.ARRAY_CUSTOM0] = repos
	r[Mesh.ARRAY_BONES] = os
	r[Mesh.ARRAY_WEIGHTS] = poids
	r[Mesh.ARRAY_INDEX] = t
	return r


static func format() -> int:
	return Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT


## Point du corps, sans les membres : tranche z, angle a (0 = dos), écarté de e.
func sur_corps(z: float, a: float, e := 0.0) -> Vector3:
	var o := Vector3(0, 1.13, z)
	var d := Vector3(sin(a), cos(a), 0)
	var q := _sortir(o, d, e, true)
	# Épaule et cuisse débordent du tronc : ce qui les couvre passe par-dessus.
	for i in 4:
		var manque := e - chair.champ(q)
		if manque < 0.001:
			break
		q += chair.normale(q) * manque
	return q


## Point de la tête : longueur l, angle a (0 = chanfrein), écarté de e.
func sur_tete(l: float, a: float, e := 0.0) -> Vector3:
	return _sortir(Chair.sur_tete(l, -0.01), Vector3(sin(a), cos(a) * 0.6, cos(a) * 0.8), e, false)


func _sortir(o: Vector3, d: Vector3, e: float, torse: bool) -> Vector3:
	var r := 0.01
	for i in 14:
		r += (e - chair.champ(o + d * r, torse)) * 0.85
	return o + d * r


## Os et poids d'un point de la peau. Ne dépend que de sa place, donc aucune couture ne s'ouvre.
func peser(q: Vector3) -> Dictionary:
	var w := {}
	var ax := absf(q.x)
	var y := q.y
	var z := q.z
	if z < -0.12:
		var k := smoothstep(-0.48, -0.12, z)
		w[&"tronc"] = k
		w[&"bassin"] = 1.0 - k
	else:
		var k := smoothstep(0.08, 0.4, z)
		w[&"poitrail"] = k
		w[&"tronc"] = 1.0 - k
	var flanc := smoothstep(-0.4, -0.14, z) * smoothstep(0.24, 0.06, z)
	_verser(w, &"ventre", flanc * smoothstep(1.26, 0.91, y))
	if z > 0.25 and y > 1.0:
		var s := Chair.long_cou(y, z)
		var l := Chair.long_tete(y, z)
		_verser(w, &"cou1", smoothstep(0.04, 0.42, s))
		_verser(w, &"cou2", smoothstep(0.38, 0.7, s))
		if z > 0.7:
			var d := chair.distance_tete(ax, y, z)
			var tete := maxf(smoothstep(0.72, 0.84, s), smoothstep(0.045, 0.005, d) * smoothstep(-0.02, 0.05, l))
			_verser(w, &"tete", tete)
			if tete > 0.9:
				_verser(w, &"machoire", 0.8 * smoothstep(0.28, 0.44, l) * smoothstep(-0.022, -0.04, Chair.haut_tete(y, z)))
				var nez := Vector2(l - 0.493, Chair.haut_tete(y, z) - 0.019)
				_verser(w, &"naseaux", smoothstep(0.064, 0.012, nez.length()) * smoothstep(0.016, 0.04, ax))
			if y > 1.8:
				_verser(w, &"oreilleG" if q.x > 0.0 else &"oreilleD", smoothstep(1.806, 1.84, y) * smoothstep(0.012, 0.03, ax))
	if y < 1.42:
		var avant := z > -0.1
		var cote := "G" if q.x > 0.0 else "D"
		var m := ("A" if avant else "P") + cote
		var d := chair.distance_membre(ax, y, z)
		if avant:
			var plaque := smoothstep(1.41, 1.1, y) * smoothstep(0.10, 0.28, z) * smoothstep(0.65, 0.48, z)
			_verser(w, StringName("epaule" + m), 0.88 * plaque * smoothstep(0.025, 0.15, ax))
		# Près de l'aisselle et du pli du grasset, la distance à la chair varie
		# aussi avec le relief du muscle. Fondre sur toute la largeur du pli.
		var k := smoothstep(0.095 if avant else 0.125, -0.015, d) * smoothstep(0.02, 0.092, ax)
		k = lerpf(k, 1.0, smoothstep(0.752, 0.66, y))
		if y <= 0.076:
			return {StringName("sabot" + m): 1.0}
		if k > 0.0:
			_verser(w, StringName("haut" + m), k * (smoothstep(1.105, 0.80, y) if avant else smoothstep(1.33, 0.895, y)))
			if avant:
				_verser(w, StringName("milieu" + m), k * smoothstep(0.562, 0.435, y))
			else:
				_verser(w, StringName("milieu" + m), k * smoothstep(0.972, 0.733, y + 0.22 * (z + 0.43)))
				_verser(w, StringName("canon" + m), k * smoothstep(0.62, 0.5, y))
			_verser(w, StringName("boulet" + m), k * smoothstep(0.215, 0.15, y))
			_verser(w, StringName("sabot" + m), k * smoothstep(0.1, 0.074, y))
	return w


static func _verser(w: Dictionary, nom: StringName, k: float) -> void:
	if k <= 0.001:
		return
	for o: StringName in w:
		w[o] *= 1.0 - k
	w[nom] = w.get(nom, 0.0) + k
