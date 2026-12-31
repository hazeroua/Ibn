extends RefCounted
## Base des monuments : repères empilés, solides, repères de jeu.

const Plan := preload("res://ville/outils/plan_tunis.gd")
const Maille := preload("res://ville/outils/maille.gd")
const Socle := preload("res://ville/outils/socle.gd")
const O := preload("res://ville/outils/ouvrages.gd")
const GROS := Maille.Couche.GROS
const MOYEN := Maille.Couche.MOYEN
const FIN := Maille.Couche.FIN
const PISE := Color("c98b4a")
const PISE_CLAIR := Color("d9a769")
const PISE_PIED := Color("a06c3a")

var m: Maille
var o: O
var s: Socle
var des: RandomNumberGenerator
var _pile: Array[Transform3D] = []


func _init(maille: Maille, ouvrages: O, socle: Socle, hasard: RandomNumberGenerator) -> void:
	m = maille
	o = ouvrages
	s = socle
	des = hasard


## Repère au sol de la ville.
func depart() -> void:
	_pile.clear()
	m.repere = Transform3D(Basis.IDENTITY, Vector3(0, Plan.SOL, 0))


func pose(x: float, y: float, z: float, angle := 0.0) -> void:
	_pile.append(m.repere)
	m.repere = m.repere * Transform3D(Basis(Vector3.UP, angle), Vector3(x, y, z))


func fin() -> void:
	m.repere = _pile.pop_back()


## L'îlot suit l'endroit où l'on travaille.
func ici(x := 0.0, z := 0.0) -> void:
	var p := m.repere * Vector3(x, 0, z)
	m.ici(p.x, p.z)


## Solide posé en (x, y, z), comme une boîte.
func solide(x: float, y: float, z: float, l: float, h: float, p: float, marche := false, cache := false) -> void:
	s.boite(m.repere * Transform3D(Basis.IDENTITY, Vector3(x, y + h / 2.0, z)), Vector3(l, h, p), marche, cache)


func repere(groupe: StringName, x: float, y: float, z: float, metas := {}) -> void:
	s.repere(groupe, m.repere * Vector3(x, y, z), Vector2(m.repere.basis.z.x, m.repere.basis.z.z), metas)


## Lanterne et sa lumière, à l'endroit exact : pendue à `tige` au-dessus, et à une potence si `bras` la relie au mur.
func lampe(x: float, y: float, z: float, tige: float, bras := 0.0) -> void:
	o.lanterne(Vector3(x, y, z), tige, bras)
	repere(&"lampe", x, y, z, {"suspendue": true})


## Volée de marches qui monte vers -Z ; dessous plein, rampe lisse pour les pieds.
func volee(large: float, longue: float, haut: float, bas: Color, dessus: Color, bords := true) -> void:
	var n := maxi(1, roundi(haut / 0.18))
	m.viser(GROS, &"pierre_taillee")
	for i in n:
		var z := -longue * (i + 0.5) / n
		var y := haut * (i + 1) / n
		m.bloc(0, y - haut / n - 0.02, z, large, haut / n + 0.02, longue / n + 0.03, bas, dessus * des.randf_range(0.92, 1.05), 0.025)
	for c: float in [-1.0, 1.0]:
		var x := c * large / 2.0
		for i in 4:
			var z0 := -longue * i / 4.0
			var z1 := -longue * (i + 1) / 4.0
			var a := Vector3(x, 0, z0)
			var b := Vector3(x, 0, z1)
			var u := Vector3(x, haut * (i + 1) / 4.0, z1)
			var v := Vector3(x, haut * i / 4.0, z0)
			if c > 0.0:
				m.quad(a, b, u, v, bas * 0.85, bas)
			else:
				m.quad(b, a, v, u, bas * 0.85, bas)
	s.rampe(m.repere, large, longue, haut, bords)


