class_name Lumiere
extends Node3D
## Le soleil, la lune, le ciel, la brume et l'étalonnage. Les couleurs de chaque heure sont dans jour.gd.
##
## L'ombre reste IMMOBILE : la direction est figée, et ne change que lorsqu'il n'y a pas d'ombre à voir.
##  - toutes les deux minutes et demie environ, un nuage passe devant l'astre : l'ombre s'efface, la direction
##    change, puis la lumière revient ;
##  - à l'aube et au crépuscule, quand l'astre n'éclaire pas.
## Jamais quand le regard tourne : on voyait toutes les ombres sauter.
## Glisser en continu ferait ramper les bords ; deux soleils croisés doubleraient le coût et couperaient la carte en deux.

const PAS := 20.0
const PATIENCE := 150.0
const NUAGE_VIENT := 8.0
const NUAGE_PART := 12.0
## Part de la lumière franche qui reste sous le nuage.
const SOUS_NUAGE := 0.55
## Contraste du film, par choix de couleurs.
const CONTRASTES: Array[float] = [1.22, 1.3, 1.36]
const BLANC := 12.0
const PART_DU_CIEL := 0.5

var jour := Jour.new()
## Direction figée vers l'astre, celle des ombres.
var direction := Vector3.UP
## 0 soleil libre, 1 nuage devant.
var voile := 0.0
var pas_faits := 0

var _depuis := 0.0
var _nuage := -1.0
var _heure_vue := -1.0
var _de_jour := true
var _attente := 0.0
var _derive := Vector2.ZERO
var _reflets := 0.0
var _depuis_reflets := 0.0
var _haut_vu := Color.BLACK
var _horizon_vu := Color.BLACK
var _ciel := ShaderMaterial.new()
var _air := Environment.new()

@onready var _astre: DirectionalLight3D = $Astre
@onready var _lampes: Lampes = $Lampes


## Les variables `ciel_*` des nuanceurs sont déclarées dans project.godot, section [shader_globals].
func _ready() -> void:
	_preparer_air()
	($Air as WorldEnvironment).environment = _air
	Reglages.change.connect(_regler)
	_regler()
	_tout_refaire(Heure.heure)


func _preparer_air() -> void:
	_ciel.shader = load("res://lumiere/ciel.gdshader")
	_ciel.set_shader_parameter(&"nuages", ImageTexture.create_from_image(load("res://lumiere/nuages.res") as Image))
	var dome := Sky.new()
	dome.sky_material = _ciel
	dome.radiance_size = Sky.RADIANCE_SIZE_128
	dome.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	_air.background_mode = Environment.BG_SKY
	_air.sky = dome
	_air.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	_air.ambient_light_sky_contribution = PART_DU_CIEL
	_air.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	_air.tonemap_mode = Environment.TONE_MAPPER_AGX
	_air.tonemap_agx_white = BLANC
	_air.fog_enabled = true
	_air.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	_air.fog_sky_affect = 0.0
	_air.fog_aerial_perspective = 0.5
	_air.fog_sun_scatter = 0.08
	# Les bas-fonds seulement : cette brume-là ignore la distance, à hauteur de Tunis elle ferait un voile.
	_air.fog_height = Monde.SOL_TUNIS - 3.0
	_air.ssao_radius = 0.9
	_air.ssao_intensity = 1.6
	_air.ssao_power = 1.4
	_air.ssao_detail = 0.3
	_air.ssao_light_affect = 0.0
	_air.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	_air.glow_intensity = 0.3
	_air.glow_bloom = 0.0
	# Au-dessus d'un mur blanc en plein soleil : seuls le soleil et les flammes débordent.
	_air.glow_hdr_threshold = 3.2


func _regler() -> void:
	var portee: float = Reglages.niveau()["portee"]
	_astre.directional_shadow_max_distance = portee
	# La première carte couvre toujours les vingt premiers mètres : c'est là qu'on regarde les gens.
	_astre.directional_shadow_split_1 = 20.0 / portee
	_astre.directional_shadow_blend_splits = Reglages.qualite >= 2
	_air.ssao_enabled = Reglages.qualite >= 2
	RenderingServer.environment_set_ssao_quality(RenderingServer.ENV_SSAO_QUALITY_LOW, true, 0.5, 2, 35.0, 80.0)
	_air.glow_enabled = Reglages.qualite >= 1
	_air.tonemap_agx_contrast = CONTRASTES[Reglages.couleurs]
	_air.adjustment_enabled = true
	_air.adjustment_color_correction = Etalonnage.table(Reglages.couleurs)


