class_name Lumiere
extends Node3D
## Soleil, lune, ciel, brume, lumière de la ville et image finale : tout vient de la version Three.js
## (src/monde/ciel.js, src/monde/clarte.js, src/coeur/rendu/). Les couleurs de chaque heure sont dans jour.gd.
##
## L'astre et les ombres suivent ensemble la course de ciel.js.
## Blanc de la courbe que défont les tables de couleurs : ne pas changer l'un sans l'autre.
const BLANC := 16.0
const Temps := preload("res://lumiere/temps.gd")
## Teintes de base de batiments/outils.js et sol_ville.js pour la mesure par rayons.
var _chaux := Color.hex(0xe4d7bfff).srgb_to_linear()
const PIERRE := Color(0.335, 0.305, 0.262)
const SATURATION: Array[float] = [1.0, 1.1, 1.2]
const PLAN := preload("res://lumiere/donnees/tunis.tres")
static var LIEUX: Array[Array] = PLAN.ambiances
const CLAIR := 0.0006
const DORE := 0.0011

var jour := Jour.new()
## Direction instantanée des ombres.
var direction := Vector3.UP
## Ouverture de l'œil : il s'habitue à l'ombre d'une ruelle comme à la place en plein soleil.
var pose := 1.0

var _clarte: Clarte
var _image: Etalonnage
var _souvenir := Jour.new()
var _ancien_air := Vector4.ZERO
var _ancien_reflet := Vector3.UP
var _reflet := Vector3.UP
var _anciennes_lampes := 0.
var _ancienne_direction := Vector3.UP
var _ancien_soleil := Vector3.UP
var _ancienne_lune := Vector3.UP
var _soleil := Vector3.UP
var _lune := Vector3.UP
var _fondu := 0.
var _date_vue := -1.
var _heure_vue := 0.
var _decalage := 0.
var _sideral := 0.
var _decalage_etoiles := 0.
var _attente := 0.0
var _meteo := Temps.new()
var _temps := 0.0
var _attente_oeil := 0.0
var _dernier_cadre := Transform3D.IDENTITY
var _dernier_angle := 0.0
var _derniere_heure := -1.0
var _dernier_voile := -1.
var _rue: ShaderMaterial
var _ciel := ShaderMaterial.new()
var _air := Environment.new()
var _cote := Vector3.ZERO
var _air_commun := Vector4.INF
var _poussiere := ShaderMaterial.new()
var _densite := CLAIR
var _amincir := 0.09
var _regards := PackedVector3Array()
var _lumiere := 0.19
var _visee := 0.19
var _direct := 0.0
var _diffus := Color.BLACK
var _salle := preload("res://lumiere/salle.gd").new()
var _plein := Color.BLACK
var _plein_pose := Color.BLACK

@onready var _rayon := RayCast3D.new()
@onready var _vols := preload("res://lumiere/vols.gd").new()
@onready var _astre: DirectionalLight3D = $Astre
@onready var _lampes: Lampes = $Lampes
@onready var _bord := ($Bord/Voile as ColorRect).material as ShaderMaterial


## Les variables `ciel_*` et `am_*` des nuanceurs sont déclarées dans project.godot, section [shader_globals].
func _ready() -> void:
	_salle.preparer(PLAN)
	_clarte = Clarte.new()
	_image = Etalonnage.new()
	_rue = Ambiance.matiere(&"rue")
	_rayon.enabled = false
	_rayon.top_level = true
	add_child(_rayon)
	add_child(_vols)
	# MESURER (coeur/rendu/nuanceurs.js). Les coordonnées verticales de Three.js vont de bas en haut.
	for j in 12:
		for i in 16:
			var u := Vector2((i + 0.5) / 16.0, (j + 0.5) / 12.0)
			var c := u - Vector2(0.5, 0.45)
			_regards.append(Vector3(2.0 * u.x - 1.0, 2.0 * u.y - 1.0, 0.25 + exp(-c.length_squared() * 7.0)))
	_rayon.collision_mask = Monde.COUCHE_DECOR
	_preparer_air()
	($Air as WorldEnvironment).environment = _air
	Reglages.change.connect(_regler)
	Monde.pret.connect(_habiller_pays, CONNECT_ONE_SHOT)
	Monde.pret.connect(_ouvrir_l_oeil)
	_regler()
	_tout_refaire(Heure.heure)


