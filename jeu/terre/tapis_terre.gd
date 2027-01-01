class_name TapisTerre
extends Node3D
## Un tapis de petites choses (herbe, cailloux, fleurs) qui suit la caméra : des carreaux tous pareils, reposés devant
## quand on les a laissés derrière. tapis.gdshader décide ce qui pousse à chaque place ; le bord est toujours à zéro.

var relief: DonneesRelief
var matiere: ShaderMaterial
var maille: Mesh
var carreau := 12.0
var rayon := 30.0
var densite := 1.5
var chaume := false

const Plan := preload("res://ville/outils/plan_tunis.gd")
var _portee := 0.0
var _lot: MultiMesh
var _derniere := Vector3.INF

var _n := 0
var _noeuds: Array[MultiMeshInstance3D] = []
var _places: Array[Vector2i] = []
var _utiles := PackedByteArray()
var _debord := 0.0


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	if not chaume:
		# La petite maille a ses propres index simplifiés au-delà du premier plan.
		rayon = maxf(rayon,maille.get_aabb().size.y*(105. if matiere.get_shader_parameter(&"sorte")==1 else 185.))
	_n = ceili((rayon*1.65+carreau*.5+1.)*2./carreau)+1
	_lot = _semer()
	_regler()
	Reglages.change.connect(_regler)
	_utiles.resize(_n * _n)
	for k in _n * _n:
		var i := MultiMeshInstance3D.new()
		i.multimesh = _lot
		i.material_override = matiere
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(i)
		_noeuds.append(i)
		_places.append(Vector2i(1 << 20, 0))


## Un seul tampon par famille. Les premiers échantillons couvrent déjà tout le carreau.
func _regler() -> void:
	var distance := sqrt(Reglages.vision.projection.z)
	var part := Reglages.vision.densite
	_portee = rayon * distance * (1.06 if chaume else 1.15)
	_lot.visible_instance_count = ceili(_lot.instance_count * part)
	matiere.set_shader_parameter(&"rayon", _portee)
	matiere.set_shader_parameter(&"echelle", distance)
	matiere.set_shader_parameter(&"largeur_relative", 1.0 / sqrt(part))
	_derniere = Vector3.INF


## Des places tirées dans une grille : ni rangs visibles, ni paquets.
func _semer() -> MultiMesh:
	var cote := ceili(carreau * sqrt(densite))
	var pas := carreau / cote
	_debord = pas * 0.5
	var r := RandomNumberGenerator.new()
	r.seed = 99
	var t := PackedFloat32Array()
	var ordre := PackedInt32Array()
	for k in cote * cote:
		var q := r.randi_range(0, k)
		ordre.append(k)
		ordre[k] = ordre[q]
		ordre[q] = k
	for k in ordre:
		var i := k % cote
		var j := k / cote
		t.append_array([1.0, 0.0, 0.0, (i + r.randf()) * pas, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, (j + r.randf()) * pas])
	matiere.set_shader_parameter(&"ecart", pas)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = maille
	mm.instance_count = cote * cote
	mm.buffer = t
	return mm


