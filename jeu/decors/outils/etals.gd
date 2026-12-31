class_name EtalsDecor
## Les étals par métier. L'origine est la place du vendeur, qui regarde vers -Z : le comptoir est devant lui,
## les acheteurs au-delà. Rien ne dépasse au sol la boîte de EMPRISE, le vendeur garde tout ce qui est derrière.

const METIERS: Array[StringName] = [&"epices", &"etoffes", &"poterie", &"cuir", &"cuivre", &"fruits", &"pain", &"jus", &"legumes", &"olives", &"paniers", &"tapis"]
## Centre et taille de la boîte de collision : trop haute pour qu'on saute sur le comptoir.
const EMPRISE_CENTRE := Vector3(0.0, 0.75, -1.03)
const EMPRISE_TAILLE := Vector3(2.4, 1.5, 1.22)
const TABLE := 0.76
const AVANT := -1.22
const ARRIERE := -0.5

const EPICES: Array[Color] = [Color("e3a02b"), Color("a8481f"), Color("8a5a2c"), Color("d9b23c"), Color("7c2f22"), Color("b98a4a"), Color("54402c"), Color("9aa05a")]


static func faire(a: AtelierDecor, metier: StringName, variante: int, toile: bool) -> void:
	var raye := (METIERS.find(metier) + variante) % 2 == 0
	_bati(a, raye, toile)
	match metier:
		&"epices": _epices(a, variante)
		&"etoffes": _etoffes(a, variante)
		&"poterie": _poterie(a, variante)
		&"cuir": _cuir(a, variante)
		&"cuivre": _cuivre(a, variante)
		&"fruits": _fruits(a, variante)
		&"pain": _pain(a, variante)
		&"jus": _jus(a, variante)
		&"legumes": _legumes(a, variante)
		&"olives": EtalsSuite.olives(a, variante)
		&"paniers": EtalsSuite.paniers(a, variante)
		&"tapis": EtalsSuite.tapis(a, variante)


static func _bati(a: AtelierDecor, raye: bool, toile: bool) -> void:
	var b := a.varier(AtelierDecor.BOIS, 0.15)
	var pieds: Array[Vector3] = [Vector3(-1.1, 0, -1.24), Vector3(1.1, 0, -1.24), Vector3(-1.1, 0, -0.48), Vector3(1.1, 0, -0.48)]
	var tetes: Array[Vector3] = []
	for i in 4:
		var h := 2.12 if i < 2 else 2.5
		var tete := pieds[i] + Vector3(a.alea(-0.04, 0.04), h + a.alea(-0.04, 0.05), a.alea(-0.03, 0.03))
		a.gros.tube(pieds[i], tete, 0.042, 0.031, LotDecor.BOIS, a.varier(b), Vector3(a.alea(-0.03, 0.03), 0, a.alea(-0.02, 0.02)))
		tetes.append(tete)
	# Traverses en haut, sous le plateau et au ras du sol ; une lisière de travers, comme on répare.
	for l: Array in [[0, 1], [2, 3], [0, 2], [1, 3]]:
		var p := tetes[l[0]] - Vector3.UP * 0.05
		var q := tetes[l[1]] - Vector3.UP * 0.05
		var d := (q - p).normalized() * 0.09
		a.gros.tube(p - d, q + d, 0.026, 0.022, LotDecor.BOIS, a.varier(b), Vector3.DOWN * 0.02, 7, 3)
		var y := TABLE - 0.055
		a.gros.tube(Vector3(pieds[l[0]].x, y, pieds[l[0]].z), Vector3(pieds[l[1]].x, y, pieds[l[1]].z), 0.03, 0.028, LotDecor.BOIS, a.varier(b), Vector3.ZERO, 7, 2)
	a.gros.tube(Vector3(-1.08, 0.1, -0.49), Vector3(1.06, 0.68, -0.5), 0.022, 0.02, LotDecor.BOIS, b.lightened(0.1), Vector3.ZERO, 6, 2)
	# Le plateau : six planches inégales.
	for i in 6:
		var z := lerpf(AVANT + 0.05, ARRIERE - 0.04, i / 5.0)
		var t := AtelierDecor.ou(Vector3(a.alea(-0.03, 0.03), TABLE - 0.014 + a.alea(-0.003, 0.004), z), a.alea(-0.006, 0.006))
		a.gros.planche(t, Vector3(2.3 + a.alea(-0.07, 0.06), 0.028, 0.121), LotDecor.BOIS, a.varier(b.lightened(0.06), 0.16))
	# L'étagère du bas, où dorment les réserves.
	for i in 3:
		a.gros.planche(AtelierDecor.ou(Vector3(0, 0.16, -1.08 + i * 0.21), a.alea(-0.01, 0.01)), Vector3(2.16, 0.024, 0.17), LotDecor.BOIS, a.varier(b.darkened(0.2)))
	if toile:
		_auvent(a, tetes, raye)


