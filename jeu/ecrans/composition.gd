extends "res://ecrans/plume.gd"
## Les filets des deux pages restent fixes pendant que l'encre se dépose.

enum Page { CHARGEMENT, TITRE, REGLAGES, PAUSE, COMMANDES }
const GESTES := ["Se déplacer", "Caméra", "Courir", "Sauter", "Monter / descendre",
	"Siffler Barq", "S’asseoir / se lever", "Heure et prière", "Carte", "Pause"]
const CLAVIER := ["Flèches", "Souris", "Maj", "Espace", "F", "H", "C", "V", "M", "Échap"]
const MANETTE := ["Stick G", "Stick D", "RT / L3", "A", "Y", "Croix haut", "B", "LB", "Select", "Menu"]
var page := Page.CHARGEMENT
var marge := false
var centre := 480.0
var selection := 0
var chapitre := "Tunis"
var part := 0.0
var choix: Array[String] = []
var valeurs: Array[String] = []
var manette := false
var _encrage := ShaderMaterial.new()
var _sechage: Tween


func _ready() -> void:
	_encrage.shader = preload("res://ecrans/encre.gdshader")
	material = _encrage


func deposer(delai: float) -> void:
	if _sechage:
		_sechage.kill()
	_encrage.set_shader_parameter(&"depot", 0.0)
	_sechage = create_tween()
	_sechage.tween_property(_encrage, "shader_parameter/depot", 1.0, 0.42).set_delay(delai)


func ligne(i: int) -> float:
	match page:
		Page.REGLAGES:
			if i >= valeurs.size():
				return 875.0 if i == valeurs.size() else 972.0
			return 191.0 + 61.0*i + (18 if i >= 5 else 0) + (18 if i >= 7 else 0)
		Page.COMMANDES:
			return 955.0
		Page.PAUSE:
			return 604.0 + i*77.0 if choix.size()>4 else 609.0 + i*94.0
	return 601.0 + i*96.0 + (4-choix.size())*(28.0+i*19.0)


func _draw() -> void:
	match page:
		Page.CHARGEMENT, Page.TITRE:
			medaillon(centre, 198, 259)
			ecrire("Ibn", centre, 407, 167, LAPIS, gras, 460, false)
			ecrire("T U N I S   ·   1 3 4 7", centre, 511, 34, ROUGE, chiffres, 500, false)
			if page == Page.CHARGEMENT:
				_charger()
				return
		Page.PAUSE:
			_pause()
			signet(centre+241)
		Page.REGLAGES:
			_entete("Réglages")
			if not valeurs.is_empty() and valeurs[0] in ["Très belle","Ultra"]:
				ecrire("Carte graphique puissante recommandée", centre, 831, 27, ROUGE, italique, 600, false)
			for i in [4,6]:
				filet(centre-252, ligne(i)+39, 504)
		Page.COMMANDES:
			_entete("Commandes")
			_commandes()
	for i in choix.size():
		if page == Page.REGLAGES and i < valeurs.size():
			_reglage(i)
		else:
			_action(i)
	if page == Page.TITRE or page == Page.PAUSE:
		_legende()


func _charger() -> void:
	var x := centre-269.0
	ecrire(chapitre+"…", centre, 702, 72, ENCRE, italique)
	filet(x, 805, 538)
	draw_line(Vector2(x,805), Vector2(x+538*part,805), ROUGE, 7)
	fleur(x+538*part, 805, 58)
	ecrire("%d %%" % roundi(part*100), centre, 906, 47, LAPIS, chiffres)


func _entete(titre: String) -> void:
	var l := ecrire(titre, centre, 108, 78, LAPIS, gras, 436, false)
	for sens: int in [-1,1]:
		var x := centre+sens*(l/2+40)
		filet(x,109,sens*(274-l/2))
		fleur(x,109,40)