func _habiller_pays() -> void:
	var terre := get_node_or_null(^"../Terre")
	if terre:
		preload("res://ambiance/pays.gd").new().installer(terre)


func _preparer_air() -> void:
	_ciel.shader = load("res://lumiere/ciel.gdshader")
	var bruit := Ambiance.planches("bruit").images[0].duplicate() as Image
	# La galaxie dispose de sa propre bande. Le ciel et les reflets ne lisent que R et V.
	bruit.convert(Image.FORMAT_RG8)
	bruit.generate_mipmaps()
	_ciel.set_shader_parameter(&"bruit", ImageTexture.create_from_image(bruit))
	_ciel.set_shader_parameter(&"cumulus", ImageTexture.create_from_image(load("res://lumiere/cumulus.res")))
	_ciel.set_shader_parameter(&"etoiles", ImageTexture.create_from_image(load("res://lumiere/etoiles.res")))
	_ciel.set_shader_parameter(&"poussiere", ImageTexture.create_from_image(load("res://lumiere/galaxie.res")))
	_rue.set_shader_parameter(&"bruit_ciel", _ciel.get_shader_parameter(&"bruit"))
	_rue.set_shader_parameter(&"bancs_ciel", _ciel.get_shader_parameter(&"cumulus"))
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
	# Seul l'astre diffuse dans le volume. La lumière du ciel et les rebonds ont leur propre carte.
	_air.volumetric_fog_density = 0.0
	_air.volumetric_fog_length = 55.0
	_air.volumetric_fog_ambient_inject = 0.0
	_air.volumetric_fog_gi_inject = 0.0
	_air.volumetric_fog_anisotropy = 0.0
	_air.volumetric_fog_sky_affect = 0.0
	# Phase isotrope de Godot 1/(4π), maximum de la fonction de diffusion de Three.js 1,76.
	_astre.light_volumetric_fog_energy = 4.0 * PI * 1.76
	_poussiere.shader = preload("res://lumiere/poussiere.gdshader")
	var volume := FogVolume.new()
	volume.shape = RenderingServer.FOG_VOLUME_SHAPE_WORLD
	volume.material = _poussiere
	add_child(volume)
	# Occlusion de contact de rendu.js. Garder la lumière des surfaces voisines dans les creux.
	_air.ssao_radius = 1.0
	_air.ssao_power = 1.0
	_air.ssao_detail = 0.3
	_air.ssao_light_affect = 0.35
	# Sous le pas de la grille de clarté, les objets visibles renvoient leur propre couleur.
	_air.ssil_radius = Clarte.PAS.x
	_air.ssil_normal_rejection = 1.0
	_air.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	_air.glow_bloom = 0.0
	_air.glow_hdr_threshold = 2.0
	_air.adjustment_enabled = true
	_air.adjustment_color_correction = _image.table


func _regler() -> void:
	_ciel.set_shader_parameter(&"qualite", Reglages.qualite)
	_vols.regler(Reglages.qualite)
	var portee: float = Reglages.niveau()["portee"]
	# La carte proche garde les vingt premiers mètres. Limiter la seconde
	# aux façades encore lisibles, sans modifier la projection selon la vue.
	if Reglages.qualite < 3:
		portee = minf(portee, 60.0 + 12.0 * Reglages.qualite)
	var belle := Reglages.qualite >= 2
	var fine := Reglages.qualite >= 3
	_astre.directional_shadow_max_distance = portee
	_astre.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if fine else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	# La première carte couvre toujours les vingt premiers mètres : c'est là qu'on regarde les gens.
	_astre.directional_shadow_split_1 = 20.0 / portee
	_astre.directional_shadow_split_2 = minf(44.0 / portee, 0.5)
	_astre.directional_shadow_split_3 = 0.65
	_astre.directional_shadow_blend_splits = belle
	_air.ssao_enabled = Reglages.qualite >= 1
	RenderingServer.environment_set_ssao_quality(RenderingServer.ENV_SSAO_QUALITY_HIGH if fine else (RenderingServer.ENV_SSAO_QUALITY_MEDIUM if belle else RenderingServer.ENV_SSAO_QUALITY_LOW), not fine, 0.5, 2, 50.0, 90.0)
	_air.ssil_enabled = belle
	RenderingServer.environment_set_ssil_quality(RenderingServer.ENV_SSIL_QUALITY_HIGH if fine else RenderingServer.ENV_SSIL_QUALITY_MEDIUM, not fine, 0.5, 2, 28.0, 48.0)
	RenderingServer.environment_set_volumetric_fog_volume_size(192 if fine else (112 if belle else 96), 128 if fine else (96 if belle else 64))
	_air.glow_enabled = Reglages.qualite >= 1
	_air.adjustment_saturation = SATURATION[Reglages.couleurs]


