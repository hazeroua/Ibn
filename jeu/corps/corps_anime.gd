class_name CorpsAnime
extends Node3D
## Un corps qui vit : interface commune du héros et des passants (CONTRATS.md).
## `animer(vitesse_locale, au_sol, delta)` à chaque pas de physique, `poser(nom)`, `regarder(point)`.

## Distance d'un cycle (deux pas) selon la vitesse : la même table que corps/outils/gestes.mjs.
const FOULEE: Array[Vector2] = [Vector2(0.0, 0.5), Vector2(0.8, 1.0), Vector2(1.4, 1.4), Vector2(1.9, 1.56), Vector2(3.4, 2.4), Vector2(5.4, 3.26)]
## Poses du contrat, et métiers : le nom de l'état dans l'arbre d'animation.
const ETATS: Dictionary[StringName, StringName] = {
	&"debout": &"sol", &"en_selle": &"en_selle", &"assis": &"assis", &"assis_siege": &"assis_siege", &"priere": &"priere",
	&"travail": &"marteler", &"marteler": &"marteler", &"petrir": &"petrir", &"balayer": &"balayer",
	&"parler": &"parler", &"ecouter": &"ecouter", &"attendre": &"attendre", &"vendre": &"vendre",
}
## Passants : distances (m) où l'on passe au niveau suivant, et nombre de pas de physique entre deux poses.
const NIVEAUX: Array[float] = [12.0, 24.0, 45.0]
const CADENCES: Array[int] = [1, 2, 3, 6]
const PORTEES_TISSU: Array[float] = [0.0, 3.0, 5.0, 7.0]
const PORTEES_OMBRES: Array[float] = [10.0, 16.0, 24.0, 28.0]
const PORTEES_APPUIS: Array[float] = [6.0, 8.0, 10.0, 12.0]
const P_ETAT := &"parameters/etat/transition_request"
const P_VITESSE := &"parameters/allures/blend_position"
const P_CADENCE := &"parameters/cadence/scale"
const P_BOUGE := &"parameters/bouge/blend_amount"
const P_AIR := &"parameters/air/blend_amount"
const P_SELLE := &"parameters/selle/blend_amount"
const P_TROT := &"parameters/cheval/scale"

## Taille du corps : un homme d'un mètre soixante-dix-sept vaut 1.
@export var echelle := 1.0

## Un passant s'allège loin de la caméra : pas d'appuis au sol, puis une pose sur deux, puis une sur quatre.
var sobre := false
## Porte une étoffe qui balance dans le dos.
var traine := true
## Décalage de départ, pour que deux voisins ne bougent pas ensemble (secondes).
var phase := 0.0
var rythme := 1.0
var longueur := 1.0
var amplitude := 1.0
## Geste de `poser(&"travail")`, selon le métier.
var travail := &"marteler"
var vente_assise := false

var pose := &"debout"

var _vitesse := 0.0
var _etat := &""
var _marteau: BoneAttachment3D
var _en_l_air := 0.0
var _regard := 0.0
var _retard := 0.0
var _cible := Vector3.ZERO
var _vise := false
var _lacet := 0.0
var _place := Vector3.ZERO
var _niveau := 0
var _intervalle := 1
var _distances: Node
var _source_proche: ArrayMesh
var en_lot := false
var _cadence_repos := 1
var _hors_champ := false
var _lointain := false
var _visage := true
var _ombre := true
var _abrite := false
var _sonde_mur: RayCast3D
var _tour := 0
var _attente := 0.0
var _immobile := 0.0
var _cap := 0.0
var _virage := 0.0
var _elan := 0.0
var _marche := 0.0
var _temps := 0.0
@onready var _attention := Node3D.new()
var _sursaut := 0.0
var _humeur := &"repos"
var _intensite := 0.0
var _fin := false
@onready var _souplesse := preload("res://corps/souplesse.gd").new()
@onready var _drape := preload("res://corps/drape.gd").new()

@onready var squelette: Skeleton3D = $Squelette
@onready var arbre: AnimationTree = $Arbre
@onready var _oeil: Node3D = $Regard
@onready var _tete: LookAtModifier3D = $Squelette/Tete
@onready var _pieds: PiedsAuSol = $Squelette/Viser
@onready var _jambes: TwoBoneIK3D = $Squelette/Jambes
@onready var _redresser: PiedsAuSol = $Squelette/Redresser
@onready var _yeux: Array[LookAtModifier3D] = [$Squelette/OeilG, $Squelette/OeilD]
@onready var _etoffe: SpringBoneSimulator3D = $Squelette/Etoffe


