class_name Lumiere
extends Node3D
## Soleil, lune, ciel, brume, lumière de la ville et image finale : tout vient de la version Three.js
## (src/monde/ciel.js, src/monde/clarte.js, src/coeur/rendu/). Les couleurs de chaque heure sont dans jour.gd.
##
## L'ombre reste IMMOBILE : la direction est figée, et ne change que lorsqu'il n'y a pas d'ombre à voir.
##  - toutes les deux minutes et demie environ, un nuage passe devant l'astre : l'ombre s'efface, la direction
##    change, puis la lumière revient ;
##  - à l'aube et au crépuscule, quand l'astre n'éclaire pas.
## Jamais quand le regard tourne : on voyait toutes les ombres sauter.

const PAS := 20.0
const PATIENCE := 150.0
const NUAGE_VIENT := 8.0
const NUAGE_PART := 12.0
## Part de la lumière franche qui reste sous le nuage.
const SOUS_NUAGE := 0.55
## Blanc de la courbe que défont les tables de couleurs : ne pas changer l'un sans l'autre.
const BLANC := 16.0
const COUVERTURE := 0.42
## Part du soleil et du ciel que renvoie en moyenne ce qu'on voit.
const MURS := 0.23
const OUVERTURE_MAX := 2.2
## Où l'on regarde dans l'image (x, y de -1 à 1) et le poids de chaque endroit, plus fort au milieu.
const REGARDS: Array[Vector3] = [
	Vector3(-0.8, 0.6, 0.5), Vector3(-0.4, 0.6, 0.7), Vector3(0.0, 0.6, 0.8), Vector3(0.4, 0.6, 0.7), Vector3(0.8, 0.6, 0.5),
	Vector3(-0.8, 0.05, 0.7), Vector3(-0.4, 0.05, 1.0), Vector3(0.0, 0.1, 1.2), Vector3(0.4, 0.05, 1.0), Vector3(0.8, 0.05, 0.7),
	Vector3(-0.8, -0.6, 0.5), Vector3(-0.4, -0.6, 0.7), Vector3(0.0, -0.6, 0.8), Vector3(0.4, -0.6, 0.7), Vector3(0.8, -0.6, 0.5),
]
const SATURATION: Array[float] = [1.0, 1.1, 1.2]
## Endroits qui ont leur propre image : x0, x1, z0, z1, plafond au-dessus du sol.
const LIEUX: Dictionary[String, Array] = {
	"souk": [[22.8, 37.2, 24.0, 88.0, 6.4]],
	# Salle de la Zitouna, mosquée des Andalous
	"mosquee": [[-46.0, 9.4, -2.2, 22.0, 11.0], [88.4, 97.2, 16.4, 26.6, 5.2]],
}

var jour := Jour.new()
## Direction figée vers l'astre, celle des ombres.
var direction := Vector3.UP
## 0 soleil libre, 1 nuage devant.
var voile := 0.0
var pas_faits := 0
## Ouverture de l'œil : il s'habitue à l'ombre d'une ruelle comme à la place en plein soleil.
var pose := 1.0

var _clarte: Clarte
var _image: Etalonnage
var _depuis := 0.0
var _nuage := -1.0
var _heure_vue := -1.0
var _de_jour := true
var _attente := 0.0
var _derive := Vector2.ZERO
var _temps := 0.0
var _pose_voulue := 1.0
var _attente_oeil := 0.0
var _ciel := ShaderMaterial.new()
var _air := Environment.new()
var _rayon := PhysicsRayQueryParameters3D.new()

@onready var _astre: DirectionalLight3D = $Astre
@onready var _lampes: Lampes = $Lampes
@onready var _bord := ($Bord/Voile as ColorRect).material as ShaderMaterial


## Les variables `ciel_*` et `am_*` des nuanceurs sont déclarées dans project.godot, section [shader_globals].
func _ready() -> void:
	_clarte = Clarte.new()
	_image = Etalonnage.new()
	_rayon.collision_mask = Monde.COUCHE_DECOR
	_preparer_air()
	($Air as WorldEnvironment).environment = _air
	Reglages.change.connect(_regler)
	Monde.pret.connect(_ouvrir_l_oeil)
	_regler()
	_tout_refaire(Heure.heure)