func _process(delta: float) -> void:
	var h := Heure.heure
	_temps += delta
	var souffle := .9 + .55*_meteo.voile
	_meteo.vent = souffle + .13*(sin(_temps*.43)*sin(_temps*.17+2.)+.4*sin(_temps*1.3))
	RenderingServer.global_shader_parameter_set(&"am_vent", Vector4(0.8, 0.6, _temps, _meteo.vent))
	var date := Heure.jour*24.+h
	if absf(date-_date_vue)>.1:
		_decalage = wrapf(_heure_vue-h,-12.,12.)
		_decalage_etoiles = wrapf(_sideral-Temps.temps_sideral(date/24.-1.),-PI,PI)
		_souvenir.melanger(jour,1.)
		_ancien_air = _meteo.air
		_ancien_reflet = _reflet
		_anciennes_lampes = _lampes.allumage
		_ancienne_direction = direction
		_ancien_soleil = _soleil
		_ancienne_lune = _lune
		_fondu = 1.
		_attente = 0.
	_fondu = maxf(0.,_fondu-delta/12.)
	_date_vue = date
	# La carte des rebonds et les nuances des murs lisent l'heure apparente.
	_heure_vue = fposmod(h+_decalage*_fondu,24.)
	_changer_direction(h)
	_attente -= delta
	if _attente <= 0.0 or _fondu>0.:
		_attente = 0.1
		jour.calculer(h)
		if _fondu>0.: jour.melanger(_souvenir,_fondu)
		_poser_couleurs(h)
	_poser_ciel(h)
	_choisir_image(h, delta)
	if _image.avancer(delta):
		_air.adjustment_color_correction = _image.table
	_lumiere = lerpf(_lumiere, _visee, 1.0 - exp(-delta * (2.8 if _visee > _lumiere else 1.1)))
	pose = move_toward(pose,_exposer(_lumiere),.17*minf(1.,pose)*delta)
	_ouvrir()


func _physics_process(delta: float) -> void:
	_attente_oeil -= delta
	if _attente_oeil <= 0.0:
		_attente_oeil = 0.25
		# La mesure ne voit que le décor fixe. Inutile de relancer 192
		# rayons pour le même cadre avant que le soleil ait avancé de 0,15°.
		var camera := get_viewport().get_camera_3d()
		if not camera:
			return
		var angle := camera.fov * get_viewport().get_visible_rect().size.aspect()
		if camera.global_transform.is_equal_approx(_dernier_cadre) and angle == _dernier_angle and absf(Heure.heure - _derniere_heure) < 0.01 and _fondu==0. and _meteo.voile==_dernier_voile:
			return
		_dernier_cadre = camera.global_transform
		_dernier_angle = angle
		_derniere_heure = Heure.heure
		_dernier_voile = _meteo.voile
		_visee = _mesurer()


## Pose initiale ou prise de vue explicite.
func _tout_refaire(h: float) -> void:
	_fondu = 0.
	_date_vue = Heure.jour*24.+h
	_heure_vue = h
	jour.calculer(h)
	_changer_direction(h)
	_poser_couleurs(h)
	_poser_ciel(h)
	_choisir_image(h, 0.0)
	_air.adjustment_color_correction = _image.table
	_attente_oeil = 0.0
	_ouvrir()


func _changer_direction(h: float) -> void:
	direction = Jour.direction_astre(h)
	if _fondu>0.: direction = direction.slerp(_ancienne_direction,_fondu)
	_astre.basis = Basis.looking_at(-direction, Vector3.UP)
	_rue.set_shader_parameter(&"astre", direction)


