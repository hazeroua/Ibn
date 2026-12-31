extends SceneTree
## Personne ne regarde les images : ce contrôle dit si une forme fermée est retournée (on verrait à travers).
## `node outils/godot.mjs script res://decors/outils/controler_formes.gd`


func _initialize() -> void:
	var s := ObjetsScannes.new()
	var formes: Dictionary[String, Callable] = {
		"tour": func(a: AtelierDecor) -> void: a.dome(Vector3.ZERO, 0.2, 0.2, Color.WHITE),
		"tube": func(a: AtelierDecor) -> void: a.gros.tube(Vector3.ZERO, Vector3(0.3, 1, 0.2), 0.1, 0.1, LotDecor.BOIS, Color.WHITE),
		"tube couché": func(a: AtelierDecor) -> void: a.gros.tube(Vector3.ZERO, Vector3(0, 0, 1), 0.1, 0.1, LotDecor.BOIS, Color.WHITE),
		"planche": func(a: AtelierDecor) -> void: a.gros.planche(AtelierDecor.ou(Vector3.ZERO, 0.4), Vector3(1, 0.05, 0.2), LotDecor.BOIS, Color.WHITE),
		"molle": func(a: AtelierDecor) -> void: a.molle(Transform3D.IDENTITY, Vector3(0.5, 0.3, 0.3), LotDecor.LAINE, Color.WHITE),
		"babouche": func(a: AtelierDecor) -> void: a.babouche(Transform3D.IDENTITY, Color.WHITE),
		"sandale": func(a: AtelierDecor) -> void: a.sandale(Transform3D.IDENTITY),
		"corde": func(a: AtelierDecor) -> void: a.corde(Vector3.ZERO, 0.12),
		"roue": func(a: AtelierDecor) -> void: CoinsDecor._roue(a, Vector3.ZERO, Color.WHITE),
		"pain": func(a: AtelierDecor) -> void: a.pain(Transform3D.IDENTITY),
		"orange": func(a: AtelierDecor) -> void: a.produit(&"orange", Transform3D.IDENTITY),
		"jarre scannée": func(a: AtelierDecor) -> void: a.objet(&"jarre", Transform3D.IDENTITY),
		"citron scanné": func(a: AtelierDecor) -> void: a.produit(&"citron", Transform3D.IDENTITY),
	}
	var rates := 0
	for nom in formes:
		var a := AtelierDecor.new(s, 1)
		formes[nom].call(a)
		var v := _volume(a.gros) + _volume(a.petits)
		if v <= 0.0:
			rates += 1
			printerr("ERREUR : forme retournée : ", nom, " ", v)
	print("formes : %d contrôlées, %d retournées" % [formes.size(), rates])
	quit(1 if rates else 0)


## Volume positif si les faces regardent dehors (sens des aiguilles d'une montre, comme dans Godot).
func _volume(l: LotDecor) -> float:
	var v := 0.0
	var c := Vector3.ZERO
	for p in l.points:
		c += p / l.points.size()
	for i in range(0, l.niveaux[0].size(), 3):
		var p := l.points[l.niveaux[0][i]] - c
		v -= p.dot((l.points[l.niveaux[0][i + 1]] - c).cross(l.points[l.niveaux[0][i + 2]] - c)) / 6.0
	return v
