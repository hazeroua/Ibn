extends Node
## Parcourt 24 heures sans fenêtre : `node outils/godot.mjs script res://lumiere/outils/journee.gd`.
## Imprime chaque heure, cherche les sauts entre deux minutes, compare nuit et crépuscule, et calcule les couleurs
## d'écran de quelques matières avec la formule AgX du moteur, recopiée ici : une estimation, pas une image.

const MATIERES: Dictionary[String, String] = {
	"chaux": "ede4d3", "ocre": "c98b4a", "terre": "a4623a", "pierre": "b9a489", "garance": "b5322d", "indigo": "2c3f8c",
	"olivier": "7c8b52", "peau claire": "c68f6c", "peau brune": "7a4a30",
}
const PEAUX: Array[String] = ["peau claire", "peau brune"]
const ETAPES := 5

var _rates := 0
## Étapes allées au bout : une erreur de script en arrête une sans prévenir.
var _faits := 0
var _scene: Lumiere


func _ready() -> void:
	_scene = (load("res://lumiere/lumiere.tscn") as PackedScene).instantiate() as Lumiere
	add_child(_scene)
	_scene.set_process(false)
	Heure.set_process(false)
	_heures()
	_minutes()
	_ecran()
	_ombre_immobile()
	_lampes()
	if _faits != ETAPES:
		_rates += 1
		printerr("ERREUR : %d étapes sur %d" % [_faits, ETAPES])
	print("journee : ", "tout passe" if _rates == 0 else "%d raté(s)" % _rates)
	get_tree().quit(1 if _rates else 0)


func _voir(quoi: String, bon: bool, valeur: Variant) -> void:
	print("%s %s (%s)" % ["oui " if bon else "ERREUR", quoi, valeur])
	_rates += int(not bon)


func _aller(h: float) -> void:
	Heure.regler(h)
	_scene._tout_refaire(Heure.heure)


static func _clarte(c: Color) -> float:
	return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722


## Lumière reçue par un sol plat, à l'ombre.
func _recu_ombre() -> Color:
	var j := _scene.jour
	var ciel := j.haut.lerp(j.horizon, 0.17).lerp(j.nuage, 0.12)
	return (j.ombre * j.ombre_force).lerp(ciel, Lumiere.PART_DU_CIEL)


## Et en pleine lumière.
func _recu(dir: Vector3) -> Color:
	return _recu_ombre() + _scene.jour.astre * (_scene.jour.force * maxf(dir.y, 0.0))


func _heures() -> void:
	print("heure  force  astre    ombre  teinte   brume/km  creux   clarté soleil / ombre  lampes")
	var a: DirectionalLight3D = _scene.get_node("Astre")
	var e: Environment = (_scene.get_node("Air") as WorldEnvironment).environment
	for h in 24:
		_aller(float(h))
		print("%4d   %.2f   #%s  %.3f  #%s  %.3f #%s %.3f   %.3f / %.3f  %.2f" % [h, a.light_energy,
			a.light_color.to_html(false), e.ambient_light_energy, e.ambient_light_color.to_html(false),
			e.fog_density * 1000.0, e.fog_light_color.to_html(false), e.fog_height_density,
			_clarte(_recu(_scene.direction)), _clarte(_recu_ombre()), _scene.jour.lampes])
	_faits += 1


func _minutes() -> void:
	var j := _scene.jour
	var pire := 0.0
	var quand := 0.0
	var pire_teinte := 0.0
	var nuit := 0.0
	var crepuscule := INF
	var bascule := 0.0
	var avant := -1.0
	var teinte_avant := Color.BLACK
	var jour_avant := false
	for m in 1441:
		var h := fposmod(m / 60.0, 24.0)
		Heure.regler(h)
		j.calculer(h)
		var c := _clarte(_recu(Jour.direction_astre(h)))
		var t := j.horizon
		if avant >= 0.0:
			# Écart relatif, avec un plancher : un saut dans le noir ne se voit pas.
			var saut := absf(c - avant) / maxf(avant, 0.04)
			if saut > pire:
				pire = saut
				quand = h
			pire_teinte = maxf(pire_teinte, (absf(t.r - teinte_avant.r) + absf(t.g - teinte_avant.g) + absf(t.b - teinte_avant.b)) / 3.0)
			if Jour.fait_jour(h) != jour_avant:
				bascule = maxf(bascule, j.force)
		avant = c
		teinte_avant = t
		jour_avant = Jour.fait_jour(h)
		if h >= 20.6 or h <= 4.4:
			nuit = maxf(nuit, c)
		if h >= 18.6 and h <= 18.9:
			crepuscule = minf(crepuscule, c)
	_voir("pas de saut entre deux minutes, le pire à %.2f h" % quand, pire < 0.08, "%.1f %%" % (pire * 100.0))
	_voir("horizon sans saut", pire_teinte < 0.03, "%.4f" % pire_teinte)
	_voir("nuit plus sombre que le crépuscule", nuit < crepuscule, "%.3f < %.3f" % [nuit, crepuscule])
	_voir("lumière franche éteinte quand la lune remplace le soleil", bascule < 0.004, bascule)
	_faits += 1


