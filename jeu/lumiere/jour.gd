class_name Jour
extends RefCounted
## Les couleurs d'une journée : un seul tableau, mélangé selon l'heure. Tout ce qui se règle à l'œil est ici.

## Une ligne par moment. Entre deux lignes, le passage est doux (pente nulle sur chaque ligne).
##  astre, force : lumière franche, soleil puis lune (la force tombe à 0 quand l'un remplace l'autre)
##  haut, horizon, sol, x ciel : le dôme et la clarté qu'il renvoie ; sol = ce que la terre renvoie d'en bas
##  lueur, x : halo autour de l'astre
##  ombre, x : couleur et force de la lumière sans direction, donc des coins à l'ombre
##  nuage : le côté éclairé   brume : par mètre   creux : brume des bas-fonds   étoiles, lampes : 0 à 1
const CLES: Array[Array] = [
	# heure  astre     force  haut      horizon   sol       x ciel  lueur     x     ombre     x      nuage     brume    creux  étoiles lampes
	[0.0,  "9db8f0", 0.15, "10204c", "24386a", "141a2c", 0.60, "8fa8e0", 0.05, "6f88c8", 0.240, "3a4a78", 0.00022, 0.006, 1.0, 1.0],
	[4.4,  "9db8f0", 0.15, "10204c", "263a6c", "141a2c", 0.60, "8fa8e0", 0.05, "6f88c8", 0.240, "3a4a78", 0.00030, 0.010, 1.0, 1.0],
	[5.1,  "c4b4e0", 0.00, "1f3a78", "c07a78", "2a2838", 0.55, "ff9a70", 0.10, "7f88c0", 0.300, "8a6a90", 0.00045, 0.016, 0.45, 1.0],
	[5.9,  "ffa070", 0.00, "3a68b4", "f2a986", "4a3a38", 0.70, "ff9a5c", 0.45, "a098b8", 0.400, "f0a090", 0.00055, 0.018, 0.0, 0.7],
	[6.7,  "ffb27a", 1.30, "3f7cc8", "f6c79c", "8a6a50", 0.85, "ffb070", 0.60, "b4a8b4", 0.320, "ffd0a8", 0.00050, 0.014, 0.0, 0.0],
	[8.5,  "ffdcb0", 2.05, "3578cc", "b8d6ec", "a88460", 1.00, "ffe0b0", 0.45, "c8b8b0", 0.360, "fff2e0", 0.00036, 0.006, 0.0, 0.0],
	[12.4, "fff0d8", 2.20, "2a6cc8", "a4cdec", "b89068", 1.08, "fff0d0", 0.35, "ccbcb0", 0.400, "ffffff", 0.00028, 0.000, 0.0, 0.0],
	[15.5, "ffe4b8", 2.20, "2e6fc6", "b4d2e6", "b48a60", 1.04, "ffe4b0", 0.45, "ccb8ac", 0.370, "fff4e4", 0.00030, 0.000, 0.0, 0.0],
	[17.3, "ffbe78", 2.15, "3a70c0", "f0c890", "a47448", 0.92, "ffb868", 0.75, "c4a8a8", 0.290, "ffd8a4", 0.00040, 0.004, 0.0, 0.0],
	[18.2, "ff9450", 1.10, "36589c", "f8a468", "6e4a3c", 0.78, "ff8c48", 0.80, "a890b0", 0.360, "ffa070", 0.00045, 0.008, 0.0, 0.45],
	[18.8, "ff7c48", 0.00, "2b4384", "e07c68", "3c3040", 0.62, "ff7848", 0.40, "8c84b8", 0.700, "c87080", 0.00042, 0.010, 0.10, 1.0],
	[19.4, "9db8f0", 0.00, "1a2f66", "6c5488", "20202f", 0.62, "c07890", 0.10, "7884c0", 0.360, "54507c", 0.00032, 0.009, 0.60, 1.0],
	[20.6, "9db8f0", 0.15, "10204c", "263a6c", "141a2c", 0.60, "8fa8e0", 0.05, "6f88c8", 0.240, "3a4a78", 0.00024, 0.006, 1.0, 1.0],
	[24.0, "9db8f0", 0.15, "10204c", "24386a", "141a2c", 0.60, "8fa8e0", 0.05, "6f88c8", 0.240, "3a4a78", 0.00022, 0.006, 1.0, 1.0],
]
## Entre ces deux heures, l'astre qui éclaire est le soleil ; la bascule se fait quand la force vaut 0.
const JOUR_DE := 5.5
const JOUR_A := 19.1
## Plus bas que cela, les ombres n'en finiraient plus : l'astre éclaire toujours d'au moins cette hauteur.
const PLUS_BAS_SOLEIL := 0.14
const PLUS_BAS_LUNE := 0.5
const PAR_LIGNE_TEINTES := 7
const PAR_LIGNE_NOMBRES := 6

