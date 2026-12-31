extends RefCounted
## Mesure linéaire de la prairie dans essai_prairie.tscn, avant exposition.
## Jour 1, air pur, terrain horizontal à 22 m d'altitude. Les lots sont
## comparés même hors portée, où le sol seul reste normalement dessiné.
const Temps := preload("res://lumiere/temps.gd")
const HEURES := [7, 10, 13, 17, 18, 22]
const VIF := Vector3(0.145, 0.175, 0.052)
const BLANC := Vector3.ONE
var bilan := ""
var _jour := Jour.new()
var _direct := Expression.new()
var _teinte := Expression.new()
var _pic := 0.0
var _ecart := 0.0
var _nombre := 0


## Relire les deux expressions du nuanceur. Une émission, un nouveau
## terme de lumière ou une autre normale demandent de revoir la mesure.
func _lire() -> bool:
	var code := FileAccess.get_file_as_string("res://terre/tapis.gdshader")
	if code.count("DIFFUSE_LIGHT") != 1 or "EMISSION" in code or "BACKLIGHT" in code or "SPECULAR_LIGHT" in code:
		return false
	if "n.xz = pre ? pente :" not in code or "v_lueur" in code:
		return false
	var ligne := code.get_slice("DIFFUSE_LIGHT += ", 1).get_slice(";", 0)
	ligne = ligne.replace("dot(NORMAL, LIGHT)", "incidence")
	if _direct.parse(ligne, ["LIGHT_COLOR", "ATTENUATION", "incidence"]) != OK:
		return false
	ligne = code.get_slice("v_teinte = ", 1).get_slice(";", 0).replace("mix(", "lerp(")
	return _teinte.parse(ligne, ["racine", "teinte", "t", "h2"]) == OK


func _rvb(c: Color) -> Vector3:
	return Vector3(c.r, c.g, c.b)


## Coupe à mi-hauteur, puis aux épis. Un cinquième des tiges proches
## porte un épi. Le masque R8 des deux autres ne colore aucun pixel.
func _albedo(sorte: int, t: float, variation: float, extreme := false) -> Vector3:
	var vert := Vector3(0.085, 0.115, 0.030).lerp(Vector3(0.17, 0.19, 0.060), variation)
	var orge := Vector3(0.34, 0.205, 0.078).lerp(Vector3(0.56, 0.398, 0.19), variation)
	var ton := orge if extreme else vert.lerp(orge, 0.97 - 0.30 * 0.52)
	if sorte == 4:
		var fuseau := smoothstep(0.68, 0.79, t) * (1.0 - smoothstep(0.88, 1.0, t))
		if extreme:
			ton *= 1.12
		ton = ton.lerp(Vector3(0.67, 0.49, 0.235), fuseau * (0.60 if extreme else 0.12))
	var racine := ton.lerp(VIF, 0.37)
	return _teinte.execute([racine, ton, t, variation])


## Même hémisphère que am_eclairer hors des murs. LIGHT_COLOR
## contient déjà le facteur PI de Godot (light_energy = force / PI).
func _recu(h: float, ombre: float) -> Vector3:
	var n := _jour.nuit
	var l := Jour.direction_astre(h)
	var cle := Vector3(l.x * 0.75, 0.62, l.z * 0.75).normalized().y
	var sens := 1.0 + (1.0 - 0.5 * n) * (0.52 * cle - 0.20) + (1.0 - n) * (0.10 - 0.12 * cle)
	var ciel := _rvb(_jour.ciel) * (_jour.hemi * sens / PI)
	var soleil := Jour.direction_soleil(h)
	var lune := Temps.lune(h / 24.0, h)
	var phase := (0.5 - 0.5 * lune.dot(soleil)) * smoothstep(0.0, 0.19, lune.y)
	ciel *= BLANC + Vector3(0.07, 0.12, 0.19) * (n * phase)
	var force := _rvb(_jour.astre) * (_jour.force * lerpf(1.0, 0.93, n))
	var direct: Vector3 = _direct.execute([force, ombre, l.y])
	return (ciel + direct) * (1.0 - 0.31 * n * (1.0 - phase))


