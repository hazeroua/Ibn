class_name CoinsDecor
## La vie des coins : chaque groupe raconte quelqu'un qui vient de partir. L'origine est au centre, au sol ;
## le mur éventuel est derrière (+Z). Tout tient dans un cercle de diamètre `taille`.

## nom : [diamètre, boîtes de collision : [centre, taille]...]. Rien sur ce qui arrive sous le genou.
const GROUPES: Dictionary[StringName, Array] = {
	&"porteuse_d_eau": [0.85, [Vector3(0.0, 0.3, 0.12), Vector3(0.7, 0.6, 0.4)]],
	&"sieste": [0.95, []],
	&"jarre_brisee": [0.88, []],
	&"jeu_d_enfant": [0.95, []],
	&"corvee_d_eau": [0.88, [Vector3(0.05, 0.25, 0.1), Vector3(0.6, 0.5, 0.45)]],
	&"ballots": [1.6, [Vector3(0.0, 0.4, 0.15), Vector3(1.3, 0.8, 0.75)]],
	&"bois_fendu": [1.6, [Vector3(-0.1, 0.3, 0.32), Vector3(1.2, 0.6, 0.55)]],
	&"vannier": [1.6, [Vector3(-0.2, 0.35, 0.25), Vector3(0.95, 0.7, 0.65)]],
	&"tapis_roules": [1.6, [Vector3(0.0, 0.5, 0.35), Vector3(1.25, 1.0, 0.5)]],
	&"repas": [1.6, [Vector3(0.0, 0.18, 0.0), Vector3(0.8, 0.36, 0.45)]],
	&"charrette": [2.7, [Vector3(0.0, 0.5, 0.25), Vector3(1.75, 1.0, 1.5)]],
	&"potier": [2.6, [Vector3(0.0, 0.45, 0.55), Vector3(2.0, 0.9, 0.95)]],
	&"basilic": [0.85, [Vector3(0.0, 0.2, 0.1), Vector3(0.7, 0.4, 0.35)]],
	&"fagot": [0.88, []],
	&"linge": [0.85, [Vector3(0.0, 0.15, 0.08), Vector3(0.6, 0.3, 0.45)]],
	&"grenades": [0.88, []],
	&"couture": [0.85, [Vector3(0.0, 0.2, 0.14), Vector3(0.5, 0.4, 0.36)]],
	&"chaussures": [1.1, []],
	&"oranger": [1.0, [Vector3(0.0, 1.35, 0.0), Vector3(0.3, 1.7, 0.3)]],
}


static func faire(a: AtelierDecor, nom: StringName) -> void:
	match nom:
		&"porteuse_d_eau": _porteuse(a)
		&"sieste": _sieste(a)
		&"jarre_brisee": _jarre_brisee(a)
		&"jeu_d_enfant": _jeu(a)
		&"corvee_d_eau": _corvee(a)
		&"ballots": _ballots(a)
		&"bois_fendu": _bois(a)
		&"vannier": _vannier(a)
		&"tapis_roules": _tapis(a)
		&"repas": _repas(a)
		&"charrette": _charrette(a)
		&"potier": _potier(a)
		_: CoinsPetits.faire(a, nom)


## Trois jarres posées le temps de souffler, le coussinet de tête resté dessus.
static func _porteuse(a: AtelierDecor) -> void:
	a.objet(&"jarre", AtelierDecor.ou(Vector3(-0.2, 0, 0.17), 1.0, 1.95), a.varier(AtelierDecor.TERRE_CUITE))
	a.objet(&"jarre", AtelierDecor.ou(Vector3(0.21, 0, 0.12), 2.6, 1.6, 0.05), a.varier(Color("d8a878")))
	a.objet(&"bouteille", AtelierDecor.ou(Vector3(0.05, 0.08, -0.22), 0.6, 1.1, PI / 2.0 - 0.05), a.varier(Color("a85f3e")))
	a.corde(Vector3(-0.2, 0.6, 0.17), 0.07, 2, AtelierDecor.GARANCE)
	a.objet(&"ecuelle_a", AtelierDecor.ou(Vector3(-0.27, 0, -0.17), 0.2, 0.85), Color.WHITE, true)