func _ecran() -> void:
	for h: float in [6.7, 12.5, 17.5, 18.8, 23.0]:
		_aller(h)
		var clair := _recu(_scene.direction)
		var noir := _recu_ombre()
		var ligne := "écran à %.1f h, soleil/ombre :" % h
		for nom in MATIERES:
			var a := Color(MATIERES[nom]).srgb_to_linear()
			ligne += " %s %s/%s" % [nom, _film(a * clair, 1).to_html(false), _film(a * noir, 1).to_html(false)]
		print(ligne, " | ciel ", _film(_scene.jour.haut, 1).to_html(false), " horizon ", _film(_scene.jour.horizon, 1).to_html(false))
	_aller(12.5)
	var midi := _recu(_scene.direction)
	for choix in 3:
		var chaux := _film(Color(MATIERES["chaux"]).srgb_to_linear() * midi, choix)
		_voir("chaux de midi non brûlée, choix %d" % choix, maxf(chaux.r, chaux.g) < 0.985, chaux.to_html(false))
		for nom in PEAUX:
			var d := Color(MATIERES[nom])
			var p := _film(d.srgb_to_linear() * midi, choix)
			_voir("%s, choix %d" % [nom, choix], p.s < d.s + 0.10 and absf(p.h - d.h) * 360.0 < 12.0,
				"#%s, vif %.2f pour %.2f, teinte %.0f pour %.0f" % [p.to_html(false), p.s, d.s, p.h * 360.0, d.h * 360.0])
	_faits += 1


## AgX tel que le moteur le calcule, puis notre table.
func _film(c: Color, choix: int) -> Color:
	var k: float = Lumiere.CONTRASTES[choix]
	var r := _courbe(c.r * 0.544815 + c.g * 0.373787 + c.b * 0.081398, k)
	var v := _courbe(c.r * 0.140417 + c.g * 0.754138 + c.b * 0.105445, k)
	var b := _courbe(c.r * 0.088810 + c.g * 0.178872 + c.b * 0.732318, k)
	var s := Color(
		r * 1.964887 - v * 0.855988 - b * 0.108899,
		-r * 0.299313 + v * 1.326398 - b * 0.027085,
		-r * 0.164353 - v * 0.238184 + b * 1.402537).clamp().linear_to_srgb()
	return Etalonnage.etalonner(s, choix).clamp()


static func _courbe(x: float, contraste: float) -> float:
	const PIVOT := 0.1841865
	const HAUT := 1.0 - PIVOT
	var p := pow(PIVOT, contraste)
	var a := (1.0 / PIVOT - 1.0) * p
	if x < PIVOT:
		var t := pow(maxf(x, 0.0), contraste)
		return t / (t + a)
	var pente := contraste * pow(PIVOT, contraste - 1.0) * a / ((p + a) * (p + a))
	var w := pow(Lumiere.BLANC - PIVOT, 2.0) / HAUT * pente
	var s := (x - PIVOT) * pente
	return minf(s * (1.0 + (x - PIVOT) / w) / (1.0 + s / HAUT) + PIVOT, 1.0)


## Quinze minutes de jeu sans bouger : l'ombre ne change que lorsqu'elle est effacée.
func _ombre_immobile() -> void:
	_aller(11.0)
	var astre: DirectionalLight3D = _scene.get_node("Astre")
	var avant := astre.basis
	var temps := 0.0
	var dernier := 0.0
	var court := INF
	var changements := 0
	var vus := 0
	const D := 1.0 / 30.0
	for i in 900 * 30:
		Heure._process(D)
		_scene._process(D)
		temps += D
		if astre.basis != avant:
			changements += 1
			vus += int(astre.shadow_opacity > 0.01)
			court = minf(court, temps - dernier)
			dernier = temps
			avant = astre.basis
	_voir("ombre immobile entre deux pas", changements > 0 and vus == 0 and court >= Lumiere.PAS,
		"%d pas en 900 s, %d vus, %.0f s au moins entre deux" % [changements, vus, court])
	_faits += 1


func _lampes() -> void:
	for i in 60:
		var m := Marker3D.new()
		m.position = Vector3(i * 6.0, 15.0, 0.0)
		m.add_to_group(&"lampe")
		_scene.add_child(m)
	_aller(22.0)
	var l: Lampes = _scene.get_node("Lampes")
	l.recenser()
	for i in 60:
		l._process(1.0 / 30.0)
	_voir("huit lampes, pas plus", l.allumees() == Lampes.NOMBRE, l.allumees())
	var debut := Time.get_ticks_usec()
	for i in 600:
		l._process(1.0 / 30.0)
		_scene._process(1.0 / 30.0)
	print("scripts de lumière : %.3f ms par image" % ((Time.get_ticks_usec() - debut) / 600000.0))
	_aller(12.0)
	l._process(0.03)
	_voir("lampes éteintes à midi", l.allumees() == 0, l.allumees())
	_faits += 1