func _poser_couleurs(h: float) -> void:
	_vols.suivre(h)
	var n := jour.nuit
	var c := jour.ciel * jour.hemi
	var haut := lerpf(Jour.direction_soleil(h).y,_ancien_soleil.y,_fondu)
	var plein_jour := jour.force * (1.0 - n)
	# Partager la même lumière entre les surfaces et la mesure d'exposition.
	_direct = jour.force * lerpf(1.0, 0.93, n)
	_astre.light_energy = _direct / PI
	_astre.visible = _astre.light_energy > 0.004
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
	_diffus = Color(0.036, 0.061, 0.119) * n + Color(1.0, 0.88, 0.74) * k
	_globale(&"am_nuit", _diffus)
	# Entre chien et loup, la voûte claire continue à éclairer les ombres.
	var soir := 1.0 + 2.0 * maxf(0.0, 1.0 - (haut / 0.2 if haut > 0.0 else -haut / 0.45)) * (1.0 - 0.6 * n)
	_plein = (c * (0.42 * soir) + Color(0.02, 0.026, 0.04) * n) * (1.0 + 1.6 * n)
	_globale(&"am_bord", (c * 0.13 + Color(0.024, 0.03, 0.042) * n) * (1.0 - 0.5 * n))
	_cote = Vector3(direction.x * 0.75, 0.62, direction.z * 0.75).normalized()
	RenderingServer.global_shader_parameter_set(&"am_feux", n)
	RenderingServer.global_shader_parameter_set(&"am_moment", _heure_vue)
	_clarte.suivre(_heure_vue)
	_globale(&"am_horizon", jour.horizon)
	_globale(&"am_halo", jour.soleil)
	RenderingServer.global_shader_parameter_set(&"am_brume", Vector4(jour.brume / 1000.0, jour.nappe, minf(1.0, jour.halo), jour.exposant))
	var reflet := Jour.direction_lune(h) if n > 0.98 else Jour.direction_soleil(h)
	# Le lac et la mer lisent am_soleil. Garder la référence historique
	# pour les visages dans les murs et passer à la lune au-delà des portes.
	if n > 0.0:
		var camera := get_viewport().get_camera_3d()
		if camera:
			var centre := Monde.LIEUX[PLAN.cle]
			var p := (camera.global_position-Vector3(centre.x,0,centre.y)).abs()
			var dehors := smoothstep(0.0,PLAN.reflet.z,maxf(p.x-PLAN.reflet.x,p.z-PLAN.reflet.y))
			var lune := Temps.lune(Heure.jour - 1 + h / 24.0, h)
			reflet = reflet.lerp(lune, dehors * n)
	_reflet = reflet.lerp(_ancien_reflet,_fondu)
	RenderingServer.global_shader_parameter_set(&"am_soleil", _reflet)
	_lampes.allumage = maxf(smoothstep(17.5, 18.7, h), 1.0 - smoothstep(4.8, 5.9, h))
	if _fondu>0.: _lampes.allumage = lerpf(_lampes.allumage,_anciennes_lampes,_fondu)
	RenderingServer.global_shader_parameter_set(&"ciel_lampes", _lampes.allumage)
	_meteo.prevoir(Heure.jour - 1 + h / 24.0)
	if _fondu>0.: _meteo.air = _meteo.air.lerp(_ancien_air,_fondu)
	_meteo.palette(jour, haut)
	_globale(&"ciel_lumiere", jour.astre)


func _poser_ciel(h: float) -> void:
	var date := Heure.jour - 1 + h / 24.0
	var air := _meteo.air
	# Le déplacement dans le monde compte aussi pour la nappe et ses reflets.
	var camera := get_viewport().get_camera_3d()
	var p := camera.global_position if camera else Vector3.ZERO
	var derive := (Vector2(p.x, p.z) - Vector2(3.2, 2.4) * _temps) * (0.12 / 640.0)
	_soleil = Jour.direction_soleil(h)
	_lune = Temps.lune(date,h)
	if _fondu>0.:
		_soleil = _soleil.slerp(_ancien_soleil,_fondu)
		_lune = _lune.slerp(_ancienne_lune,_fondu)
	RenderingServer.global_shader_parameter_set(&"ciel_soleil", _soleil)
	RenderingServer.global_shader_parameter_set(&"ciel_lune", _lune)
	_sideral = Temps.temps_sideral(date)+_decalage_etoiles*_fondu
	RenderingServer.global_shader_parameter_set(&"ciel_etat", Vector4(derive.x, derive.y, air.z - _meteo.voile, _sideral))