## Une natte à moitié roulée, des sandales côte à côte, une écuelle et trois dattes.
static func _sieste(a: AtelierDecor) -> void:
	var natte := func(u: float, v: float) -> Vector3:
		return Vector3((u - 0.5) * 0.78, 0.008 + 0.005 * sin(u * 14.0 + v * 9.0), 0.2 - v * 0.46)
	a.gros.grille(8, 5, natte, LotDecor.TAPIS, Color("c2a468"), {"double": true})
	a.gros.tube(Vector3(-0.4, 0.075, 0.24), Vector3(0.39, 0.075, 0.25), 0.075, 0.07, LotDecor.TAPIS, Color("b8985c"), Vector3.ZERO, 11, 4)
	a.sandale(AtelierDecor.ou(Vector3(0.28, 0.0, -0.36), 0.12))
	a.sandale(AtelierDecor.ou(Vector3(0.16, 0.0, -0.34), -0.35))
	a.objet(&"ecuelle_b", AtelierDecor.ou(Vector3(-0.26, 0.012, -0.1), 0.4, 1.5), Color.WHITE, true)
	for i in 4:
		a.produit(&"datte", AtelierDecor.ou(Vector3(-0.26 + 0.03 * i, 0.03 if i < 2 else 0.018, -0.1 - 0.05 * i), i * 1.7, 1.0, PI / 2.0))
	a.objet(&"coussin_a", AtelierDecor.ou(Vector3(-0.2, 0.1, 0.1), 0.2, 0.62, -PI / 2.0 + 0.25), a.varier(AtelierDecor.INDIGO))


## L'accident du matin : la jarre, ses tessons, et les cailloux qui l'ont fait trébucher.
static func _jarre_brisee(a: AtelierDecor) -> void:
	a.jarre_cassee(Vector3(0.05, 0, 0.08), 0.17, a.varier(AtelierDecor.TERRE_CUITE))
	a.objet(&"caillou_b", AtelierDecor.ou(Vector3(-0.34, -0.01, -0.12), 0.7, 1.5), Color.WHITE, true)
	a.objet(&"caillou_d", AtelierDecor.ou(Vector3(0.36, -0.01, -0.2), 2.7, 1.4), Color.WHITE, true)
	a.objet(&"caillou_a", AtelierDecor.ou(Vector3(-0.24, -0.01, -0.26), 1.7, 1.2), Color.WHITE, true)
	a.molle(AtelierDecor.ou(Vector3(-0.27, 0, 0.2), 0.7), Vector3(0.26, 0.05, 0.19), LotDecor.LAINE, a.varier(AtelierDecor.SAFRAN), 2, true, 0.5)


