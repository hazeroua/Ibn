extends SceneTree
## Range les plantes et pierres scannées de `ressources/vegetation/` pour Godot : deux planches de 16 images
## (couleur et transparence ; relief et épaisseur) et `donnees/flore.res`, les maillages à plusieurs niveaux.
##   node outils/godot.mjs script res://terre/outils/fabriquer_flore.gd [-- images]
## Les planches ne se refont qu'avec le mot `images`.
## Avec -- palmiers, remplacer seulement les deux dattiers et leurs textures.

const COTE := 1024
const PLANCHES: Array[String] = [
	"tronc_a", "tronc_b", "tronc_c", "ecorces", "olivier", "pistachier", "caroubier", "lentisque",
	"resineux", "grands", "garrigue", "herbes_a", "herbes_b", "bloc_a", "pierres", "mort",
]
## Arbres et arbustes : du scan simplifié, on tire trois niveaux plus légers.
const ARBRES: Array[StringName] = [
	&"olivier_a", &"olivier_b", &"pistachier", &"caroubier", &"figuier", &"pin", &"cypres", &"palmier_a", &"palmier_b",
	&"lentisque_a", &"lentisque_c", &"laurier", &"epineux_a", &"tamaris",
]
## Bouquets gardés (un sur k), leur agrandissement, triangles de bois.
const NIVEAUX: Array[Vector3] = [Vector3(1, 1.0, 320), Vector3(4, 1.75, 70), Vector3(20, 3.4, 16)]
const FEUILLUS: Array[Vector3] = [Vector3(1, 1.0, 460), Vector3(4, 1.92, 190), Vector3(20, 3.85, 65)]
## Pour les seuls arbres, au-delà de 74 m : quelques grands bouquets et un fût.
const LOINTAIN := Vector3(170, 8.6, 16)
const Dattiers := preload("res://terre/outils/palmier_atelier.gd")
const PIERRES: Array[StringName] = [&"bloc_a", &"bloc_c", &"bloc_d", &"pierre_a", &"pierre_b", &"tronc_mort"]
const MENUES: Array[StringName] = [&"caillou_a", &"caillou_b", &"caillou_c", &"caillou_d"]
const HERBES: Array[StringName] = [&"touffe_b", &"rosette_a", &"fleur_b", &"pissenlit"]

var _source := ProjectSettings.globalize_path("res://").path_join("../ressources/vegetation").simplify_path()
var _couleurs: Array[PackedByteArray] = []
var _reliefs: Array[PackedByteArray] = []
var _octets: PackedByteArray
var _couches: Array = []


func _initialize() -> void:
	var t0 := Time.get_ticks_msec()
	if "palmiers" in OS.get_cmdline_user_args():
		var f: DonneesFlore = load("res://terre/donnees/flore.res")
		if not Dattiers.fabriquer(f):
			quit(1)
			return
		var err := ResourceSaver.save(f,"res://terre/donnees/flore.res",ResourceSaver.FLAG_COMPRESS)
		print("Dattiers ",error_string(err)," ",Time.get_ticks_msec()-t0," ms")
		quit(int(err))
		return
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://terre/flore"))
	if "images" in OS.get_cmdline_user_args() or not FileAccess.file_exists("res://terre/flore/couleurs.webp"):
		_planches()
		print("planches : %d ms" % (Time.get_ticks_msec() - t0))
	var err_formes := _formes()
	print("flore : %d ms" % (Time.get_ticks_msec() - t0))
	quit(int(err_formes))