func suivre(p: Vector3) -> void:
	Reglages.vision.transmettre(matiere)
	if p.distance_squared_to(_derniere) < 1.:
		return
	_derniere = p
	for k in _noeuds.size():
		var a := k % _n
		var b := k / _n
		var c := Vector2i(a + _n * roundi((p.x / carreau - 0.5 - a) / _n), b + _n * roundi((p.z / carreau - 0.5 - b) / _n))
		var x := c.x * carreau
		var z := c.y * carreau
		var n := _noeuds[k]
		# Hors du disque, tous les sommets seraient rejetés. Une demi-maille
		# de marge couvre le décalage aléatoire du pied avant le test de distance.
		var dx := maxf(maxf(x - p.x, p.x - x - carreau) - _debord, 0.0)
		var dz := maxf(maxf(z - p.z, p.z - z - carreau) - _debord, 0.0)
		var dedans := dx * dx + dz * dz < (_portee + 1.1) * (_portee + 1.1)
		if c == _places[k]:
			var visible_ici := dedans and _utiles[k] != 0
			if n.visible != visible_ici:
				n.visible = visible_ici
			continue
		_places[k] = c
		n.position = Vector3(x, 0.0, z)
		var ville := maxf(absf(x), absf(x + carreau)) < Plan.REMPART.x+1. and maxf(absf(z), absf(z + carreau)) < Plan.REMPART.y+1.
		var utile := not ville and (not chaume or _contient_ble(x, z))
		_utiles[k] = int(utile)
		n.visible = utile and dedans
		if not utile:
			continue
		var bas := INF
		var haut := -INF
		for e in 9:
			var h := relief.hauteur(x + (e % 3) * carreau * 0.5, z + (e / 3) * carreau * 0.5)
			bas = minf(bas, h)
			haut = maxf(haut, h)
		var marge := 1.55 + carreau * 0.08
		n.custom_aabb = AABB(Vector3(-1.0, bas - marge, -1.0), Vector3(carreau + 2.0, haut - bas + marge * 2.0, carreau + 2.0))


## Écarte les lots de chaume hors des champs dès la pose du carreau.
func _contient_ble(x: float, z: float) -> bool:
	var origine := (Vector2(x, z) + Vector2.ONE * DonneesRelief.DEMI) / DonneesRelief.PAS
	var fin := origine + Vector2.ONE * carreau / DonneesRelief.PAS
	for j in range(maxi(0, floori(origine.y)), mini(DonneesRelief.COTE, ceili(fin.y) + 1)):
		for i in range(maxi(0, floori(origine.x)), mini(DonneesRelief.COTE, ceili(fin.x) + 1)):
			if relief.sols.get_pixel(i, j).b8 / 32 == 1: # BLE dans commun.gdshaderinc
				return true
	return false


## Deux éventails croisés, pour les touffes lointaines.
static func eventails(simple := false) -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for axe: Vector3 in [Vector3.RIGHT, Vector3.BACK]:
		for i: int in [0, 1, 2, 1, 3, 2]:
			var uv := Vector2(i % 2, i / 2)
			s.set_uv(uv)
			s.set_color(Color.WHITE)
			s.set_normal(axe.cross(Vector3.UP))
			s.add_vertex(axe * (uv.x - 0.5) * 0.66 + Vector3.UP * uv.y)
		if simple:
			break
	s.index()
	return s.commit()


## Huit feuilles et deux hampes. Le sommet s'élargit en fuseau juste sous les barbes.
static func graminees() -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 10:
		var epi := i % 5 == 0
		var large := i == 3
		var angle := i * 2.4
		var axe := Vector3(cos(angle), 0, sin(angle))
		var pied := axe * (0.03 + 0.07 * sin(i * 5.3))
		var niveaux: Array = [0.0, 0.44, 0.69, 0.79, 0.89, 1.0] if epi else [0.0, 0.52, 1.0]
		for k in niveaux.size() - 1:
			var dernier := k == niveaux.size() - 2
			for j: int in ([0, 1, 2] if dernier else [0, 1, 2, 1, 3, 2]):
				var t: float = niveaux[k + j / 2]
				s.set_normal(axe)
				s.set_color(Color(i * 0.1, float(epi), float(large)))
				s.set_uv(Vector2(0.5 if t == 1.0 else float(j % 2), t))
				s.add_vertex(pied + Vector3.UP * t)
	s.index()
	return s.commit()


## Un mètre de crête vu du dessus. Les tiges traversent la couture longitudinale.
static func souches() -> ImageTexture:
	var img := Image.create_empty(256, 128, false, Image.FORMAT_R8)
	var r := RandomNumberGenerator.new()
	r.seed = 638
	for i in 310:
		var pied := Vector2(r.randf() * 256, clampf(r.randfn(64, 13), 32, 96))
		var sens := Vector2.from_angle(r.randf() * TAU)
		var ton := r.randf_range(0.45, 1)
		for j in r.randi_range(4, 25):
			var p := Vector2i((pied + sens * j).round())
			p.x = p.x & 255
			img.set_pixelv(p, Color(ton, 0, 0))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


