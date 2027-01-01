extends SceneTree
## Bâtit l'aqueduc, le marabout, le puits, le village, le cimetière, le bivouac, l'oasis et les maisons des champs :
## `donnees/lieux.scn`, avec collisions et repères.
##   node outils/godot.mjs script res://terre/outils/fabriquer_lieux.gd

const GeoTerre := preload("res://terre/outils/geo.gd")
const Trousse := preload("res://terre/outils/trousse.gd")
const FormesPaille := preload("res://terre/outils/formes_paille.gd")
const DONNEES := "res://terre/donnees/"
const CHAUX := Color("ede4d3")
const ROSEE := Color("e2c4a8")
const OCRE := Color("c98b4a")
const PIERRE := Color("b9a489")
const BOIS := Color("7a4b2b")
const BLEU := Color("1f5f8b")
const VERT := Color("2e7355")
const TERRE := Color("a4623a")
const BAIE := 10.0
const EPAIS := 3.0
## La Mecque vue de Tunis : 113 degrés depuis le nord, vers l'est.
const QIBLA := deg_to_rad(113.0)

var _relief: DonneesRelief
var _racine := Node3D.new()
var _r := RandomNumberGenerator.new()


func _initialize() -> void:
	_r.seed = 21
	_relief = load(DONNEES + "relief.res") as DonneesRelief
	_racine.name = "Lieux"
	_aqueduc("Aqueduc", GeoTerre.AQUEDUC_DEBUT, GeoTerre.AQUEDUC_FIN, 33.0)
	_aqueduc("ArcadesLac", Vector2(249, 66), Vector2(349, 66), 41.0, true)
	_marabout()
	_cimetiere()
	_puits()
	_village()
	_bivouac()
	_oasis()
	for k in GeoTerre.MAISONS.size():
		_maison_des_champs(GeoTerre.MAISONS[k], k)
	_reperes()
	preload("res://terre/outils/trois_meules.gd").new().batir(self)
	var s := PackedScene.new()
	s.pack(_racine)
	var e := ResourceSaver.save(s, DONNEES + "lieux.scn", ResourceSaver.FLAG_COMPRESS)
	print("lieux : %s, %d nœuds" % [error_string(e), _racine.find_children("*", "", true, false).size()])
	_racine.free()
	quit()


func _h(x: float, z: float) -> float:
	return _relief.hauteur(x, z)


func _sol(x: float, z: float, angle := 0.0, enfoncer := 0.0) -> Transform3D:
	return Transform3D(Basis(Vector3.UP, angle), Vector3(x, _h(x, z) - enfoncer, z))


func _au_sol(t: Transform3D) -> Transform3D:
	t.origin.y = _h(t.origin.x, t.origin.z)
	return t


func _ajouter(n: Node, parent: Node = _racine) -> void:
	parent.add_child(n, true)
	n.owner = _racine


func _finir(nom: String, t: Trousse, loin := 900.0) -> void:
	var centre := Vector3.ZERO
	var m := t.maille()
	centre = m.get_aabb().get_center()
	var i := MeshInstance3D.new()
	i.name = nom
	i.mesh = m
	i.visibility_range_end = loin
	i.visibility_range_end_margin = minf(40.0, loin*0.1) if nom.begins_with("Meules") else 40.0
	i.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	_ajouter(i)
	_corps(nom + "Corps", t.solides)
	print("  %s : %d triangles, %d solides, centre %s" % [nom, _triangles(m), t.solides.size(), centre.round()])


func _triangles(m: ArrayMesh) -> int:
	var n := 0
	for k in m.get_surface_count():
		n += m.surface_get_array_index_len(k) / 3
	return n