## La toile : elle creuse entre les perches, dépasse devant et derrière, et finit par un volant irrégulier.
static func _auvent(a: AtelierDecor, tetes: Array[Vector3], raye: bool) -> void:
	var g := a.alea(0, 9)
	var bandes := 9 if raye else 3
	for k in bandes:
		var f := func(u: float, v: float) -> Vector3:
			var x := lerpf(-1.27, 1.27, (k + u) / bandes)
			var s := x / 1.27
			# v : du fond vers l'avant, puis le volant qui tombe.
			var toit := minf(v / 0.84, 1.0)
			var z := lerpf(0.5, -1.72, toit)
			var y := 2.51 + (z + 0.48) / 0.76 * 0.36
			if z > -0.48:
				y = 2.51 - (z + 0.48) * 0.1
			elif z < -1.24:
				y = 2.15 + (z + 1.24) * 0.16
			y -= 0.075 * (1.0 - s * s) * sin(toit * PI) + 0.012 * sin(x * 9.0 + g) * sin(toit * 5.0)
			if v > 0.84:
				var w := (v - 0.84) / 0.16
				y -= w * (0.17 + 0.035 * sin(x * 16.0 + g) + 0.02 * sin(x * 37.0))
				z -= 0.03 * w + 0.022 * sin(x * 8.0 + g) * w
			return Vector3(x, y, z)
		var ecru := raye and k % 2 == 1
		# La toile teintée est blanche ici : la couleur se choisit étal par étal, dans le jeu.
		var teinte := a.varier(AtelierDecor.ECRU, 0.05) if ecru else Color(0.97, 0.97, 0.97)
		a.gros.grille(3 if raye else 8, 13, f, LotDecor.LAINE, teinte, {"double": true, "toile": not ecru, "pas": [1, 2, 6]})
	# Une pièce recousue, et les liens aux perches.
	var x0 := a.alea(-0.8, 0.5)
	var piece := func(u: float, v: float) -> Vector3:
		return Vector3(x0 + u * 0.32 + v * 0.03, 2.415 - v * 0.115 - 0.06 * (1.0 - pow(x0 / 1.27, 2.0)), -0.72 - v * 0.24)
	a.petits.grille(2, 2, piece, LotDecor.LAINE, AtelierDecor.ECRU.darkened(0.25), {"double": true, "pas": [1, 1, 0]})
	for t in tetes:
		a.petits.tube(t + Vector3(-0.045, -0.06, 0), t + Vector3(0.045, -0.045, 0.02), 0.04, 0.04, LotDecor.LAINE, AtelierDecor.ECRU.darkened(0.3), Vector3.ZERO, 7, 2)


## Des caisses et des sacs fermés sous le comptoir : l'ombre d'un étal n'est jamais vide.
static func _reserves(a: AtelierDecor, teinte: Color) -> void:
	a.objet(&"caisse", AtelierDecor.ou(Vector3(-0.62, 0.175, -0.86), a.alea(-0.2, 0.2)), Color(0.75, 0.72, 0.7))
	a.molle(AtelierDecor.ou(Vector3(0.12, 0.17, -0.88), a.alea(-0.3, 0.3)), Vector3(0.5, 0.34, 0.36), LotDecor.LAINE, teinte.darkened(0.25))
	a.molle(AtelierDecor.ou(Vector3(0.7, 0.17, -0.84), a.alea(-0.4, 0.4)), Vector3(0.42, 0.27, 0.34), LotDecor.LAINE, a.varier(AtelierDecor.ECRU.darkened(0.35)))


