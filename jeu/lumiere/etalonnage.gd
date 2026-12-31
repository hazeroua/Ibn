class_name Etalonnage
## Dernière touche sur l'image : une table de couleurs par choix du joueur, fabriquée par outils/fabriquer_lumiere.gd.
## Les couleurs sourdes gagnent en éclat ; les peaux, les murs et ce qui est déjà vif sont ménagés.

const FICHIER := "res://lumiere/etalonnage.res"
const COTE := 32
## Éclat et contraste de chaque choix : naturelles, franches, éclatantes.
const ECLAT: Array[float] = [0.08, 0.36, 0.62]
const CONTRASTE: Array[float] = [0.0, 0.10, 0.16]

static var _tables: Array[ImageTexture3D] = [null, null, null]


static func table(choix: int) -> ImageTexture3D:
	if _tables[choix] == null:
		var tout := load(FICHIER) as Image
		var tranches: Array[Image] = []
		for b in COTE:
			tranches.append(tout.get_region(Rect2i(b * COTE, choix * COTE, COTE, COTE)))
		var t := ImageTexture3D.new()
		t.create(tout.get_format(), COTE, COTE, COTE, false, tranches)
		_tables[choix] = t
	return _tables[choix]


## Couleur d'écran vers couleur d'écran.
static func etalonner(c: Color, choix: int) -> Color:
	var fort := maxf(c.r, maxf(c.g, c.b))
	if fort <= 0.0:
		return c
	var vif := (fort - minf(c.r, minf(c.g, c.b))) / fort
	var teinte := c.h * 360.0
	var peau := smoothstep(2.0, 14.0, teinte) * (1.0 - smoothstep(42.0, 58.0, teinte))
	var gain := ECLAT[choix] * (0.35 + 0.65 * smoothstep(0.04, 0.28, vif)) * (1.0 - 0.6 * vif)
	gain *= (1.0 - 0.92 * peau) * (1.0 - smoothstep(0.86, 1.0, fort))
	var gris := c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722
	# Courbe en S sur la clarté seule : elle creuse les ombres sans toucher aux deux bouts.
	var g := gris + CONTRASTE[choix] * gris * (1.0 - gris) * (2.0 * gris - 0.9)
	var k := g / gris
	var vive := Color(_loin(c.r * k, g, gain), _loin(c.g * k, g, gain), _loin(c.b * k, g, gain))
	return _rentrer(vive, g)


static func _loin(v: float, g: float, gain: float) -> float:
	return g + (v - g) * (1.0 + gain)


## Trop vif pour l'écran : on rapproche du gris de même clarté, sans changer la teinte.
static func _rentrer(c: Color, g: float) -> Color:
	var t := 1.0
	for v: float in [c.r, c.g, c.b]:
		if v > 1.0:
			t = minf(t, (1.0 - g) / (v - g))
		elif v < 0.0:
			t = minf(t, g / (g - v))
	return Color(_loin(c.r, g, t - 1.0), _loin(c.g, g, t - 1.0), _loin(c.b, g, t - 1.0))