func _ready() -> void:
	squelette.scale = Vector3.ONE * echelle
	if not sobre:
		# Palette de l'étudiant de Three.js : laine écrue, burnous bleu ardoise et galon d'or vieilli.
		var chair := squelette.get_node(^"Chair") as MeshInstance3D
		var habit := squelette.get_node(^"Habit") as MeshInstance3D
		chair.set_instance_shader_parameter(&"teint", _couleur_heros("9c7555"))
		chair.set_instance_shader_parameter(&"poil", _couleur_heros("17110d"))
		chair.set_instance_shader_parameter(&"iris", _couleur_heros("3f2614"))
		habit.set_instance_shader_parameter(&"robe", _couleur_heros("a3977f"))
		habit.set_instance_shader_parameter(&"ceinture", _couleur_heros("4a302b"))
		habit.set_instance_shader_parameter(&"manteau", _couleur_heros("33424e"))
		habit.set_instance_shader_parameter(&"coiffe", _couleur_heros("a89c86"))
		habit.set_instance_shader_parameter(&"cuir", _couleur_heros("5f4529"))
		habit.set_instance_shader_parameter(&"galon", _couleur_heros("75664a"))
		habit.set_instance_shader_parameter(&"motif", Vector4(0.0, 0.0, 0.16, 0.0))
		var source := "res://corps/donnees/three_heros.res"
		if ResourceLoader.exists(source):
			chair.mesh = load(source)
			_drape.gain = 1.65
			chair.set_instance_shader_parameter(&"arriere", Vector4(0, 0, 1, 1.65))
			habit.visible = false
	add_child(_attention)
	var surface := $Squelette/Chair as MeshInstance3D
	if not $Squelette/Habit.visible:
		var chemin := "res://corps/donnees/fins/" + surface.mesh.resource_path.get_file()
		if ResourceLoader.exists(chemin):
			_fin = true
			var vue := get_viewport()
			if not vue.has_meta(&"details_corps"):
				_distances = preload("res://corps/distances.gd").new()
				vue.set_meta(&"details_corps",_distances)
				vue.add_child.call_deferred(_distances)
			else:
				_distances = vue.get_meta(&"details_corps")
			surface.mesh = load(_distances.choisir(self,chemin))
			_source_proche = surface.mesh
			_distances.inscrire(self,surface,_source_proche,get_parent().is_in_group(&"orant"))
			surface.tree_entered.connect(_reinscrire)
			_regler_detail(surface)
			_attention.position = _oeil.position
			_tete.primary_limit_angle = deg_to_rad(30.0)
			_tete.primary_damp_threshold = 0.97
			_tete.target_node = _tete.get_path_to(_attention)
			for oeil in _yeux:
				oeil.duration = 0.065
	_place = global_position
	_cap = global_rotation.y
	_temps = phase * 3.27
	_lacet = phase * 2.4
	_souplesse.preparer(squelette, _pieds)
	_souplesse.heros = not sobre
	_pieds.heros = not sobre
	_souplesse.amplitude = amplitude
	_drape.preparer(squelette, $Squelette/Chair, phase)
	if $Squelette/Habit.visible:
		$Squelette/Chair.material_override = null
		_drape.active = false
	else:
		_centrer_yeux(_drape.maille)
	_changer(&"sol")
	var p := get_parent() as CollisionObject3D
	if p:
		_pieds.exclure(p)
	_etoffe.active = traine and not _drape.active
	if sobre:
		# Sans pose nouvelle, ni appuis, ni regard, ni étoffe : un corps en réserve ne coûte rien
		squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		_pieds.pas_sonde = 4
		_sonde_mur = RayCast3D.new()
		_sonde_mur.enabled = false
		_sonde_mur.top_level = true
		add_child(_sonde_mur)
		_sonde_mur.collision_mask = Monde.COUCHE_DECOR
	_tour = int(phase * 60.0)
	if phase > 0.0:
		# Activer le cycle pendant l'amorçage, sinon le mélange au repos
		# laisse tous les marcheurs au premier talon du même film.
		arbre.set(P_BOUGE, 1.0)
		arbre.advance(0.0)
		arbre.advance(phase)
		arbre.set(P_BOUGE, 0.0)
		arbre.advance(phase)