func _corps(nom: String, solides: Array[Array]) -> void:
	var corps := StaticBody3D.new()
	corps.name = nom
	corps.collision_layer = 1
	corps.collision_mask = 0
	_ajouter(corps)
	for s in solides:
		var c := CollisionShape3D.new()
		if s[1] is Shape3D:
			c.shape = s[1]
		elif s[1] is Vector3:
			var b := BoxShape3D.new()
			b.size = s[1]
			c.shape = b
		else:
			var b := CylinderShape3D.new()
			b.radius = s[1].x
			b.height = s[1].y
			c.shape = b
		c.transform = s[0]
		_ajouter(c, corps)


func _repere(groupe: StringName, t: Transform3D, metas := {}) -> void:
	var m := Marker3D.new()
	m.name = String(groupe).capitalize()
	m.transform = t
	for cle: StringName in metas:
		m.set_meta(cle, metas[cle])
	_ajouter(m)
	m.add_to_group(groupe, true)


## Des piles massives et des arches toutes pareilles : l'aqueduc d'Hadrien, encore debout sur presque toute sa longueur.
## Le canal descend doucement vers Tunis ; près de la montagne, il entre dans la pente.
func _aqueduc(prefixe: String, de: Vector2, fin: Vector2, altitude: float, double_etage := false) -> void:
	var axe := fin - de
	var longueur := axe.length()
	var u := axe / longueur
	var base := Basis(Vector3.UP, atan2(-u.y, u.x))
	var baies := int(longueur / BAIE)
	var geo := GeoTerre.new()
	var tablier := Trousse.new()
	tablier.arche(&"pierre_taillee", Transform3D.IDENTITY, BAIE, 5.3, EPAIS, 3.5, 0.0, PIERRE)
	tablier.boite(&"pierre", Transform3D(Basis.IDENTITY, Vector3(0, 5.24, 0)), Vector3(BAIE, 0.51, EPAIS + 0.52), PIERRE.lightened(0.05), false, 0.0, true)
	tablier.boite(&"pierre", Transform3D(Basis.IDENTITY, Vector3(0, 5.69, 0)), Vector3(BAIE, 1.31, 2.2), PIERRE.darkened(0.06))
	# L’étage intermédiaire porte le second rang de piles, sans canal.
	var arcade := Trousse.new()
	arcade.arche(&"pierre_taillee", Transform3D.IDENTITY, BAIE, 5.3, EPAIS + 0.04, 3.5, 0.0, PIERRE)
	arcade.boite(&"pierre", Transform3D(Basis.IDENTITY, Vector3(0, 5.24, 0)), Vector3(BAIE, 0.51, EPAIS + 0.52), PIERRE.lightened(0.05), false, 0.0, true)
	var pile := Trousse.new()
	pile.boite(&"pierre_taillee", Transform3D.IDENTITY, Vector3(3.0, 1.0, EPAIS), PIERRE)
	var imposte := Trousse.new()
	imposte.boite(&"pierre", Transform3D.IDENTITY, Vector3(3.0, 0.46, EPAIS + 0.14), PIERRE.lightened(0.05), false, 0.0, true)
	var plein := Trousse.new()
	plein.boite(&"pierre", Transform3D.IDENTITY, Vector3(BAIE, 1.0, 2.2), PIERRE.darkened(0.04))
	var mailles := {"Arcade": arcade.maille(), "Tablier": tablier.maille(), "Pile": pile.maille(), "Imposte": imposte.maille(), "Mur": plein.maille()}
	var solides: Array[Array] = []
	var lots := {}
	var ruine := {}
	for k in baies + 1:
		var p := de + u * (k * BAIE)
		var piste := INF
		for nom in geo.pistes:
			for q in geo.pistes[nom]:
				piste = minf(piste, q.distance_to(p) - GeoTerre.TRACES[nom][0])
		# Une pile qui gênerait la piste est tombée depuis longtemps ; quelques autres aussi.
		if piste < 3.5 or (not double_etage and GeoTerre.hasard(k, 4.0) < 0.05):
			ruine[k] = true
	var pente := Basis.IDENTITY
	if not double_etage:
		pente.x.y = 3.0 / (baies * BAIE)
	# Deux moules partagés. Le cisaillement du canal est cuit dans la forme
	# et non dans la transformation du corps physique.
	var cintres := {}
	for modele: String in ["Tablier", "Arcade"]:
		var faces := (mailles[modele] as Mesh).get_faces()
		if modele == "Tablier":
			for j in faces.size():
				faces[j] = pente * faces[j]
		var forme := ConcavePolygonShape3D.new()
		forme.set_faces(faces)
		cintres[modele] = forme
	var arches := 0
	for k in baies + 1:
		var p := de + u * (k * BAIE)
		var lot := k / 23
		var niveau := altitude + (0.0 if double_etage else 3.0 * k / baies)
		var bas := minf(_h(p.x + u.y * 1.5, p.y - u.x * 1.5), _h(p.x - u.y * 1.5, p.y + u.x * 1.5)) - 0.6
		var naissance := niveau - 7.0
		if naissance - bas > 1.5 and not ruine.has(k):
			var h := naissance - bas
			_lot(lots, "Pile", lot, Transform3D(base.scaled_local(Vector3(1, h - 0.25, 1)), Vector3(p.x, bas, p.y)))
			_lot(lots, "Imposte", lot, Transform3D(base, Vector3(p.x, naissance - 0.43, p.y)))
			if double_etage:
				_lot(lots, "Imposte", lot, Transform3D(base, Vector3(p.x, naissance - 8.43, p.y)))
			solides.append([Transform3D(base, Vector3(p.x, bas + h * 0.5, p.y)), Vector3(3.0, h, EPAIS)])
		if k == baies:
			break
		var c := p + u * BAIE * 0.5
		var sol := _h(c.x, c.y)
		if naissance - sol > 0.5:
			if not ruine.has(k) and not ruine.has(k + 1):
				_lot(lots, "Tablier", lot, Transform3D(base * pente, Vector3(c.x, naissance + pente.x.y * BAIE * 0.5, c.y)))
				solides.append([Transform3D(base, Vector3(c.x, naissance + pente.x.y * BAIE * 0.5, c.y)), cintres.Tablier])
				if double_etage:
					_lot(lots, "Arcade", lot, Transform3D(base, Vector3(c.x, naissance - 8.0, c.y)))
					solides.append([Transform3D(base, Vector3(c.x, naissance - 8.0, c.y)), cintres.Arcade])
					arches += 1
				arches += 1
		elif not ruine.has(k) and not ruine.has(k + 1):
			var mur := maxf(niveau, sol + 1.6) - sol + 1.2
			_lot(lots, "Mur", lot, Transform3D(base.scaled_local(Vector3(1, mur, 1)), Vector3(c.x, sol - 1.2, c.y)))
			solides.append([Transform3D(base, Vector3(c.x, sol - 1.2 + mur * 0.5, c.y)), Vector3(BAIE, mur, 2.2)])
	for cle: String in lots:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mailles[cle.get_slice(" ", 0)]
		mm.instance_count = lots[cle].size() / 12
		mm.buffer = lots[cle]
		var i := MultiMeshInstance3D.new()
		i.name = prefixe + cle.replace(" ", "")
		i.multimesh = mm
		_ajouter(i)
	_corps(prefixe + "Corps", solides)
	print("  aqueduc : %d arches, %d piles tombées, %d solides ; une arche %d triangles" % [arches, ruine.size(), solides.size(), _triangles(mailles["Tablier"])])


