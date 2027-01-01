class_name Jour
## Palettes de la version Three.js (src/coeur/palettes.js) en lumière linéaire.

## heure ; zénith, milieu, horizon, soleil, lumière, ciel d'en haut, sol d'en bas, nuage, dessous des nuages ;
## force, ciel, brume, nappe basse, halo, exposant, étoiles.
const CLES: Array[Array] = [
	[0.0, 0x05080f, 0x0a0f1a, 0x131a27, 0x2c3a52, 0xb4c8ee, 0x7f97c4, 0x46454c, 0x1a2230, 0x080c14, 0.23, 0.085, 0.42, 0.05, 0.5, 9.0, 1.0],
	[4.6, 0x080d1a, 0x121a2c, 0x2a3144, 0x4d4a5c, 0xb4c8ee, 0x7f97c4, 0x46454c, 0x232b3c, 0x0d1220, 0.12, 0.09, 0.46, 0.12, 0.5, 7.0, 0.8],
	[5.6, 0x1f3052, 0x56678a, 0xb08c7c, 0xe08a58, 0xff9a5c, 0x8fa3cc, 0x6b5a58, 0xb48478, 0x4a5068, 0.12, 0.32, 0.5, 0.34, 0.9, 5.0, 0.1],
	[6.6, 0x35608f, 0x86a0ba, 0xdcbb98, 0xffbe7c, 0xffae6a, 0x9db6dc, 0x8a6c52, 0xffdcb8, 0x8f90a4, 4.0, 0.74, 0.46, 0.3, 1.1, 5.0, 0.0],
	[8.5, 0x2f6ba6, 0x7aa6c8, 0xcfd0c4, 0xffe4b8, 0xffdcae, 0xa4c0e6, 0x9c7f5c, 0xffffff, 0x9fabbd, 6.2, 0.98, 0.3, 0.08, 0.8, 5.0, 0.0],
	[12.0, 0x2865a6, 0x6a9dc8, 0xc2cfd2, 0xfff0d4, 0xfff0da, 0xacc6ea, 0xa58862, 0xffffff, 0xa6b2c2, 7.4, 1.12, 0.26, 0.0, 0.6, 5.0, 0.0],
	[15.0, 0x2c68a4, 0x769fc2, 0xd2cdb8, 0xffe6b8, 0xffe4b8, 0xa4bfe4, 0x9e8058, 0xfffaf0, 0xa0a8b6, 6.8, 1.0, 0.28, 0.0, 0.8, 5.0, 0.0],
	[16.6, 0x33618f, 0x8499a8, 0xdcc09a, 0xffc67c, 0xffc584, 0x94aed8, 0x8c6c4c, 0xffe6c4, 0x8c8e9e, 6.0, 0.98, 0.36, 0.03, 1.15, 4.5, 0.0],
	[17.4, 0x304f7c, 0x8c8a94, 0xdca878, 0xffa650, 0xffa35a, 0x949ec8, 0x80604a, 0xffc692, 0x6e6c82, 5.0, 0.98, 0.42, 0.06, 1.3, 4.0, 0.0],
	[18.1, 0x21355e, 0x665f78, 0xc08060, 0xff8142, 0xff8448, 0x9c94bc, 0x7a5a54, 0xe08a64, 0x40425c, 1.8, 1.0, 0.42, 0.08, 1.2, 4.0, 0.03],
	[18.9, 0x101b36, 0x323a56, 0x6c545c, 0xa06050, 0xc08a88, 0x8a90c0, 0x5c4c5a, 0x6a4e5c, 0x1c2236, 0.05, 0.66, 0.42, 0.08, 0.85, 5.0, 0.35],
	[19.5, 0x0b1326, 0x1f273e, 0x40394a, 0x685058, 0xb4b4d4, 0x7f94c4, 0x4e4854, 0x3c3648, 0x121828, 0.08, 0.38, 0.42, 0.07, 0.7, 6.0, 0.7],
	[20.2, 0x060a13, 0x0c1220, 0x181f2e, 0x323e56, 0xb4c8ee, 0x7f97c4, 0x46454c, 0x1c2434, 0x090d16, 0.22, 0.095, 0.42, 0.05, 0.55, 8.0, 1.0],
]
const TEINTES := 9
const NOMBRES := 7
const JOUR_DE := 5.3
const JOUR_A := 18.95
## À l'horizon seulement, arrêter l'allongement des ombres au seuil de tamiser() de clarte_calcul.js.
const HAUTEUR_MINI := 0.12
const PENTE_LUNE := 0.577

var zenith := Color.BLACK
var milieu := Color.BLACK
var horizon := Color.BLACK
var soleil := Color.BLACK
var astre := Color.BLACK
var ciel := Color.BLACK
var sol := Color.BLACK
var nuage := Color.BLACK
var dessous := Color.BLACK
var force := 0.0
var hemi := 0.0
## Par kilomètre.
var brume := 0.0
var nappe := 0.0
var halo := 0.0
var exposant := 5.0
var etoiles := 0.0
## 0 en plein jour, 1 en pleine nuit.
var nuit := 0.0

var _teintes := PackedColorArray()
var _nombres := PackedFloat32Array()


func _init() -> void:
	for cle in CLES:
		for c in TEINTES:
			_teintes.append(Color.hex((int(cle[1 + c]) << 8) | 0xff).srgb_to_linear())
		for c in NOMBRES:
			_nombres.append(float(cle[1 + TEINTES + c]))


