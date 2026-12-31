class_name EauxDecor
## Le puits et la fontaine. La pierre va dans l'atelier, l'eau dans un lot à part (matière eau.gdshader).
## Dans le lot de l'eau, UV2.y vaut 1 pour ce qui tombe, 0 pour ce qui dort.

const PIERRE := Color("b9a489")


static func puits(a: AtelierDecor, eau: LotDecor) -> void:
	# Margelle de moellons, usée au bord ; l'eau est à trente centimètres du sol, dans l'ombre.
	a.gros.tour(PackedVector2Array([Vector2(0.72, 0), Vector2(0.69, 0.1), Vector2(0.66, 0.4), Vector2(0.66, 0.7)]), 24, Transform3D.IDENTITY, LotDecor.PIERRE, PIERRE.darkened(0.1), 0.012)
	a.gros.tour(PackedVector2Array([Vector2(0.66, 0.69), Vector2(0.71, 0.71), Vector2(0.715, 0.77), Vector2(0.68, 0.81), Vector2(0.52, 0.8), Vector2(0.48, 0.76), Vector2(0.48, 0.66)]), 24, Transform3D.IDENTITY, LotDecor.SABLE, PIERRE, 0.01)
	a.gros.tour(PackedVector2Array([Vector2(0.48, 0.68), Vector2(0.48, 0.45), Vector2(0.48, 0.15)]), 20, Transform3D.IDENTITY, LotDecor.PIERRE, PIERRE.darkened(0.5), 0.01)
	_nappe(eau, 0.3, 0.49)
	var b := a.varier(AtelierDecor.BOIS)
	for s: float in [-1.0, 1.0]:
		a.gros.tube(Vector3(0.8 * s, 0, 0.02), Vector3(0.7 * s, 2.02, 0.0), 0.06, 0.045, LotDecor.BOIS, a.varier(b), Vector3(0.02, 0, 0.02), 9, 4)
		a.gros.tube(Vector3(0.74 * s, 1.5, 0), Vector3(0.4 * s, 1.93, 0), 0.026, 0.024, LotDecor.BOIS, b, Vector3.ZERO, 6, 1)
	a.gros.tube(Vector3(-0.92, 1.94, 0), Vector3(0.9, 1.97, 0), 0.052, 0.045, LotDecor.BOIS, b.darkened(0.1), Vector3.DOWN * 0.02, 9, 4)
	# La poulie, la corde usée, le seau posé sur la margelle, encore mouillé.
	a.gros.tube(Vector3(-0.03, 1.76, 0), Vector3(0.03, 1.76, 0), 0.1, 0.1, LotDecor.BOIS, b.darkened(0.25), Vector3.ZERO, 12, 1)
	for z: float in [-0.1, 0.1]:
		a.petits.tube(Vector3(0, 1.76, z), Vector3(0.0 if z < 0.0 else 0.32, 0.32 if z < 0.0 else 1.24, z * 1.1 if z < 0.0 else 0.52), 0.012, 0.012, LotDecor.LAINE, AtelierDecor.ECRU.darkened(0.25), Vector3.DOWN * (0.0 if z < 0.0 else 0.08), 6, 5, false)
	a.objet(&"seau", AtelierDecor.ou(Vector3(0.34, 0.8, 0.49), 0.4, 0.62))
	a.corde(Vector3(-0.72, 0, -0.5), 0.14, 3)
	a.objet(&"jarre", AtelierDecor.ou(Vector3(0.8, 0, -0.42), 1.0, 1.5), a.varier(AtelierDecor.TERRE_CUITE))
	for i in 5:
		a.objet([&"caillou_a", &"caillou_b", &"caillou_d"][i % 3], AtelierDecor.ou(Vector3(cos(i * 1.4) * 0.83, -0.01, sin(i * 1.4) * 0.83), i * 2.0, 1.4), Color.WHITE, true)