func _lot(lots: Dictionary, nom: String, k: int, t: Transform3D) -> void:
	var cle := "%s %d" % [nom, k]
	if not lots.has(cle):
		lots[cle] = PackedFloat32Array()
	var b := t.basis
	lots[cle].append_array([b.x.x, b.y.x, b.z.x, t.origin.x, b.x.y, b.y.y, b.z.y, t.origin.y, b.x.z, b.y.z, b.z.z, t.origin.z])


func _porte(t: Trousse, o: Transform3D, teinte: Color, large := 1.1, haut := 2.0) -> void:
	t.boite(&"pierre", o.translated_local(Vector3(0, 0, 0.02)), Vector3(large + 0.5, haut + 0.28, 0.2), PIERRE)
	t.boite(&"bois", o.translated_local(Vector3(0, 0, -0.07)), Vector3(large, haut, 0.12), teinte)
	t.boite(&"pierre", o.translated_local(Vector3(0, -0.3, -0.35)), Vector3(large + 0.5, 0.38, 0.7), PIERRE.darkened(0.1))


## Une coupole blanche sur sa butte, une cour basse, une porte verte.
func _marabout() -> void:
	var t := Trousse.new()
	var o := _sol(374, 459, 0.35, 0.5)
	t.boite(&"chaux", o, Vector3(6.4, 0.9, 6.4), CHAUX.darkened(0.08), true)
	t.boite(&"chaux", o.translated_local(Vector3(0, 0.9, 0)), Vector3(5.8, 3.4, 5.8), CHAUX, true, 0.08)
	t.boite(&"chaux", o.translated_local(Vector3(0, 4.3, 0)), Vector3(6.0, 0.28, 6.0), CHAUX.lightened(0.02))
	for x: float in [-2.8, 2.8]:
		for z: float in [-2.8, 2.8]:
			t.boite(&"chaux", o.translated_local(Vector3(x, 4.55, z)), Vector3(0.42, 0.55, 0.42), CHAUX, false, 0.12)
	t.tube(&"chaux", o.translated_local(Vector3(0, 4.5, 0)), 2.35, 2.25, 0.55, 28, CHAUX, false)
	t.coupole(&"chaux_lisse", o.translated_local(Vector3(0, 5.0, 0)), 2.25, CHAUX)
	t.tube(&"metal", o.translated_local(Vector3(0, 7.2, 0)), 0.05, 0.03, 0.7, 6, Color("a8853f"))
	_porte(t, o.translated_local(Vector3(0, 0.9, -2.95)), VERT)
	t.boite(&"pierre", o.translated_local(Vector3(0, 0, -3.7)), Vector3(2.2, 0.62, 1.1), PIERRE)
	# Muret de la cour, ouvert devant la porte.
	for m: Array in [[Vector3(-5.2, 0, 0), Vector3(0.5, 1.35, 10.8)], [Vector3(5.2, 0, 0), Vector3(0.5, 1.35, 10.8)], [Vector3(0, 0, 5.2), Vector3(10.8, 1.35, 0.5)],
			[Vector3(-3.6, 0, -5.2), Vector3(3.7, 1.35, 0.5)], [Vector3(3.6, 0, -5.2), Vector3(3.7, 1.35, 0.5)]]:
		t.boite(&"chaux", o.translated_local(m[0]), m[1], CHAUX.darkened(0.04), true, 0.05)
	_finir("Marabout", t)
	_repere(&"lampe", o.translated_local(Vector3(1.05, 2.9, -3.05)))


