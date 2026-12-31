class_name AtelierDecor
## Les objets composés (sac plein, corbeille de fruits, rouleau d'étoffe...) dont sont faits les étals et les coins.
## `gros` : porte une ombre et se voit de loin. `petits` : la marchandise fine, sans ombre, visible de près.

const GARANCE := Color("b5322d")
const SAFRAN := Color("e3a02b")
const INDIGO := Color("2c3f8c")
const PRUNE := Color("7b3358")
const ECRU := Color("d9c7a3")
const BOIS := Color("7a4b2b")
const VERT := Color("4e7f35")
const PORTE_VERTE := Color("2e7355")
const TERRE_CUITE := Color("c07a50")
const CUIR_FAUVE := Color("a5632f")
const NOIR := Color("2a211c")
const COULEURS: Array[Color] = [GARANCE, INDIGO, SAFRAN, PRUNE, PORTE_VERTE, ECRU]
## Fruits et légumes tournés : [rayon, hauteur, teinte, profil des rayons du bas vers le haut].
const PRODUITS: Dictionary[StringName, Array] = {
	&"orange": [0.040, 0.076, Color("e08a2b"), [0.0, 0.72, 1.0, 0.98, 0.66, 0.0]],
	&"figue": [0.028, 0.055, Color("5b2f4a"), [0.0, 0.8, 1.0, 0.72, 0.3, 0.0]],
	&"datte": [0.013, 0.042, Color("7d4a24"), [0.0, 0.85, 1.0, 0.95, 0.7, 0.0]],
	&"olive": [0.011, 0.024, Color("6f7a3a"), [0.0, 0.9, 1.0, 0.8, 0.0]],
	&"melon": [0.105, 0.24, Color("d8b04a"), [0.0, 0.7, 0.97, 1.0, 0.78, 0.0]],
	&"navet": [0.040, 0.075, Color("e6d3cf"), [0.0, 0.35, 0.92, 1.0, 0.5, 0.0]],
	&"carotte": [0.020, 0.17, Color("8a3a5a"), [0.0, 0.42, 0.7, 0.9, 1.0, 0.0]],
	&"aubergine": [0.038, 0.17, Color("4a2646"), [0.0, 0.85, 1.0, 0.8, 0.5, 0.0]],
	&"concombre": [0.022, 0.19, Color("56803a"), [0.0, 0.85, 1.0, 1.0, 0.8, 0.0]],
	&"calebasse": [0.095, 0.27, Color("c9b06a"), [0.0, 0.85, 1.0, 0.6, 0.36, 0.42, 0.0]],
}

var gros := LotDecor.new()
var petits := LotDecor.new()
var des := RandomNumberGenerator.new()
var scans: ObjetsScannes


func _init(s: ObjetsScannes, graine: int) -> void:
	scans = s
	des.seed = graine


## Une transformation : place, cap (radians), échelle, puis bascule autour de x et de z.
static func ou(p: Vector3, cap := 0.0, echelle := 1.0, bascule := 0.0, roulis := 0.0) -> Transform3D:
	return Transform3D(Basis.from_euler(Vector3(bascule, cap, roulis)).scaled(Vector3.ONE * echelle), p)


func varier(c: Color, q := 0.12) -> Color:
	var k := 1.0 + des.randf_range(-q, q)
	return Color(clampf(c.r * k, 0, 1), clampf(c.g * k, 0, 1), clampf(c.b * k * des.randf_range(0.96, 1.04), 0, 1))


func alea(a: float, b: float) -> float:
	return des.randf_range(a, b)


## Un objet scanné, dans le lot de l'ombre par défaut.
func objet(nom: StringName, t: Transform3D, teinte := Color.WHITE, fin := false, depart := 1) -> void:
	(petits if fin else gros).scan(scans.objets[nom], t, teinte, depart, not fin)


## Un fruit, scanné ou tourné. Il disparaît au loin : le fond du tas garde la couleur.
func produit(genre: StringName, t: Transform3D) -> void:
	if scans.objets.has(genre):
		petits.scan(scans.objets[genre], t, varier(Color(0.93, 0.93, 0.93), 0.07), 1, false)
		return
	var d: Array = PRODUITS[genre]
	var rayons: Array = d[3]
	var profil := PackedVector2Array()
	for i in rayons.size():
		# Les hauteurs suivent un arc : le fruit est rond du haut et du bas.
		var h := (1.0 - cos(PI * i / (rayons.size() - 1.0))) * 0.5
		profil.append(Vector2(float(rayons[i]) * float(d[0]), h * float(d[1])))
	var petit := float(d[0]) < 0.03
	petits.tour(profil, 6 if petit else 9, t, LotDecor.CUIR, varier(d[2], 0.13), 0.03, {"pas": [1, 0, 0] if petit else [1, 2, 0]})