static func _epices(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.ECRU)
	# Trois grands sacs au pied du comptoir, sept corbeilles et bols dessus : la couleur est le sujet.
	for i in 4:
		a.sac(Vector3(-0.84 + i * 0.55, 0, -1.41 + a.alea(-0.02, 0.02)), 0.185 + a.alea(-0.01, 0.01), 0.42 + a.alea(-0.05, 0.07), EPICES[(i * 3 + v * 2) % 8])
	for i in 5:
		var p := Vector3(-0.86 + i * 0.43, TABLE, -0.66 + a.alea(-0.02, 0.02))
		a.corbeille(p, 1.05, 0.0, a.alea(-0.2, 0.2))
		a.epice(p + Vector3.UP * 0.07, 0.148, a.alea(0.15, 0.21), EPICES[(i * 5 + 1 + v * 3) % 8])
	for i in 5:
		if i == 3:
			continue
		var p := Vector3(-0.9 + i * 0.44, TABLE, -1.02 + a.alea(-0.02, 0.03))
		a.objet(&"ecuelle_a", AtelierDecor.ou(p, a.alea(0, 6), 1.1))
		a.epice(p + Vector3.UP * 0.06, 0.125, a.alea(0.08, 0.12), EPICES[(i * 3 + 4 + v) % 8])
	# Le désordre : une écuelle renversée, son curcuma sur les planches.
	a.objet(&"ecuelle_a", AtelierDecor.ou(Vector3(0.44, TABLE + 0.09, -0.97), 0.6, 1.05, 0.0, 1.9))
	a.epice(Vector3(0.29, TABLE, -1.03), 0.13, 0.035, EPICES[3])
	a.objet(&"cuillere", AtelierDecor.ou(Vector3(0.2, TABLE + 0.03, -1.1), 1.1, 1.0), Color.WHITE, true, 0)
	a.objet(&"cuillere", AtelierDecor.ou(Vector3(-0.46, TABLE + 0.19, -0.98), 0.4, 1.0, 0.7), Color.WHITE, true, 0)
	_balance(a, Vector3(-0.1, 1.86, -0.86))


static func _balance(a: AtelierDecor, p: Vector3) -> void:
	a.petits.tube(p + Vector3.UP * 0.46, p, 0.005, 0.005, LotDecor.LAINE, AtelierDecor.ECRU, Vector3.ZERO, 4, 1, false)
	a.petits.tube(p + Vector3(-0.24, -0.015, 0), p + Vector3(0.24, 0.015, 0), 0.011, 0.011, LotDecor.BOIS, AtelierDecor.NOIR.lightened(0.15), Vector3.UP * 0.02, 6, 3)
	for s: float in [-1.0, 1.0]:
		var haut := p + Vector3(0.235 * s, 0.015 * s, 0)
		for k in 3:
			var c := Vector3(cos(k * 2.094), 0, sin(k * 2.094)) * 0.095
			a.petits.tube(haut, haut + Vector3.DOWN * 0.3 + c, 0.003, 0.003, LotDecor.LAINE, AtelierDecor.ECRU, Vector3.ZERO, 3, 1, false)
		a.petits.scan(a.scans.objets[&"bassine"], Transform3D(Basis.from_scale(Vector3(0.58, 0.3, 0.68)), haut + Vector3.DOWN * 0.325), Color(0.95, 0.85, 0.65), 1, false)


