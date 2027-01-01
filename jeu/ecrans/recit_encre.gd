extends "res://ecrans/plume.gd"
## Une seule composition par changement de phrase. Repère centré sur l'écran.
var titre := ""
var texte := ""
var lignes: Array[String] = []
var options: Array = []
var selection := 0
var page: Array = []
var noms: Dictionary
var objectif := ""
var touche := ""
var fin := false
var bas_page := 0.0
var vertical := false

func _couper(phrase: String, corps: int, largeur: float) -> Array[String]:
	var resultat: Array[String] = []
	var en_cours := ""
	for mot in phrase.split(" "):
		var suite := mot if en_cours.is_empty() else en_cours+" "+mot
		if romain.get_string_size(suite,HORIZONTAL_ALIGNMENT_LEFT,-1,roundi(corps*facteur)).x>largeur:
			resultat.append(en_cours)
			en_cours = mot
		else:
			en_cours = suite
	resultat.append(en_cours)
	return resultat

var taille_phrase := 40
static var voile: GradientTexture2D
var haut := 0.0
const OMBRE_LETTRE := Color(.045,.024,.016,.95)

func _ready() -> void:
	if voile:
		return
	voile = GradientTexture2D.new()
	voile.gradient = Gradient.new()
	voile.gradient.offsets = PackedFloat32Array([0,.52,1])
	voile.gradient.colors = PackedColorArray([Color(.015,.016,.034,0),Color(.015,.016,.034,.44),Color(.015,.016,.034,.65)])
	voile.width = 2
	voile.height = 128
	voile.fill_to = Vector2.DOWN

func composer() -> void:
	taille_phrase = 40
	lignes = _couper(texte,taille_phrase,1400)
	while lignes.size()>2 and taille_phrase>28:
		taille_phrase -= 1
		lignes = _couper(texte,taille_phrase,1400)
	haut = 497-facteur*(44*options.size()+47*lignes.size())-27
	queue_redraw()

func _draw() -> void:
	if not page.is_empty():
		if vertical:
			draw_set_transform(Vector2(960,-1080))
		_tapis()
		if vertical:
			draw_set_transform(Vector2.ZERO)
		if page.front().has("preuve"):
			_preuves()
		else:
			_manuscrit(true)
	elif fin:
		medaillon(480,274,182)
		ecrire(titre,480,460,56,LAPIS,gras,690)
		filet(250,547,460)
		fleur(480,548,50)
		ecrire(texte,480,678,49,ROUGE,italique,690)
		fleur(480,891,54)
	else:
		if not objectif.is_empty():
			var largeur := minf(1140,gras.get_string_size(objectif,HORIZONTAL_ALIGNMENT_LEFT,-1,roundi(32*facteur)).x+136)
			_bande(-largeur/2,-465,largeur,70)
			fleur(-largeur/2+39,-430,37)
			ecrire(objectif,18,-430,32,CREME,gras,largeur-96)
		if not touche.is_empty():
			var niveau := 363.0 if texte.is_empty() else haut-68
			var largeur := clampf(gras.get_string_size(touche,HORIZONTAL_ALIGNMENT_LEFT,-1,roundi(30*facteur)).x+72,152,675)
			_bande(-largeur*.5,niveau-33,largeur,66)
			ecrire(touche,0,niveau,30,CLAIR,gras,largeur-42)
		if not texte.is_empty():
			_sous_titre()

func _bande(x: float, y: float, w: float, h: float) -> void:
	draw_rect(Rect2(x,y,w,h),Color(.043,.047,.076,.68))
	draw_line(Vector2(x,y),Vector2(x+w,y),OR,1.5,true)

func _lettres(mot: String, y: float, taille: int, couleur: Color, fonte: Font) -> void:
	var corps := roundi(taille*facteur)
	var l := fonte.get_string_size(mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps).x
	var origine := Vector2(roundf(-l*.5),roundf(y+base_encre(fonte,corps)))
	draw_string_outline(fonte,origine,mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps,5,OMBRE_LETTRE)
	draw_string(fonte,origine,mot,HORIZONTAL_ALIGNMENT_LEFT,-1,corps,couleur)

func _sous_titre() -> void:
	var demi := get_viewport_rect().size*.5/scale
	draw_texture_rect(voile,Rect2(-demi.x,haut-137,demi.x*2,demi.y-haut+137),false)
	_lettres(titre,haut,28,CLAIR,gras)
	var y := haut+42*facteur
	for ligne in lignes:
		_lettres(ligne,y,taille_phrase,CREME,romain)
		y += 47*facteur
	for i in options.size():
		var actif := i==selection
		var phrase: String = options[i].texte
		if actif:
			var bord := gras.get_string_size(phrase,HORIZONTAL_ALIGNMENT_LEFT,-1,roundi(35*facteur)).x*.5+36
			fleur(-bord,y,30)
			fleur(bord,y,30)
		_lettres(phrase,y,35,CLAIR if actif else CREME,gras if actif else romain)
		y += 44*facteur

## Le verso reprend le papier du recto. Aucun morceau de la vue du port ne subsiste.
func _tapis() -> void:
	draw_texture_rect_region(planche,Rect2(-960,0,960,1080),Rect2(836,0,836,941))
	var fond := Rect2(-851,115,742,850)
	draw_rect(fond,Color("142f4a"))
	draw_rect(fond,OR,false,6,true)
	draw_rect(fond.grow(-13),CLAIR,false,2,true)
	for j in range(-4,5):
		for i in range(-3,4):
			var p := Vector2(-480+96*i,540+91*j)
			var coin := PackedVector2Array([p+Vector2(0,-45),p+Vector2(48,0),p+Vector2(0,45),p+Vector2(-48,0),p+Vector2(0,-45)])
			draw_colored_polygon(coin.slice(0,4),Color("224859") if (i+j)%2==0 else Color("1c3851"))
			draw_polyline(coin,OR,1.6,true)
			fleur(p.x,p.y,34 if (i+j)%2==0 else 21)
	draw_circle(Vector2(-480,540),186,LAPIS)
	draw_arc(Vector2(-480,540),186,0,TAU,96,OR,5,true)
	medaillon(-480,540,325)

func _preuves() -> void:
	ecrire(titre,480,148,45,LAPIS,gras,720)
	filet(236,215,488)
	fleur(480,215,55)
	for i in page.size():
		var p: Dictionary = page[i]
		var y := 326+i*207
		if i==selection:
			fleur(94,y,45)
			fleur(866,y,45)
		ecrire(p.nom,480,y,31,LAPIS if i==selection else ROUGE,gras,694)
		filet(362,y+44,236)
		if p.prise:
			ecrire(p.preuve,480,y+102,28,ENCRE,romain,795)
	fleur(480,953,58)

func _manuscrit(peindre: bool) -> void:
	var y := 148.0
	var precedent := ""
	for phrase: Dictionary in page:
		if phrase.qui != precedent:
			y += 24
			if peindre:
				ecrire(noms[phrase.qui].nom,480,y,33,ROUGE,kufi,640)
			precedent = phrase.qui
			y += 68
		if phrase == page.front() and phrase.qui == "":
			if peindre:
				ecrire(phrase.texte,480,y,57,LAPIS,gras,695)
				filet(231,y+74,498)
				fleur(480,y+74,55)
			y += 163
		else:
			for ligne in _couper(phrase.texte,38,689):
				bas_page = y
				if peindre:
					ecrire(ligne,480,y,38,ENCRE,romain,689)
				y += 52*facteur
			y += 26
	if peindre:
		fleur(480,955,55)