## Des tombes basses et simples, sans nom ni inscription, toutes tournées de la même façon ; un muret en garde l'entrée.
func _cimetiere() -> void:
	var t := Trousse.new()
	var a := -QIBLA + PI / 2.0
	var n := 0
	for j in range(-4, 5):
		for i in range(-3, 4):
			var p := Vector2(84, 222) + Vector2(i * 6.2 + (j % 2) * 1.7, j * 5.2).rotated(-0.42) + Vector2(_r.randf_range(-0.7, 0.7), _r.randf_range(-0.7, 0.7))
			if p.distance_to(Vector2(84, 222)) > 25.0 or _r.randf() < 0.22 or p.distance_to(Vector2(84, 222)) < 3.5:
				continue
			var o := _sol(p.x, p.y, a + _r.randf_range(-0.05, 0.05), 0.12)
			var teinte := (CHAUX if _r.randf() < 0.6 else PIERRE).darkened(_r.randf_range(0.0, 0.12))
			var matiere: StringName = &"chaux" if teinte.get_luminance() > 0.7 else &"pierre"
			t.boite(matiere, o, Vector3(0.8, 0.34, 1.95), teinte, false, 0.03)
			t.boite(matiere, o.translated_local(Vector3(0, 0.34, 0)), Vector3(0.45, 0.14, 1.6), teinte, false, 0.05)
			for z: float in [-0.9, 0.9]:
				var penche := Basis(Vector3.RIGHT, _r.randf_range(-0.07, 0.07))
				t.boite(&"pierre", o.translated_local(Vector3(0, 0.1, z)) * Transform3D(penche, Vector3.ZERO), Vector3(0.36, 0.78 if z < 0 else 0.6, 0.1), PIERRE.lightened(0.08), false, 0.03)
			# Assez haut pour qu'on en fasse le tour, jamais pour qu'on marche dessus.
			t.solides.append([o.translated_local(Vector3(0, 0.45, 0)), Vector3(0.9, 0.95, 2.05)])
			n += 1
	for k in 40:
		var b := TAU * k / 40.0
		if k in [19, 20, 21]:
			continue
		var p := Vector2(84, 222) + Vector2(cos(b), sin(b)) * 31.0
		if p.x < 44.0 and p.y < 200.0:
			continue
		t.boite(&"chaux", _sol(p.x, p.y, -b, 0.35), Vector3(0.5, 1.15 + _r.randf_range(-0.1, 0.1), 4.95), CHAUX.darkened(0.07), true, 0.05)
	print("  tombes : ", n)
	_finir("Cimetiere", t, 420.0)