## Huit silhouettes de chaume, deux rangées de quatre cases avec marge.
static func chaumes() -> ImageTexture:
	var img := Image.create_empty(512, 256, false, Image.FORMAT_RG8)
	var r := RandomNumberGenerator.new()
	r.seed = 1873
	# Gerbe serrée, versée, double, rase, cassée, éparse, couchée, haute.
	for forme in 8:
		var origine := Vector2i(forme % 4, forme / 4) * 128
		var nombre: int = [19, 16, 23, 26, 17, 9, 14, 12][forme]
		for i in nombre:
			var u := r.randf_range(-1, 1)
			var pied := 64.0 + u * (9.0 if forme == 0 else 21.0)
			var devers := r.randf_range(-10, 10)
			var h := r.randf_range(54, 121)
			var pli := 0.0
			match forme:
				1: devers += 25.0
				2: devers += signf(u) * 17.0
				3: h *= 0.43
				4: pli = r.randf_range(-33, 33)
				5: devers += u * 19.0
				6:
					h *= 0.31
					pli = -29.0
				7: h = 119.0 if i < 3 else h * 0.46
			if i % 5 == 0:
				h *= 0.53
				pli = 21.0
			var ton := r.randf_range(0.23, 1.0)
			var avant := Vector2(pied, 3)
			for j in 60:
				var t := (j + 1) / 60.0
				var x := pied + devers * t + pli * maxf(0, t - 0.53) * 2.0
				var y := h * (t - minf(absf(pli) / 24.0, 1.0) * maxf(0, t - 0.53) * 0.95)
				var fin := Vector2(clampf(x, 4, 123), 3 + y)
				for k in 3:
					var p := avant.lerp(fin, float(k) / 3.0)
					for a in range(-1, 2):
						var q := Vector2i(roundi(p.x) + a, roundi(p.y))
						var poids := clampf(1.42 - 0.37 * t - absf(q.x - p.x), 0, 1)
						if poids > img.get_pixelv(origine + q).r:
							img.set_pixelv(origine + q, Color(poids, ton * poids, 0))
				avant = fin
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


## Masque seul, avec des pieds étalés sur les deux tiers de la gerbe.
static func pailles() -> ImageTexture:
	var img := Image.create_empty(256, 256, false, Image.FORMAT_R8)
	var r := RandomNumberGenerator.new()
	r.seed = 713
	for i in 48:
		var pied := r.randf_range(-0.95, 0.95)
		var courbe := pied * 25.0 + r.randf_range(-26.0, 26.0)
		var epi := i % 5 == 0
		var h := r.randi_range(208, 250) if epi else r.randi_range(84, 210) - int(absf(courbe) * 0.51)
		if epi:
			courbe *= 0.62
		for y in h:
			var t := float(y) / h
			var x := 128.0 + pied * 79.0 + courbe * t * t
			var demi := 1.35 - 0.97 * t
			if epi:
				var grain := smoothstep(0.69, 0.77, t) * (1.0 - smoothstep(0.87, 1.0, t))
				demi = 0.75 + (1.72 + 0.65 * sin(y * 1.4)) * grain
			for j in range(floori(x - demi), ceili(x + demi) + 1):
				var opacite := clampf(demi + 0.5 - absf(x - j), 0.0, 1.0)
				if opacite > img.get_pixel(j, y).r:
					img.set_pixel(j, y, Color(opacite, 0, 0))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


