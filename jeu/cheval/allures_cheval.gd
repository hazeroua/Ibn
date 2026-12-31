class_name AlluresCheval
## Les allures de Barq en chiffres, communes à la fabrication des mouvements et au jeu.
## Une allure est un cycle de durée 1. Entre deux lignes tout se fond, dans le jeu comme ici : sabots, corps et selle restent d'accord.

enum { VITESSE, FOULEE, APPUI, POSER_PD, POSER_AG, POSER_AD, LEVEE_ANT, LEVEE_POST, BOND1, BOND2, TANGAGE, ROULIS, GALOP }

# Pas latéral, trot diagonal, galop à droite (PG, PD + AG, AD), puis quatre temps en course.
# Dérouler le poser AD au-delà de 0.75 vers 1 au trot, pour interpoler sans changer de pied.
static var LIGNES: Array[PackedFloat32Array] = _cycles()


static func _cycles() -> Array[PackedFloat32Array]:
	var lignes: Array[PackedFloat32Array] = []
	for p: Vector2 in [Vector2(0.7, 1.24), Vector2(1.7, 1.72), Vector2(2.32, 1.982),
			Vector2(2.6, 2.1), Vector2(2.85, 2.193), Vector2(3.08, 2.278), Vector2(4, 2.62),
			Vector2(5.37, 3.031), Vector2(5.75, 3.16), Vector2(6.1, 3.3), Vector2(6.45, 3.44),
			Vector2(6.83, 3.577), Vector2(9, 4.3), Vector2(9.86, 4.549), Vector2(11, 4.88), Vector2(12, 5.17)]:
		var t := smoothstep(2.322, 3.078, p.x)
		var g := smoothstep(5.368, 6.832, p.x)
		var r := smoothstep(9.86, 12.0, p.x)
		# Limiter la distance parcourue sur un pied sans raccourcir la foulée.
		var appui := minf(0.625 - 0.253 * t - 0.112 * g - 0.055 * r, (1.09 - 0.136 * t + 0.164 * g) / p.y)
		# Aucun second vol entre le postérieur et le diagonal quand la vitesse
		# écourte l'appui. En course, le postérieur droit devance l'antérieur gauche.
		var battue := minf(0.255, appui - 0.005)
		var pd := lerpf(0.5, lerpf(battue, 0.15, r), g)
		var ag := lerpf(0.25 + 0.25 * t, lerpf(battue, 0.347, r), g)
		var ad := lerpf(0.75 + 0.25 * t, lerpf(battue * 2.0, 0.53, r), g)
		lignes.append(PackedFloat32Array([p.x, p.y, appui, pd, ag, ad,
			0.105 + 0.115 * t + 0.135 * g, 0.095 + 0.09 * t + 0.07 * g,
			g * (0.064 - 0.006 * r), (1.0 - g) * (0.011 + 0.027 * t),
			0.017 - 0.009 * t + 0.078 * g + 0.012 * r, 0.04 - 0.025 * t - 0.01 * g, g]))
	return lignes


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
	var g := l[GALOP]
	# Deux compressions par tour au trot. Au galop, le sommet tombe au milieu du vol.
	var sommet := 0.5 * (1.0 + l[POSER_AD] + l[APPUI])
	var y := 1.22 * (l[BOND1] * cos(a - TAU * sommet) - l[BOND2] * cos(2.0 * a - TAU * l[APPUI]))
	# La croupe reçoit le poids la première, le garrot s'abaisse ensuite sur le pied directeur.
	var tangage := l[TANGAGE] * lerpf(sin(2.0 * a - 0.95), cos(a - TAU * 0.115), g)
	return Vector3(y - 0.013 - 0.004 * g, tangage, -l[ROULIS] * sin(a - 0.47))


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