static func _etoffes(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.PRUNE)
	var c := AtelierDecor.COULEURS
	# Rouleaux en pyramide à droite, piles pliées à gauche, pans pendus au fond : trois profondeurs.
	var r := 0.068
	var cote := 1.0 if v == 0 else -1.0
	for rang in 3:
		for i in 4 - rang:
			var z := -1.08 + rang * r + i * r * 2.02
			var y := TABLE + r + rang * r * 1.75
			var x := 0.62 * cote + a.alea(-0.03, 0.03)
			a.rouleau(Vector3(x - 0.4, y, z), Vector3(x + 0.4, y, z), r, a.varier(c[(i + rang * 2 + v * 3) % 6]))
	for pile in 3:
		var y := TABLE
		for i in 4 + (pile + v) % 3:
			var h := a.alea(0.045, 0.07)
			var t := AtelierDecor.ou(Vector3((-0.88 + pile * 0.4) * cote, y, -0.68 + a.alea(-0.015, 0.015)), a.alea(-0.09, 0.09))
			a.molle(t, Vector3(0.35, h, 0.28), LotDecor.LAINE if i % 2 else LotDecor.SATIN, a.varier(c[(i * 2 + pile + v) % 6]), 2, false, 0.24)
			y += h * 0.97
	for i in 3:
		var x := (-0.95 + i * 0.36) * cote
		a.pan(Vector3(x - 0.15, 2.4, -0.47), Vector3(x + 0.15, 2.4, -0.47), a.alea(0.72, 0.95), a.varier(c[(i * 2 + 1 + v) % 6]), 2.0, 0.03)
	# Une étoffe déroulée jusque devant le comptoir, que personne n'a repliée.
	var x1 := -0.36 * cote
	var teinte := a.varier(c[(v * 2) % 6])
	var coule := func(u: float, w: float) -> Vector3:
		var s := w * 1.05
		var x := x1 + (u - 0.5) * 0.46 + 0.05 * sin(w * 4.0)
		var pli := 0.012 * sin(u * 19.0 + w * 3.0)
		if s < 0.34:
			return Vector3(x, TABLE + 0.012 + absf(pli) + 0.02 * sin(w * 24.0) * sin(w * 24.0), -0.93 - s)
		var d := s - 0.34
		return Vector3(x, TABLE + 0.01 - d, -1.285 - 0.05 * sin(minf(d * 4.0, 1.57)) + pli * 1.6 * minf(d * 5.0, 1.0))
	a.gros.grille(12, 14, coule, LotDecor.SATIN, teinte, {"double": true})
	a.rouleau(Vector3(x1 - 0.25, TABLE + 0.055, -0.89), Vector3(x1 + 0.25, TABLE + 0.055, -0.88), 0.05, teinte)


static func _poterie(a: AtelierDecor, v: int) -> void:
	var terres: Array[Color] = [AtelierDecor.TERRE_CUITE, Color("d8a878"), Color("a85f3e"), Color("c9b08a")]
	# Les grandes au sol, devant ; les moyennes sur le comptoir ; les bols empilés.
	for i in 5:
		var genre: StringName = [&"jarre", &"bouteille", &"jarre", &"pot_evase", &"bouteille"][(i + v) % 5]
		a.objet(genre, AtelierDecor.ou(Vector3(-0.92 + i * 0.46, 0, -1.42), a.alea(0, 6), a.alea(1.45, 1.75)), a.varier(terres[(i + v) % 4]))
	for i in 6:
		var genre: StringName = [&"bouteille", &"vase_bleu", &"jarre", &"bouteille", &"marmite_gres", &"jarre"][(i + v * 2) % 6]
		var e := 0.62 if genre == &"marmite_gres" else a.alea(0.95, 1.2)
		var blanc := genre == &"vase_bleu" or genre == &"marmite_gres"
		a.objet(genre, AtelierDecor.ou(Vector3(-0.9 + i * 0.36, TABLE, -0.68 + a.alea(-0.03, 0.03)), a.alea(0, 6), e), Color(0.95, 0.93, 0.9) if blanc else a.varier(terres[(i * 3 + v) % 4]))
	for pile in 3:
		for i in 3 + (pile + v) % 3:
			var p := Vector3(-0.8 + pile * 0.36, TABLE + i * 0.036, -1.04)
			a.objet(&"ecuelle_a", AtelierDecor.ou(p, a.alea(0, 6), 0.92, a.alea(-0.05, 0.05)), a.varier(terres[(pile + i) % 4].lightened(0.25)), i < 2)
	for i in 3:
		a.objet(&"pot_evase", AtelierDecor.ou(Vector3(0.42 + i * 0.27, TABLE, -1.05 + a.alea(-0.03, 0.03)), a.alea(0, 6), a.alea(0.72, 0.95)), a.varier(terres[(i + 1) % 4]))
	for i in 4:
		a.objet(&"jarre", AtelierDecor.ou(Vector3(-0.75 + i * 0.48, 0.3, -0.72), a.alea(0, 6), 1.05, PI / 2.0), a.varier(terres[i % 4].darkened(0.2)))
	# Le désordre : un bol cassé qu'on a poussé du pied.
	for i in 5:
		a.tesson(Vector3(0.7 + a.alea(-0.14, 0.14), 0.0, -1.56 + a.alea(-0.03, 0.05)), a.alea(0.05, 0.1), terres[1])
	a.objet(&"bouteille", AtelierDecor.ou(Vector3(0.12, TABLE + 0.075, -1.1), 1.2, 0.85, PI / 2.0), a.varier(terres[2]))


