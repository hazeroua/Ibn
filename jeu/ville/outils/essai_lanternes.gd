extends "res://lumiere/outils/lampes_ville.gd"
## Où la nuit reste noire, et quelles lampes portent mal. `node outils/godot.mjs lancer res://ville/outils/essai_lanternes.tscn 40`


func jouer() -> void:
	Heure.regler(23.0)
	await secondes(1.0)
	var l := get_tree().root.find_child("Lampes", true, false) as Lampes
	l.recenser()
	await secondes(0.5)
	var courtes: Array[String] = []
	for i in l.nombre():
		if l.portee(i) < 5.0:
			courtes.append("%s %.1f" % [l.point(i).snappedf(0.1), l.portee(i)])
	print("  portée sous 5 m : %d  %s" % [courtes.size(), "  ".join(courtes)])
	for r: Array in _plan.get(&"RUES"):
		if not r[1]:
			continue
		var pts: PackedVector2Array = _plan.call(&"points", r)
		var noirs: Array[String] = []
		var n := 0
		for k in pts.size() - 1:
			for j in maxi(1, int(pts[k].distance_to(pts[k + 1]) / 2.0)):
				var c := pts[k].lerp(pts[k + 1], j * 2.0 / maxf(2.0, pts[k].distance_to(pts[k + 1])))
				n += 1
				if _recu(l, Vector3(c.x, Monde.SOL_TUNIS + 1.5, c.y)) < LISIBLE:
					noirs.append("%d,%d" % [c.x, c.y])
		print("  rue de %s : %d noirs sur %d  %s" % [pts[0], noirs.size(), n, " ".join(noirs)])
	var cour: Rect2 = _plan.get(&"ZITOUNA")
	for z in range(int(cour.position.y) + 2, int(cour.end.y), 3):
		var ligne := ""
		for x in range(int(cour.position.x) + 2, int(cour.end.x), 3):
			var q := Vector3(x, Monde.SOL_TUNIS + 2.4, z)
			ligne += "#" if _dans_un_mur(q) else ("o" if _recu(l, q) >= LISIBLE else ".")
		print("  z %4d  %s" % [z, ligne])
	voir("lampes relues", l.nombre() > 0, l.nombre())
