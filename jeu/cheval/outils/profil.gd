extends RefCounted
## Planche de contrôle du pilote sans écran. Il n'y a pas de tampon de rendu dans ce mode.
## Projection des trois mailles du jeu, avec les os après corrections. Les matières sont approchées.
const L := 960
const H := 540
const FOCALE := 856.0
var _fond := Image.create_empty(L, H, false, Image.FORMAT_RGB8)
var _image := Image.create_empty(L, H, false, Image.FORMAT_RGB8)
var _profondeur := PackedFloat32Array()
var _lots: Array[Lot] = []
var _soleil := Vector3.ZERO
var _ombre := PackedByteArray()


class Lot:
	var points: PackedVector3Array
	var normales: PackedVector3Array
	var indices: PackedInt32Array
	var os: PackedInt32Array
	var poids: PackedFloat32Array
	var couleurs: PackedColorArray
	var pose: Array[Transform3D] = []
	var repos: Array[Transform3D] = []
	var ecran := PackedVector3Array()
	var ombre := PackedVector3Array()
	var teinte := PackedColorArray()
	var squelette: Skeleton3D
	var largeur := 4
	var genoux: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
	var pieds: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
	var hanches := Vector3.ZERO
	var habit := PackedInt32Array()
	var patron := PackedVector3Array()
	var piece := PackedFloat32Array()

	# Les pans de robe sont calculés dans le nuanceur du jeu. Sans écran,
	# les mêmes points de contrôle s'appuient ici sur le genou et la cheville.
	func habiller(t: Array) -> void:
		var uv: PackedVector2Array = t[Mesh.ARRAY_TEX_UV]
		var coupe: PackedFloat32Array = t[Mesh.ARRAY_CUSTOM0]
		if coupe.is_empty():
			return
		for i in points.size():
			var q := Vector3(coupe[4*i], coupe[4*i+1], coupe[4*i+2])
			var type := roundi(uv[i].y)
			if q.y < 0.955 and type in [1, 4, 5, 8, 10]:
				habit.append(i)
				patron.append(q)
				piece.append(1.0 if type == 5 or type == 8 else 0.0)


	func draper(origine: Vector3, vent: float) -> void:
		var h := hanches - origine
		for i in habit.size():
			var r := patron[i]
			var s := signf(r.x)
			var k := genoux[0 if s < 0 else 1] - origine
			var c := pieds[0 if s < 0 else 1] - origine
			var q := absf(atan2(r.x, -r.z)) * 4.0 / PI
			var m := (h + Vector3(0, 0.02, -0.13)).lerp(
					(h + Vector3(0.1 * s, 0, 0)).lerp(k, 0.72) + Vector3(s * 0.015, 0.085, -0.045), smoothstep(0, 0.88, q))
			var o := (h + Vector3(0, -0.01, -0.17)).lerp(k.lerp(c, 0.62) + Vector3(s * 0.035, 0, -0.075), smoothstep(0, 0.88, q))
			m = m.lerp(h.lerp(k, 0.75) + Vector3(s * 0.11, 0.01, 0.02), clampf(q - 1, 0, 1))
			o = o.lerp(k.lerp(c, 0.78) + Vector3(s * 0.075, 0, 0.03 + vent * 0.5), clampf(q - 1, 0, 1))
			m = m.lerp(h + Vector3(s * 0.245, -0.13, 0.09), clampf(q - 2, 0, 1))
			o = o.lerp(Vector3(c.x + s * 0.035, lerpf(k.y, c.y, 0.66), c.z + 0.17 + vent), clampf(q - 2, 0, 1))
			m = m.lerp(h + Vector3(0, -0.035, 0.17), smoothstep(3, 4, q))
			o = o.lerp(h + Vector3(0, -0.07, 0.23 + piece[i] * (0.07 + vent)), smoothstep(3, 4, q))
			var pan := m.lerp(o, clampf((0.49 - r.y) / 0.405, 0, 1))
			pan.x += s * piece[i] * 0.036 * sin(q * PI * 0.25)
			pan.z += piece[i] * smoothstep(1, 3.8, q) * (0.04 + vent)
			var j := habit[i]
			positions[j] = positions[j].lerp(pan, clampf((0.955 - r.y) / 0.465, 0, 1))


	var positions := PackedVector3Array()

	func relever() -> void:
		if not habit.is_empty():
			hanches = squelette.global_transform * squelette.get_bone_global_pose(squelette.find_bone("bassin")).origin
			genoux[0] = squelette.global_transform * squelette.get_bone_global_pose(squelette.find_bone("tibiaG")).origin
			genoux[1] = squelette.global_transform * squelette.get_bone_global_pose(squelette.find_bone("tibiaD")).origin
			pieds[0] = squelette.global_transform * squelette.get_bone_global_pose(squelette.find_bone("piedG")).origin
			pieds[1] = squelette.global_transform * squelette.get_bone_global_pose(squelette.find_bone("piedD")).origin
		for i in pose.size():
			pose[i] = squelette.global_transform * squelette.get_bone_global_pose(i) * repos[i]