static func _cuir(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.CUIR_FAUVE)
	var peaux: Array[Color] = [AtelierDecor.CUIR_FAUVE, Color("d29a3c"), Color("8e2f28"), Color("6b3f24"), Color("c8a67a")]
	for i in 4:
		var x := -0.82 + i * 0.54
		a.pan(Vector3(x - 0.24, 2.4, -0.47 - 0.02 * i), Vector3(x + 0.24, 2.4, -0.47), a.alea(0.8, 1.0), a.varier(peaux[(i * 2 + v) % 5]), 0.6, 0.04, LotDecor.CUIR, true)
	# Babouches par paires, en rangs, chaque rang sa couleur ; une a glissé.
	for rang in 3:
		for i in 7:
			var teinte := a.varier(peaux[(rang + 1 + v) % 5] if rang != 1 else AtelierDecor.SAFRAN, 0.07)
			var x := -0.94 + i * 0.19
			for s: float in [-0.047, 0.047]:
				if rang == 0 and i == 5 and s > 0.0:
					a.babouche(AtelierDecor.ou(Vector3(x + 0.11, 0.0, -1.5), 0.9, 1.0), teinte)
				else:
					a.babouche(AtelierDecor.ou(Vector3(x + s, TABLE + 0.01 + rang * 0.075, -1.08 + rang * 0.21), a.alea(-0.07, 0.07)), teinte)
	for rang in 2:
		a.gros.planche(AtelierDecor.ou(Vector3(-0.38, TABLE + 0.037 + rang * 0.075, -0.88 + rang * 0.24)), Vector3(1.38, 0.07 + rang * 0.075, 0.22 - rang * 0.02), LotDecor.BOIS, a.varier(AtelierDecor.BOIS.darkened(0.1)))
	# À droite, sacoches empilées et ceintures sur la perche.
	for i in 4:
		a.molle(AtelierDecor.ou(Vector3(0.75 + a.alea(-0.03, 0.03), TABLE + i * 0.1, -0.84), a.alea(-0.25, 0.25)), Vector3(0.36, 0.11, 0.3), LotDecor.CUIR, a.varier(peaux[(i + v) % 5]), 1, false, 0.4)
	for i in 6:
		var x := 0.48 + i * 0.085
		a.petits.tube(Vector3(x, 2.05, -1.26), Vector3(x + a.alea(-0.02, 0.02), a.alea(1.38, 1.52), -1.27), 0.014, 0.011, LotDecor.CUIR, a.varier(peaux[i % 5].darkened(0.2)), Vector3(0, 0, a.alea(-0.03, 0.03)), 5, 3)
	a.objet(&"marteau", AtelierDecor.ou(Vector3(0.4, TABLE + 0.02, -1.12), 0.7, 0.9, PI / 2.0), Color.WHITE, true, 0)