func calculer(h: float) -> void:
	var i := 0
	while i < CLES.size() - 1 and float(CLES[i + 1][0]) <= h:
		i += 1
	var suite := (i + 1) % CLES.size()
	var de := float(CLES[i][0])
	var a := float(CLES[suite][0]) if suite > 0 else 24.0
	var t := clampf((h - de) / (a - de), 0.0, 1.0)
	zenith = _teinte(i, suite, 0, t)
	milieu = _teinte(i, suite, 1, t)
	horizon = _teinte(i, suite, 2, t)
	soleil = _teinte(i, suite, 3, t)
	astre = _teinte(i, suite, 4, t)
	ciel = _teinte(i, suite, 5, t)
	sol = _teinte(i, suite, 6, t)
	nuage = _teinte(i, suite, 7, t)
	dessous = _teinte(i, suite, 8, t)
	force = _nombre(i, suite, 0, t)
	hemi = _nombre(i, suite, 1, t)
	brume = _nombre(i, suite, 2, t)
	nappe = _nombre(i, suite, 3, t)
	halo = _nombre(i, suite, 4, t)
	exposant = _nombre(i, suite, 5, t)
	etoiles = _nombre(i, suite, 6, t)
	nuit = maxf(smoothstep(17.9, 19.4, h), 1.0 - smoothstep(4.9, 6.2, h))
	# La chaux et le sable absorbent surtout le bleu. Garder de la couleur
	# dans les ombres sans relever le niveau des lampes ni celui du ciel.
	astre = astre.lerp(Color(0.274, 0.462, 0.94), nuit)
	ciel = ciel.lerp(Color(0.14, 0.26, 0.59), nuit)
	sol = sol.lerp(Color(0.034, 0.057, 0.119), nuit)
	# Même raccord pour le paysage, les reflets et le bord inférieur du ciel.
	if h > 16.4 and h < 19.7:
		var soir := smoothstep(16.4, 17.7, h) * (1.0 - smoothstep(18.65, 19.7, h))
		var bleu := smoothstep(17.95, 18.96, h)
		horizon = horizon.lerp(Color(0.54, 0.303, 0.238).lerp(Color(0.065, 0.091, 0.191), bleu), soir)
		soleil = soleil.lerp(Color(1.18, 0.518, 0.117).lerp(Color(0.41, 0.115, 0.081), bleu), soir)


func _teinte(i: int, j: int, c: int, t: float) -> Color:
	return _teintes[i * TEINTES + c].lerp(_teintes[j * TEINTES + c], t)


func _nombre(i: int, j: int, c: int, t: float) -> float:
	return lerpf(_nombres[i * NOMBRES + c], _nombres[j * NOMBRES + c], t)


static func fait_jour(h: float) -> bool:
	return h > JOUR_DE and h < JOUR_A


## Vers le soleil : lever à l'est à six heures, midi au sud, coucher à dix-huit heures.
static func direction_soleil(h: float) -> Vector3:
	var a := (h - 6.0) / 12.0 * PI
	return Vector3(cos(a), sin(a) * 0.84, sin(a) * 0.54).normalized()


## La lune fait face au soleil, un peu décalée.
static func direction_lune(h: float) -> Vector3:
	return (direction_soleil(fposmod(h + 12.0, 24.0)) + Vector3(0.18, 0.0, 0.12)).normalized()


## Vers l'astre qui éclaire. `h` est l'heure de `Heure`.
static func direction_astre(h: float) -> Vector3:
	var d := direction_soleil(h) if fait_jour(h) else direction_lune(h)
	# Le soleil qui atteint les murs est celui du ciel et du calcul des rebonds. Le plancher
	# de 30° de ciel.js ramenait l'ombre de la Zitouna en deçà de la fontaine dès 17 h.
	if fait_jour(h):
		if d.y < HAUTEUR_MINI:
			d.y = HAUTEUR_MINI * Vector2(d.x, d.z).length() / sqrt(1.0 - HAUTEUR_MINI * HAUTEUR_MINI)
	else:
		d.y = maxf(d.y, PENTE_LUNE * Vector2(d.x, d.z).length())
	return d.normalized()


## Garder une palette en mémoire pour raccorder deux heures éloignées
## sans parcourir les heures intermédiaires ni relancer la météo.
func melanger(source: Jour, poids: float) -> void:
	zenith = zenith.lerp(source.zenith,poids)
	milieu = milieu.lerp(source.milieu,poids)
	horizon = horizon.lerp(source.horizon,poids)
	soleil = soleil.lerp(source.soleil,poids)
	astre = astre.lerp(source.astre,poids)
	ciel = ciel.lerp(source.ciel,poids)
	sol = sol.lerp(source.sol,poids)
	nuage = nuage.lerp(source.nuage,poids)
	dessous = dessous.lerp(source.dessous,poids)
	force = lerpf(force,source.force,poids)
	hemi = lerpf(hemi,source.hemi,poids)
	brume = lerpf(brume,source.brume,poids)
	nappe = lerpf(nappe,source.nappe,poids)
	halo = lerpf(halo,source.halo,poids)
	exposant = lerpf(exposant,source.exposant,poids)
	etoiles = lerpf(etoiles,source.etoiles,poids)
	nuit = lerpf(nuit,source.nuit,poids)