func _reinscrire() -> void:
	if is_instance_valid(_distances):
		_distances.inscrire(self,_drape.maille,_source_proche,get_parent().is_in_group(&"orant"))


static func _couleur_heros(code: String) -> Vector3:
	var c := Color(code).srgb_to_linear()
	return Vector3(c.r, c.g, c.b)


func _centrer_yeux(surface: MeshInstance3D) -> void:
	if not surface.mesh.has_meta(&"pivots_yeux"):
		return
	# Les variantes d'une même carrure ont des orbites différentes.
	var centres: PackedVector3Array = surface.mesh.get_meta(&"pivots_yeux")
	var peau := surface.skin.duplicate() as Skin
	# La manche et la main du patron Three partent à 176 mm de l'axe du
	# corps. Les pivots, eux, ont déjà été écartés selon la carrure. Sans
	# cette correction les doigts tournent autour d'un point hors de la paume.
	if _fin and sobre:
		for cote: String in ["G", "D"]:
			var poignet := squelette.find_bone("main" + cote)
			var axe := -0.176 if cote == "G" else 0.176
			var ecart := squelette.get_bone_global_rest(poignet).origin.x - axe
			for j in range(poignet - 3, poignet + 16):
				var ancre := peau.get_bind_pose(j)
				if j <= poignet:
					ancre.origin.x = -axe
				else:
					ancre.origin.x += ecart
				peau.set_bind_pose(j, ancre)
	for i in 2:
		var k := squelette.find_bone("oeilG" if i == 0 else "oeilD")
		var local := centres[i] - squelette.get_bone_global_rest(squelette.get_bone_parent(k)).origin
		squelette.set_bone_rest(k, Transform3D(Basis.IDENTITY, local))
		squelette.set_bone_pose_position(k, local)
		peau.set_bind_pose(k, Transform3D(Basis.IDENTITY, -centres[i]))
		_yeux[i].primary_damp_threshold = 0.97
		_yeux[i].secondary_damp_threshold = 0.97
		_yeux[i].primary_limit_angle = deg_to_rad(15.0)
		_yeux[i].secondary_limit_angle = deg_to_rad(9.0)
	surface.skin = peau


func partager_appuis(habit: MeshInstance3D) -> void:
	_drape.partager(habit)
	if _distances:
		var chemin := "res://corps/donnees/fins/" + habit.mesh.resource_path.get_file()
		if ResourceLoader.exists(chemin):
			var source := load(chemin) as ArrayMesh
			habit.skin = _drape.maille.skin
			habit.mesh = source
			_distances.inscrire(self,habit,source,true)