func _globale(nom: StringName, c: Color) -> void:
	RenderingServer.global_shader_parameter_set(nom, Vector3(c.r, c.g, c.b))


func _choisir_image(h: float, delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	var p := camera.global_position if camera else Vector3.ZERO
	var part_avant := _salle.poids
	_salle.suivre(p, delta)
	if part_avant != _salle.poids:
		_lampes.huile(_salle.volume, _salle.poids)
	var plein := _salle.retour(_plein, jour.nuit)
	if plein != _plein_pose:
		_globale(&"am_plein", plein)
		_plein_pose = plein
	var basse := (h > 5.4 and h < 8.0) or (h > 16.0 and h < 18.8)
	var nom := "dore" if basse else "jour"
	var densite := DORE if basse else CLAIR
	var amincir := 0.09
	var secondes := 4.0
	var centre := Monde.LIEUX[PLAN.cle]
	var q := p-Vector3(centre.x,Monde.SOL_TUNIS,centre.y)
	var souk := 0.
	for l in LIEUX:
		if q.x > l[0] and q.x < l[1] and q.z > l[2] and q.z < l[3] and q.y < float(l[4]):
			nom = l[5]
			if nom=="souk":
				var bord := minf(minf(q.x-l[0],l[1]-q.x),minf(q.z-l[2],l[3]-q.z))
				souk = smoothstep(0.,1.5,bord)*smoothstep(0.,.8,l[4]-q.y)
			densite = l[6]
			amincir = l[7]
			secondes = 1.6
			break
	if jour.nuit > 0.55:
		nom = "nuit_monde"
		secondes = 1.6
	_image.aller(nom, secondes if delta > 0.0 else 0.0)
	var k := 1.0 - exp(-delta * 1.4) if delta > 0.0 else 1.0
	_densite = lerpf(_densite, densite * (1.0 - jour.nuit * 0.6), k)
	_amincir = lerpf(_amincir, amincir, k)
	# Seuil et raccord de lireAir() : rien à calculer au grand air en plein jour.
	var d := _densite
	if d < DORE:
		d = maxf(0.0, (d - CLAIR * 1.02) * DORE / (DORE - CLAIR * 1.02))
	var visible_ici := d > 0.0 and Reglages.qualite >= 1 and camera != null
	# La phase de Three.js est additive. Dans Godot le volume absorbe aussi le
	# fond. Séparer le voile chaud du trajet direct à travers les jours du toit.
	souk *= smoothstep(0.16,0.55,direction.y)*(1.-jour.nuit) if nom=="souk" else 0.
	var commun := Vector4(_cote.x, _cote.y, _cote.z, d * souk if visible_ici else -d * souk)
	if commun != _air_commun:
		_air_commun = commun
		RenderingServer.global_shader_parameter_set(&"am_cle", commun)
		# Conserver la télémétrie de verifier_place sur le mur témoin.
		var temoin := Ambiance.matiere(&"bati")
		temoin.set_shader_parameter(&"poussiere_souk", absf(commun.w))
		temoin.set_shader_parameter(&"rais_simples", not visible_ici)
	if _air.volumetric_fog_enabled != visible_ici:
		_air.volumetric_fog_enabled = visible_ici
	if visible_ici:
		_poussiere.set_shader_parameter(&"regard", Vector4(p.x, p.y, p.z, d * (1.0 - 0.45 * souk)))
		_poussiere.set_shader_parameter(&"souk", souk)
		_poussiere.set_shader_parameter(&"astre", Vector4(direction.x, direction.y, direction.z, _amincir))


func _ouvrir() -> void:
	_air.tonemap_exposure = pose*(1.-.08*_meteo.voile)
	var occlusion := _image.oeil["occlusion"]
	if not is_equal_approx(_air.ssao_intensity, occlusion):
		_air.ssao_intensity = occlusion
	# L'éclat déborde autour des sources, plus la nuit que le jour.
	_air.glow_intensity = _image.oeil["eclat"] * 5.0 * (1.0 - 0.56 * _salle.poids * jour.nuit)
	_bord.set_shader_parameter(&"vignette", _image.oeil["vignette"])
	_bord.set_shader_parameter(&"grain", _image.oeil["grain"])


func _ouvrir_l_oeil() -> void:
	# Les trois boîtes des tréteaux sont pleines pour le joueur. Les mesurer
	# comme des murs de chaux changerait l'exposition du ciel et du couchant.
	for table in get_tree().get_nodes_in_group(&"petit_etal"):
		_rayon.add_exception(table)
	_visee = _mesurer()
	_lumiere = _visee
	pose = _exposer(_lumiere)
	_ouvrir()


## Les rayons estiment la luminance avant étalonnage, sans rapatrier l'image depuis le processeur graphique.
func _mesurer() -> float:
	var camera := get_viewport().get_camera_3d()
	if camera == null:
		return 1.0
	var base := camera.global_basis
	var ici := camera.global_position
	var haut := tan(deg_to_rad(camera.fov) * 0.5)
	var format := get_viewport().get_visible_rect().size.aspect()
	var somme := 0.0
	var poids := 0.0
	for r in _regards:
		var vers := (base * Vector3(r.x * haut * format, r.y * haut, -1.0)).normalized()
		var vu: float
		if _touche(ici, vers * 90.0):
			vu = _recu(_rayon.get_collision_point(), _rayon.get_collision_normal()) / PI
		elif vers.y < -0.02:
			vu = _recu(ici + vers * 60.0, Vector3.UP) / PI
		else:
			var y := maxf(0.0, vers.y)
			var ciel := jour.horizon.lerp(jour.milieu, smoothstep(0.0, 0.26, pow(y, 0.8)))
			ciel = ciel.lerp(jour.zenith, smoothstep(0.10, 0.85, y))
			vu = ciel.get_luminance()
		somme += log(clampf(vu, 0.0015, 6.0)) * r.z
		poids += r.z
	return exp(somme / poids)


func _touche(ici: Vector3, trajet: Vector3) -> bool:
	_rayon.global_position = ici
	_rayon.target_position = trajet
	_rayon.force_raycast_update()
	return _rayon.is_colliding()


func _exposer(luminance: float) -> float:
	var o := _image.oeil
	var mesure := clampf(pow(o["cible"] / maxf(luminance, 0.0001), o["regard"]), o["regardMin"], o["regardMax"])
	return _salle.exposer(mesure, jour)


## Lumière reçue par un mur ou un sol : ciel visible, soleil renvoyé, soleil direct.
func _recu(p: Vector3, n: Vector3) -> float:
	var c := _clarte.en(p + n)
	var cle := n.dot(Vector3(direction.x * 0.75, 0.62, direction.z * 0.75).normalized())
	var sens := 1.0 + (1.0 - 0.5 * jour.nuit) * (0.52 * cle - 0.20)
	var franc := 1.0 - jour.nuit
	var ciel := c.x * (1.0 - 0.42 * c.x * franc)
	var e := jour.ciel.lerp(jour.sol, 0.5 - 0.5 * n.y) * (jour.hemi * ciel * (sens + franc * (0.10 - 0.12 * cle)))
	var force := jour.force * franc
	e += jour.astre * Color(1.0, 0.86, 0.68) * (force * 0.56 * c.y * (1.0 - 0.46 * n.y))
	e += jour.astre * Color(1.0, 0.74, 0.46) * (force * 0.24 * c.z * (0.35 + 0.65 * maxf(cle, 0.0)))
	e += _diffus * ((0.35 + 0.65 * sqrt(c.x)) * sens)
	var face := n.dot(direction)
	if jour.force > 0.05 and face > 0.0:
		if not _touche(p + n * 0.1, direction * 60.0 - n * 0.1):
			e += jour.astre * _direct * face
	return (e * (PIERRE if n.y > 0.0 else _chaux)).get_luminance()