static func _cuivre(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.CUIR_FAUVE)
	var ors: Array[Color] = [Color(1.0, 0.86, 0.6), Color(1.0, 0.68, 0.48), Color(0.92, 0.8, 0.58)]
	# Les grandes pièces sur une marche, au fond ; les petites devant ; les plateaux pendus attrapent le soleil.
	a.gros.planche(AtelierDecor.ou(Vector3(0, TABLE + 0.075, -0.62)), Vector3(2.0, 0.15, 0.24), LotDecor.BOIS, a.varier(AtelierDecor.BOIS))
	for i in 6:
		var genre: StringName = [&"vase_haut", &"marmite", &"aiguiere", &"marmite", &"vase_haut", &"aiguiere"][(i + v * 2) % 6]
		a.objet(genre, AtelierDecor.ou(Vector3(-0.86 + i * 0.345, TABLE + 0.15, -0.62), a.alea(0, 6), a.alea(0.8, 1.0)), a.varier(ors[(i + v) % 3], 0.06))
	for i in 5:
		var genre: StringName = [&"bassine", &"coupe_a", &"poele", &"coupe_c", &"bassine"][(i + v) % 5]
		a.objet(genre, AtelierDecor.ou(Vector3(-0.86 + i * 0.4, TABLE, -0.9 + a.alea(-0.02, 0.03)), a.alea(0, 6), a.alea(0.85, 1.05)), a.varier(ors[(i * 2 + v) % 3], 0.06))
	for i in 7:
		var genre: StringName = [&"vase_grave", &"coupe_b", &"cruche_haute"][(i + v) % 3]
		a.objet(genre, AtelierDecor.ou(Vector3(-0.92 + i * 0.29, TABLE, -1.12 + a.alea(-0.02, 0.02)), a.alea(0, 6), a.alea(0.8, 1.1)), a.varier(ors[i % 3], 0.08), true)
	for i in 4:
		var t := Transform3D(Basis.from_euler(Vector3(PI / 2.0 + 0.12, 0, a.alea(-0.2, 0.2))) * Basis.from_scale(Vector3(1.05, 0.3, 1.25)), Vector3(-0.78 + i * 0.52, 2.0 + 0.03 * (i % 2), -1.27))
		a.objet(&"bassine", t, a.varier(ors[(i + 1) % 3], 0.05))
	for i in 3:
		a.objet(&"marmite", AtelierDecor.ou(Vector3(-0.7 + i * 0.62, 0, -1.43), a.alea(0, 6), 1.25 + 0.1 * (i % 2)), a.varier(ors[(i + v) % 3].darkened(0.12), 0.08))
	# Le billot du dinandier, son marteau posé, une coupe roulée par terre.
	a.gros.tube(Vector3(0.93, 0, -1.42), Vector3(0.93, 0.44, -1.42), 0.15, 0.14, LotDecor.BOIS, AtelierDecor.BOIS.darkened(0.1), Vector3.ZERO, 11, 2)
	a.objet(&"marteau", AtelierDecor.ou(Vector3(0.92, 0.455, -1.36), 2.2, 1.0, PI / 2.0), Color.WHITE, true, 0)
	a.objet(&"coupe_a", AtelierDecor.ou(Vector3(0.36, 0.06, -1.5), 0.8, 0.9, PI / 2.0), ors[0], true)


static func _fruits(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.ECRU)
	var fonds: Dictionary[StringName, Color] = {&"orange": Color("e08a2b"), &"grenade": Color("a03028"), &"citron": Color("d8bd3a"), &"figue": Color("5b2f4a"), &"datte": Color("7d4a24")}
	var tailles: Dictionary[StringName, float] = {&"orange": 0.08, &"grenade": 0.11, &"citron": 0.07, &"figue": 0.064, &"datte": 0.044}
	var ordre: Array[StringName] = [&"orange", &"grenade", &"citron", &"figue", &"datte"]
	# Deux rangs de corbeilles penchées vers l'acheteur, puis les melons à terre.
	for i in 4:
		_plein(a, Vector3(-0.8 + i * 0.53, TABLE, -1.03), ordre[(i + v * 2) % 5], fonds, tailles, 1.2)
	a.gros.planche(AtelierDecor.ou(Vector3(0, TABLE + 0.07, -0.65)), Vector3(2.1, 0.14, 0.26), LotDecor.BOIS, a.varier(AtelierDecor.BOIS))
	for i in 4:
		_plein(a, Vector3(-0.74 + i * 0.5, TABLE + 0.14, -0.66), ordre[(i + 3 + v) % 5], fonds, tailles, 1.12)
	for i in 6:
		var p := Vector3(-0.88 + (i % 4) * 0.235 + (0.12 if i > 3 else 0.0), 0.095 + (0.165 if i > 3 else 0.0), -1.44)
		a.produit(&"melon", AtelierDecor.ou(p + Vector3(0, 0, 0.1), a.alea(-0.3, 0.3), a.alea(0.88, 1.0), -PI / 2.0))
	a.dome(Vector3(-0.5, 0, -1.43), 0.17, 0.12, Color("9a7a35"), LotDecor.CUIR)
	a.objet(&"panier", AtelierDecor.ou(Vector3(0.55, 0, -1.42), 0.7, 1.55))
	a.amas(Vector3(0.55, 0.24, -1.42), 0.135, 0.1, &"figue", 0.058, fonds[&"figue"])
	# Deux oranges ont roulé, une grenade aussi.
	a.produit(&"orange", AtelierDecor.ou(Vector3(0.16, 0, -1.53), 1.0))
	a.produit(&"orange", AtelierDecor.ou(Vector3(0.98, TABLE, -1.16), 2.0, 0.95))
	a.produit(&"grenade", AtelierDecor.ou(Vector3(0.92, 0.0, -1.5), 2.0, 0.95, 1.2))