func _planches() -> void:
	_couleurs.resize(PLANCHES.size())
	_reliefs.resize(PLANCHES.size())
	WorkerThreadPool.wait_for_group_task_completion(WorkerThreadPool.add_group_task(_planche, PLANCHES.size()))
	for sorte: Array in [["couleurs", _couleurs, Image.FORMAT_RGBA8], ["reliefs", _reliefs, Image.FORMAT_RGB8]]:
		var tout := Image.create_empty(COTE * 4, COTE * 4, false, sorte[2])
		for k in PLANCHES.size():
			var i := Image.create_from_data(COTE, COTE, false, sorte[2], sorte[1][k])
			tout.blit_rect(i, Rect2i(0, 0, COTE, COTE), Vector2i(k % 4, k / 4) * COTE)
		var chemin := "res://terre/flore/%s.webp" % sorte[0]
		tout.save_webp(chemin, true, 0.86)
		if not FileAccess.file_exists(chemin + ".import"):
			var f := FileAccess.open(chemin + ".import", FileAccess.WRITE)
			f.store_string("[remap]\n\nimporter=\"2d_array_texture\"\ntype=\"CompressedTexture2DArray\"\n\n[params]\n\ncompress/mode=2\nmipmaps/generate=true\nslices/horizontal=4\nslices/vertical=4\n")


## Une bande porte cinq images empilées : couleur, relief x, relief y, rugosité ou épaisseur, transparence ou creux.
func _planche(k: int) -> void:
	var bande := Image.load_from_file(_source.path_join(PLANCHES[k] + ".webp"))
	bande.convert(Image.FORMAT_RGB8)
	var d := bande.get_data()
	var n := COTE * COTE
	var c := PackedByteArray()
	var r := PackedByteArray()
	c.resize(n * 4)
	r.resize(n * 3)
	var o := n * 3
	for p in n:
		var i := p * 3
		var j := p * 4
		c[j] = d[i]
		c[j + 1] = d[i + 1]
		c[j + 2] = d[i + 2]
		c[j + 3] = d[o * 4 + i]
		r[i] = d[o + i]
		r[i + 1] = d[o * 2 + i]
		r[i + 2] = d[o * 3 + i]
	_couleurs[k] = c
	_reliefs[k] = r


func _formes() -> Error:
	_octets = FileAccess.get_file_as_bytes(_source.path_join("formes.bin"))
	var l := _octets.decode_u32(0)
	var tete: Dictionary = JSON.parse_string(_octets.slice(4, 4 + l).get_string_from_utf8())
	_couches = tete["couches"]
	var debuts := {}
	var o := 4 + l
	for nom: String in tete["formes"]:
		debuts[nom] = []
		for niveau: Dictionary in tete["formes"][nom]:
			debuts[nom].append(o)
			var s := int(niveau["sommets"])
			for taille: int in [s * 6, s * 4, s * 4, s * 4, int(niveau["indices"]) * (4 if niveau["large"] else 2)]:
				o += (taille + 3) / 4 * 4
	var r := DonneesFlore.new()
	for nom in ARBRES:
		if nom.begins_with("palmier"):
			continue
		var brut := _lire(tete["formes"][nom][1], debuts[nom][1])
		var niveaux := NIVEAUX
		if nom in [&"olivier_a", &"olivier_b", &"pistachier"]:
			_etoffer(brut, nom == &"pistachier")
			niveaux = FEUILLUS
		var liste := [_maille(brut)]
		for n: Vector3 in niveaux:
			liste.append(_maille(_alleger(brut, int(n.x), n.y, int(n.z))))
		if nom in ARBRES.slice(0, 7):
			liste.append(_maille(_alleger(brut, int(LOINTAIN.x), LOINTAIN.y, int(LOINTAIN.z))))
		r.formes[nom] = liste
	if not Dattiers.fabriquer(r):
		push_error("Fabrication impossible des dattiers")
		return FAILED
	r.formes[&"roseau"] = [_maille(_roseaux(26, 4)), _maille(_roseaux(10, 2, 2.2))]
	var pierres: Array[Array] = []
	for nom: String in ["pierre_a", "pierre_b"]:
		pierres.append(_lire(tete["formes"][nom][2], debuts[nom][2]))
	r.formes[&"muret"] = [_maille(_muret(pierres, 46, 1.0)), _maille(_muret(pierres, 9, 2.1)), _maille(_muret_loin(pierres[0]))]
	for nom in PIERRES:
		r.formes[nom] = [_maille(_lire(tete["formes"][nom][1], debuts[nom][1])), _maille(_lire(tete["formes"][nom][2], debuts[nom][2]))]
	for nom in MENUES:
		r.formes[nom] = [_maille(_lire(tete["formes"][nom][2], debuts[nom][2]))]
	for nom in HERBES:
		r.formes[nom] = [_maille(_lire(tete["formes"][nom][1], debuts[nom][1]))]
	for nom in r.formes:
		var t := PackedStringArray()
		for m: ArrayMesh in r.formes[nom]:
			t.append(str(m.surface_get_array_index_len(0) / 3))
		print("  %s : %s triangles, %s" % [nom, " / ".join(t), r.formes[nom][0].get_aabb().size])
	var err := ResourceSaver.save(r, "res://terre/donnees/flore.res", ResourceSaver.FLAG_COMPRESS)
	print("formes : ", error_string(err))
	return err


