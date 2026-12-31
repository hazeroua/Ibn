extends EssaiBase
## Les lampes dans la vraie ville : `node outils/godot.mjs lancer res://lumiere/outils/lampes_ville.tscn 40`.
## 1. Aucune n'éclaire un endroit dont un mur la sépare. 2. Rues principales, portes et cour restent lisibles la nuit.

## Clarté reçue en dessous de laquelle une fuite se perd dans la nuit (l'ombre de nuit vaut 0,038).
const FUITE_VISIBLE := 0.02
## Une lampe « compte » pour un passant quand elle le sort nettement de l'ombre de nuit.
const LISIBLE := 0.02

var _plan: GDScript = load("res://ville/outils/plan_tunis.gd")


func jouer() -> void:
	Heure.regler(23.0)
	await secondes(1.0)
	var l := get_tree().root.find_child("Lampes", true, false) as Lampes
	if l == null or l.nombre() == 0:
		absent("lampes")
		return
	var debut := Time.get_ticks_usec()
	l.recenser()
	print("  portées mesurées en %.0f ms" % ((Time.get_ticks_usec() - debut) / 1000.0))
	await secondes(1.0)
	_fuites(l)
	_rues(l)
	await _en_marchant(l)


## Éclat au point `q`, sans tenir compte des murs : la formule du moteur, face à la lampe.
func _eclat(l: Lampes, i: int, q: Vector3) -> float:
	var d := l.point(i).distance_to(q)
	var r := l.portee(i)
	if d >= r:
		return 0.0
	return Lampes.ENERGIE * Lampes.TEINTE.srgb_to_linear().get_luminance() * pow(1.0 - pow(d / r, 4.0), 2.0) * pow(maxf(d, 0.1), -Lampes.CHUTE)


func _dans_un_mur(q: Vector3) -> bool:
	var p := PhysicsPointQueryParameters3D.new()
	p.position = q
	p.collision_mask = Monde.COUCHE_DECOR
	return not espace().intersect_point(p, 1).is_empty()


func _fuites(l: Lampes) -> void:
	var fautives := 0
	var pire := 0.0
	var ou := Vector3.ZERO
	var points := 0
	var enfouies := 0
	var portees := PackedFloat32Array()
	for i in l.nombre():
		var p := l.point(i)
		portees.append(l.portee(i))
		if _dans_un_mur(p):
			enfouies += 1
			print("  dans un mur : ", p)
		var fuit := 0.0
		for a in 40:
			var dir := Vector3.RIGHT.rotated(Vector3.UP, a * TAU / 40.0)
			for k in range(2, 21):
				# À hauteur d'un visage, et près du sol.
				for bas: float in [0.0, 1.4]:
					var q := p + dir * (k * 0.5)
					q.y = p.y - minf(2.2, p.y - Monde.SOL_TUNIS - 0.2) + bas
					var e := _eclat(l, i, q)
					if e < FUITE_VISIBLE or _dans_un_mur(q) or not l.separe(p, q):
						continue
					points += 1
					if e > fuit:
						fuit = e
					if e > pire:
						pire = e
						ou = q
		fautives += int(fuit > 0.0)
	portees.sort()
	print("  lampes %d, portée de %.1f à %.1f m, médiane %.1f" % [portees.size(), portees[0], portees[-1], portees[portees.size() >> 1]])
	voir("aucune lampe dans un mur", enfouies == 0, enfouies)
	voir("aucune lampe n'éclaire derrière un mur", fautives == 0, "%d lampes, %d points, au pire %.3f en %s" % [fautives, points, pire, ou])


## Clarté des lampes au point, murs compris, avec les huit que le jeu allumerait pour quelqu'un placé là.
func _recu(l: Lampes, q: Vector3) -> float:
	var ordre: Array[Vector2] = []
	for i in l.nombre():
		ordre.append(Vector2(q.distance_squared_to(l.point(i)), i))
	ordre.sort()
	var e := 0.0
	for k in mini(Lampes.NOMBRE, ordre.size()):
		var i := int(ordre[k].y)
		var v := _eclat(l, i, q)
		if v > 0.0 and rayon(l.point(i), q).is_empty():
			e += v
	return e