## am_voiler et poussiere_doree. La couleur de l'air se mélange
## ensuite à la lumière du brin, elle ne fait pas partie de son albédo.
func _air(h: float, d: float, sens: float) -> Vector4:
	var s := Jour.direction_soleil(h)
	var lune := Temps.lune(h / 24.0, h)
	var dir := Vector3(s.x, 0, s.z).normalized() * sens
	var astre := s.lerp(lune, _jour.nuit)
	var od := pow(d * _jour.brume * 0.001, 1.35) * (0.5 + 0.5 * exp(-22.0 / 260.0))
	od += _jour.nappe * (1.0 - exp(-d / 420.0)) * exp(-22.0 / 17.0)
	var a := 1.0 - exp(-od)
	var horizon := _rvb(_jour.horizon)
	var halo := _rvb(_jour.soleil)
	var ton := horizon.lerp(halo, minf(_jour.halo, 1.0) * pow(0.5 + 0.5 * dir.dot(astre), _jour.exposant))
	var jour := smoothstep(-0.025, 0.12, s.y) * (1.0 - smoothstep(0.20, 0.72, s.y))
	var rayon := pow(maxf(0.0, dir.dot(s)), 3.0)
	var epaisseur := smoothstep(5.0, 85.0, d) * jour * (0.048 + 0.19 * rayon) * (1.0 - Temps.PUR.x * 0.68)
	a += (1.0 - a) * epaisseur
	ton = ton.lerp(horizon.lerp(halo, 0.32 + 0.56 * rayon), epaisseur / maxf(a, 0.0001))
	return Vector4(ton.x, ton.y, ton.z, a)


func controler(lots: Array) -> bool:
	if not _lire() or lots.size() != 3:
		bilan = "vérifier les expressions de tapis.gdshader"
		return false
	var masque: Image = lots[1].matiere.get_shader_parameter(&"pailles").get_image()
	if masque.get_format() != Image.FORMAT_R8 or not masque.has_mipmaps():
		return false
	for i in 3:
		if lots[i].sorte != [4, 6, 0][i]:
			return false
		var uv: PackedVector2Array = lots[i]._lot.mesh.surface_get_arrays(0)[Mesh.ARRAY_TEX_UV]
		for p in uv:
			if p.y < 0.0 or p.y > 1.0:
				return false
		# Vérifier aussi la tige la plus claire, sèche, tous tirages au maximum.
		for cran in 101:
			var clair := _albedo(lots[i].sorte, cran * 0.01, 1.0, true)
			_pic = maxf(_pic, clair[clair.max_axis_index()])
	for h: int in HEURES:
		_jour.calculer(h)
		var exemple := ""
		for ombre: float in [0.0, 1.0]:
			var recu := _recu(h, ombre)
			for sens: float in [-1.0, 1.0]:
				for d in range(5, 151):
					var air := _air(h, d, sens)
					var voile := Vector3(air.x, air.y, air.z)
					if air.w < 0.0 or air.w > 1.0:
						return false
					for t: float in [0.0, 0.52, 0.79, 1.0]:
						var temoin := Vector3.ZERO
						for lot in lots:
							var albedo := _albedo(lot.sorte, t, 0.5)
							var rendu := albedo * recu
							if not rendu.is_finite() or rendu[rendu.min_axis_index()] < 0.0 or rendu.max(recu) != recu:
								return false
							var rapport := rendu / recu
							_pic = maxf(_pic, rapport[rapport.max_axis_index()])
							var couleur := rendu.lerp(voile, air.w)
							if lot.sorte == 4:
								temoin = couleur
							_ecart = maxf(_ecart, couleur.distance_to(temoin) / temoin.length())
							_nombre += 1
							if d == 25 and t == 0.52 and ombre == 1.0 and sens == 1.0:
								exemple += str(couleur) + " "
		print(h, " h, vers le soleil à 25 m, brins / croix / gerbes ", exemple)
	bilan = "%d couleurs, réflexion maximale %.3f, écart relatif %.3f" % [_nombre, _pic, _ecart]
	return _pic <= 1.0 and _ecart < 0.12 and _nombre == 42048