## Grand mur : pied élargi, lits de brique, trous de boulin, contreforts ; dehors vers +Z, face en z.
func peau(l: float, h: float, z: float, matiere := &"chaux", clair := PISE_CLAIR, corps := PISE, pied := PISE_PIED, haltes := true) -> void:
	var n := maxi(1, roundi(l / 4.0))
	for i in n:
		var a := -l / 2.0 + l * i / n
		var b := a + l / n
		var c := (a + b) / 2.0
		var k := des.randf_range(0.93, 1.05)
		m.viser(GROS, matiere)
		m.quad(Vector3(a, -0.1, z + 0.55), Vector3(b, -0.1, z + 0.55), Vector3(b, 2.2, z), Vector3(a, 2.2, z), pied * k, corps * k)
		m.quad(Vector3(a, 2.2, z), Vector3(b, 2.2, z), Vector3(b, h, z), Vector3(a, h, z), corps * k, clair * k)
		m.viser(MOYEN, matiere)
		for j in int((h - 2.6) / 1.75):
			var y := 2.7 + j * 1.75
			m.boite(c, y, z + 0.02, b - a, 0.09, 0.07, clair * 0.8, clair * 0.9, "RDG")
			var x := lerpf(a, b, 0.3 + 0.4 * (j % 2)) + des.randf_range(-0.3, 0.3)
			m.quad(Vector3(x - 0.09, y + 0.7, z + 0.012), Vector3(x + 0.09, y + 0.7, z + 0.012), Vector3(x + 0.09, y + 0.9, z + 0.012), Vector3(x - 0.09, y + 0.9, z + 0.012), O.OMBRE)
			if des.randf() < 0.2:
				m.viser(MOYEN, &"bois")
				m.poutre(Vector3(x, y + 0.8, z - 0.1), Vector3(x + 0.03, y + 0.76, z + des.randf_range(0.15, 0.4)), 0.1, O.BOIS)
				m.viser(MOYEN, matiere)
		# Rien de nu à hauteur des yeux : contrefort, banc de pierre ou enduit tombé, tour à tour
		if i % 3 == 0:
			m.viser(GROS, matiere)
			m.bloc(c, -0.1, z + 0.35, 1.0, 2.7, 0.6, pied * k, corps * k, 0.3, 0.12)
			solide(c, 0.0, z + 0.35, 1.2, 2.6, 0.7)
		elif i % 3 == 1:
			m.viser(GROS, &"pierre_taillee")
			m.bloc(c, -0.1, z + 0.62, 1.8, 0.56, 0.5, O.PIERRE * 0.75, O.PIERRE * 0.95, 0.05)
			solide(c, 0.0, z + 0.62, 1.8, 0.45, 0.5)
			if haltes:
				repere(&"flanerie", c, 0.0, z + 1.35, {"assise": true})
		else:
			o.plaie(c, 2.9, 0.5, z + 0.02)
			m.viser(GROS, &"pierre_taillee")
			for q in 3:
				m.bloc(c - 0.7 + q * 0.62, -0.1, z + 0.45, 0.6, 0.62 + 0.14 * (q % 2), 0.4, O.PIERRE * 0.7, O.PIERRE * 0.9, 0.08)
			solide(c, 0.0, z + 0.45, 1.9, 0.6, 0.5)


## Tour carrée crénelée, pleine.
func tour(l: float, h: float, p: float) -> void:
	m.viser(GROS, &"chaux")
	m.bloc(0, -0.1, 0, l + 0.1, 2.4, p + 0.1, PISE_PIED, PISE, 0.05, 0.4)
	m.boite(0, 2.2, 0, l, h - 2.2, p, PISE, PISE_CLAIR)
	solide(0, 0, 0, l + 0.3, h, p + 0.3, false, true)
	m.bloc(0, h - 1.4, 0, l + 0.3, 0.28, p + 0.3, PISE_CLAIR * 0.9, PISE_CLAIR, 0.05)
	for i in 4:
		var large := l if i % 2 == 0 else p
		pose(0, 0, 0, i * PI / 2.0)
		pose(0, 0, (p if i % 2 == 0 else l) / 2.0)
		m.viser(GROS, &"chaux")
		o.merlons(-large / 2.0, large / 2.0, h, -0.28, 0.85, 0.9, 0.6, 0.55, PISE_CLAIR)
		m.viser(MOYEN, &"chaux")
		for x: float in ([-large / 5.0, large / 5.0] if large > 4.0 else [0.0]):
			m.quad(Vector3(x - 0.1, h * 0.55, 0.012), Vector3(x + 0.1, h * 0.55, 0.012), Vector3(x + 0.1, h * 0.55 + 1.1, 0.012), Vector3(x - 0.1, h * 0.55 + 1.1, 0.012), O.OMBRE)
		for j in int((h - 3.5) / 1.75):
			m.boite(0, 2.8 + j * 1.75, 0.02, large, 0.09, 0.07, PISE_CLAIR * 0.8, PISE_CLAIR * 0.9, "R")
		fin()
		fin()


## Arc de porte habillé sur la face +Z : claveaux, piédroits, cadre, frise.
func parure(ouv: float, naissance: float, large: float, haut: float, z: float, une: Color, deux: Color, forme := 1.1) -> void:
	m.viser(MOYEN, &"pierre_taillee")
	pose(0, 0, z)
	m.claveaux(ouv, naissance, 0.7, 0.0, 0.1, O.PIERRE, O.GARANCE.lerp(O.PIERRE, 0.5), 13, forme)
	for c: float in [-1.0, 1.0]:
		for i in 5:
			m.boite(c * (ouv / 2.0 + 0.36), naissance * i / 5.0, 0.06, 0.7, naissance / 5.0, 0.16, O.PIERRE * (0.85 if i % 2 else 0.95), O.PIERRE, "BR")
		m.boite(c * (large / 2.0 - 0.2), 0, 0.1, 0.34, haut, 0.24, O.PIERRE * 0.85, O.PIERRE, "BR")
	m.boite(0, haut, 0.1, large, 0.32, 0.26, O.PIERRE, O.PIERRE, "R")
	o.zellige(-large / 2.0 + 0.5, large / 2.0 - 0.5, haut - 0.65, 0.01, 0.55, une, deux)
	fin()