# Couleurs linéaires, déjà multipliées par leur force (sauf `astre` et `ombre`).
var astre := Color.WHITE
var force := 0.0
var haut := Color.BLACK
var horizon := Color.BLACK
var sol := Color.BLACK
var lueur := Color.BLACK
var nuage := Color.BLACK
var ombre := Color.WHITE
var ombre_force := 0.0
var brume := 0.0
var creux := 0.0
var etoiles := 0.0
var lampes := 0.0

var _heures := PackedFloat32Array()
var _teintes := PackedColorArray()
var _nombres := PackedFloat32Array()


func _init() -> void:
	for l: Array in CLES:
		var ciel: float = l[6]
		_heures.append(l[0])
		_ranger(l[1], 1.0)
		_ranger(l[3], ciel)
		_ranger(l[4], ciel)
		_ranger(l[5], ciel)
		_ranger(l[7], l[8])
		_ranger(l[11], ciel)
		_ranger(l[9], 1.0)
		for c: int in [2, 10, 12, 13, 14, 15]:
			_nombres.append(l[c])
	calculer(12.0)


func _ranger(hexa: String, fois: float) -> void:
	_teintes.append(Color(hexa).srgb_to_linear() * fois)


func calculer(h: float) -> void:
	h = fposmod(h, 24.0)
	var i := 0
	while i < _heures.size() - 2 and h >= _heures[i + 1]:
		i += 1
	var t := smoothstep(_heures[i], _heures[i + 1], h)
	astre = _teinte(i, 0, t)
	haut = _teinte(i, 1, t)
	horizon = _teinte(i, 2, t)
	sol = _teinte(i, 3, t)
	lueur = _teinte(i, 4, t)
	nuage = _teinte(i, 5, t)
	ombre = _teinte(i, 6, t)
	force = _nombre(i, 0, t)
	ombre_force = _nombre(i, 1, t)
	brume = _nombre(i, 2, t)
	creux = _nombre(i, 3, t)
	etoiles = _nombre(i, 4, t)
	lampes = _nombre(i, 5, t)


func _teinte(i: int, c: int, t: float) -> Color:
	var k := i * PAR_LIGNE_TEINTES + c
	return _teintes[k].lerp(_teintes[k + PAR_LIGNE_TEINTES], t)


func _nombre(i: int, c: int, t: float) -> float:
	var k := i * PAR_LIGNE_NOMBRES + c
	return lerpf(_nombres[k], _nombres[k + PAR_LIGNE_NOMBRES], t)


static func fait_jour(h: float) -> bool:
	return h >= JOUR_DE and h < JOUR_A


## La lune se lève quand le soleil se couche, et passe au sud.
static func direction_lune(h: float) -> Vector3:
	var a := fposmod(h - Heure.COUCHER, 24.0) / (24.0 - Heure.COUCHER + Heure.LEVER) * PI
	return Vector3(cos(a), 0.82 * sin(a), 0.57 * sin(a)).normalized()


## Vers l'astre qui éclaire. `h` est l'heure de `Heure`.
static func direction_astre(h: float) -> Vector3:
	var de_jour := fait_jour(h)
	var d := Heure.direction_soleil() if de_jour else direction_lune(h)
	d.y = maxf(d.y, PLUS_BAS_SOLEIL if de_jour else PLUS_BAS_LUNE)
	return d.normalized()