static func _plein(a: AtelierDecor, p: Vector3, genre: StringName, fonds: Dictionary, tailles: Dictionary, e: float) -> void:
	a.corbeille(p + Vector3.UP * 0.035, e, 0.2, a.alea(-0.1, 0.1))
	a.amas(p + Vector3(0, 0.1, 0), 0.155 * e, 0.12, genre, tailles[genre], fonds[genre], genre == &"datte" or genre == &"citron")


static func _pain(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.ECRU)
	# Un linge sur les planches, des piles de galettes de hauteurs inégales, deux grandes corbeilles.
	var linge := func(u: float, w: float) -> Vector3:
		var z := lerpf(-0.52, -1.27, minf(w / 0.72, 1.0))
		var d := maxf(w - 0.72, 0.0) * 0.95
		return Vector3(lerpf(-0.98, 0.9, u), TABLE + 0.006 + 0.004 * sin(u * 40.0) - d, z - 0.018 * sin(u * 26.0) * minf(d * 8.0, 1.0) - (0.02 if d > 0.0 else 0.0))
	a.gros.grille(24, 10, linge, LotDecor.LAINE, Color("e0d4ba"), {"double": true})
	for pile in 6:
		var p := Vector3(-0.8 + (pile % 3) * 0.33, TABLE + 0.012, -1.07 + (pile / 3) * 0.32)
		for i in 3 + (pile * 2 + v) % 5:
			a.pain(AtelierDecor.ou(p + Vector3(a.alea(-0.012, 0.012), i * 0.047, a.alea(-0.012, 0.012)), a.alea(0, 6), a.alea(0.94, 1.06), a.alea(-0.04, 0.04)))
	for k in 2:
		var p := Vector3(0.33 + k * 0.48, TABLE + 0.03, -0.86 + k * 0.05)
		a.corbeille(p, 1.35, 0.18)
		for i in 8:
			var an := i * 0.785
			a.pain(AtelierDecor.ou(p + Vector3(cos(an) * 0.1, 0.12 + 0.02 * (i % 2), sin(an) * 0.08), an, 0.78, 0.75, 0.2), 0.12)
	# Le sac de farine ouvert, la farine tombée, un pain rompu.
	a.sac(Vector3(-0.72, 0, -1.41), 0.19, 0.5, Color("e6dcc6"))
	a.epice(Vector3(-0.4, 0, -1.47), 0.12, 0.018, Color("ddd2bb"))
	a.objet(&"panier", AtelierDecor.ou(Vector3(0.62, 0, -1.4), 0.4, 1.7))
	for i in 5:
		a.pain(AtelierDecor.ou(Vector3(0.62 + 0.07 * cos(i * 1.3), 0.33, -1.4 + 0.07 * sin(i * 1.3)), i * 1.3, 0.8, 1.05), 0.12)
	a.pain(AtelierDecor.ou(Vector3(0.05, TABLE + 0.012, -1.15), 0.5, 0.8, 0.0, 0.18))
	a.tesson(Vector3(0.18, TABLE + 0.012, -1.1), 0.07, Color("d8b27a"))
	a.tesson(Vector3(0.13, TABLE + 0.012, -1.2), 0.05, Color("d8b27a"))