func _pause() -> void:
	var cadre := Rect2(centre-258, 82, 516, 248)
	draw_rect(cadre.grow(10), LAPIS)
	draw_rect(cadre.grow(6), OR)
	draw_texture_rect_region(planche, cadre, VUE)
	ecrire(cadran(Heure.heure), centre, 399, 58, LAPIS, chiffres, 498)
	ecrire("Prochaine prière", centre, 467, 43, ENCRE, italique)
	ecrire(prochaine(), centre, 523, 36, LAPIS, chiffres, 530)


func _action(i: int) -> void:
	var y := ligne(i)
	var actif := selection == i
	var retour := choix[i] == "Retour"
	var corps := 68 if actif else 61
	if retour:
		corps = 53
		_touche("B" if manette else "Échap", centre-86*facteur, y, 24*facteur)
		ecrire("Retour", centre+71*facteur, y, corps, ROUGE if actif else ENCRE, gras)
		if actif:
			fleur(centre-197*facteur,y,46)
			fleur(centre+197*facteur,y,46)
		return
	if page == Page.PAUSE and choix.size()>4:
		corps = 59 if actif else 54
	if page == Page.REGLAGES:
		corps = 62 if actif else 55
	var l := ecrire(choix[i], centre, y, corps, ROUGE if actif else ENCRE,
			gras if actif else romain, 437 if marge else 511)
	if actif:
		for sens: int in [-1, 1]:
			var x := centre + sens*(l*0.5+42)
			filet(x, y, sens*61.0)
			fleur(x, y, 50)


func axe_valeur() -> float:
	return centre + (149.0 if marge else 174.0)


func _reglage(i: int) -> void:
	var y := ligne(i)
	var actif := selection == i
	var x := axe_valeur()
	var bord := 276.0 if marge else 315.0
	var demi := bord-(x-centre)
	var nombre := valeurs[i].ends_with("%")
	ecrire(choix[i], centre-bord, y, 42 if i==1 else 49, ROUGE if actif else ENCRE, romain,
		bord+x-centre-demi-20, true, true)
	ecrire(valeurs[i], x, y, 37 if nombre else 50, ROUGE if actif else LAPIS,
		chiffres if nombre else gras, 2*demi-51)
	if actif:
		for sens: int in [-1,1]:
			var pointe := Vector2(x+sens*(demi-4),y)
			draw_polyline(PackedVector2Array([pointe+Vector2(-sens*10,-12), pointe,
				pointe+Vector2(-sens*10,12)]), ROUGE,4,true)
		fleur(centre-bord-31,y,34)


func _commandes() -> void:
	var bord := 288.0 if marge else 325.0
	var x := centre+bord-79
	var c := x-174
	ecrire("Clavier", c, 205, 40, ROUGE, gras, 155)
	ecrire("Manette", x, 205, 40, ROUGE, gras, 155)
	filet(centre-bord, 242, 2*bord)
	for i in GESTES.size():
		var y := 284.0+i*65.0
		ecrire(GESTES[i], centre-bord, y, 43, ENCRE, romain, 2*bord-340, true, true)
		ecrire(CLAVIER[i], c, y, 32, LAPIS, kufi, 145)
		ecrire(MANETTE[i], x, y, 32, LAPIS, kufi, 158)


func _touche(mot: String, x: float, y: float, rayon: float) -> void:
	if mot.length() == 1:
		draw_circle(Vector2(x,y), rayon, LAPIS, false, 2.4, true)
	else:
		draw_rect(Rect2(x-rayon*2.35, y-rayon, rayon*4.7, rayon*2), LAPIS, false, 2.4, true)
	ecrire(mot, x, y, 29, LAPIS, chiffres, 4.12*rayon)


func _legende() -> void:
	var k := minf(1.17, facteur)
	_touche("A" if manette else "Entrée", centre-(65 if manette else 68)*k, 981, 25*k)
	ecrire("Choisir", centre+(38 if manette else 67)*k, 981, 34, LAPIS, kufi, 167)