## Un petit cheval de bois à roulettes, des osselets de pierre en rond, un panier retourné pour cabane.
static func _jeu(a: AtelierDecor) -> void:
	var t := AtelierDecor.ou(Vector3(-0.12, 0.0, -0.12), 0.6)
	var b := a.varier(Color("9a6236"))
	a.petits.tube(t * Vector3(0, 0.13, 0.085), t * Vector3(0, 0.135, -0.075), 0.034, 0.03, LotDecor.BOIS, b)
	a.petits.tube(t * Vector3(0, 0.14, -0.06), t * Vector3(0, 0.215, -0.115), 0.026, 0.017, LotDecor.BOIS, b)
	a.petits.tube(t * Vector3(0, 0.215, -0.095), t * Vector3(0, 0.19, -0.17), 0.02, 0.013, LotDecor.BOIS, b)
	a.petits.tube(t * Vector3(0, 0.14, 0.085), t * Vector3(0, 0.07, 0.14), 0.009, 0.004, LotDecor.LAINE, AtelierDecor.NOIR, Vector3.ZERO, 5, 3)
	for z: float in [-0.06, 0.07]:
		for x: float in [-0.028, 0.028]:
			a.petits.tube(t * Vector3(x, 0.12, z), t * Vector3(x * 1.15, 0.028, z), 0.011, 0.009, LotDecor.BOIS, b, Vector3.ZERO, 6, 2)
		a.petits.tube(t * Vector3(-0.055, 0.026, z), t * Vector3(-0.04, 0.026, z), 0.026, 0.026, LotDecor.BOIS, AtelierDecor.GARANCE, Vector3.ZERO, 10, 1)
		a.petits.tube(t * Vector3(0.04, 0.026, z), t * Vector3(0.055, 0.026, z), 0.026, 0.026, LotDecor.BOIS, AtelierDecor.GARANCE, Vector3.ZERO, 10, 1)
	a.objet(&"corbeille", AtelierDecor.ou(Vector3(0.18, 0.2, 0.18), 0.3, 1.45, PI), a.varier(Color(0.9, 0.85, 0.8)))
	for i in 5:
		var an := i * TAU / 5.0 + 0.3
		a.objet([&"caillou_a", &"caillou_c", &"caillou_e"][i % 3], AtelierDecor.ou(Vector3(0.24 + cos(an) * 0.1, -0.005, -0.2 + sin(an) * 0.09), i * 1.9, 0.6), Color.WHITE, true)


static func _corvee(a: AtelierDecor) -> void:
	a.objet(&"seau", AtelierDecor.ou(Vector3(-0.1, 0, 0.14), 0.7, 0.88))
	a.objet(&"baquet", AtelierDecor.ou(Vector3(0.24, 0.0, 0.06), 0.2, 0.68))
	a.corde(Vector3(-0.2, 0, -0.24), 0.13, 3)
	a.petits.tube(Vector3(-0.08, 0.02, -0.22), Vector3(0.3, 0.02, -0.36), 0.013, 0.012, LotDecor.LAINE, AtelierDecor.ECRU.darkened(0.25), Vector3(0.05, 0, 0.09), 6, 8)


## Trois ballots ficelés, arrivés du port, et le banc où l'on compte.
static func _ballots(a: AtelierDecor) -> void:
	for l: Array in [[Vector3(-0.31, 0, 0.18), Vector3(0.66, 0.44, 0.5), 0.12, AtelierDecor.ECRU], [Vector3(0.36, 0, 0.2), Vector3(0.56, 0.4, 0.52), -0.16, Color("a98a5e")], [Vector3(-0.02, 0.4, 0.2), Vector3(0.6, 0.36, 0.44), 0.3, AtelierDecor.INDIGO.lerp(AtelierDecor.ECRU, 0.25)]]:
		var t := AtelierDecor.ou(l[0], l[2])
		var d: Vector3 = l[1]
		a.molle(t, d, LotDecor.LAINE, a.varier(l[3]), 0, false, 0.42)
		for s: float in [-0.24, 0.22]:
			var lien := func(u: float, v: float) -> Vector3:
				var an := -u * TAU
				var r := Vector2(signf(cos(an)) * pow(absf(cos(an)), 0.42) * d.y * 0.5, signf(sin(an)) * pow(absf(sin(an)), 0.42) * d.z * 0.5) * (0.985 + 0.045 * sin(v * PI))
				return Vector3(s * d.x + (v - 0.5) * 0.026, d.y * 0.5 + r.x, r.y)
			a.petits.grille(20, 2, lien, LotDecor.LAINE, AtelierDecor.BOIS.lightened(0.1), {"ferme": true, "t": t, "pas": [1, 2, 0]})
	a.objet(&"banc", AtelierDecor.ou(Vector3(0.42, 0, -0.4), 0.5, 1.7))
	a.corde(Vector3(-0.3, 0, -0.42), 0.12, 2)


