extends SceneTree
## node outils/godot.mjs script res://terre/outils/fabriquer_camp.gd
## Coupe de monde/batiments/tente_nomade.js, disposition adaptée à la piste de l'oasis.
const Trousse := preload("res://terre/outils/trousse.gd")
const LAIZES := [0.0, 0.17, 0.25, 0.45, 0.51, 0.70, 0.82, 1.0]
const TONS := ["382c26", "703329", "49382f", "b49a74", "352b27", "493b32", "322721"]
const BOIS := Color("755238")
const CORDE := Color("ad946c")
const ORIGINE := Vector3(620, 22, 936)

var relief: DonneesRelief
var trousse: Trousse
var fin := false
var repere: Transform3D
var largeur: float
var profondeur: float
var hauteur: float
var travees: int


func _initialize() -> void:
	relief = load("res://terre/donnees/relief.res")
	var camp := StaticBody3D.new()
	camp.name = "Nomades"
	camp.position = ORIGINE
	camp.collision_layer = 1
	camp.collision_mask = 0
	for niveau in 2:
		fin = niveau == 0
		trousse = Trousse.new()
		_tente(620, 936, PI - 0.12, 15, 7.4, 3.5)
		_tente(604, 929, 1.63, 10.5, 5.6, 2.9)
		_tente(632, 949, -1.65, 11, 5.6, 2.95)
		_mat()
		_meule(606, 943, 1.65)
		_meule(609, 945, 1.28)
		_meule(630, 926, 1.38)
		var m := MeshInstance3D.new()
		m.name = "Toiles" if fin else "Loin"
		m.mesh = trousse.maille()
		m.extra_cull_margin = 0.55
		camp.add_child(m)
		m.owner = camp
		print(m.name, " ", m.mesh.surface_get_array_index_len(0) / 3, " triangles")
		if fin:
			for solide in trousse.solides:
				var boite := BoxShape3D.new()
				boite.size = solide[1]
				var c := CollisionShape3D.new()
				c.transform = solide[0]
				c.shape = boite
				camp.add_child(c)
				c.owner = camp
	var scene := PackedScene.new()
	scene.pack(camp)
	var err := ResourceSaver.save(scene, "res://terre/donnees/camp.scn", ResourceSaver.FLAG_COMPRESS)
	camp.free()
	quit(err)


func _sol(p: Vector3) -> Vector3:
	p.y = relief.hauteur(p.x + ORIGINE.x, p.z + ORIGINE.z) - ORIGINE.y
	return p


func _poutre(a: Vector3, b: Vector3, r: float, ton: Color) -> void:
	var direction := (b - a).normalized()
	var t := Transform3D(Basis(Quaternion(Vector3.UP, direction)), a)
	trousse.tube(&"camp", t, r, r * 0.94, a.distance_to(b), 5, ton, false)


func _toile(u: float, q: float, sens: int) -> Vector3:
	var x := largeur * (u - 0.5)
	var creux := 1.0 - absf(fposmod(u * travees, 1.0) - 0.5) * 2.0
	var faite := hauteur * (1.0 - 0.18 * (1.0 - creux * creux))
	var t := minf(1, q / 0.82)
	var z := sens * profondeur * (0.50 if sens > 0 else 0.55) * t
	var bas := hauteur * 0.62 if sens > 0 else 0.45
	var y := lerpf(faite, bas, t) - sin(t * PI) * (0.17 + 0.09 * creux)
	y += 0.038 * sin(2.1 * x + q) * t
	if sens > 0:
		y -= 0.13 * t * t * t * sin(fposmod(u * travees, 1.0) * PI)
	var p := repere * Vector3(x, y, z)
	if q > 0.83:
		p = _sol(p + repere.basis.z * (-0.17 + 0.08 * sin(4.0 * x))) - Vector3.UP * 0.08
	return p