## vitesse_locale : dans le repère du corps, -Z devant.
func animer(vitesse_locale: Vector3, au_sol: bool, delta: float) -> void:
	if sobre:
		_attente += delta
		_tour += 1
		if _tour % 8 == 0:
			_mesurer()
		# Un geste sur place peut être échantillonné moins souvent au loin.
		var cadence := CADENCES[_niveau] if pose == &"priere" else _intervalle
		if _niveau <= 1 and pose != &"debout" and pose != &"priere":
			cadence = maxi(cadence, _cadence_repos)
		if _niveau >= 2 and pose != &"debout":
			cadence *= 2
		if pose != &"priere":
			if _lointain and pose != &"debout":
				cadence = 60 if _hors_champ else 20
			elif _hors_champ:
				cadence = 15 if pose == &"debout" else 30
			elif _niveau == 2 and Reglages.qualite <= 1:
				cadence = 4 if pose == &"debout" else 8
		if en_lot and pose == &"debout" and _fin:
			_marche = smoothstep(0.02,0.78,vitesse_locale.length())
			_attente = minf(_attente,0.10)
			return
		if _tour % cadence != 0:
			return
		delta = _attente
		_attente = 0.0
	var v := Vector2(vitesse_locale.x, vitesse_locale.z).length() / echelle
	var transport := global_position.distance_squared_to(_place) > 1.0
	var cap := global_rotation.y
	var tour := 0.0 if transport else angle_difference(_cap, cap) / maxf(delta, 0.001)
	_cap = cap
	_virage = lerpf(_virage, clampf(tour * 0.17, -1.0, 1.0), 1.0 - exp(-11.0 * delta))
	_elan = lerpf(_elan, clampf((v - _vitesse) * 2.8, -1.0, 1.0), 1.0 - exp(-8.0 * delta))
	_temps += delta * rythme
	_vitesse = move_toward(_vitesse, v, 14.0 * delta)
	_en_l_air = 0.0 if au_sol else _en_l_air + delta
	if pose == &"debout":
		_changer(&"air" if _en_l_air > 0.09 else &"sol")
		if _etat == &"air":
			var a: float = arbre.get(P_AIR)
			arbre.set(P_AIR, lerpf(a, smoothstep(2.5, -3.5, vitesse_locale.y), 1.0 - exp(-9.0 * delta)))
		var sens := -1.0 if vitesse_locale.z > 0.6 * v * echelle and v > 0.1 else 1.0
		var allure := _vitesse * longueur * (1.0 - 0.24 * absf(_virage))
		_marche = move_toward(_marche, smoothstep(0.015, 0.78, allure), delta * (6.7 if v > 0.2 else 4.9))
		arbre.set(P_VITESSE, allure)
		arbre.set(P_BOUGE, _marche)
		# Distance réelle / longueur du cycle mélangé, même au départ et en virage.
		arbre.set(P_CADENCE, sens * v / (foulee(maxf(0.8, allure)) * maxf(_marche, 0.37)))
	elif pose == &"en_selle":
		var g := smoothstep(3.5, 7.0, v)
		arbre.set(P_SELLE, g)
		arbre.set(P_TROT, lerpf(clampf(v * 0.6, 0.15, 1.0), 1.9, g))
	if transport:
		_pieds.oublier()
		_drape.neuf = true
	_place = global_position
	var debout := pose == &"debout" and _etat == &"sol" and _niveau == 0
	if sobre and debout:
		# Les appuis restent actifs, mais la dalle immobile est déjà connue.
		_immobile = _immobile + delta if _vitesse < 0.02 else 0.0
		_pieds.pas_sonde = 24 if _immobile > 0.8 else 4
	_pieds.vitesse = v
	_pieds.actif_sol = debout
	_jambes.active = debout
	_pieds.active = debout
	_redresser.active = debout
	if _niveau == 0:
		_suivre_du_regard(delta)
		_souplesse.active = _etat != &"priere" and _etat != &"air" and pose != &"en_selle"
		_souplesse.geste = _etat
		_souplesse.vente = vente_assise and pose == &"assis"
		_souplesse.marche = _marche
		_souplesse.virage = _virage
		_souplesse.elan = _elan
		_souplesse.temps = _temps
	_drape.vitesse = vitesse_locale / echelle
	_drape.virage = _virage
	_drape.sol = au_sol and pose != &"en_selle"
	_drape.vise = _fin and _visage and _niveau == 0 and pose != &"priere"
	_drape.clignement = 0.0
	if pose == &"priere" or not _visage or _niveau > 0:
		_drape.mimique = Vector4.ZERO
	if _visage and _niveau == 0 and pose != &"priere":
		var cycle := fposmod(_temps + 1.27, 4.4 + 1.55 * sin(phase * 7.0))
		_drape.clignement = smoothstep(0.0, 0.065, cycle) * (1.0 - smoothstep(0.080, 0.190, cycle))
		if _fin:
			_exprimer(delta)
	var duree := delta
	if pose != &"priere" and pose != &"debout" and pose != &"en_selle":
		duree *= rythme * (1.0 + 0.075 * sin(_temps * 1.41))
	arbre.advance(duree)
	if sobre and _niveau == 0:
		squelette.advance(delta)
	elif _niveau > 0 and _drape.active:
		_drape.suivre(squelette, delta, false)


func poser(nom: StringName) -> void:
	if not ETATS.has(nom):
		push_warning("Pose inconnue : %s" % nom)
		return
	pose = nom
	_pieds.oublier()
	if nom != &"debout":
		_marche = 0.0
		_changer(travail if nom == &"travail" else ETATS[nom])


## Décale son geste, pour que deux voisins posés au même instant ne bougent pas ensemble. À faire hors de vue : le geste saute.
func decaler() -> void:
	arbre.advance(0.0)
	arbre.advance(phase)