static func _bois(a: AtelierDecor) -> void:
	# Un tas de bûches entre deux piquets ; la hache est restée dans le billot.
	for rang in 4:
		for i in 7 - rang % 2:
			var p := Vector3(-0.6 + (i + 0.5 * (rang % 2)) * 0.155, 0.075 + rang * 0.13, 0.32)
			var r := a.alea(0.058, 0.078)
			a.gros.tube(p + Vector3(0, 0, -0.23 + a.alea(-0.04, 0.03)), p + Vector3(a.alea(-0.02, 0.02), 0, 0.23), r, r * 0.92, LotDecor.BOIS, a.varier(Color("8a6244"), 0.2), Vector3(0, a.alea(-0.01, 0.01), 0), 7, 2)
	a.gros.tube(Vector3(0.38, 0, -0.3), Vector3(0.38, 0.33, -0.3), 0.17, 0.155, LotDecor.BOIS, Color("7d5b40"), Vector3.ZERO, 12, 2)
	a.objet(&"hache_a", AtelierDecor.ou(Vector3(0.05, 0.62, -0.3), PI / 2.0, 1.0, 0.0, 2.25), Color.WHITE, false, 1)
	for i in 5:
		a.gros.planche(AtelierDecor.ou(Vector3(a.alea(-0.5, 0.1), 0.012, a.alea(-0.5, -0.12)), a.alea(0, 3)), Vector3(a.alea(0.07, 0.16), 0.018, 0.035), LotDecor.BOIS, a.varier(Color("c79a68")))


static func _vannier(a: AtelierDecor) -> void:
	# Paniers empilés de travers, un rouleau d'osier, des oignons qui se sauvent.
	for i in 4:
		a.objet(&"corbeille", AtelierDecor.ou(Vector3(-0.36 + a.alea(-0.02, 0.02), i * 0.11, 0.3), a.alea(0, 6), 1.55 - i * 0.05, a.alea(-0.07, 0.07)), a.varier(Color(0.95, 0.9, 0.82)))
	a.objet(&"panier", AtelierDecor.ou(Vector3(0.1, 0, 0.32), 0.5, 2.0))
	a.objet(&"panier_couvercle", AtelierDecor.ou(Vector3(0.36, 0.0, 0.18), 1.0, 1.9))
	a.objet(&"corbeille", AtelierDecor.ou(Vector3(0.28, 0.21, -0.32), 0.9, 1.35, 1.75))
	for i in 7:
		a.produit(&"oignon", AtelierDecor.ou(Vector3(0.16 + a.alea(-0.3, 0.16), 0.0, -0.42 + a.alea(-0.14, 0.12)), a.alea(0, 6), 1.0, a.alea(0, 1)))
	for i in 9:
		a.petits.tube(Vector3(-0.62, 0.02 + 0.012 * (i % 3), -0.12 - i * 0.012), Vector3(0.02, 0.02, -0.2 - i * 0.014), 0.007, 0.005, LotDecor.BOIS, a.varier(Color("a98a52")), Vector3(0, 0, a.alea(-0.05, 0.05)), 4, 4, false)


static func _tapis(a: AtelierDecor) -> void:
	# Des tapis debout contre deux caisses, un autre déroulé d'un seul côté pour montrer sa couleur.
	a.objet(&"caisse", AtelierDecor.ou(Vector3(-0.2, 0, 0.42), 0.05, 1.0))
	a.objet(&"caisse", AtelierDecor.ou(Vector3(-0.17, 0.315, 0.43), -0.08, 0.95))
	var c: Array[Color] = [AtelierDecor.GARANCE, AtelierDecor.INDIGO, AtelierDecor.PRUNE, AtelierDecor.SAFRAN]
	for i in 4:
		var x := -0.5 + i * 0.21
		a.rouleau(Vector3(x, 0.03, 0.06 + 0.02 * (i % 2)), Vector3(x + a.alea(-0.05, 0.05), a.alea(1.0, 1.25), 0.33), 0.085, a.varier(c[i]), LotDecor.TAPIS)
	var teinte := a.varier(AtelierDecor.GARANCE)
	var sol := func(u: float, v: float) -> Vector3:
		return Vector3(0.05 + (v - 0.5) * 0.85, 0.012 + 0.006 * sin(v * 20.0) * sin(u * 9.0), -0.42 + (u - 0.5) * 0.46)
	a.gros.grille(6, 8, sol, LotDecor.TAPIS, teinte, {"double": true, "nuance": func(u: float, v: float) -> float: return 0.55 if absf(u - 0.5) > 0.36 or v < 0.1 else 1.0})
	a.rouleau(Vector3(0.52, 0.09, -0.64), Vector3(0.52, 0.09, -0.2), 0.085, teinte, LotDecor.TAPIS)