## Un tas bombé : un fond plein, puis des pièces posées en spirale sur sa surface.
func amas(c: Vector3, r: float, h: float, genre: StringName, taille: float, fond: Color, couche := false) -> void:
	dome(c, r * 0.97, h * 0.9, fond.darkened(0.35), LotDecor.CUIR, 0.03)
	var n := int(1.15 * r * r / (taille * taille * 0.25) * 0.72)
	for i in n:
		var q := sqrt((i + 0.5) / n)
		var a := i * 2.39996 + alea(-0.12, 0.12)
		var y := h * (1.0 - q * q) - taille * 0.32
		var p := c + Vector3(cos(a) * q * r, y + alea(-0.05, 0.08) * taille, sin(a) * q * r)
		produit(genre, ou(p, alea(0, TAU), alea(0.88, 1.1), PI / 2.0 + alea(-0.25, 0.25) if couche else alea(-0.7, 0.7), alea(-0.5, 0.5)))


func dome(c: Vector3, r: float, h: float, teinte: Color, image := LotDecor.SABLE, bruit := 0.05) -> void:
	var profil := PackedVector2Array()
	for i in 6:
		var a := i / 5.0
		profil.append(Vector2(r * cos(a * PI / 2.0), h * (sin(a * PI / 2.0) * 0.55 + a * 0.45)))
	gros.tour(profil, 14, Transform3D(Basis.IDENTITY, c), image, teinte, bruit)


## Une poudre en cône, pointe adoucie, avec sa couleur qui change un peu du pied au sommet.
func epice(c: Vector3, r: float, h: float, teinte: Color) -> void:
	var profil := PackedVector2Array([Vector2(r, 0), Vector2(r * 0.86, h * 0.16), Vector2(r * 0.55, h * 0.52), Vector2(r * 0.24, h * 0.86), Vector2(r * 0.09, h * 0.98), Vector2(0, h)])
	gros.tour(profil, 16, Transform3D(Basis.from_euler(Vector3(0, alea(0, TAU), 0)), c), LotDecor.SABLE, teinte, 0.035,
		{"nuance": func(u: float, v: float) -> float: return 0.86 + 0.14 * v + 0.05 * sin(u * 31.0 + v * 9.0)})


## Un sac de toile au bord roulé, ouvert et plein.
func sac(p: Vector3, r: float, h: float, contenu: Color, toile := ECRU, penche := 0.0) -> void:
	var t := ou(p, alea(0, TAU), 1.0, penche)
	var profil := PackedVector2Array([Vector2(r * 0.72, 0), Vector2(r * 1.0, h * 0.12), Vector2(r * 1.06, h * 0.42), Vector2(r * 0.94, h * 0.78),
		Vector2(r * 1.02, h * 0.86), Vector2(r * 1.05, h * 0.95), Vector2(r * 0.95, h), Vector2(r * 0.84, h * 0.94), Vector2(r * 0.8, h * 0.84)])
	gros.tour(profil, 14, t, LotDecor.LAINE, varier(toile.darkened(0.12)), 0.035,
		{"nuance": func(u: float, v: float) -> float: return 0.78 + 0.22 * minf(v * 2.0, 1.0) + 0.06 * sin(u * 44.0)})
	epice(t * Vector3(0, h * 0.86, 0), r * 0.86, r * 0.62, contenu)


## Une forme molle et fermée, en coussin allongé : étoffe pliée, ballot, sacoche. `plis` : nombre de couches visibles.
func molle(t: Transform3D, taille: Vector3, image: int, teinte: Color, plis := 0, fin := false, dur := 0.35) -> void:
	var h := taille * 0.5
	var f := func(u: float, v: float) -> Vector3:
		var a := -u * TAU
		var x := -cos(v * PI)
		# Superellipse : presque une boîte, aux coins fondus.
		var b := pow(maxf(1.0 - pow(absf(x), 2.0 / dur), 0.0), dur * 0.5)
		var cy := signf(cos(a)) * pow(absf(cos(a)), dur)
		var cz := signf(sin(a)) * pow(absf(sin(a)), dur)
		var ride := 1.0 + (0.035 * sin(cy * PI * plis) if plis > 0 else 0.03 * sin(a * 3.0 + v * 7.0))
		return Vector3(x * h.x, h.y + cy * h.y * b, cz * h.z * b * ride)
	(petits if fin else gros).grille(16, 8, f, image, teinte, {"ferme": true, "t": t})