## Lueur des lanternes calculée d'avance par Three.js : c'est elle qui porte la nuit, les vraies lampes ne font que l'accent.
func _lueur(q: Vector3) -> float:
	var p := ((q - Clarte.ORIGINE) / Clarte.PAS).floor()
	var a := Ambiance.planches("feux").images[int(p.z)].get_pixel(int(p.x), int(p.y)).a
	# Mêmes nombres que am_eclairer (ambiance.gdshaderinc) : force la plus grande, part qui arrive de tous côtés.
	return a * a * 14.0 * 0.4


func _rues(l: Lampes) -> void:
	var rues: Array = _plan.get(&"RUES")
	var total := 0
	var claires := 0
	var trou := 0.0
	var trou_ou := Vector2.ZERO
	var long := 0.0
	for r: Array in rues:
		if not r[1]:
			continue
		var pts: PackedVector2Array = _plan.call(&"points", r)
		var sombre := 0.0
		for k in pts.size() - 1:
			long += pts[k].distance_to(pts[k + 1])
			var n := maxi(1, int(pts[k].distance_to(pts[k + 1]) / 2.0))
			for j in n:
				var c := pts[k].lerp(pts[k + 1], float(j) / n)
				var bon := _recu(l, Vector3(c.x, Monde.SOL_TUNIS + 1.5, c.y)) + _lueur(Vector3(c.x, Monde.SOL_TUNIS + 1.5, c.y)) >= LISIBLE
				total += 1
				claires += int(bon)
				sombre = 0.0 if bon else sombre + 2.0
				if sombre > trou:
					trou = sombre
					trou_ou = c
	print("  rues pavées : %d %% éclairées par une lampe ou sa lueur, plus long trou %.0f m vers %s ; ailleurs, lune et ciel seuls" % [claires * 100 / maxi(total, 1), trou, trou_ou])
	print("  rues pavées : %.0f m, soit %d lampes à une tous les 14 m" % [long, ceili(long / 14.0)])
	var lieux: Dictionary[String, Vector2] = {"Bab el-Bhar": Vector2(164, 0), "Bab Jedid": Vector2(0, 144), "Bab Souika": Vector2(0, -144)}
	for nom in lieux:
		var q := Vector3(lieux[nom].x, Monde.SOL_TUNIS + 1.5, lieux[nom].y)
		var e := _recu(l, q) + _lueur(q)
		voir(nom + " lisible la nuit", e >= LISIBLE, "%.3f" % e)
	var cour: Rect2 = _plan.get(&"ZITOUNA")
	var dedans := 0
	var vus := 0
	var ciel := 0
	for x in range(int(cour.position.x) + 2, int(cour.end.x), 3):
		for z in range(int(cour.position.y) + 2, int(cour.end.y), 3):
			var q := Vector3(x, Monde.SOL_TUNIS + 2.4, z)
			if _dans_un_mur(q):
				continue
			dedans += 1
			vus += int(_recu(l, q) >= LISIBLE)
			ciel += int(rayon(q, q + Vector3.UP * 60.0).is_empty())
	print("  Zitouna : %d %% des places éclairées par une lampe, %d %% à ciel ouvert" % [vus * 100 / maxi(dedans, 1), ciel * 100 / maxi(dedans, 1)])


## Le jeu lui-même : on place le héros dans la grande rue, huit lumières au plus, toutes à leur portée réglée.
func _en_marchant(l: Lampes) -> void:
	var trop := 0
	for x: float in [150.0, 104.0, 52.0, 10.0, -64.0]:
		(Monde.heros as Heros).placer(Vector3(x, Monde.SOL_TUNIS, 0.0))
		await secondes(1.6)
		trop = maxi(trop, l.allumees())
	voir("huit lumières au plus en marchant", trop > 0 and trop <= Lampes.NOMBRE, trop)