## Même déformation avant réduction pour garder les fourches en place entre niveaux.
func _etoffer(a: Array, pistachier: bool) -> void:
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var haut := 0.79 if pistachier else 0.88
	for i in points.size():
		var p := points[i]
		var y := p.y
		var pied := 1.0 - smoothstep(0.1, 1.65, y)
		var n := normales[i]
		if couleurs[i].r8 < 16:
			# Nervures hélicoïdales et empattement des vieilles souches.
			var angle := atan2(p.z, p.x)
			var cote := 0.065 + 0.035 * sin(5.0 * angle + 3.0 * y) + 0.035 * pied
			p += Vector3(p.x, 0, p.z).normalized() * cote * pied
		p.x += 0.115 * sin(y * 3.8) * pied
		p.z += 0.085 * sin(y * 5.2) * pied
		points[i] = p * Vector3(1.13, haut, 1.13)
		normales[i] = (n / Vector3(1.13, haut, 1.13)).normalized()
	# Élargir chaque rameau autour de son centre, sans écarter les branches.
	var chef := PackedInt32Array(range(points.size()))
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	for i in range(0, indices.size(), 3):
		if couleurs[indices[i]].r8 >= 16:
			var racine := _racine(chef, indices[i])
			chef[_racine(chef, indices[i + 1])] = racine
			chef[_racine(chef, indices[i + 2])] = racine
	var centres := {}
	for i in points.size():
		if couleurs[i].r8 >= 16:
			var r := _racine(chef, i)
			centres[r] = centres.get(r, Vector4.ZERO) + Vector4(points[i].x, points[i].y, points[i].z, 1)
	for i in points.size():
		if couleurs[i].r8 >= 16:
			var c: Vector4 = centres[_racine(chef, i)]
			points[i] += (points[i] - Vector3(c.x, c.y, c.z) / c.w) * (0.48 if pistachier else 0.32)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales


func _lire(t: Dictionary, o: int) -> Array:
	var n := int(t["sommets"])
	var bas := Vector3(t["min"][0], t["min"][1], t["min"][2])
	var taille := Vector3(t["max"][0], t["max"][1], t["max"][2]) - bas
	var points := PackedVector3Array()
	var normales := PackedVector3Array()
	var images := PackedVector2Array()
	var couleurs := PackedColorArray()
	var on := o + (n * 6 + 3) / 4 * 4
	var ou := on + n * 4
	var ox := ou + n * 4
	for i in n:
		points.append(bas + taille * Vector3(_octets.decode_u16(o + i * 6), _octets.decode_u16(o + i * 6 + 2), _octets.decode_u16(o + i * 6 + 4)) / 65535.0)
		normales.append(Vector3(_octets.decode_s8(on + i * 4), _octets.decode_s8(on + i * 4 + 1), _octets.decode_s8(on + i * 4 + 2)).normalized())
		images.append(Vector2(_octets.decode_u16(ou + i * 4), _octets.decode_u16(ou + i * 4 + 2)) / 65535.0)
		var planche := PLANCHES.find(_couches[_octets[ox + i * 4]])
		if planche < 0:
			printerr("ERREUR : planche absente ", _couches[_octets[ox + i * 4]])
			planche = 0
		couleurs.append(Color8(planche + 16 * _octets[ox + i * 4 + 2], _octets[ox + i * 4 + 1], _octets[on + i * 4 + 3], _octets[ox + i * 4 + 3]))
	var indices := PackedInt32Array()
	var oi := ox + n * 4
	# Le sens des triangles s'inverse : Godot regarde les faces dans l'autre sens.
	for i in range(0, int(t["indices"]), 3):
		for k: int in [0, 2, 1]:
			indices.append(_octets.decode_u32(oi + (i + k) * 4) if t["large"] else _octets.decode_u16(oi + (i + k) * 2))
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	a[Mesh.ARRAY_TEX_UV] = images
	a[Mesh.ARRAY_COLOR] = couleurs
	a[Mesh.ARRAY_INDEX] = indices
	return a