## Une caisse pour table, le pain entamé, deux coussins encore creusés.
static func _repas(a: AtelierDecor) -> void:
	a.objet(&"caisse", AtelierDecor.ou(Vector3(0, 0, 0), 0.1, 0.95))
	a.objet(&"caisse_couvercle", AtelierDecor.ou(Vector3(0.02, 0.3, 0), 0.1, 1.05))
	var y := 0.34
	a.objet(&"marmite_gres", AtelierDecor.ou(Vector3(-0.17, y, 0.05), 0.4, 0.45))
	a.objet(&"ecuelle_a", AtelierDecor.ou(Vector3(0.1, y, -0.08), 1.0, 0.72), Color.WHITE, true)
	a.objet(&"cuillere", AtelierDecor.ou(Vector3(0.13, y + 0.06, -0.08), 1.0, 0.85, 0.3), Color.WHITE, true, 0)
	a.pain(AtelierDecor.ou(Vector3(0.22, y, 0.1), 0.5, 0.85))
	a.tesson(Vector3(0.0, y, -0.14), 0.05, Color("d8b27a"))
	a.objet(&"ecuelle_b", AtelierDecor.ou(Vector3(0.28, y, -0.08), 1.0, 1.1), Color.WHITE, true)
	a.objet(&"coussin_a", AtelierDecor.ou(Vector3(-0.4, 0.12, -0.27), 0.6, 0.72, -PI / 2.0), a.varier(AtelierDecor.PRUNE))
	a.objet(&"coussin_b", AtelierDecor.ou(Vector3(0.42, 0.11, -0.3), -0.5, 0.72, -PI / 2.0), a.varier(AtelierDecor.SAFRAN))
	a.sandale(AtelierDecor.ou(Vector3(0.02, 0, -0.45), 0.5))


## Une charrette à bras posée sur ses brancards, à moitié déchargée.
static func _charrette(a: AtelierDecor) -> void:
	var b := a.varier(AtelierDecor.BOIS)
	var pente := AtelierDecor.ou(Vector3(0, 0.6, 0.35), 0.0, 1.0, -0.2)
	for i in 6:
		a.gros.planche(pente * AtelierDecor.ou(Vector3(-0.4 + i * 0.16, 0, 0), PI / 2.0), Vector3(1.3 + a.alea(-0.05, 0.04), 0.03, 0.15), LotDecor.BOIS, a.varier(b, 0.16))
	for s: float in [-1.0, 1.0]:
		a.gros.tube(pente * Vector3(0.44 * s, -0.045, 0.66), pente * Vector3(0.4 * s, -0.03, -1.62), 0.036, 0.028, LotDecor.BOIS, a.varier(b))
		a.gros.planche(pente * AtelierDecor.ou(Vector3(0.49 * s, 0.13, 0), PI / 2.0, 1.0, 0.0, 0.0), Vector3(1.28, 0.2, 0.026), LotDecor.BOIS, a.varier(b))
		_roue(a, Vector3(0.66 * s, 0.46, 0.42), b)
	a.gros.tube(Vector3(-0.74, 0.46, 0.42), Vector3(0.74, 0.46, 0.42), 0.038, 0.038, LotDecor.BOIS, b.darkened(0.2), Vector3.ZERO, 8, 1)
	a.molle(pente * AtelierDecor.ou(Vector3(-0.14, 0.015, 0.3), 0.2), Vector3(0.6, 0.36, 0.44), LotDecor.LAINE, a.varier(AtelierDecor.ECRU))
	a.molle(pente * AtelierDecor.ou(Vector3(0.18, 0.015, -0.2), -0.4), Vector3(0.5, 0.28, 0.4), LotDecor.LAINE, a.varier(Color("a98a5e")))
	a.molle(AtelierDecor.ou(Vector3(0.72, 0, -0.62), 0.5), Vector3(0.52, 0.32, 0.4), LotDecor.LAINE, a.varier(AtelierDecor.GARANCE.lerp(AtelierDecor.ECRU, 0.3)))
	a.objet(&"panier", AtelierDecor.ou(Vector3(-0.72, 0, -0.55), 1.0, 1.7))
	a.corde(pente * Vector3(0.24, 0.02, 0.42), 0.12, 2)