func _preparer_air() -> void:
	_ciel.shader = load("res://lumiere/ciel.gdshader")
	var bruit := Ambiance.planches("bruit").images[0].duplicate() as Image
	bruit.generate_mipmaps()
	_ciel.set_shader_parameter(&"bruit", ImageTexture.create_from_image(bruit))
	var dome := Sky.new()
	dome.sky_material = _ciel
	dome.radiance_size = Sky.RADIANCE_SIZE_32
	dome.process_mode = Sky.PROCESS_MODE_INCREMENTAL
	_air.background_mode = Environment.BG_SKY
	_air.sky = dome
	# Les nuanceurs du jeu reçoivent leur lumière d'ambiance de la carte ; celle-ci sert au reste.
	_air.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	_air.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	_air.tonemap_mode = Environment.TONE_MAPPER_REINHARDT
	_air.tonemap_white = BLANC
	_air.fog_enabled = false
	_air.ssao_radius = 0.9
	_air.ssao_intensity = 1.8
	_air.ssao_power = 1.4
	_air.ssao_detail = 0.3
	_air.ssao_light_affect = 0.35
	_air.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	_air.glow_bloom = 0.0
	_air.glow_hdr_threshold = 2.0
	_air.adjustment_enabled = true
	_air.adjustment_color_correction = _image.table


func _regler() -> void:
	var portee: float = Reglages.niveau()["portee"]
	_astre.directional_shadow_max_distance = portee
	# La première carte couvre toujours les vingt premiers mètres : c'est là qu'on regarde les gens.
	_astre.directional_shadow_split_1 = 20.0 / portee
	_astre.directional_shadow_blend_splits = Reglages.qualite >= 2
	_air.ssao_enabled = Reglages.qualite >= 1
	RenderingServer.environment_set_ssao_quality(RenderingServer.ENV_SSAO_QUALITY_LOW, true, 0.5, 2, 35.0, 80.0)
	_air.glow_enabled = Reglages.qualite >= 1
	_air.adjustment_saturation = SATURATION[Reglages.couleurs]


func _process(delta: float) -> void:
	var h := Heure.heure
	_temps += delta
	var souffle := 0.85 + 0.35 * sin(_temps * 0.071) + 0.2 * sin(_temps * 0.19 + 1.0)
	RenderingServer.global_shader_parameter_set(&"am_vent", Vector4(0.8, 0.6, _temps, souffle * 0.9))
	var ecart := absf(h - _heure_vue)
	if minf(ecart, 24.0 - ecart) > 0.1:
		_tout_refaire(h)
		return
	_heure_vue = h
	_attente -= delta
	if _attente <= 0.0:
		_attente = 0.1
		jour.calculer(h)
		_poser_couleurs(h)
	_avancer_astre(delta, h)
	_poser_astre()
	_derive += Vector2(0.00055, 0.0002) * delta
	_poser_ciel(h)
	_choisir_image(h, 1.6 if jour.nuit > 0.55 or _lieu() != "" else 4.0)
	if _image.avancer(delta):
		_air.adjustment_color_correction = _image.table
	pose = lerpf(pose, _pose_voulue, 1.0 - exp(-delta * 1.6))
	_ouvrir()


func _physics_process(delta: float) -> void:
	_attente_oeil -= delta
	if _attente_oeil <= 0.0:
		_attente_oeil = 0.25
		_pose_voulue = _mesurer()


## Heure changée d'un coup, ou début de partie : aucun fondu.
func _tout_refaire(h: float) -> void:
	_heure_vue = h
	_nuage = -1.0
	voile = 0.0
	jour.calculer(h)
	_changer_direction(h)
	_poser_couleurs(h)
	_poser_astre()
	_poser_ciel(h)
	_choisir_image(h, 0.0)
	_air.adjustment_color_correction = _image.table
	_attente_oeil = 0.0
	_ouvrir()


