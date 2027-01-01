extends RefCounted
## Chaque tranche de quatre heures porte une prévision. Le tirage indexé
## reste le même si l'on saute une heure ou si l'on revient en arrière.
## Couverture, cirrus, poussière, front orageux.
const PUR := Vector4(0.28, 0.13, 0.0, 0.0)
const VOILE := Vector4(0.47, 0.94, 0.0, 0.0)
const MOUTONNE := Vector4(0.59, 0.42, 0.0, 0.0)
const SIROCCO := Vector4(0.39, 0.53, 1.0, 0.0)
const ORAGE := Vector4(0.625, 0.73, 0.0, 1.0)
const LUNAISON := 29.53059
const ANNEE := 365.2422

var air := MOUTONNE
var voile := 0.
var vent := .9
var couche := 0.
var _graine := RandomNumberGenerator.new()

func _init() -> void:
	_graine.randomize()

func _tirage(tranche: int) -> Vector4:
	var valeur := posmod(hash(_graine.seed ^ tranche), 100)
	if valeur < 20:
		return PUR
	if valeur < 46:
		return VOILE
	if valeur < 82:
		return MOUTONNE
	if valeur < 93:
		return SIROCCO
	return ORAGE

func prevoir(date: float) -> void:
	var tranche := floori(date * 6.0)
	var t := smoothstep(0.18, 0.91, date * 6.0 - tranche)
	air = _tirage(tranche).lerp(_tirage(tranche + 1), t)
	# Même par ciel sec, quelques bancs élevés prennent le dernier soleil.
	var h := fposmod(date, 1.0) * 24.0
	var soir := smoothstep(16.5, 17.73, h) * (1.0 - smoothstep(18.72, 19.6, h))
	air.x = lerpf(air.x, maxf(0.485, air.x), soir)
	air.y = lerpf(air.y, maxf(0.68, air.y), soir)

## Premier jour à l'équinoxe d'automne. Minuit solaire correspond alors
## à une ascension droite nulle au méridien de Tunis.
static func temps_sideral(date: float) -> float:
	return fposmod(date * (1.0 + 1.0 / ANNEE), 1.0) * TAU

## Orbite moyenne, gibbeuse croissante le premier soir. On suit le soleil
## du jeu qui conserve la même course en toute saison.
static func lune(date: float, h: float) -> Vector3:
	var angle := TAU * (0.385 + date / LUNAISON)
	var d := Jour.direction_soleil(h - angle * 12.0 / PI)
	return (d + Vector3(0.0, 0.54, -0.84) * (0.09 * sin(angle + 0.7))).normalized()

## Couleurs du ciel et des reflets uniquement. L'exposition, la grille de
## clarté et les palettes des murs restent celles de Jour.
func palette(jour: Jour, haut: float) -> void:
	var journee := 1.0 - jour.nuit
	var or_rose := (1.0 - smoothstep(0.0, 0.27, absf(haut + 0.055))) * journee
	var z := jour.zenith * Color(0.87, 0.97, 1.08)
	var m := jour.milieu.lerp(jour.zenith, 0.19 * journee)
	m = m.lerp(Color(0.51, 0.19, 0.34), or_rose * 0.52)
	var n := jour.nuage.lerp(Color(1.0, 0.315, 0.225), or_rose * 0.63)
	var bas := jour.dessous * Color(0.72, 0.79, 0.93)
	var sable := air.z * journee
	z = z.lerp(Color(0.45, 0.31, 0.235), sable * 0.64)
	m = m.lerp(jour.horizon * Color(1.23, 0.79, 0.48), sable * 0.90)
	n = n.lerp(n * Color(1.04, 0.73, 0.47), sable)
	z = z.lerp(m * Color(0.47, 0.55, 0.66), voile * 0.69)
	m = m.lerp(jour.horizon * Color(0.43, 0.50, 0.59), voile * 0.62)
	couche = lerpf(air.x,.78,voile)
	_teinte(&"ciel_zenith", z)
	_teinte(&"ciel_milieu", m)
	_teinte(&"ciel_nuage", n * (1.0 - 0.22 * voile))
	_teinte(&"ciel_ombre", bas * (1.0 - 0.55 * voile))
	RenderingServer.global_shader_parameter_set(&"ciel_voile", couche)
	RenderingServer.global_shader_parameter_set(&"ciel_reglage", Vector4(air.y, jour.etoiles, couche, jour.force))

func _teinte(nom: StringName, couleur: Color) -> void:
	RenderingServer.global_shader_parameter_set(nom, Vector3(couleur.r, couleur.g, couleur.b))