func _maille(a: Array) -> ArrayMesh:
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m


## Garde un bouquet de feuilles sur k, réduit à un rectangle agrandi autour de son centre, et simplifie le bois.
func _alleger(a: Array, k: int, grossir: float, tri_bois: int) -> Array:
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var images: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var chef := PackedInt32Array(range(points.size()))
	var bois := PackedInt32Array()
	for i in range(0, indices.size(), 3):
		if couleurs[indices[i]].r8 < 16:
			bois.append_array([indices[i], indices[i + 1], indices[i + 2]])
			continue
		var r := _racine(chef, indices[i])
		chef[_racine(chef, indices[i + 1])] = r
		chef[_racine(chef, indices[i + 2])] = r
	var touffes := {}
	for i in points.size():
		if couleurs[i].r8 >= 16:
			var r := _racine(chef, i)
			if not touffes.has(r):
				touffes[r] = PackedInt32Array()
			touffes[r].append(i)
	var s := _reduire(a, bois, tri_bois)
	var rang := 0
	for r: int in touffes:
		rang += 1
		if rang % k:
			continue
		var t: PackedInt32Array = touffes[r]
		if t.size() < 4:
			continue
		var coins: Array[int] = [t[0], t[0], t[0], t[0]]
		var centre := Vector3.ZERO
		for i in t:
			centre += points[i] / t.size()
			var u := images[i]
			if u.x + u.y < images[coins[0]].x + images[coins[0]].y:
				coins[0] = i
			if u.x - u.y > images[coins[1]].x - images[coins[1]].y:
				coins[1] = i
			if u.x + u.y > images[coins[2]].x + images[coins[2]].y:
				coins[2] = i
			if u.y - u.x > images[coins[3]].y - images[coins[3]].x:
				coins[3] = i
		var o := (s[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
		for c in coins:
			s[Mesh.ARRAY_VERTEX].append(centre + (points[c] - centre) * grossir)
			for q: int in [Mesh.ARRAY_NORMAL, Mesh.ARRAY_TEX_UV, Mesh.ARRAY_COLOR]:
				s[q].append(a[q][c])
		s[Mesh.ARRAY_INDEX].append_array([o, o + 1, o + 2, o, o + 2, o + 3])
	return s


## De loin, un tronc n'est qu'un fût à quatre pans, du pied à mi-hauteur.
func _fut(a: Array, bois: PackedInt32Array, s: Array) -> void:
	var points: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var haut := 0.0
	for i in bois:
		haut = maxf(haut, points[i].y)
	for part: Vector2 in [Vector2(0.0, 0.16), Vector2(0.45, 0.62)]:
		var centre := Vector3.ZERO
		var n := 0
		var modele := bois[0]
		for i in bois:
			if points[i].y >= part.x * haut and points[i].y <= part.y * haut:
				centre += points[i]
				modele = i
				n += 1
		centre /= maxf(n, 1.0)
		centre.y = -0.1 if part.x == 0.0 else part.y * haut
		var rayon := haut * (0.055 if part.x == 0.0 else 0.03)
		for k in 4:
			var d := Vector3.RIGHT.rotated(Vector3.UP, k * PI / 2.0)
			s[Mesh.ARRAY_VERTEX].append(centre + d * rayon)
			s[Mesh.ARRAY_NORMAL].append(d)
			s[Mesh.ARRAY_TEX_UV].append(a[Mesh.ARRAY_TEX_UV][modele] + Vector2(k % 2, 0) * 0.02)
			s[Mesh.ARRAY_COLOR].append(a[Mesh.ARRAY_COLOR][modele])
	for k in 4:
		var q := (k + 1) % 4
		s[Mesh.ARRAY_INDEX].append_array([k, q, k + 4, q, q + 4, k + 4])


func _vide() -> Array:
	var s := []
	s.resize(Mesh.ARRAY_MAX)
	s[Mesh.ARRAY_VERTEX] = PackedVector3Array()
	s[Mesh.ARRAY_NORMAL] = PackedVector3Array()
	s[Mesh.ARRAY_TEX_UV] = PackedVector2Array()
	s[Mesh.ARRAY_COLOR] = PackedColorArray()
	s[Mesh.ARRAY_INDEX] = PackedInt32Array()
	return s


## Genre 3 : brins sans image, teintés du pied à la pointe (image.y).
func _roseaux(nombre: int, crans: int, large := 1.0) -> Array:
	var r := RandomNumberGenerator.new()
	r.seed = 12
	var s := _vide()
	for b in nombre:
		var a := r.randf() * TAU
		var pied := Vector3(cos(a), 0, sin(a)) * sqrt(r.randf()) * 0.75
		var dehors := Vector3(cos(a + r.randf_range(-1, 1)), 0, sin(a + r.randf_range(-1, 1)))
		var travers := Vector3(-dehors.z, 0, dehors.x) * 0.028 * large
		var h := r.randf_range(1.3, 2.5)
		var courbe := r.randf_range(0.15, 0.75)
		var nuance := r.randf()
		var o: int = s[Mesh.ARRAY_VERTEX].size()
		for k in crans + 1:
			var t := float(k) / crans
			var p := pied + dehors * courbe * t * t + Vector3.UP * (h * t * (1.0 - 0.12 * t) - 0.15)
			for c: float in [-1.0, 1.0]:
				s[Mesh.ARRAY_VERTEX].append(p + travers * c * (1.0 - 0.9 * t * t))
				s[Mesh.ARRAY_NORMAL].append((dehors * 0.6 + Vector3.UP * 0.8).normalized())
				s[Mesh.ARRAY_TEX_UV].append(Vector2(c * 0.5 + 0.5, t))
				s[Mesh.ARRAY_COLOR].append(Color(48 / 255.0, 0.9 * t, 0.45 + 0.55 * t, nuance))
			if k:
				var i := o + (k - 1) * 2
				s[Mesh.ARRAY_INDEX].append_array([i, i + 1, i + 2, i + 1, i + 3, i + 2])
	return s


## Trois mètres de muret en pierres sèches, le long de X, un peu écroulé par endroits.
func _muret(pierres: Array[Array], nombre: int, grossir: float) -> Array:
	var r := RandomNumberGenerator.new()
	r.seed = 5
	var s := _vide()
	for b in nombre:
		var a: Array = pierres[b % pierres.size()]
		var t := (b + 0.5) / nombre
		var etage := b * 3 / nombre
		var x := fmod(b * 3.0 / nombre, 1.0) * 3.1 - 1.55
		if nombre < 12:
			x = t * 3.0 - 1.5
			etage = 0
		var base := Basis.from_euler(Vector3(r.randf_range(-0.25, 0.25), PI / 2.0 + r.randf_range(-0.35, 0.35), r.randf_range(-0.2, 0.2)))
		var e := Vector3(0.85, 1.15, 0.85) if b % 3 < 2 else Vector3(0.55, 0.42, 0.42)
		base = base.scaled_local(e * grossir * r.randf_range(0.85, 1.25) * (Vector3(1, 1.4, 1) if nombre < 12 else Vector3.ONE))
		var ou := Vector3(x, etage * 0.21 - 0.05, r.randf_range(-0.1, 0.1) * (1.0 - etage * 0.3) + (0.09 if b % 2 else -0.09) * (3 - etage) / 2.0)
		var o: int = s[Mesh.ARRAY_VERTEX].size()
		for i in (a[Mesh.ARRAY_VERTEX] as PackedVector3Array).size():
			s[Mesh.ARRAY_VERTEX].append(base * a[Mesh.ARRAY_VERTEX][i] + ou)
			s[Mesh.ARRAY_NORMAL].append((base.inverse().transposed() * a[Mesh.ARRAY_NORMAL][i]).normalized())
		s[Mesh.ARRAY_TEX_UV].append_array(a[Mesh.ARRAY_TEX_UV])
		s[Mesh.ARRAY_COLOR].append_array(a[Mesh.ARRAY_COLOR])
		for i: int in a[Mesh.ARRAY_INDEX]:
			s[Mesh.ARRAY_INDEX].append(o + i)
	return s


## Le même muret vu de loin : une barre à la crête inégale, teintée comme la pierre.
func _muret_loin(pierre: Array) -> Array:
	var s := _vide()
	var crete := [0.66, 0.74, 0.6, 0.71, 0.66]
	for k in 5:
		for c: Vector2 in [Vector2(-0.27, 0.0), Vector2(-0.17, 1.0), Vector2(0.17, 1.0), Vector2(0.27, 0.0)]:
			s[Mesh.ARRAY_VERTEX].append(Vector3(k * 0.75 - 1.5, crete[k] * c.y - 0.1 * (1.0 - c.y), c.x))
			s[Mesh.ARRAY_NORMAL].append(Vector3(0, 0.35 + 0.4 * c.y, signf(c.x)).normalized())
			s[Mesh.ARRAY_TEX_UV].append(pierre[Mesh.ARRAY_TEX_UV][(k * 9 + int(c.y) * 4) % 40])
			s[Mesh.ARRAY_COLOR].append(pierre[Mesh.ARRAY_COLOR][0])
	for k in 4:
		for c in 3:
			var o := k * 4 + c
			s[Mesh.ARRAY_INDEX].append_array([o, o + 1, o + 4, o + 1, o + 5, o + 4])
	return s


func _racine(chef: PackedInt32Array, i: int) -> int:
	while chef[i] != i:
		i = chef[i]
	return i


## Le bois, réduit par le simplificateur du moteur au niveau le plus proche du nombre de triangles voulu.
func _reduire(a: Array, bois: PackedInt32Array, voulu: int) -> Array:
	var s := []
	s.resize(Mesh.ARRAY_MAX)
	s[Mesh.ARRAY_VERTEX] = PackedVector3Array()
	s[Mesh.ARRAY_NORMAL] = PackedVector3Array()
	s[Mesh.ARRAY_TEX_UV] = PackedVector2Array()
	s[Mesh.ARRAY_COLOR] = PackedColorArray()
	s[Mesh.ARRAY_INDEX] = PackedInt32Array()
	if bois.is_empty():
		return s
	if voulu < 40:
		_fut(a, bois, s)
		return s
	var b := a.duplicate()
	b[Mesh.ARRAY_INDEX] = bois
	var im := ImporterMesh.new()
	im.add_surface(Mesh.PRIMITIVE_TRIANGLES, b)
	im.generate_lods(60.0, 60.0, [])
	var choix := bois
	for l in im.get_surface_lod_count(0):
		var c := im.get_surface_lod_indices(0, l)
		if absi(c.size() / 3 - voulu) < absi(choix.size() / 3 - voulu):
			choix = c
	var place := {}
	for i in choix:
		if not place.has(i):
			place[i] = s[Mesh.ARRAY_VERTEX].size()
			for q: int in [Mesh.ARRAY_VERTEX, Mesh.ARRAY_NORMAL, Mesh.ARRAY_TEX_UV, Mesh.ARRAY_COLOR]:
				s[q].append(a[q][i])
		s[Mesh.ARRAY_INDEX].append(place[i])
	return s