## Suite de la prière, à `depuis` secondes de son début (un tour dure 40 s et recommence) : debout, incliné, debout, prosterné,
## assis, prosterné. Donner à tous la même horloge ; qui arrive en retard rejoint le rang au bon moment.
func prier(depuis: float = 0.0) -> void:
	pose = &"priere"
	_pieds.oublier()
	_etat = &""
	_changer(&"priere")
	arbre.advance(0.0)
	arbre.advance(fposmod(depuis, 40.0))


## Tourne la tête et les yeux vers un point du monde. Un point derrière lui, ou aucun, et le regard revient devant.
func regarder(point: Vector3) -> void:
	if not _vise and pose != &"priere":
		_sursaut = 0.31
		_retard = 0.083
	_cible = point
	_vise = true


func ne_plus_regarder() -> void:
	_vise = false


static func foulee(v: float) -> float:
	for i in range(1, FOULEE.size()):
		if v <= FOULEE[i].x:
			return remap(v, FOULEE[i - 1].x, FOULEE[i].x, FOULEE[i - 1].y, FOULEE[i].y)
	return FOULEE[FOULEE.size() - 1].y * v / FOULEE[FOULEE.size() - 1].x


## Près : tout. Plus loin, ou dans le dos de la caméra : moins souvent, sans appuis, sans regard et sans étoffe calculée.
func _mesurer() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var vers := global_position - cam.global_position
	var d := vers.length()
	_lointain = d > 60.0
	_intervalle = 1 if d < 3.0 else (2 if d < 7.5 else (3 if d < 15.0 else (4 if d < 30.0 else 6)))
	var qualite := Reglages.qualite
	var priere := pose == &"priere"
	_visage = d < (9.5 if _fin else 6.5) or priere
	if _fin:
		_regler_detail(_drape.maille)
	var limite := PORTEES_OMBRES[qualite]
	var ombre := priere or d < limite + (1.0 if _ombre else 0.0)
	_drape.tramer(_drape._effacement, 0.0 if priere else smoothstep(limite - 5.0, limite, d))
	if ombre != _ombre:
		_ombre = ombre
		_drape.maille.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_cadence_repos = 3 if d > 6.5 else (2 if d > 2.5 else 1)
	_drape.portee_complete = d <= PORTEES_TISSU[qualite]
	var n := 0
	while n < 3 and d > NIVEAUX[n]:
		n += 1
	if not priere and n == 0 and d > maxf(8.0, PORTEES_APPUIS[qualite]):
		n = 1
	# Une marge derrière la caméra laisse encore bouger les ombres proches.
	_hors_champ = not priere and d > 4.0 and vers.dot(cam.global_basis.z) > 2.0
	if d > 3.0 and -vers.dot(cam.global_basis.z) < 0.48 * d:
		n = 3
	if n <= 1 and d > 3.0 and pose != &"priere":
		if _tour % 24 == 0:
			_abrite = _derriere_mur(cam)
		if _abrite:
			n = 2
			_hors_champ = true
	else:
		_abrite = false
	var yeux := n == 0 and _visage
	if _yeux[0].active != yeux:
		_yeux[0].active = yeux
		_yeux[1].active = yeux
	if n == _niveau:
		return
	var change := (n == 0) != (_niveau == 0)
	_niveau = n
	if not change:
		return
	_pieds.oublier()
	_tete.active = n == 0
	_etoffe.active = traine and n == 0 and not _drape.active

func _derriere_mur(cam: Camera3D) -> bool:
	_sonde_mur.global_position = cam.global_position
	for i in range(-1, 2):
		var h := 0.35 if i == 0 else 1.8 * echelle
		_sonde_mur.target_position = global_position - cam.global_position + Vector3.UP * h + cam.global_basis.x * (0.4 * i)
		_sonde_mur.force_raycast_update()
		if not _sonde_mur.is_colliding():
			return false
	return true


func _changer(etat: StringName) -> void:
	if etat == _etat:
		return
	if etat == &"marteler" and not _marteau:
		var outil := preload("res://corps/marteau.gd").new()
		outil.fixer(squelette)
		_marteau = outil
	if _marteau:
		_marteau.visible = etat == &"marteler"
	_etat = etat
	if etat == &"priere":
		_souplesse.active = false
		_pieds.active = false
		_redresser.active = false
		_jambes.active = false
	arbre.set(P_ETAT, etat)