func _tente(x: float, z: float, angle: float, l: float, p: float, h: float) -> void:
	repere = Transform3D(Basis(Vector3.UP, angle), _sol(Vector3(x, 0, z) - ORIGINE))
	largeur = l
	profondeur = p
	hauteur = h
	travees = roundi(l / 3.4)
	var n := travees * (8 if fin else 2)
	for sens: int in [-1, 1]:
		for j in (7 if sens < 0 else 6):
			var q: float = LAIZES[j]
			var r: float = LAIZES[j + 1]
			var ton := Color(TONS[j])
			if l < 12 and j == 1:
				ton = Color("80582b") if l < 11 else Color("484653")
			for i in n:
				var u := float(i) / n
				var v := float(i + 1) / n
				var a := _toile(u, q, sens)
				var b := _toile(v, q, sens)
				var c := _toile(v, r, sens)
				var d := _toile(u, r, sens)
				var tissu := ton * (1.08 + 0.1 * sin(u * 18 + j))
				var normale := (d - a).cross(b - a).normalized() * sens
				trousse.carre(&"camp", a, b, c, d, tissu, normale)
			for bout: int in [0, 1]:
				var a := _toile(bout, q, sens)
				var b := _toile(bout, r, sens)
				var axe := repere.basis.x * (2 * bout - 1)
				var c := _sol(b + axe * (1.13 - r * 0.36)) - Vector3.UP * 0.08
				var d := _sol(a + axe * (1.13 - q * 0.36)) - Vector3.UP * 0.08
				trousse.carre(&"camp", a, b, c, d, ton.darkened(0.13), (axe + Vector3.UP * 0.46).normalized())
	for i in travees:
		var sommet := _toile((i + 0.5) / travees, 0, 1)
		_poutre(_sol(sommet), sommet + Vector3.UP * 0.21, 0.075, BOIS)
		trousse.solides.append([Transform3D(Basis.IDENTITY, sommet - Vector3.UP * h * 0.5), Vector3(0.2, h, 0.2)])
	for k in travees + 1:
		var bord := _toile(float(k) / travees, 0.82, 1)
		_poutre(_sol(bord), bord + Vector3.UP * 0.05, 0.055, BOIS)
		trousse.solides.append([Transform3D(Basis.IDENTITY, bord - Vector3.UP), Vector3(0.16, 2.1, 0.16)])
		if fin:
			var piquet := _sol(bord + repere.basis.z * 2.18)
			_poutre(piquet, piquet + Vector3.UP * 0.36, 0.047, BOIS)
			_poutre(piquet + Vector3.UP * 0.18, bord, 0.016, CORDE)
	for cote: int in [-1, 1]:
		trousse.solides.append([repere.translated_local(Vector3(cote * (l / 2 + 0.28), 1.0, 0)), Vector3(0.63, 2.2, p)])
		if fin:
			var a := repere * Vector3(cote * l * 0.5, h * 0.82, 0)
			_poutre(a, _sol(a + repere.basis.x * cote * 3.1), 0.018, CORDE)
			var tapis := repere.translated_local(Vector3(cote * l * 0.24, 0, p * 0.15))
			for j in 9:
				var coins := PackedVector3Array()
				for uv: Vector2 in [Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1)]:
					var v := tapis * Vector3((uv.x - 0.5) * l * 0.36, 0, ((j + uv.y) / 9.0 - 0.5) * p * 0.51)
					coins.append(_sol(v) + Vector3.UP * 0.057)
				var ton := Color("943328") if cote > 0 else Color("344353")
				trousse.carre(&"camp", coins[0], coins[1], coins[2], coins[3], Color("cb9a56") if j in [1,7] else ton)
			for k in 3:
				var coffre := repere * Vector3(cote * (1.0 + k * 1.19), 0, -p * 0.28)
				var t := Transform3D(repere.basis, _sol(coffre))
				trousse.boite(&"camp", t, Vector3(0.86, 0.45, 0.54), BOIS)
				trousse.boite(&"camp", t.translated_local(Vector3.UP * 0.43), Vector3(0.91, 0.06, 0.58), Color("432e25"))
	trousse.solides.append([repere.translated_local(Vector3(0, 0.68, -p * 0.36)), Vector3(l, 1.62, p * 0.42)])


func _mat() -> void:
	var pied := _sol(Vector3(10, 0, -5))
	_poutre(pied, pied + Vector3.UP * 8.7, 0.089, BOIS)
	trousse.solides.append([Transform3D(Basis.IDENTITY, pied + Vector3.UP * 4.3), Vector3(0.19, 8.6, 0.19)])
	for j in 2:
		for i in 10:
			var pts := PackedVector3Array()
			for uv: Vector2 in [Vector2(0,0), Vector2(1,0), Vector2(1,1), Vector2(0,1)]:
				var t := (i + uv.x) * 0.1
				pts.append(pied + Vector3(2.86 * t, 8.53 - (j + uv.y) * 0.63 - t * 0.28, 0.13 * sin(t * 7.0)))
			trousse.carre(&"camp", pts[0], pts[1], pts[2], pts[3], Color("ae492d") if j == 0 else Color("e2c89a"))


func _meule(x: float, z: float, r: float) -> void:
	var centre := _sol(Vector3(x, 0, z) - ORIGINE)
	var n := 28 if fin else 10
	var profil := [Vector2(0.96, -0.17), Vector2(1.0, 0.24), Vector2(0.86, 0.7), Vector2(0.61, 1.13), Vector2(0.25, 1.49), Vector2(0.02, 1.57)]
	for j in profil.size() - 1:
		for i in n:
			var pts := PackedVector3Array()
			for uv: Vector2i in [Vector2i(0,0), Vector2i(1,0), Vector2i(1,1), Vector2i(0,1)]:
				var a := TAU * (i + uv.x) / n
				var p: Vector2 = profil[j + uv.y]
				pts.append(centre + Vector3(cos(a) * p.x, p.y + sin(9*a + p.y) * 0.033, sin(a) * p.x) * r)
			var couleur := Color("c79750") * (0.8 + sin(i * 5 + j) * 0.13 + j * 0.065)
			trousse.carre(&"camp", pts[0], pts[1], pts[2], pts[3], couleur)
			if fin:
				for k in 3:
					var a := pts[0].lerp(pts[1], k * 0.33)
					var b := a + (a - centre).normalized() * 0.13 - Vector3.UP * 0.21
					trousse.carre(&"camp", a, a.lerp(pts[1], 0.11), b, b, Color("dfb768"))
	_poutre(centre, centre + Vector3.UP * r * 1.74, 0.047, BOIS)
	trousse.solides.append([Transform3D(Basis.IDENTITY, centre + Vector3.UP * r * 0.55), Vector3(1.38, 1.18, 1.38) * r])