func _puits() -> void:
	var t := Trousse.new()
	var o := _sol(-420, 640, 0.5, 0.3)
	balancier(t, o)
	_finir("Puits", t)
	_repere(&"puits", o.translated_local(Vector3(0, 0.3, 1.9)), {&"rayon": 1.35})


func balancier(t: Trousse, o: Transform3D) -> void:
	t.tube(&"pierre", o, 1.35, 1.25, 1.1, 24, PIERRE, false, true)
	t.tube(&"pierre", o.translated_local(Vector3(0, 1.1, 0)), 1.35, 1.35, 0.14, 24, PIERRE.lightened(0.06))
	t.tube(&"terre", o.translated_local(Vector3(0, 1.245, 0)), 0.85, 0.85, 0.004, 24, Color("2a211c"))
	# Le balancier : une fourche, une longue perche, sa pierre d'un côté et la corde de l'autre.
	var f := o.translated_local(Vector3(3.1, 0, 0))
	t.tube(&"bois", f, 0.17, 0.12, 3.3, 8, BOIS, true, true)
	var perche := f.translated_local(Vector3(1.9, 1.95, 0)) * Transform3D(Basis(Vector3.BACK, 1.05), Vector3.ZERO)
	t.tube(&"bois", perche, 0.1, 0.05, 5.6, 7, BOIS.lightened(0.08))
	t.boite(&"pierre", f.translated_local(Vector3(1.9, 1.55, 0)), Vector3(0.6, 0.6, 0.5), PIERRE.darkened(0.12), false, 0.06)
	t.tube(&"laine", o.translated_local(Vector3(0.15, 1.2, 0)), 0.02, 0.02, 3.5, 5, Color("d9c7a3"))
	for z: float in [-3.4, 3.6]:
		var a := o.translated_local(Vector3(-1.4, 0, z)) * Transform3D(Basis(Vector3.UP, 0.15 * signf(z)), Vector3.ZERO)
		t.boite(&"pierre", a, Vector3(3.6, 0.85, 1.1), PIERRE.darkened(0.04), true, 0.04)
		t.boite(&"terre", a.translated_local(Vector3(0, 0.851, 0)), Vector3(3.1, 0.004, 0.62), Color("4e6f6a"))