## Débris de moisson au ras du sol. Masque sans couture de 1,70 m,
## préparé une seule fois. Rouge et vert : bois et paille. Bleu : contact.
static func brindilles() -> ImageTexture:
	var image := Image.create_empty(512, 512, false, Image.FORMAT_RGB8)
	var r := RandomNumberGenerator.new()
	r.seed = 421
	for i in 170:
		var p := Vector2(r.randf(), r.randf()) * 512.0
		var sens := Vector2.from_angle(r.randf() * TAU)
		var bois := i % 5 == 0
		var largeur := r.randf_range(0.7, 1.5) if bois else r.randf_range(0.45, 0.96)
		var longueur := r.randi_range(10, 52)
		var coude := r.randf_range(-0.018, 0.018)
		for j in longueur:
			if j == longueur / 2:
				sens = sens.rotated(r.randf_range(-0.38, 0.38))
			var rayon := largeur * (1.0 - 0.52 * float(j) / longueur)
			for z in range(-2, 4):
				for x in range(-2, 4):
					var point := Vector2i(p.floor()) + Vector2i(x, z)
					var d := Vector2(point) - p
					var couverture := clampf(rayon + 0.5 - d.length(), 0.0, 1.0)
					var ombre := clampf(rayon + 1.15 - (d - Vector2(0.85, 0.61)).length(), 0.0, 1.0)
					if maxf(couverture, ombre) <= 0.0:
						continue
					var u := point.x & 511
					var v := point.y & 511
					var c := image.get_pixel(u, v)
					c.b = maxf(c.b, ombre)
					if bois:
						c.r = maxf(c.r, couverture)
					else:
						c.g = maxf(c.g, couverture)
					image.set_pixel(u, v, c)
			p += sens
			sens = sens.rotated(coude)
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)


## Une touffe de brins : crans segments par brin, en éventail. Rouge de sommet : tirage du brin.
static func touffe(brins: int, crans: int, large: float, etalement: float, graine: int, courbure := 1.0) -> ArrayMesh:
	var r := RandomNumberGenerator.new()
	r.seed = graine
	var points := PackedVector3Array()
	var normales := PackedVector3Array()
	var images := PackedVector2Array()
	var couleurs := PackedColorArray()
	var indices := PackedInt32Array()
	for b in brins:
		var a := TAU * (b + r.randf()) / brins
		var dehors := Vector3(cos(a), 0.0, sin(a))
		var pied := dehors * etalement * r.randf_range(0.1, 1.0)
		var angle := a + r.randf_range(-0.9, 0.9)
		var travers := Vector3(-sin(angle), 0.0, cos(angle)) * large * 0.5
		var h := r.randf_range(0.38, 1.15)
		var courbe := r.randf_range(0.15, 0.55) * courbure
		var ton := 0.95 if crans == 1 and b % 5 == 0 else r.randf_range(0.0, 0.76)
		var o := points.size()
		for k in crans + 1:
			var t := float(k) / crans
			var c := pied + dehors * courbe * t * t * 0.5 + Vector3.UP * h * (t - 0.12 * t * t)
			for s: float in [-1.0, 1.0]:
				if k == crans and s > 0.0:
					continue
				points.append(c + (travers * s * (1.0 - 0.55 * t) if k < crans else Vector3.ZERO))
				normales.append(dehors)
				images.append(Vector2(s * 0.5 + 0.5, t))
				couleurs.append(Color(ton, 0, 0))
		for k in crans:
			var i := o + k * 2
			indices.append_array([i, i + 1, i + 2])
			if k < crans - 1:
				indices.append_array([i + 1, i + 3, i + 2])
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_NORMAL] = normales
	t[Mesh.ARRAY_TEX_UV] = images
	t[Mesh.ARRAY_COLOR] = couleurs
	t[Mesh.ARRAY_INDEX] = indices
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, t)
	return m


func compter(vue: Callable) -> Vector2i:
	var r := Vector2i.ZERO
	for n in _noeuds:
		if n.visible and vue.call(AABB(n.position + n.custom_aabb.position, n.custom_aabb.size)):
			r += Vector2i(n.multimesh.visible_instance_count * maille.surface_get_array_index_len(0) / 3, 1)
	return r
