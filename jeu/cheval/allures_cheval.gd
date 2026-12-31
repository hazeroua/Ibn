class_name AlluresCheval
## Les allures de Barq en chiffres, communes à la fabrication des mouvements et au jeu.
## Une allure est un cycle de durée 1. Entre deux lignes tout se fond, dans le jeu comme ici : sabots, corps et selle restent d'accord.

enum { VITESSE, FOULEE, APPUI, POSER_PD, POSER_AG, POSER_AD, LEVEE_ANT, LEVEE_POST, BOND1, BOND2, TANGAGE, ROULIS, DOS, HOCHE }

## Foulée en mètres par cycle ; appui : part du cycle au sol ; posers : le postérieur gauche ouvre le cycle.
## Piège du moteur : dans une constante, ces lignes ne seraient pas converties et se liraient toutes à zéro.
## Pas à quatre temps, trot par diagonales, galop à quatre temps avec un envol.
static var LIGNES: Array[PackedFloat32Array] = [
	PackedFloat32Array([0.8, 0.95, 0.66, 0.5, 0.25, 0.75, 0.07, 0.06, 0.0, 0.006, 0.004, 0.02, 0.0, 0.03]),
	PackedFloat32Array([1.7, 1.38, 0.6, 0.5, 0.25, 0.75, 0.1, 0.085, 0.0, 0.01, 0.006, 0.026, 0.0, 0.05]),
	PackedFloat32Array([2.3, 1.65, 0.52, 0.5, 0.29, 0.79, 0.13, 0.1, 0.0, 0.014, 0.006, 0.022, 0.0, 0.04]),
	PackedFloat32Array([3.0, 1.9, 0.43, 0.5, 0.42, 0.92, 0.17, 0.12, 0.0, 0.018, 0.004, 0.014, 0.0, 0.02]),
	PackedFloat32Array([4.0, 2.35, 0.35, 0.5, 0.5, 1.0, 0.2, 0.14, 0.0, 0.022, 0.0, 0.01, 0.0, 0.015]),
	PackedFloat32Array([5.2, 2.75, 0.31, 0.42, 0.44, 0.86, 0.22, 0.16, 0.012, 0.012, 0.016, 0.008, 0.04, 0.03]),
	PackedFloat32Array([6.5, 3.25, 0.262, 0.32, 0.38, 0.68, 0.24, 0.18, 0.034, 0.0, 0.04, 0.006, 0.08, 0.05]),
	PackedFloat32Array([9.0, 4.3, 0.195, 0.15, 0.4, 0.55, 0.28, 0.2, 0.055, 0.0, 0.06, 0.0, 0.12, 0.06]),
	PackedFloat32Array([10.5, 4.85, 0.172, 0.145, 0.41, 0.555, 0.29, 0.21, 0.054, 0.0, 0.062, 0.0, 0.135, 0.065]),
	PackedFloat32Array([12.0, 5.4, 0.155, 0.14, 0.42, 0.56, 0.3, 0.22, 0.052, 0.0, 0.064, 0.0, 0.15, 0.07]),
]
## Tous les membres un peu fléchis dès qu'il avance.
const BAISSE := 0.056


## Rang de la ligne juste sous cette vitesse, et part de la suivante : Vector2(rang, part).
static func situer(v: float) -> Vector2:
	for i in range(1, LIGNES.size()):
		if v <= LIGNES[i][VITESSE] or i == LIGNES.size() - 1:
			return Vector2(i - 1, clampf((v - LIGNES[i - 1][VITESSE]) / (LIGNES[i][VITESSE] - LIGNES[i - 1][VITESSE]), 0.0, 1.0))
	return Vector2.ZERO


static func lire(v: float, quoi: int) -> float:
	var s := situer(v)
	return lerpf(LIGNES[int(s.x)][quoi], LIGNES[int(s.x) + 1][quoi], s.y)


## Part de mouvement : sous la première allure, le cheval fait des pas plus courts plutôt que plus lents.
static func allant(v: float) -> float:
	return clampf(v / LIGNES[0][VITESSE], 0.0, 1.0)


## Cycles par seconde pour que le sabot au sol recule exactement à la vitesse du cheval.
static func cadence(v: float) -> float:
	return LIGNES[0][VITESSE] / LIGNES[0][FOULEE] if v < LIGNES[0][VITESSE] else v / lire(v, FOULEE)


static func instant_poser(ligne: PackedFloat32Array, membre: int) -> float:
	match membre:
		0: return ligne[POSER_AG]
		1: return ligne[POSER_AD]
		2: return 0.0
		_: return ligne[POSER_PD]


## Balancement du corps : hauteur, tangage (positif : l'avant monte), roulis.
static func corps_ligne(l: PackedFloat32Array, phase: float) -> Vector3:
	var a := TAU * phase
	var y := l[BOND1] * cos(a - TAU * 0.87) + l[BOND2] * cos(2.0 * a - TAU * 0.86) - BAISSE
	var tangage := l[TANGAGE] * (cos(a - TAU * 0.02) if l[BOND1] > 0.0 else cos(2.0 * a))
	return Vector3(y, tangage, l[ROULIS] * sin(a))


static func corps(v: float, phase: float) -> Vector3:
	var s := situer(v)
	return corps_ligne(LIGNES[int(s.x)], phase).lerp(corps_ligne(LIGNES[int(s.x) + 1], phase), s.y) * allant(v)


## Tangage pendant un saut, t de 0 (appel) à 1 (réception).
static func tangage_saut(t: float) -> float:
	return 0.3 * cos(PI * smoothstep(0.02, 0.98, t)) * smoothstep(0.0, 0.12, t)


## Instant où un membre se pose, à cette vitesse.
static func instant(v: float, membre: int) -> float:
	var s := situer(v)
	return lerpf(instant_poser(LIGNES[int(s.x)], membre), instant_poser(LIGNES[int(s.x) + 1], membre), s.y)