func preparer(barq: Skeleton3D, heros: Skeleton3D) -> void:
	_points.resize(100)
	_vitesses.resize(100)
	_tons.resize(100)
	_dates.resize(100)
	_tailles.resize(100)
	_soleil = Heure.direction_soleil()
	_profondeur.resize(L * H)
	_ombre.resize(L * H)
	_champ()
	for m: MeshInstance3D in [barq.get_node("Corps"), barq.get_node("Crins"), heros.get_node("Chair")]:
		var lot := Lot.new()
		var t := m.mesh.surface_get_arrays(0)
		lot.points = t[Mesh.ARRAY_VERTEX]
		lot.normales = t[Mesh.ARRAY_NORMAL]
		lot.indices = t[Mesh.ARRAY_INDEX]
		lot.os = t[Mesh.ARRAY_BONES]
		lot.poids = t[Mesh.ARRAY_WEIGHTS]
		lot.couleurs = t[Mesh.ARRAY_COLOR]
		lot.largeur = lot.os.size() / lot.points.size()
		lot.positions.resize(lot.points.size())
		if m.name == &"Chair":
			lot.habiller(t)
		lot.squelette = m.get_parent() as Skeleton3D
		for i in m.skin.get_bind_count():
			lot.repos.append(m.skin.get_bind_pose(i))
			lot.pose.append(Transform3D.IDENTITY)
		lot.squelette.skeleton_updated.connect(lot.relever)
		lot.ecran.resize(lot.points.size())
		lot.ombre.resize(lot.points.size())
		lot.teinte.resize(lot.points.size())
		var mat: PackedVector2Array = t[Mesh.ARRAY_TEX_UV2]
		for i in lot.points.size():
			var c := lot.couleurs[i]
			if m.name == &"Chair":
				c = c.linear_to_srgb()
			elif m.name == &"Corps" and mat[i].x > 3.5:
				c = Color("201618")
			elif m.name == &"Corps" and mat[i].x > 1.5 and mat[i].x < 2.5:
				c = c.darkened(0.26)
			elif m.name == &"Corps" and mat[i].x < 0.5:
				c = _robe(lot.points[i]) * lerpf(0.52, 1.0, c.a)
			lot.couleurs[i] = Color(c, 1)
		_lots.append(lot)


func _robe(p: Vector3) -> Color:
	var c := Color("75402b").lerp(Color("48241b"), smoothstep(1.16, 1.54, p.y))
	if p.y < 0.8:
		c = c.lerp(Color("241716"), smoothstep(0.78, 0.45, p.y))
		if p.z > 0.0 and p.x < 0.0 and p.y < 0.3:
			c = Color("c5b7a0")
		if p.y < 0.08:
			c = Color("574234") if p.x < 0.0 and p.z > 0.0 else Color("33231e")
	if p.z < -1.02 and p.y > 1.2:
		c = c.lerp(Color("301d17"), smoothstep(1.075, 1.215, -p.z))
	return c


func _champ() -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 1347
	for y in H:
		var ciel := Color("acb9c9").lerp(Color("f3d9b8"), smoothstep(0, 266, y))
		var herbe := Color("d6af72").lerp(Color("96704a"), smoothstep(288, H, y))
		for x in L:
			var crete := 218 + 21 * sin(x * 0.011) + 10 * sin(x * 0.035) + 2.5 * sin(x * 0.137)
			var c := ciel
			if y > crete:
				c = Color("c4aa90")
			if y > 248 + 16 * sin(x * 0.009):
				c = Color("b19574")
			if y > 280:
				c = herbe * r.randf_range(0.91, 1.08)
			_fond.set_pixel(x, y, c)
	for i in 31000:
		var x := r.randi_range(10, L - 11)
		var y := r.randi_range(280, 539)
		var hauteur := int((y - 270) * r.randf_range(0.015, 0.099))
		var ton := Color("7a5839").lerp(Color("edc583"), r.randf()) * (1.0 if y < 396 or y > 508 else 0.86)
		var pente := r.randf_range(-0.3, 0.3)
		for j in hauteur:
			_fond.set_pixel(x + int(pente * j), y - j, ton)


func _projeter(p: Vector3) -> Vector3:
	var k := FOCALE / (5.0 - p.x)
	return Vector3(480.0 - k * (p.z + 0.07), 270.0 - k * (p.y - 1.26), p.x)