func _maison(t: Trousse, o: Transform3D, taille: Vector3, teinte: Color, porte: Color, details: Trousse = null) -> void:
	t.boite(&"pierre", o.translated_local(Vector3(0, -1.4, 0)), Vector3(taille.x + 0.25, 1.75, taille.z + 0.25), PIERRE.darkened(0.08), true)
	t.boite(&"chaux", o.translated_local(Vector3(0, 0.2, 0)), Vector3(taille.x, taille.y, taille.z), teinte, true, 0.06)
	# Acrotère : le toit est une terrasse.
	for s: float in [-1.0, 1.0]:
		t.boite(&"chaux", o.translated_local(Vector3(0, taille.y + 0.2, s * (taille.z * 0.5 - 0.2))), Vector3(taille.x - 0.1, 0.55, 0.28), teinte.lightened(0.02), true, 0.03)
		t.boite(&"chaux", o.translated_local(Vector3(s * (taille.x * 0.5 - 0.2), taille.y + 0.2, 0)), Vector3(0.28, 0.55, taille.z - 0.1), teinte.lightened(0.02), true, 0.03)
	if details:
		t = details
	_porte(t, o.translated_local(Vector3(-taille.x * 0.18, 0.32, -taille.z * 0.5 - 0.02)), porte)
	t.boite(&"bois", o.translated_local(Vector3(taille.x * 0.27, 1.75, -taille.z * 0.5 + 0.02)), Vector3(0.6, 0.7, 0.14), porte.darkened(0.15))
	# Les poutres du plafond dépassent du mur.
	for k in int(taille.x / 0.9):
		var x := -taille.x * 0.5 + 0.6 + k * 0.9
		t.tube(&"bois", o.translated_local(Vector3(x, taille.y - 0.35, -taille.z * 0.5 + 0.1)) * Transform3D(Basis(Vector3.RIGHT, -PI / 2.0), Vector3.ZERO), 0.075, 0.07, 0.42 + 0.1 * (k % 3), 6, BOIS)


func _cour(t: Trousse, o: Transform3D, large: float, fond: float, teinte: Color) -> void:
	for m: Array in [[Vector3(-large * 0.5, 0, -fond * 0.5), Vector3(0.38, 2.0, fond)], [Vector3(large * 0.5, 0, -fond * 0.5), Vector3(0.38, 2.0, fond)],
			[Vector3(-large * 0.25 - 0.8, 0, -fond), Vector3(large * 0.5 - 1.6, 2.0, 0.38)], [Vector3(large * 0.25 + 0.8, 0, -fond), Vector3(large * 0.5 - 1.6, 2.0, 0.38)]]:
		var a := o.translated_local(m[0])
		a.origin.y = _h(a.origin.x, a.origin.z) - 0.5
		t.boite(&"chaux", a, m[1], teinte.darkened(0.05), true, 0.05)