func rouleau(a: Vector3, b: Vector3, r: float, teinte: Color, image := LotDecor.SATIN) -> void:
	gros.tube(a, b, r, r * alea(0.94, 1.04), image, teinte, Vector3.ZERO, 12, 4)
	# Le bord libre de l'étoffe, soulevé, et l'âme de bois.
	var d := (b - a).normalized()
	gros.tube(a - d * 0.03, b + d * 0.03, r * 0.22, r * 0.22, LotDecor.BOIS, BOIS, Vector3.ZERO, 6, 1)


## Un pan d'étoffe pendu à une perche, de `a` à `b`, haut de `h`, avec ses plis.
func pan(a: Vector3, b: Vector3, h: float, teinte: Color, plis := 4.0, ampleur := 0.035, image := LotDecor.SATIN, cuir := false) -> void:
	var g := alea(0, 9)
	var avant := (b - a).cross(Vector3.UP).normalized()
	var f := func(u: float, v: float) -> Vector3:
		var bas := h * (1.0 + 0.05 * sin(u * 5.0 + g))
		var p := a.lerp(b, u) + Vector3.DOWN * bas * v
		if cuir:
			# Une peau : le contour garde la forme de la bête.
			var l := 0.62 + 0.38 * absf(cos(v * PI * 1.0)) + 0.06 * sin(v * 23.0 + g)
			p = a.lerp(b, 0.5 + (u - 0.5) * l) + Vector3.DOWN * bas * v
		return p + avant * ampleur * (0.35 + v) * (sin(u * TAU * plis + g) + 0.4 * sin(u * TAU * plis * 2.3 + v * 3.0))
	gros.grille(20 if not cuir else 8, 4 if not cuir else 8, f, image, teinte, {"double": true, "pas": [1, 2, 4],
		"nuance": func(u: float, _v: float) -> float: return 0.9 + 0.12 * sin(u * TAU * plis + g)})


func corbeille(p: Vector3, echelle: float, penche: float, cap := 0.0) -> Transform3D:
	var t := ou(p, cap, echelle, penche)
	objet(&"corbeille", t, varier(Color(0.95, 0.9, 0.85), 0.1))
	return t


func pain(t: Transform3D, r := 0.125) -> void:
	var profil := PackedVector2Array([Vector2(0, 0.0), Vector2(r * 0.86, 0.0), Vector2(r, 0.016), Vector2(r * 0.86, 0.036), Vector2(r * 0.45, 0.05), Vector2(0, 0.052)])
	petits.tour(profil, 14, t, LotDecor.SABLE, varier(Color("cf9450"), 0.12), 0.02,
		{"nuance": func(u: float, v: float) -> float: return 1.0 - 0.32 * smoothstep(0.35, 0.0, absf(v - 0.42)) + 0.07 * sin(u * 25.0 + v * 30.0), "pas": [1, 2, 4]})


## Une babouche à pointe : le corps, puis l'ouverture sombre du talon.
func babouche(t: Transform3D, teinte: Color) -> void:
	var f := func(u: float, v: float) -> Vector3:
		var a := u * TAU
		var large := 0.044 * pow(sin(clampf(v * 0.93 + 0.05, 0.0, 1.0) * PI), 0.55) * (1.0 - 0.35 * v)
		var haut := 0.03 * (1.0 - 0.45 * v) * minf(1.0, sin(clampf(v + 0.06, 0.0, 1.0) * PI) * 2.2)
		return Vector3(cos(a) * large, maxf(0.0, haut + sin(a) * haut) + 0.05 * pow(v, 7.0), 0.13 - v * 0.27)
	petits.grille(8, 7, f, LotDecor.CUIR, teinte, {"ferme": true, "t": t, "pas": [1, 2, 0]})
	var g := func(u: float, v: float) -> Vector3:
		var a := u * TAU
		return Vector3(cos(a) * 0.028 * (1.0 - v), 0.0585, 0.058 + sin(a) * 0.05 * (1.0 - v))
	petits.grille(8, 1, g, LotDecor.CUIR, teinte.darkened(0.65), {"ferme": true, "t": t, "pas": [1, 0, 0]})