func _avancer_astre(delta: float, h: float) -> void:
	_depuis += delta
	if Jour.fait_jour(h) != _de_jour or (_nuage < 0.0 and _depuis > PAS and jour.force < 0.13):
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
	Ambiance.matiere(&"rue").set_shader_parameter(&"astre", direction)
	_depuis = 0.0
	pas_faits += 1


## Three.js compte la lumière reçue, Godot la lumière rendue : pi entre les deux.
func _poser_astre() -> void:
	_astre.light_energy = jour.force * (1.0 + 0.8 * jour.nuit) / PI * lerpf(1.0, SOUS_NUAGE, voile)
	_astre.shadow_opacity = 1.0 - voile
	_astre.visible = _astre.light_energy > 0.004


func _poser_couleurs(h: float) -> void:
	var n := jour.nuit
	var c := jour.ciel * jour.hemi
	var haut := Jour.direction_soleil(h).y
	var plein_jour := jour.force * (1.0 - n)
	_astre.light_color = jour.astre.linear_to_srgb()
	_air.ambient_light_color = (jour.ciel.lerp(jour.sol, 0.4)).linear_to_srgb()
	_air.ambient_light_energy = jour.hemi / PI
	_globale(&"am_ciel", c)
	_globale(&"am_terre", jour.sol * jour.hemi)
	# Chaux et terre réchauffent ce qu'elles renvoient.
	_globale(&"am_rebond", jour.astre * Color(1.0, 0.86, 0.68) * (plein_jour * 0.56))
	_globale(&"am_sol", jour.astre * Color(1.0, 0.84, 0.62) * (plein_jour * maxf(0.0, haut) * 0.17))
	_globale(&"am_toile", jour.astre * Color(1.0, 0.74, 0.46) * (plein_jour * 0.24))
	var k := jour.hemi * (1.0 - n) * 0.21
	_globale(&"am_nuit", Color(0.085, 0.105, 0.155) * n + Color(1.0, 0.88, 0.74) * k)
	# Entre chien et loup, le ciel encore clair éclaire les visages plus que les murs.
	var soir := 1.0 + 2.0 * maxf(0.0, 1.0 - (haut / 0.2 if haut > 0.0 else -haut / 0.45)) * (1.0 - 0.6 * n)
	_globale(&"am_plein", (c * (0.42 * soir) + Color(0.02, 0.026, 0.04) * n) * (1.0 + 1.6 * n))
	_globale(&"am_bord", (c * 0.13 + Color(0.024, 0.03, 0.042) * n) * (1.0 - 0.5 * n))
	var cote := Vector3(direction.x * 0.75, 0.62, direction.z * 0.75).normalized()
	RenderingServer.global_shader_parameter_set(&"am_cle", Vector4(cote.x, cote.y, cote.z, 1.0 - 0.5 * n))
	RenderingServer.global_shader_parameter_set(&"am_feux", n)
	RenderingServer.global_shader_parameter_set(&"am_moment", h)
	_clarte.suivre(h)
	_globale(&"am_horizon", jour.horizon)
	_globale(&"am_halo", jour.soleil)
	RenderingServer.global_shader_parameter_set(&"am_brume", Vector4(jour.brume / 1000.0, jour.nappe, jour.halo, jour.exposant))
	RenderingServer.global_shader_parameter_set(&"am_soleil", Jour.direction_lune(h) if n > 0.98 else Jour.direction_soleil(h))
	_lampes.allumage = maxf(smoothstep(17.5, 18.7, h), 1.0 - smoothstep(4.8, 5.9, h))
	RenderingServer.global_shader_parameter_set(&"ciel_lampes", _lampes.allumage)
	_globale(&"ciel_zenith", jour.zenith)
	_globale(&"ciel_milieu", jour.milieu)
	_globale(&"ciel_lumiere", jour.astre)
	_globale(&"ciel_nuage", jour.nuage)
	_globale(&"ciel_ombre", jour.dessous)
	RenderingServer.global_shader_parameter_set(&"ciel_reglage", Vector4(jour.halo, jour.exposant, COUVERTURE, jour.force))


