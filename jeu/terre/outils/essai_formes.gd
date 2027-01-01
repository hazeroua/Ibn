extends SceneTree
## Les faces regardent-elles dehors, et chaque lieu est-il posé sur le sol ?
##   node outils/godot.mjs script res://terre/outils/essai_formes.gd

const Trousse := preload("res://terre/outils/trousse.gd")

var _rates := 0


func _initialize() -> void:
	var t := Trousse.new()
	t.boite(&"boite", Transform3D(Basis.IDENTITY, Vector3(0, -1, 0)), Vector3(2, 2, 3), Color.WHITE)
	t.tube(&"tube", Transform3D(Basis.IDENTITY, Vector3(0, -1, 0)), 1.0, 0.8, 2.0, 12, Color.WHITE)
	t.coupole(&"coupole", Transform3D.IDENTITY, 1.0, Color.WHITE)
	for nom in t.formes:
		var s := t.formes[nom]
		# L'origine appartient au fond plat d'une coupole fermée.
		# Le centre des extrêmes est intérieur aux trois témoins convexes.
		var bornes := AABB(s[0][0],Vector3.ZERO)
		for point: Vector3 in s[0]:
			bornes = bornes.expand(point)
		var interieur := bornes.get_center()
		var faux := 0
		for i in range(0, s[4].size(), 3):
			var a: Vector3 = s[0][s[4][i]]
			var b: Vector3 = s[0][s[4][i + 1]]
			var c: Vector3 = s[0][s[4][i + 2]]
			var n := (c - a).cross(b - a)
			if n.length() > 1e-6 and (n.dot(a + b + c - 3.0 * interieur) <= 0.0 or n.dot(s[1][s[4][i]]) <= 0.0):
				faux += 1
		_dire("faces dehors, " + nom, faux == 0, "%d à l'envers sur %d" % [faux, s[4].size() / 3])
	t = Trousse.new()
	t.arche(&"arche", Transform3D.IDENTITY, 10.0, 5.3, 3.0, 3.5, 0.0, Color.WHITE)
	var a: AABB = t.maille().get_aabb()
	_dire("arche", a.size.is_equal_approx(Vector3(10, 5.3, 3)), a)
	var r := load("res://terre/donnees/relief.res") as DonneesRelief
	var lieux := (load("res://terre/donnees/lieux.scn") as PackedScene).instantiate() as Node3D
	for m: Node in lieux.find_children("*", "Marker3D", true, false):
		var p := (m as Marker3D).position
		var haut := p.y - r.hauteur(p.x, p.z)
		if haut < -0.35 or haut > (5.0 if m.is_in_group(&"lampe") else 0.9):
			_dire("repère " + m.name, false, "%s à %.2f m du sol" % [p, haut])
	for g: StringName in [&"flanerie", &"puits", &"lampe", &"coin"]:
		var n := lieux.find_children("*", "Marker3D", true, false).filter(func(m: Node) -> bool: return m.is_in_group(g)).size()
		_dire("repères " + g, n > 0, n)
	lieux.free()
	quit(1 if _rates else 0)


func _dire(quoi: String, bon: bool, valeur: Variant) -> void:
	_rates += 0 if bon else 1
	print("%s%s : %s (%s)" % ["" if bon else "ERREUR ", quoi, "oui" if bon else "non", valeur])