static func fontaine(a: AtelierDecor, eau: LotDecor) -> void:
	# Un bassin rond, un fût, une vasque dont l'eau déborde en six filets.
	a.gros.tour(PackedVector2Array([Vector2(1.36, 0), Vector2(1.36, 0.09), Vector2(1.3, 0.11), Vector2(1.22, 0.16), Vector2(1.2, 0.36), Vector2(1.25, 0.41), Vector2(1.29, 0.44), Vector2(1.29, 0.51),
		Vector2(1.25, 0.54), Vector2(1.08, 0.54), Vector2(1.05, 0.5), Vector2(1.05, 0.2), Vector2(0, 0.18)]), 32, Transform3D.IDENTITY, LotDecor.SABLE, PIERRE.lightened(0.1), 0.002,
		{"nuance": func(_u: float, v: float) -> float: return 0.55 if v > 0.86 else 1.0 - 0.18 * float(v < 0.1), "pas": [1, 2, 3]})
	# Un bandeau de carreaux vernissés, vert et bleu, autour du bassin.
	for k in 28:
		var an := (k + 0.5) * TAU / 28.0
		var t := Transform3D(Basis(Vector3.UP, -an + PI / 2.0), Vector3(cos(an) * 1.21, 0.265, sin(an) * 1.21))
		a.gros.planche(t, Vector3(0.24, 0.13, 0.02), LotDecor.SATIN, a.varier(Color("2e7355") if k % 2 else Color("1f5f8b"), 0.1), 0.004)
	a.gros.tour(PackedVector2Array([Vector2(0.24, 0.15), Vector2(0.24, 0.52), Vector2(0.15, 0.6), Vector2(0.11, 0.78), Vector2(0.13, 0.95), Vector2(0.17, 1.0), Vector2(0.14, 1.04), Vector2(0.3, 1.1), Vector2(0.45, 1.2),
		Vector2(0.48, 1.25), Vector2(0.45, 1.27), Vector2(0.4, 1.22), Vector2(0.0, 1.14)]), 24, Transform3D.IDENTITY, LotDecor.SABLE, PIERRE.lightened(0.18), 0.0)
	a.gros.tour(PackedVector2Array([Vector2(0.07, 1.12), Vector2(0.05, 1.28), Vector2(0.075, 1.34), Vector2(0.05, 1.41), Vector2(0, 1.43)]), 12, Transform3D.IDENTITY, LotDecor.SABLE, PIERRE, 0.0)
	_nappe(eau, 0.44, 1.06)
	_nappe(eau, 1.24, 0.43)
	for k in 6:
		var an := k * TAU / 6.0 + 0.26
		var dehors := Vector3(cos(an), 0, sin(an))
		var cote := Vector3(-sin(an), 0, cos(an))
		var filet := func(u: float, v: float) -> Vector3:
			var large := lerpf(0.05, 0.022, v)
			return dehors * (0.455 + 0.13 * v) + cote * (u - 0.5) * large + Vector3.UP * (1.262 - 0.82 * v * v)
		eau.grille(2, 8, filet, LotDecor.SATIN, Color.WHITE, {"double": true, "toile": true, "pas": [1, 2, 4]})
	# La cruche de quelqu'un, posée au bord, et une écuelle pour qui a soif.
	a.objet(&"jarre", AtelierDecor.ou(Vector3(0.95, 0.535, -0.66), 1.0, 1.0), a.varier(AtelierDecor.TERRE_CUITE))
	a.objet(&"ecuelle_b", AtelierDecor.ou(Vector3(-0.72, 0.54, -0.9), 1.0, 1.1), Color.WHITE, true)


static func _nappe(eau: LotDecor, y: float, r: float) -> void:
	eau.tour(PackedVector2Array([Vector2(r, y), Vector2(r * 0.55, y), Vector2(0, y)]), 24, Transform3D.IDENTITY, LotDecor.SATIN, Color.WHITE, 0.0)