func sandale(t: Transform3D) -> void:
	var semelle := func(u: float, v: float) -> Vector3:
		var a := u * TAU
		var r := 1.0 if v > 0.02 and v < 0.6 else 0.0
		return Vector3(cos(a) * 0.045 * r * (1.0 - 0.18 * sin(a)), 0.014 if v > 0.3 else 0.0, sin(a) * 0.13 * r)
	petits.grille(12, 3, semelle, LotDecor.CUIR, CUIR_FAUVE.darkened(0.2), {"ferme": true, "t": t, "pas": [1, 2, 0]})
	for z: float in [-0.055, 0.04]:
		petits.tube(t * Vector3(-0.043, 0.012, z), t * Vector3(0.043, 0.012, z), 0.007, 0.007, LotDecor.CUIR, NOIR, t.basis.y * 0.045, 5, 5, false)


func corde(p: Vector3, r: float, tours := 3, teinte := ECRU) -> void:
	var g := alea(0, 6)
	var f := func(u: float, v: float) -> Vector3:
		var a := v * TAU * tours + g
		var s := -u * TAU
		var rr := r * (1.0 - 0.06 * v) + 0.012 * sin(v * 21.0) + cos(s) * 0.014
		return Vector3(cos(a) * rr, 0.014 + v * tours * 0.021 + sin(s) * 0.014, sin(a) * rr)
	petits.grille(6, 14 * tours, f, LotDecor.LAINE, teinte.darkened(0.25), {"ferme": true, "t": Transform3D(Basis.IDENTITY, p), "pas": [1, 2, 0]})


## Une botte d'herbes : menthe, coriandre, blettes.
func botte(p: Vector3, cap: float, teinte := VERT, l := 0.26) -> void:
	var t := ou(p + Vector3.UP * 0.03, cap, 1.0, PI / 2.0 - 0.1)
	petits.tour(PackedVector2Array([Vector2(0.016, 0), Vector2(0.02, l * 0.3), Vector2(0.05, l * 0.62), Vector2(0.062, l * 0.82), Vector2(0.03, l * 0.97), Vector2(0, l)]),
		9, t, LotDecor.TAPIS, varier(teinte), 0.24, {"pas": [1, 2, 0]})
	for i in 7:
		var a := alea(0, TAU)
		var d := Vector3(cos(a) * 0.06, l * alea(0.75, 1.1), sin(a) * 0.06)
		var cote := Vector3(-sin(a), 0, cos(a)) * 0.018
		var f := func(u: float, v: float) -> Vector3:
			return d * v + cote * (u * 2.0 - 1.0) * sin(clampf(v, 0.05, 0.98) * PI) + Vector3(cos(a), 0, sin(a)) * 0.02 * v * v
		petits.grille(1, 3, f, LotDecor.TAPIS, varier(teinte.lightened(0.08), 0.2), {"t": t, "double": true, "pas": [1, 0, 0]})


## Une jarre brisée : le bas tient debout, son bord est une dent de scie ; les tessons sont autour.
func jarre_cassee(p: Vector3, r: float, teinte: Color) -> void:
	var f := func(u: float, v: float) -> Vector3:
		var a := u * TAU
		var h := v * r * (1.25 + 0.4 * sin(a * 2.0 + 0.6) + 0.22 * sin(a * 7.0) + 0.12 * sin(a * 13.0))
		var rr := r * (0.55 + 0.47 * sin(clampf(h / (r * 2.3), 0.0, 1.0) * PI))
		return Vector3(cos(a) * rr, h, sin(a) * rr)
	gros.grille(26, 5, f, LotDecor.SABLE, teinte, {"ferme": true, "double": true, "t": ou(p, alea(0, 6), 1.0, 0.12)})
	for i in 7:
		tesson(p + Vector3(cos(i * 0.9 + 0.4), 0, sin(i * 0.9 + 0.4)) * r * alea(1.2, 2.1), alea(0.3, 0.62) * r, teinte)


func tesson(p: Vector3, taille: float, teinte: Color) -> void:
	var g := alea(0, 9)
	var f := func(u: float, v: float) -> Vector3:
		var x := (u - 0.5) * (1.0 - 0.45 * v) + 0.14 * sin(v * 5.0 + g)
		var z := v - 0.5 + 0.12 * sin(u * 6.0 + g)
		return Vector3(x, 0.24 - 0.7 * (x * x + z * z), z) * taille
	petits.grille(3, 3, f, LotDecor.SABLE, varier(teinte, 0.1), {"double": true, "t": ou(p, alea(0, TAU)), "pas": [1, 3, 0]})