func _poser_ciel(h: float) -> void:
	RenderingServer.global_shader_parameter_set(&"ciel_soleil", Jour.direction_soleil(h))
	RenderingServer.global_shader_parameter_set(&"ciel_lune", Jour.direction_lune(h))
	RenderingServer.global_shader_parameter_set(&"ciel_etat", Vector4(_derive.x, _derive.y, jour.etoiles, jour.nuit))
	RenderingServer.global_shader_parameter_set(&"ciel_voile", voile)


func _globale(nom: StringName, c: Color) -> void:
	RenderingServer.global_shader_parameter_set(nom, Vector3(c.r, c.g, c.b))


func _lieu() -> String:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return ""
	var p := camera.global_position
	for nom in LIEUX:
		for l: Array in LIEUX[nom]:
			if p.x > l[0] and p.x < l[1] and p.z > l[2] and p.z < l[3] and p.y < Monde.SOL_TUNIS + float(l[4]):
				return nom
	return ""


func _choisir_image(h: float, secondes: float) -> void:
	var lieu := _lieu()
	var basse := (h > 5.4 and h < 8.0) or (h > 16.0 and h < 18.8)
	_image.aller("nuit_monde" if jour.nuit > 0.55 else lieu if lieu != "" else "dore" if basse else "jour", secondes)


func _ouvrir() -> void:
	_air.tonemap_exposure = pose
	# L'éclat déborde autour des sources, plus la nuit que le jour.
	_air.glow_intensity = _image.oeil["eclat"] * 5.0
	_bord.set_shader_parameter(&"vignette", _image.oeil["vignette"])
	_bord.set_shader_parameter(&"grain", _image.oeil["grain"])


func _ouvrir_l_oeil() -> void:
	_pose_voulue = _mesurer()
	pose = _pose_voulue
	_ouvrir()


## Three.js mesurait la lumière de l'image, moyenne des logarithmes : les ombres y pèsent autant que le soleil. Ici on la
## devine par quinze rayons à travers l'image. Même but, mêmes bornes.
func _mesurer() -> float:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return 1.0
	var base := camera.global_basis
	var ici := camera.global_position
	var haut := tan(deg_to_rad(camera.fov) * 0.5)
	var espace := get_world_3d().direct_space_state
	var ciel := jour.horizon.lerp(jour.milieu, 0.5).get_luminance()
	var somme := 0.0
	var poids := 0.0
	for r in REGARDS:
		var vers := (base * Vector3(r.x * haut * 1.6, r.y * haut, -1.0)).normalized()
		_rayon.from = ici
		_rayon.to = ici + vers * 90.0
		var t := espace.intersect_ray(_rayon)
		var vu := ciel
		if t:
			vu = _recu(espace, t["position"], t["normal"]) * MURS / PI
		elif vers.y < -0.02:
			vu = _recu(espace, ici + vers * 60.0, Vector3.UP) * MURS / PI
		somme += log(maxf(vu, 0.0005)) * r.z
		poids += r.z
	var o := _image.oeil
	# Sous les voûtes du souk, nos rayons jugent plus sombre que Three.js ne mesurait : l'œil s'y ouvre moins.
	return clampf(pow(o["cible"] / exp(somme / poids), o["regard"]), o["regardMin"], minf(o["regardMax"], OUVERTURE_MAX) if _image.oeil["regard"] == 0.78 else o["regardMax"])


## Lumière reçue par un mur ou un sol : ciel visible, soleil renvoyé, soleil direct.
func _recu(espace: PhysicsDirectSpaceState3D, p: Vector3, n: Vector3) -> float:
	var c := _clarte.en(p + n)
	var e := jour.ciel.lerp(jour.sol, 0.5 - 0.5 * n.y).get_luminance() * jour.hemi * c.x
	e += jour.astre.get_luminance() * jour.force * (1.0 - jour.nuit) * 0.5 * c.y + 0.1 * jour.nuit
	var face := n.dot(direction)
	if jour.force > 0.05 and face > 0.0:
		_rayon.from = p + n * 0.1
		_rayon.to = p + direction * 60.0
		if espace.intersect_ray(_rayon).is_empty():
			e += jour.astre.get_luminance() * jour.force * (1.0 + 0.8 * jour.nuit) * face
	return e