## Une dizaine de maisons autour d'une place, et leur petite mosquée blanche.
func _village() -> void:
	var t := Trousse.new()
	var c := Vector2(-180, -640)
	for m: Array in [[-32, -12, 1.35, 8, 6, OCRE, BLEU], [-26, 14, 2.0, 7, 5.5, CHAUX, BOIS], [30, -18, -1.1, 9, 6, CHAUX, BLEU], [34, 8, -1.7, 7, 6, OCRE, BOIS],
			[-8, -36, 0.35, 8, 6, ROSEE, VERT], [18, -40, -0.3, 7, 5, OCRE, BOIS], [22, 32, -2.5, 8, 6, CHAUX, BOIS], [-42, -34, 0.9, 7, 5.5, CHAUX, BOIS]]:
		var p := c + Vector2(m[0], m[1])
		var o := _sol(p.x, p.y, m[2] + PI)
		var taille := Vector3(m[3], 3.1 + _r.randf_range(-0.15, 0.5), m[4])
		_maison(t, o, taille, m[5], m[6])
		if m[3] > 7:
			_cour(t, o.translated_local(Vector3(0, 0, -m[4] * 0.5)), m[3], 5.0, m[5])
	# La mosquée : une salle basse, une cour, un minaret carré. Son mur du fond regarde La Mecque.
	var q := _sol(c.x - 4, c.y + 30, -QIBLA)
	t.boite(&"pierre", q.translated_local(Vector3(0, -1.4, 0)), Vector3(10.4, 1.8, 8.4), PIERRE.darkened(0.06), true)
	t.boite(&"chaux", q.translated_local(Vector3(0, 0.3, 0)), Vector3(10, 3.8, 8), CHAUX, true, 0.06)
	t.coupole(&"chaux_lisse", q.translated_local(Vector3(0, 4.05, -2.2)), 1.5, CHAUX)
	_porte(t, q.translated_local(Vector3(0, 0.42, 4.02)) * Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO), VERT, 1.5, 2.3)
	var tour := q.translated_local(Vector3(-6.4, -1.2, 2.6))
	t.boite(&"chaux", tour, Vector3(2.7, 10.2, 2.7), CHAUX, true, 0.1)
	t.boite(&"pierre", tour.translated_local(Vector3(0, 10.2, 0)), Vector3(2.9, 0.25, 2.9), PIERRE)
	t.boite(&"chaux", tour.translated_local(Vector3(0, 10.45, 0)), Vector3(1.5, 1.9, 1.5), CHAUX, false, 0.04)
	t.coupole(&"tuile", tour.translated_local(Vector3(0, 12.3, 0)), 0.8, VERT, 20, 4)
	_finir("Village", t)
	_repere(&"lampe", q.translated_local(Vector3(1.3, 2.7, 4.2)) * Transform3D(Basis(Vector3.UP, PI), Vector3.ZERO))
	for p: Vector3 in [Vector3(-190, -628, 0.5), Vector3(-166, -652, 2.2), Vector3(-196, -662, -0.8)]:
		_repere(&"coin", _sol(p.x, p.y, p.z), {&"taille": 2.4})


## L'armée est repartie : des foyers froids et des piquets, rien d'autre.
func _bivouac() -> void:
	var t := Trousse.new()
	for f: Vector2 in [Vector2(-968, 708), Vector2(-990, 726), Vector2(-974, 738), Vector2(-1003, 706)]:
		t.tube(&"terre", _sol(f.x, f.y, 0, 0.02), 0.75, 0.6, 0.07, 20, Color("2a211c").lightened(0.08))
		for k in 9:
			var a := TAU * k / 9.0 + _r.randf_range(-0.15, 0.15)
			if _r.randf() < 0.12:
				continue
			t.boite(&"pierre", _sol(f.x + cos(a) * 0.95, f.y + sin(a) * 0.95, _r.randf() * TAU, 0.08), Vector3(0.36, 0.32, 0.28) * _r.randf_range(0.8, 1.25), PIERRE.darkened(_r.randf_range(0.1, 0.4)), false, 0.05)
		for k in 3:
			t.tube(&"bois_fonce", _sol(f.x, f.y, k * 2.1 + 0.4, -0.06) * Transform3D(Basis(Vector3.RIGHT, 1.42), Vector3.ZERO), 0.06, 0.04, 0.8, 6, BOIS.darkened(0.55))
	for k in 34:
		var rang := k / 17
		var p := Vector2(-1016 + (k % 17) * 3.4, 690 + rang * 62) + Vector2(_r.randf_range(-0.4, 0.4), _r.randf_range(-0.4, 0.4))
		if _r.randf() < 0.3:
			continue
		var penche := Transform3D(Basis.from_euler(Vector3(_r.randf_range(-0.35, 0.35), 0, _r.randf_range(-0.35, 0.35))), Vector3.ZERO)
		t.tube(&"bois", _sol(p.x, p.y, 0, 0.3) * penche, 0.055, 0.045, _r.randf_range(0.8, 1.5), 6, BOIS.lightened(0.1))
	_finir("Bivouac", t, 300.0)


