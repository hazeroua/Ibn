extends Node2D
## Toutes les mesures sont en unités du canevas 1920 × 1080.

const LAPIS := Color("103653")
const ENCRE := Color("381e16")
const ROUGE := Color("942616")
const OR := Color("c48c39")
const CLAIR := Color("ffe4a0")
const CREME := Color("fff0cc")
const OMBRE := Color(0.09, 0.039, 0.02, 0.46)
const SCEAU := Rect2(0, 0, 640, 640)
const FLEUR := Rect2(0, 880, 128, 128)
const RUBAN := Rect2(665, 2, 350, 488)
const BANDE := Rect2(0, 672, 1024, 192)
const VUE := Rect2(127, 151, 601, 294)
const FORMAT := [1.0, 1.13, 1.26]
const TAILLES := ["Normale", "Grande", "Très grande"]

const romain := preload("res://ecrans/polices/amiri-latin-400-normal.woff2")
const gras := preload("res://ecrans/polices/amiri-latin-700-normal.woff2")
const italique := preload("res://ecrans/polices/amiri-latin-400-italic.woff2")
const arabe := preload("res://ecrans/polices/amiri-arabic-400-normal.woff2")
const kufi := preload("res://ecrans/polices/reem-kufi-latin-400-normal.woff2")
const chiffres := preload("res://ecrans/polices/reem-kufi-latin-600-normal.woff2")
const planche := preload("res://ecrans/tunis.png")
const motifs := preload("res://ecrans/ornements.png")
var facteur := 1.0


func preparer() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS


static func base_encre(fonte: Font, taille: int) -> float:
	# La ligne d'Amiri réserve beaucoup d'espace aux voyelles hautes et basses.
	# On centre les capitales latines et l'empreinte du mot arabe sur leur axe.
	if fonte == arabe:
		return taille*0.22
	return taille*(0.35 if fonte == chiffres or fonte == kufi else 0.31)


func ecrire(mot: String, x: float, y: float, corps: float, teinte: Color, fonte: Font,
		limite := 660.0, agrandir := true, gauche := false) -> float:
	var taille := roundi(corps * (facteur if agrandir else 1.0))
	var largeur := fonte.get_string_size(mot, HORIZONTAL_ALIGNMENT_LEFT, -1, taille).x
	if largeur > limite:
		taille = floori(taille * limite / largeur)
		largeur = fonte.get_string_size(mot, HORIZONTAL_ALIGNMENT_LEFT, -1, taille).x
	var base := y + base_encre(fonte, taille)
	draw_string(fonte, Vector2(roundf(x if gauche else x - largeur * 0.5), roundf(base)), mot,
		HORIZONTAL_ALIGNMENT_LEFT, -1, taille, teinte)
	return largeur


func motif(zone: Rect2, x: float, y: float, l: float, h: float, ombre := false) -> void:
	var cadre := Rect2(x - l * 0.5, y - h * 0.5, l, h)
	if ombre:
		var dessous := cadre
		dessous.position += Vector2(3, 5)
		draw_texture_rect_region(motifs, dessous, zone, OMBRE)
	draw_texture_rect_region(motifs, cadre, zone)


func fleur(x: float, y: float, diametre := 46.0) -> void:
	motif(FLEUR, x, y, diametre, diametre)


func filet(x: float, y: float, longueur: float) -> void:
	draw_line(Vector2(x,y), Vector2(x+longueur,y), OR, 3.0, true)
	draw_line(Vector2(x,y+2), Vector2(x+longueur,y+2), CLAIR, 1.0, true)


func medaillon(x: float, y: float, d: float) -> void:
	motif(SCEAU, x, y, d, d)
	# L'alif est isolé, le bâ’ et le nûn sont composés ensemble par le moteur.
	ecrire("ابن", x, y, d*0.34, CLAIR, arabe, d*0.39, false)


func signet(x: float) -> void:
	motif(RUBAN, x, 82, 72, 179, true)
	fleur(x, 87, 54)


static func cadran(h: float) -> String:
	var minutes := floori(h*60.0 + 0.00001) % 1440
	return "%d h %02d" % [minutes / 60, minutes % 60]


static func prochaine() -> String:
	for nom: StringName in Heure.PRIERES:
		if Heure.heure < Heure.PRIERES[nom]:
			return String(nom).capitalize() + "  ·  " + cadran(Heure.PRIERES[nom])
	return "Fajr  ·  " + cadran(Heure.PRIERES[&"fajr"])