static func _jus(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.GARANCE)
	var g: Array[StringName] = [&"grenade", &"orange"]
	if v == 1:
		g.reverse()
	var fond: Array[Color] = [Color("a03028"), Color("e08a2b")]
	a.amas(Vector3(-0.78, TABLE, -0.84), 0.27, 0.27, g[0], 0.11 if v == 0 else 0.08, fond[v])
	a.corbeille(Vector3(-0.24, TABLE + 0.03, -1.0), 1.2, 0.2)
	a.amas(Vector3(-0.24, TABLE + 0.1, -1.0), 0.18, 0.12, g[1], 0.08 if v == 0 else 0.11, fond[1 - v])
	# Deux grandes jarres fraîches, leur louche, les coupes prêtes.
	for i in 2:
		var p := Vector3(0.28 + i * 0.44, TABLE, -0.72)
		a.objet(&"jarre", AtelierDecor.ou(p, a.alea(0, 6), 1.55), a.varier(AtelierDecor.TERRE_CUITE if i == v else Color("d8a878")))
		a.objet(&"cuillere", AtelierDecor.ou(p + Vector3(0.05, 0.44, 0), 0.5 + i, 1.3, 1.1), Color.WHITE, true, 0)
	for i in 6:
		var p := Vector3(0.12 + (i % 4) * 0.19 + (0.09 if i > 3 else 0.0), TABLE, -1.12 + (0.14 if i > 3 else 0.0))
		a.objet([&"ecuelle_b", &"coupe_b"][(i + v) % 2], AtelierDecor.ou(p, a.alea(0, 6), 1.0 if (i + v) % 2 == 0 else 0.62), Color(1.0, 0.8, 0.55) if (i + v) % 2 else Color.WHITE, true)
	a.objet(&"seau", AtelierDecor.ou(Vector3(0.88, 0, -1.4), 0.3, 0.8))
	a.objet(&"baquet", AtelierDecor.ou(Vector3(-0.72, 0, -1.33), 0.3, 0.78))
	a.amas(Vector3(-0.72, 0.2, -1.33), 0.19, 0.09, g[0], 0.11 if v == 0 else 0.08, fond[v])
	# Les écorces pressées, tombées du comptoir, et un fruit oublié.
	for i in 7:
		a.tesson(Vector3(0.1 + a.alea(-0.2, 0.3), 0, -1.45 + a.alea(-0.1, 0.12)), a.alea(0.05, 0.07), fond[i % 2])
	a.produit(g[1], AtelierDecor.ou(Vector3(0.44, 0, -1.52), 1.0))
	for i in 5:
		a.botte(Vector3(-0.42 + i * 0.03, 1.98, -1.26), i * 1.3, AtelierDecor.VERT, 0.2)


static func _legumes(a: AtelierDecor, v: int) -> void:
	_reserves(a, AtelierDecor.PORTE_VERTE)
	# Racines d'un côté, vertes de l'autre ; les bottes font une bordure fraîche devant.
	var genres: Array[StringName] = [&"oignon", &"navet", &"carotte", &"aubergine", &"concombre"]
	var fonds: Array[Color] = [Color("a5562f"), Color("cdb6b4"), Color("7a3450"), Color("4a2646"), Color("56803a")]
	for i in 4:
		var k := (i + v * 2) % 5
		var p := Vector3(-0.8 + i * 0.53, TABLE + 0.03, -0.72)
		a.corbeille(p, 1.28, 0.2)
		var long := k >= 2
		a.amas(p + Vector3.UP * 0.07, 0.18, 0.13, genres[k], 0.075 if not long else 0.062, fonds[k], long)
	for i in 9:
		a.botte(Vector3(-0.92 + i * 0.23, TABLE, -1.06 + a.alea(-0.02, 0.02)), a.alea(-0.25, 0.25), [AtelierDecor.VERT, Color("3f6b34"), Color("7c9a45")][(i / 3 + v) % 3])
	for i in 5:
		a.produit(&"calebasse", AtelierDecor.ou(Vector3(-0.9 + i * 0.21, 0.08, -1.36 + 0.05 * (i % 2)), a.alea(-0.4, 0.4), a.alea(0.85, 1.1), -PI / 2.0))
	a.objet(&"caisse", AtelierDecor.ou(Vector3(0.62, 0, -1.4), 0.08, 0.92))
	a.amas(Vector3(0.5, 0.22, -1.4), 0.17, 0.12, genres[(v + 1) % 2], 0.078, fonds[(v + 1) % 2])
	a.amas(Vector3(0.78, 0.22, -1.4), 0.15, 0.1, &"concombre", 0.066, fonds[4], true)
	# Une corde d'oignons pend au poteau ; des feuilles et un navet par terre.
	for i in 7:
		a.produit(&"oignon", AtelierDecor.ou(Vector3(1.0 + 0.035 * (i % 2), 1.92 - i * 0.075, -1.3), i * 2.0, 0.85, 0.4))
	a.petits.tube(Vector3(1.02, 2.08, -1.28), Vector3(1.02, 1.42, -1.28), 0.012, 0.008, LotDecor.LAINE, AtelierDecor.ECRU, Vector3.ZERO, 5, 2)
	a.produit(&"navet", AtelierDecor.ou(Vector3(0.18, 0, -1.55), 1.0, 1.0, 1.1))
	a.botte(Vector3(0.05, 0, -1.4), 2.0, Color("7c9a45"), 0.18)