static func _roue(a: AtelierDecor, c: Vector3, teinte: Color) -> void:
	var jante := func(u: float, v: float) -> Vector3:
		var an := u * TAU
		var s := v * TAU
		var r := 0.42 + clampf(cos(s) * 1.4, -1.0, 1.0) * 0.034
		return c + Vector3(clampf(sin(s) * 1.4, -1.0, 1.0) * 0.032, sin(an) * r, cos(an) * r)
	a.gros.grille(24, 8, jante, LotDecor.BOIS, teinte.darkened(0.12), {"ferme": true})
	a.gros.tube(c + Vector3(-0.07, 0, 0), c + Vector3(0.07, 0, 0), 0.07, 0.07, LotDecor.BOIS, teinte.darkened(0.25), Vector3.ZERO, 9, 1)
	for i in 8:
		var an := i * TAU / 8.0 + 0.2
		var d := Vector3(0, sin(an), cos(an))
		a.gros.tube(c + d * 0.05, c + d * 0.4, 0.02, 0.016, LotDecor.BOIS, a.varier(teinte), Vector3.ZERO, 5, 1, false)


## La cour du potier : des grandes jarres au fond, la planche de bols qui sèchent, un raté mis de côté.
static func _potier(a: AtelierDecor) -> void:
	var c: Array[Color] = [AtelierDecor.TERRE_CUITE, Color("d8a878"), Color("a85f3e"), Color("b98a68")]
	for i in 5:
		a.objet([&"jarre", &"bouteille", &"jarre", &"marmite_gres", &"jarre"][i], AtelierDecor.ou(Vector3(-0.84 + i * 0.42, 0, 0.82 + 0.05 * (i % 2)), i * 1.7, [2.5, 2.1, 2.2, 0.62, 2.4][i], a.alea(-0.03, 0.03)), a.varier(c[i % 4]))
	for s: float in [-0.62, 0.62]:
		a.gros.tube(Vector3(s, 0, 0.32), Vector3(s, 0.42, 0.32), 0.055, 0.05, LotDecor.BOIS, AtelierDecor.BOIS, Vector3.ZERO, 8, 2)
	a.gros.planche(AtelierDecor.ou(Vector3(0, 0.44, 0.32), 0.02), Vector3(1.75, 0.035, 0.26), LotDecor.BOIS, a.varier(AtelierDecor.BOIS.lightened(0.1)))
	for i in 7:
		if i == 4:
			continue
		a.objet(&"ecuelle_a" if i % 3 else &"pot_evase", AtelierDecor.ou(Vector3(-0.72 + i * 0.24, 0.458, 0.32), i * 1.1, 0.68), a.varier(Color("b99a80")), i % 3 != 0)
	a.objet(&"baquet", AtelierDecor.ou(Vector3(0.78, 0, -0.28), 0.4, 0.85))
	a.jarre_cassee(Vector3(-0.62, 0, -0.34), 0.14, a.varier(c[2]))
	a.objet(&"banc", AtelierDecor.ou(Vector3(0.12, 0, -0.3), 0.3, 1.8))
