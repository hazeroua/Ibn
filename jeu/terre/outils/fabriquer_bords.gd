extends SceneTree
## Fabrique, d'après `relief.res` : `rives.res` (murs invisibles où l'eau passe 60 cm), `bruit.res` (quatre bruits
## qui se répètent sans couture) et `horizon.res` (les montagnes au-delà des 4 km).
##   node outils/godot.mjs script res://terre/outils/fabriquer_bords.gd

const GeoTerre := preload("res://terre/outils/geo.gd")
const DONNEES := "res://terre/donnees/"
const FOND := -0.6
const SAUT := 4

var _r: DonneesRelief


func _initialize() -> void:
	_r = load(DONNEES + "relief.res") as DonneesRelief
	if "horizon" not in OS.get_cmdline_user_args():
		_rives()
		_bruit()
	_horizon()
	quit()


func _rives() -> void:
	var faces := PackedVector3Array()
	var pas := DonneesRelief.PAS * SAUT
	var n := DonneesRelief.CASES / SAUT
	for j in n:
		for i in n:
			var coins: Array[Vector3] = []
			for c: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 1)]:
				var h := _r.hauteurs[(j + c.y) * SAUT * DonneesRelief.COTE + (i + c.x) * SAUT]
				coins.append(Vector3((i + c.x) * pas - DonneesRelief.DEMI, h - FOND, (j + c.y) * pas - DonneesRelief.DEMI))
			var coupes := PackedVector2Array()
			for k in 4:
				var a := coins[k]
				var b := coins[(k + 1) % 4]
				if (a.y < 0.0) != (b.y < 0.0):
					var p := a.lerp(b, a.y / (a.y - b.y))
					coupes.append(Vector2(p.x, p.z))
			for k in range(0, coupes.size() - 1, 2):
				var a := Vector3(coupes[k].x, -3.0, coupes[k].y)
				var b := Vector3(coupes[k + 1].x, -3.0, coupes[k + 1].y)
				var haut := Vector3.UP * 9.0
				faces.append_array([a, b, b + haut, a, b + haut, a + haut])
	var f := ConcavePolygonShape3D.new()
	f.backface_collision = true
	f.set_faces(faces)
	print("rives : %d faces, %s" % [faces.size() / 3, error_string(ResourceSaver.save(f, DONNEES + "rives.res", ResourceSaver.FLAG_COMPRESS))])


func _bruit() -> void:
	const COTE := 256
	var voies: Array[PackedByteArray] = []
	for k in 4:
		var b := FastNoiseLite.new()
		b.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
		b.fractal_octaves = 4
		b.frequency = 0.02
		b.seed = 400 + k
		voies.append(b.get_seamless_image(COTE, COTE, false, false, 0.25, true).get_data())
	var tout := PackedByteArray()
	tout.resize(COTE * COTE * 4)
	for i in COTE * COTE:
		for k in 4:
			tout[i * 4 + k] = voies[k][i]
	var image := Image.create_from_data(COTE, COTE, false, Image.FORMAT_RGBA8, tout)
	image.generate_mipmaps()
	print("bruit : ", error_string(ResourceSaver.save(image, DONNEES + "bruit.res", ResourceSaver.FLAG_COMPRESS)))


## La couronne reprend les hauteurs du dernier rang jouable. Une jupe
## intérieure évite de voir le ciel sous les triangles plus grossiers.
func _horizon() -> void:
	var geo := GeoTerre.new()
	var lignes := PackedFloat32Array()
	var loin := PackedFloat32Array([1968.75, 2000.0])
	var p := 31.25
	while loin[-1] < 7000.0:
		loin.append(loin[-1] + p)
		p = minf(132.0, p * 1.046)
	for k in range(loin.size() - 1, -1, -1):
		lignes.append(-loin[k])
	for k in range(-62, 63):
		lignes.append(k * 31.25)
	lignes.append_array(loin)
	var n := lignes.size()
	var points := PackedVector3Array()
	var couleurs := PackedColorArray()
	for z in lignes:
		for x in lignes:
			var bord := maxf(absf(x), absf(z))
			var h := geo.horizon(x, z) if bord > 2000.0 else _r.hauteur(x, z)
			points.append(Vector3(x, h - (22.0 if bord < 2000.0 else 0.0), z))
			var massif := smoothstep(38.0, 136.0, h)
			couleurs.append(Color(smoothstep(0.04, 0.3, massif), geo.dunes(x, z), 0.5))
	var indices := PackedInt32Array()
	for j in n - 1:
		for i in n - 1:
			var cx := (lignes[i] + lignes[i + 1]) * 0.5
			var cz := (lignes[j] + lignes[j + 1]) * 0.5
			var a := j * n + i
			if maxf(absf(cx), absf(cz)) < 1968.75 or maxf(maxf(points[a].y, points[a + 1].y), maxf(points[a + n].y, points[a + n + 1].y)) < -8.0:
				continue
			var moyenne := (points[a - 1].y + points[a + 1].y + points[a - n].y + points[a + n].y) * 0.25
			couleurs[a].b = clampf(0.5 + (moyenne - points[a].y) / 58.0, 0.0, 1.0) if minf(i, j) > 0 and maxf(absf(cx), absf(cz)) > 2070.0 else 0.5
			indices.append_array([a, a + 1, a + n, a + 1, a + n + 1, a + n])
	var t := []
	t.resize(Mesh.ARRAY_MAX)
	t[Mesh.ARRAY_VERTEX] = points
	t[Mesh.ARRAY_COLOR] = couleurs
	t[Mesh.ARRAY_INDEX] = indices
	var st := SurfaceTool.new()
	st.create_from_arrays(t)
	st.generate_normals()
	st.optimize_indices_for_cache()
	var maille := st.commit()
	print("horizon : %d triangles, %s" % [indices.size() / 3, error_string(ResourceSaver.save(maille, DONNEES + "horizon.res", ResourceSaver.FLAG_COMPRESS))])