## Quelques pans de pisé au bord de la palmeraie : le vieux ksar, rendu au sable.
func _oasis() -> void:
	var t := Trousse.new()
	var c := Vector2(1118, 1232)
	for m: Array in [[0, 0, 14, 4.2, 0], [-7, 6.5, 12, 3.1, 1], [7, 5, 9, 2.0, 1], [2, 13, 8, 1.3, 0], [-6.5, -9, 7, 5.6, 1]]:
		var tourne: float = 0.3 + m[4] * PI / 2.0
		var reste: float = m[2]
		var pas := 0
		while reste > 0.5:
			var l := minf(reste, 2.4)
			var local := Vector2(m[2] * 0.5 - reste + l * 0.5, 0).rotated(m[4] * PI / 2.0) + Vector2(m[0], m[1])
			var p := c + local.rotated(-0.3)
			var h: float = m[3] * (0.55 + 0.45 * sin(pas * 1.7 + m[0]))
			t.boite(&"terre", _sol(p.x, p.y, tourne, 0.6), Vector3(l + 0.05, maxf(h, 0.5) + 0.6, 0.9), OCRE.darkened(0.04 * (pas % 3)), true, 0.1)
			reste -= l
			pas += 1
	_finir("Ksar", t)
	_repere(&"flanerie", _sol(1160, 1262, 2.2))


## Dans les jardins des portes : une pièce, une treille, une meule de paille.
func _maison_des_champs(m: Vector3, k: int) -> void:
	var t := Trousse.new()
	var o := _sol(m.x, m.y, m.z)
	var claire := GeoTerre.hasard(m.x, m.y) < 0.5
	_maison(t, o, Vector3(6.2, 2.9, 4.6), OCRE if claire else ROSEE, VERT if claire else BLEU)
	for x: float in [-2.6, 0.1, 2.8]:
		var p := o.translated_local(Vector3(x, 0, -5.4))
		p.origin.y = _h(p.origin.x, p.origin.z) - 0.4
		t.tube(&"bois", p, 0.09, 0.07, o.origin.y + 2.75 - p.origin.y, 7, BOIS, true, true)
	t.tube(&"bois", o.translated_local(Vector3(-3.1, 2.75, -5.4)) * Transform3D(Basis(Vector3.BACK, -PI / 2.0), Vector3.ZERO), 0.06, 0.06, 6.4, 6, BOIS)
	for j in 9:
		t.tube(&"bois", o.translated_local(Vector3(-2.9 + j * 0.72, 2.85 + 0.03 * (j % 2), -2.2)) * Transform3D(Basis(Vector3.RIGHT, -PI / 2.0), Vector3.ZERO), 0.04, 0.035, 3.6, 5, BOIS.lightened(0.1))
	var meule := o.translated_local(Vector3(6.6, 0, 1.0))
	meule.origin.y = _h(meule.origin.x, meule.origin.z)
	var paille := FormesPaille.new()
	paille.poser(t, meule, 1.5, k, _h)
	_ajouter(paille.finir("PailleJardin%d" % k,700))
	_finir("MaisonDesChamps", t, 700.0)
	_repere(&"coin", _au_sol(o.translated_local(Vector3(-5.2, 0, -1.5))), {&"taille": 2.0})
	_repere(&"flanerie", _au_sol(o.translated_local(Vector3(0.5, 0, -4.0))))


func _reperes() -> void:
	var s := load(DONNEES + "semis.res") as DonneesSemis
	for h in s.haltes:
		_repere(&"flanerie", Transform3D(Basis(Vector3.UP, h.w), Vector3(h.x, h.y, h.z)))
	for k in range(0, s.coins.size(), 2):
		var h := s.coins[k]
		_repere(&"coin", Transform3D(Basis(Vector3.UP, h.w), Vector3(h.x, h.y, h.z)), {&"taille": 1.8})