func dessiner(origine: Vector3, vitesse: float) -> Image:
	_image.copy_from(_fond)
	_profondeur.fill(-INF)
	_ombre.fill(0)
	for lot in _lots:
		for i in lot.points.size():
			var p := Vector3.ZERO
			var n := Vector3.ZERO
			var masse := 0.0
			for j in lot.largeur:
				var k := i * lot.largeur + j
				var w := lot.poids[k]
				if w > 0.0:
					var b := lot.pose[lot.os[k]]
					masse += w
					p += ((b * lot.points[i]) - origine) * w
					n += (b.basis * lot.normales[i]) * w
			p /= maxf(masse, 0.0001)
			lot.positions[i] = p
			var lumiere := 0.66 + 0.11 * n.y + 0.63 * maxf(0.0, n.dot(_soleil))
			lot.teinte[i] = lot.couleurs[i] * lumiere
		lot.draper(origine, minf(0.12, vitesse * 0.022))
		for i in lot.points.size():
			var p := lot.positions[i]
			lot.ecran[i] = _projeter(p)
			lot.ombre[i] = _projeter(p - _soleil * (p.y / _soleil.y))
		for j in range(0, lot.indices.size(), 3):
			var a := lot.indices[j]
			var b := lot.indices[j + 1]
			var c := lot.indices[j + 2]
			_triangle(lot.ombre[a], lot.ombre[b], lot.ombre[c], Color.BLACK, Color.BLACK, Color.BLACK, true)
			_triangle(lot.ecran[a], lot.ecran[b], lot.ecran[c], lot.teinte[a], lot.teinte[b], lot.teinte[c], false)
	return _image


func _triangle(a: Vector3, b: Vector3, c: Vector3, ca: Color, cb: Color, cc: Color, ombre: bool) -> void:
	var x0 := maxi(0, ceili(minf(a.x, minf(b.x, c.x))))
	var x1 := mini(L - 1, floori(maxf(a.x, maxf(b.x, c.x))))
	var y0 := maxi(0, ceili(minf(a.y, minf(b.y, c.y))))
	var y1 := mini(H - 1, floori(maxf(a.y, maxf(b.y, c.y))))
	b -= a
	c -= a
	var aire := b.x * c.y - b.y * c.x
	if absf(aire) < 0.001:
		return
	for y in range(y0, y1 + 1):
		for x in range(x0, x1 + 1):
			var u := ((x - a.x) * c.y - (y - a.y) * c.x) / aire
			if u < 0 or u > 1:
				continue
			var v := ((y - a.y) * b.x - (x - a.x) * b.y) / aire
			if v < 0 or u + v > 1:
				continue
			var k := y * L + x
			if ombre:
				if not _ombre[k] and _profondeur[k] == -INF:
					_image.set_pixel(x, y, _fond.get_pixel(x, y) * 0.52)
					_ombre[k] = 1
				continue
			var z := a.z + u * b.z + v * c.z
			if z > _profondeur[k]:
				_profondeur[k] = z
				_image.set_pixel(x, y, ca * (1.0 - u - v) + cb * u + cc * v)


# Relire les jets réellement émis par les contacts. En jeu la carte fait cette projection.
var _points := PackedVector3Array()
var _vitesses := PackedVector3Array()
var _tons := PackedColorArray()
var _dates := PackedFloat32Array()
var _tailles := PackedFloat32Array()
var _rang := 0


func jeter(p: Vector3, v: Vector3, ton: Color, t: float, taille: float, poudre: bool) -> void:
	_points[_rang] = p
	_vitesses[_rang] = v
	_tons[_rang] = ton
	_dates[_rang] = t
	_tailles[_rang] = absf(taille) if poudre else -absf(taille)
	_rang = (_rang + 1) % _points.size()


func projections(temps: float, origine: Vector3) -> void:
	for i in _points.size():
		var t := temps - _dates[i]
		var poussiere := _tailles[i] > 0.0
		if t < 0 or t > 1.32 or _tailles[i] == 0:
			continue
		var v := _vitesses[i]
		var p := _points[i] - origine
		var ton := _tons[i]
		var taille := absf(_tailles[i])
		if poussiere:
			var u := clampf(t / (0.88 + 0.43 * fposmod(_dates[i] * 2.7, 1.0)), 0, 1)
			p += v * (t - t * t * 0.32)
			taille *= 0.15 + u * (1.8 - u)
			ton.a *= smoothstep(0, 0.12, u) * (1.0 - smoothstep(0.16, 1.0, u))
			ton = ton.linear_to_srgb().lightened(0.14)
		else:
			p += v * t
			p.y -= 7.0 * t * t
			ton = ton.darkened(0.57).linear_to_srgb()
		if absf(p.z) > 4.0 or ton.a < 0.002 or p.y < -0.02 or p.x > 4.0:
			continue
		var e := _projeter(p)
		var rayon := 0.5 * taille * FOCALE / (5.0 - p.x)
		for y in range(maxi(0, int(e.y - rayon)), mini(H, ceili(e.y + rayon))):
			for x in range(maxi(0, int(e.x - rayon)), mini(L, ceili(e.x + rayon))):
				if _profondeur[y * L + x] > p.x:
					continue
				var d := Vector2(x - e.x, y - e.y).length_squared() / (rayon * rayon)
				if d >= 1.0:
					continue
				var opacite := (1.0 - d) * (1.0 - d)
				if not poussiere:
					var creux := 0.26 * sin(1.1 * x + 0.7 * y)
					opacite = smoothstep(1.0, 0.66, d + creux)
					opacite *= 0.91 + 0.08 * (y - e.y) / rayon
				_image.set_pixel(x, y, _image.get_pixel(x, y).lerp(ton, opacite * ton.a))