func _suivre_du_regard(delta: float) -> void:
	var haut := 1.62 * echelle
	var coup := sin(_lacet) + 0.29 * sin(3.2 * _lacet)
	var repos := Vector3(coup * 1.2 - 1.9 * _virage, haut - 0.35 + 0.13 * sin(_lacet * 1.8), -5.0)
	_lacet += delta * 0.37 * rythme
	var but := repos
	var voulu := 0.0
	if _vise:
		var l := to_local(_cible)
		if l.z < 0.35 * absf(l.x) and l.length() > 0.4:
			but = l
			voulu = 1.0
	_regard = move_toward(_regard, voulu, 2.4 * delta)
	if _visage and pose != &"priere":
		# Petites fixations entre les mouvements lents de la tête. L'écart
		# angulaire se réduit quand l'interlocuteur capte le regard.
		var fixation := tanh(11.0 * sin(_temps * 1.43 + 0.25 * sin(_temps * 1.33)))
		var angle := 0.0065 * (1.0 - 0.52 * _regard)
		but += Vector3(fixation, 0.42 * tanh(9.0 * sin(_temps * 1.93)), 0.0) * angle * absf(but.z)
	var rapide := _fin and pose != &"priere"
	_oeil.position = _oeil.position.lerp(but, 1.0 - exp((-32.0 if rapide else -7.0) * delta))
	_retard = maxf(0.0, _retard - delta)
	if _fin and _retard == 0.0:
		_attention.position = _attention.position.lerp(but, 1.0 - exp(-6.3 * delta)) if rapide else _oeil.position
	var veille := 0.19 + 0.16 * absf(_virage) if pose == &"debout" else 0.0
	_tete.influence = lerpf(veille, 1.0, smoothstep(0.0, 1.0, _regard))


func _regler_detail(surface: MeshInstance3D) -> void:
	var biais := 0.72 if Reglages.qualite == 0 else (1.22 if Reglages.qualite >= 2 else 1.0)
	if not is_equal_approx(surface.lod_bias, biais):
		surface.lod_bias = biais


## Direction d'acteur facultative, indépendante du geste des bras.
func exprimer(humeur: StringName = &"repos", intensite := 1.0) -> void:
	_humeur = humeur
	_intensite = clampf(intensite, 0.0, 1.0)


func _exprimer(delta: float) -> void:
	var t := _temps
	var dit := _etat == &"parler" or _etat == &"vendre" or _humeur == &"parole"
	var effort := 0.0
	if _etat == &"marteler" or _etat == &"petrir" or _etat == &"balayer":
		effort = 0.57 * smoothstep(0.42, 0.97, sin(t * 5.2))
	if _humeur == &"effort":
		effort = _intensite
	var sourire := _intensite if _humeur == &"sourire" else 0.0
	if _etat == &"ecouter" and _humeur == &"repos":
		sourire = 0.19 * smoothstep(0.1, 0.88, sin(t * 1.81 + phase))
	_sursaut = maxf(0.0, _sursaut - delta)
	var surpris := _intensite if _humeur == &"surprise" else 0.16 * sin(_sursaut * 10.1)
	# Battements syllabiques sans piste phonétique. Les occlusives et les
	# pauses interrompent aussi l'interpolation, y compris en plein sourire.
	var phrase := smoothstep(-0.74, -0.24, sin(2.57 * t + sin(t))) if dit else 0.0
	var voyelle := smoothstep(-0.59, 0.98, sin(24.1*t + 0.93*sin(9.7*t)))
	var bouche := phrase * voyelle
	if _humeur == &"M" or _humeur == &"B" or _humeur == &"P" or _humeur == &"pause":
		bouche = 0.0
	var but := Vector4(bouche, bouche * 0.55, sourire, surpris - effort)
	_drape.mimique = _drape.mimique.lerp(but, 1.0-exp(-17.0*delta))
	_drape.mimique.x = bouche
	if bouche == 0.0:
		_drape.mimique.y = 0.0
	if but == Vector4.ZERO and _drape.mimique.length_squared() < 0.0001:
		_drape.mimique = Vector4.ZERO