func _process(delta: float) -> void:
	var h := Heure.heure
	var ecart := absf(h - _heure_vue)
	if minf(ecart, 24.0 - ecart) > 0.1:
		_tout_refaire(h)
		return
	_heure_vue = h
	_attente -= delta
	_depuis_reflets += delta
	if _attente <= 0.0:
		_attente = 0.1
		jour.calculer(h)
		_poser_couleurs()
		if _depuis_reflets > 1.0 and _ciel_a_change():
			_refaire_reflets()
	_avancer_astre(delta, h)
	_poser_astre()
	_derive += Vector2(0.0011, 0.0004) * delta
	_poser_ciel(h)


## Heure changée d'un coup, ou début de partie.
func _tout_refaire(h: float) -> void:
	_heure_vue = h
	_nuage = -1.0
	voile = 0.0
	jour.calculer(h)
	_changer_direction(h)
	_poser_couleurs()
	_poser_astre()
	_poser_ciel(h)
	_refaire_reflets()


func _avancer_astre(delta: float, h: float) -> void:
	_depuis += delta
	if Jour.fait_jour(h) != _de_jour or (_nuage < 0.0 and _depuis > PAS and jour.force < 0.01):
		_changer_direction(h)
	elif _nuage < 0.0 and _depuis > PATIENCE:
		_nuage = 0.0
	if _nuage < 0.0:
		return
	var avant := _nuage
	_nuage += delta
	if _nuage < NUAGE_VIENT:
		voile = smoothstep(0.0, NUAGE_VIENT, _nuage)
	elif avant < NUAGE_VIENT:
		voile = 1.0
		_changer_direction(h)
	else:
		voile = 1.0 - smoothstep(NUAGE_VIENT, NUAGE_VIENT + NUAGE_PART, _nuage)
		if voile <= 0.0:
			_nuage = -1.0


func _changer_direction(h: float) -> void:
	_de_jour = Jour.fait_jour(h)
	direction = Jour.direction_astre(h)
	_astre.basis = Basis.looking_at(-direction, Vector3.UP)
	_depuis = 0.0
	pas_faits += 1


func _poser_astre() -> void:
	_astre.light_energy = jour.force * lerpf(1.0, SOUS_NUAGE, voile)
	_astre.shadow_opacity = 1.0 - voile
	_astre.visible = jour.force > 0.004


func _poser_couleurs() -> void:
	_astre.light_color = jour.astre.linear_to_srgb()
	_air.ambient_light_color = jour.ombre.linear_to_srgb()
	_air.ambient_light_energy = jour.ombre_force
	# Un peu du haut du ciel dans la brume : elle bleuit au loin, elle ne blanchit pas.
	_air.fog_light_color = jour.horizon.lerp(jour.haut, 0.3).linear_to_srgb()
	_air.fog_density = jour.brume
	_air.fog_height_density = jour.creux
	_lampes.allumage = jour.lampes
	_globale(&"ciel_haut", jour.haut)
	_globale(&"ciel_horizon", jour.horizon)
	_globale(&"ciel_sol", jour.sol)
	_globale(&"ciel_lueur", jour.lueur)
	_globale(&"ciel_nuage", jour.nuage)
	RenderingServer.global_shader_parameter_set(&"ciel_lampes", jour.lampes)


func _poser_ciel(h: float) -> void:
	var s := Heure.direction_soleil()
	_globale(&"ciel_disque", jour.astre * (14.0 * smoothstep(-0.03, 0.03, s.y)))
	RenderingServer.global_shader_parameter_set(&"ciel_soleil", s)
	RenderingServer.global_shader_parameter_set(&"ciel_lune", Jour.direction_lune(h))
	RenderingServer.global_shader_parameter_set(&"ciel_etat", Vector4(_derive.x, _derive.y, jour.etoiles, voile))


func _globale(nom: StringName, c: Color) -> void:
	RenderingServer.global_shader_parameter_set(nom, Vector3(c.r, c.g, c.b))


## Les reflets et l'ambiance du ciel se recalculent quand la couleur a bougé de 3 %, pas avant.
func _ciel_a_change() -> bool:
	return _ecart(jour.haut, _haut_vu) > 0.03 or _ecart(jour.horizon, _horizon_vu) > 0.03


func _ecart(a: Color, b: Color) -> float:
	return (absf(a.r - b.r) + absf(a.g - b.g) + absf(a.b - b.b)) / maxf(b.r + b.g + b.b, 0.001)


func _refaire_reflets() -> void:
	_haut_vu = jour.haut
	_horizon_vu = jour.horizon
	_depuis_reflets = 0.0
	# Changer un réglage du ciel suffit : le moteur refait ses reflets sur plusieurs images.
	_reflets = 1.0 - _reflets
	_ciel.set_shader_parameter(&"reflets", _reflets)
