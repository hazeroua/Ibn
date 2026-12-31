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

var _n := 0
var _noeuds: Array[MultiMeshInstance3D] = []
var _places: Array[Vector2i] = []


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_n = ceili(rayon * 2.0 / carreau) + 1
	var mm := _semer()
	matiere.set_shader_parameter(&"rayon", rayon)
	for k in _n * _n:
		var i := MultiMeshInstance3D.new()
		i.multimesh = mm
		i.material_override = matiere
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(i)
		_noeuds.append(i)
		_places.append(Vector2i(1 << 20, 0))


## Des places tirées dans une grille : ni rangs visibles, ni paquets.
func _semer() -> MultiMesh:
	var cote := ceili(carreau * sqrt(densite))
	var pas := carreau / cote
	var r := RandomNumberGenerator.new()
	r.seed = 99
	var t := PackedFloat32Array()
	for j in cote:
		for i in cote:
			t.append_array([1.0, 0.0, 0.0, (i + r.randf()) * pas, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, (j + r.randf()) * pas])
	matiere.set_shader_parameter(&"ecart", pas)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = maille
	mm.instance_count = cote * cote
	mm.buffer = t
	return mm


func suivre(p: Vector3) -> void:
	for k in _noeuds.size():
		var a := k % _n
		var b := k / _n
		var c := Vector2i(a + _n * roundi((p.x / carreau - 0.5 - a) / _n), b + _n * roundi((p.z / carreau - 0.5 - b) / _n))
		if c == _places[k]:
			continue
		_places[k] = c
		var x := c.x * carreau
		var z := c.y * carreau
		var n := _noeuds[k]
		n.position = Vector3(x, 0.0, z)
		# Dans les murs de Tunis, le sol est à la ville : rien à dessiner.
		n.visible = not (maxf(absf(x), absf(x + carreau)) < 171.0 and maxf(absf(z), absf(z + carreau)) < 151.0)
		if chaume and n.visible:
			n.visible = _contient_ble(x, z)
		if not n.visible:
			continue
		var bas := INF
		var haut := -INF
		for e in 9:
			var h := relief.hauteur(x + (e % 3) * carreau * 0.5, z + (e / 3) * carreau * 0.5)
			bas = minf(bas, h)
			haut = maxf(haut, h)
		var marge := 1.0 + carreau * 0.08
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


## Deux éventails croisés, partagés par les touffes proches et lointaines.
static func eventails() -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for axe: Vector3 in [Vector3.RIGHT, Vector3.BACK]:
		for i: int in [0, 1, 2, 1, 3, 2]:
			var uv := Vector2(i % 2, i / 2)
			s.set_uv(uv)
			s.set_normal(axe.cross(Vector3.UP))
			s.add_vertex(axe * (uv.x - 0.5) * 0.66 + Vector3.UP * uv.y)
	s.index()
	return s.commit()


## Rouge : couverture filtrable, vert : luminosité de chaque paille.
static func pailles() -> ImageTexture:
	var img := Image.create_empty(256, 256, false, Image.FORMAT_RG8)
	var r := RandomNumberGenerator.new()
	r.seed = 713
	for i in 38:
		var pied := r.randf_range(-0.95, 0.95)
		var courbe := pied * 53.0 + r.randf_range(-29.0, 29.0)
		var h := r.randi_range(130, 252) - int(absf(courbe) * 0.65)
		var ton := r.randf_range(0.35, 1.0)
		for y in h:
			var t := float(y) / h
			var x := 128.0 + pied * 37.0 + courbe * t * t
			var demi := 2.3 - 1.85 * t
			if i % 7 == 0:
				demi += 1.8 * smoothstep(0.8, 0.86, t) * (1.0 - smoothstep(0.95, 1.0, t))
			for j in range(floori(x - demi), ceili(x + demi) + 1):
				var opacite := clampf(demi + 0.5 - absf(x - j), 0.0, 1.0)
				if opacite > img.get_pixel(j, y).r:
					img.set_pixel(j, y, Color(opacite, ton, 0))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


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
		var h := r.randf_range(0.6, 1.05)
		var courbe := r.randf_range(0.15, 0.55) * courbure
		var ton := r.randf()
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
			r += Vector2i(n.multimesh.instance_count * maille.surface_get_array_index_len(0) / 3, 1)
	return r
