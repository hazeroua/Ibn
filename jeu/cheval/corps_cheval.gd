class_name CorpsCheval
extends Node3D
## L'image de Barq : peau, crins, ombre simple, mouvements. `Barq` lui donne sa vitesse à chaque pas de physique ;
## entre deux pas, la phase avance avec la même fraction que la place affichée, donc le sabot posé ne glisse pas.

const DOSSIER := "res://cheval/barq/"
const SIEGE := Vector3(0.0, 1.466, 0.05)
## De l'assise au point que le cavalier prend pour origine.
const SOUS_SIEGE := 0.716
const OS_CORPS := Vector3(0.0, 1.15, 0.0)

var vitesse := 0.0
var au_sol := true
var broute := false
## Avancée du saut, de 0 à 1 ; négatif : pas de saut.
var saut := -1.0
var appuis: AppuisCheval
var os: Skeleton3D

var _phase := 0.0
var _phase_avant := 0.0
var _v_avant := 0.0
var _en_l_air := 0.0
var _temps := 0.0
var _clin := 3.0
var _arbre: AnimationTree
var _regard: LookAtModifier3D
var _cible: Node3D
var _vent := 0.0
var _loin := false
var _meches := PackedInt32Array()
var _tronc: int
var _cou: int
var _queue: int
var _crins: SpringBoneSimulator3D
var _paupieres := 0
var _oreilles := PackedInt32Array()
var _haut_paupieres := Vector3.ZERO


func _ready() -> void:
	os = OssatureCheval.squelette()
	os.name = "Os"
	add_child(os)
	_habiller()
	_animer()
	_corriger()
	_assouplir_crins()
	for i in OssatureCheval.CRINS:
		_meches.append(os.find_bone("crinA%d" % (i + 1)))
	_tronc = os.find_bone("tronc")
	_cou = os.find_bone("cou1")
	_queue = os.find_bone("queue1")
	_paupieres = os.find_bone("paupieres")
	_haut_paupieres = os.get_bone_rest(_paupieres).origin
	_oreilles = PackedInt32Array([os.find_bone("oreilleG"), os.find_bone("oreilleD")])


func _habiller() -> void:
	var peau := OssatureCheval.peau()
	var robe := ShaderMaterial.new()
	robe.shader = load("res://cheval/cheval.gdshader")
	for m: String in ["poil", "cuir", "laine"]:
		robe.set_shader_parameter(m + "_couleur", load(Matieres.DOSSIER + m + "_couleur.webp"))
		robe.set_shader_parameter(m + "_relief", load(Matieres.DOSSIER + m + "_relief.webp"))
	var crins := ShaderMaterial.new()
	crins.shader = load("res://cheval/crins.gdshader")
	for m: Array in [["corps", robe], ["crins", crins], ["ombre", null]]:
		var i := MeshInstance3D.new()
		i.name = String(m[0]).capitalize()
		i.mesh = load(DOSSIER + m[0] + ".res")
		i.skin = peau
		if m[0] == "crins":
			i.visibility_range_end = 48.0
			i.visibility_range_end_margin = 3.0
		i.material_override = m[1]
		# Une seule ombre, tirée d'une maille simple et fermée : ni crins ni lanières.
		i.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY if m[0] == "ombre" else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		i.extra_cull_margin = 0.6
		os.add_child(i)
		i.skeleton = ^".."


func _animer() -> void:
	var lecteur := AnimationPlayer.new()
	lecteur.name = "Lecteur"
	lecteur.add_animation_library(&"", load(DOSSIER + "mouvements.res"))
	add_child(lecteur)
	var allures := AnimationNodeBlendSpace1D.new()
	allures.min_space = 0.0
	allures.max_space = 12.0
	allures.sync = true
	for i in AlluresCheval.LIGNES.size():
		allures.add_blend_point(_clip("allure%d" % i), AlluresCheval.LIGNES[i][AlluresCheval.VITESSE], -1, StringName("allure%d" % i))
	var ebroue := AnimationNodeOneShot.new()
	ebroue.fadein_time = 0.2
	ebroue.fadeout_time = 0.35
	ebroue.filter_enabled = true
	for o: String in ["cou1", "cou2", "tete"]:
		ebroue.set_filter_path(NodePath("Os:" + o), true)
	var a := AnimationNodeBlendTree.new()
	a.add_node(&"allures", allures)
	a.add_node(&"cadence", AnimationNodeTimeSeek.new())
	a.add_node(&"arret", _clip("arret"))
	a.add_node(&"broute", _clip("broute"))
	a.add_node(&"repos", AnimationNodeBlend2.new())
	a.add_node(&"allant", AnimationNodeBlend2.new())
	a.add_node(&"clip_ebroue", _clip("ebroue"))
	a.add_node(&"ebroue", ebroue)
	a.add_node(&"clip_saut", _clip("saut"))
	a.add_node(&"instant", AnimationNodeTimeSeek.new())
	a.add_node(&"air", AnimationNodeBlend2.new())
	for l: Array in [[&"cadence", 0, &"allures"], [&"repos", 0, &"arret"], [&"repos", 1, &"broute"], [&"allant", 0, &"repos"],
			[&"allant", 1, &"cadence"], [&"ebroue", 0, &"allant"], [&"ebroue", 1, &"clip_ebroue"], [&"instant", 0, &"clip_saut"],
			[&"air", 0, &"ebroue"], [&"air", 1, &"instant"], [&"output", 0, &"air"]]:
		a.connect_node(l[0], l[1], l[2])
	_arbre = AnimationTree.new()
	_arbre.name = "Arbre"
	_arbre.tree_root = a
	_arbre.anim_player = ^"../Lecteur"
	_arbre.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	add_child(_arbre)
	_arbre.active = true


static func _clip(nom: String) -> AnimationNodeAnimation:
	var n := AnimationNodeAnimation.new()
	n.animation = nom
	return n


## Dans l'ordre : regard, puis sabots tenus au sol.
func _corriger() -> void:
	_regard = LookAtModifier3D.new()
	_regard.name = "Regard"
	os.add_child(_regard)
	_regard.bone_name = "tete"
	_regard.forward_axis = SkeletonModifier3D.BONE_AXIS_MINUS_Z
	_regard.primary_rotation_axis = Vector3.AXIS_Y
	_regard.use_secondary_rotation = false
	_regard.use_angle_limitation = true
	_regard.symmetry_limitation = true
	_regard.primary_limit_angle = deg_to_rad(75.0)
	_regard.duration = 0.7
	_regard.influence = 0.6
	appuis = AppuisCheval.new()
	appuis.name = "Appuis"
	os.add_child(appuis)
	appuis.preparer(os)




func _assouplir_crins() -> void:
	var r := SpringBoneSimulator3D.new()
	r.name = "CrinsSouples"
	os.add_child(r)
	r.setting_count = OssatureCheval.CRINS + 2
	for i in r.setting_count:
		var queue := i == OssatureCheval.CRINS + 1
		var toupet := i == OssatureCheval.CRINS
		r.set_root_bone_name(i, "queue2" if queue else ("toupet1" if toupet else "crinA%d" % (i + 1)))
		r.set_end_bone_name(i, "queue5" if queue else ("toupet2" if toupet else "crinC%d" % (i + 1)))
		r.set_extend_end_bone(i, true)
		r.set_end_bone_direction(i, SkeletonModifier3D.BONE_DIRECTION_FROM_PARENT)
		r.set_end_bone_length(i, 0.25 if queue else 0.1)
		r.set_stiffness(i, 1.3 if queue else 1.9)
		r.set_drag(i, 0.4)
		r.set_gravity(i, 0.35)
		r.set_radius(i, 0.015)
	# L'encolure arrête la crinière.
	for c: Array in [["cou1", Vector3(0, 0.16, -0.12), 0.085], ["cou2", Vector3(0, 0.1, -0.03), 0.065]]:
		var forme := SpringBoneCollisionCapsule3D.new()
		r.add_child(forme)
		forme.bone_name = c[0]
		forme.radius = c[2]
		forme.height = 0.42
		forme.position_offset = c[1]
		forme.rotation_offset = Quaternion(Vector3.RIGHT, -0.65)
	_crins = r


## À chaque pas de physique : la phase avance de ce que le cheval a vraiment parcouru.
func avancer(v: float, delta: float) -> void:
	_phase_avant = _phase
	_v_avant = vitesse
	vitesse = v
	if v > 0.02:
		_phase += AlluresCheval.cadence(v) * delta
	_en_l_air = move_toward(_en_l_air, 1.0 if saut >= 0.0 else 0.0, delta * (9.0 if saut >= 0.0 else 5.0))


func phase() -> float:
	return fposmod(_phase, 1.0)


## Déplacé d'un coup : ni appui ni crin ne doit s'étirer depuis l'ancienne place.
func oublier() -> void:
	appuis.oublier()
	_crins.reset()


func regarder(n: Node3D) -> void:
	if n == _cible:
		return
	_cible = n
	var chemin := _regard.get_path_to(n) if n else NodePath()
	if _regard.target_node != chemin:
		_regard.target_node = chemin


func ebrouer() -> void:
	_arbre.set(&"parameters/ebroue/request", AnimationNodeOneShot.ONE_SHOT_REQUEST_FIRE)


## Repère des étriers et du pommeau, exprimé dans les coordonnées de la maille au repos.
func dos() -> Transform3D:
	var c := _balancement()
	var b := Basis.from_euler(Vector3(c.y, 0.0, c.z))
	return Transform3D(b, OS_CORPS + Vector3.UP * c.x - b * OS_CORPS)


## Origine du cavalier dans le repère de cette image : l'assise suit exactement l'os du corps.
func assise() -> Transform3D:
	var c := _balancement()
	var p := OS_CORPS + Vector3(0.0, c.x, 0.0) + Basis.from_euler(Vector3(c.y, 0.0, c.z)) * (SIEGE - OS_CORPS)
	# Le cavalier absorbe les deux tiers du tangage dans ses hanches.
	var b := Basis(Vector3.RIGHT, c.y * 0.35)
	return Transform3D(b, p - b.y * SOUS_SIEGE)


func _balancement() -> Vector3:
	var c := AlluresCheval.corps(vitesse, phase()) * (1.0 - _en_l_air)
	c.x -= 0.01 * (1.0 - AlluresCheval.allant(vitesse))
	if _en_l_air > 0.0:
		c.y += AlluresCheval.tangage_saut(clampf(saut, 0.0, 1.0) if saut >= 0.0 else 1.0) * _en_l_air
	return c


## L'assise telle qu'elle est dessinée, pour mesurer l'écart avec le cavalier.
func siege_vu() -> Vector3:
	return os.get_global_transform_interpolated() * (os.get_bone_global_pose(os.find_bone("corps")) * (SIEGE - OS_CORPS))


func _process(delta: float) -> void:
	if delta <= 0.0:
		return
	var distance := global_position.distance_squared_to(Monde.camera.global_position) if is_instance_valid(Monde.camera) else 0.0
	_loin = distance > (900.0 if _loin else 1225.0)
	var souple := not _loin and Reglages.qualite > 0
	if _crins.active != souple:
		_crins.active = souple
		if souple:
			_crins.reset()
	var f := Engine.get_physics_interpolation_fraction()
	var vue := lerpf(_phase_avant, _phase, f)
	var v := lerpf(_v_avant, vitesse, f)
	appuis.au_sol = au_sol
	var appui := AlluresCheval.lire(v, AlluresCheval.APPUI)
	# À pleine vitesse, la pince effleure le terrain avant la mise en charge.
	# Tenir aussi ces 13 ms de contact évite qu'elle chasse en avant dans un virage.
	var abord := 0.029 * smoothstep(5.2, 10.5, v)
	appuis.duree = (appui + abord) / AlluresCheval.cadence(v)
	for i in 4:
		appuis.porte[i] = v < 0.05 or fposmod(vue - AlluresCheval.instant(v, i) + abord, 1.0) < appui + abord
	# Le mélange peut désactiver la branche de marche au repos. Au redémarrage,
	# relire exactement la phase des appuis, sans accumuler de décalage entre les clips.
	_arbre.set(&"parameters/cadence/seek_request", fposmod(vue, 1.0))
	_arbre.set(&"parameters/allures/blend_position", clampf(v, AlluresCheval.LIGNES[0][0], 12.0))
	_arbre.set(&"parameters/allant/blend_amount", AlluresCheval.allant(v))
	var b: float = _arbre.get(&"parameters/repos/blend_amount")
	_arbre.set(&"parameters/repos/blend_amount", move_toward(b, 1.0 if broute else 0.0, delta * 0.8))
	_arbre.set(&"parameters/air/blend_amount", _en_l_air)
	_arbre.set(&"parameters/instant/seek_request", clampf(saut, 0.0, 0.999) if saut >= 0.0 else 0.999)
	_arbre.advance(delta)
	_vivre(delta, v)
	# Le vent relatif garde une composante constante même à vitesse stabilisée.
	var a := TAU * vue
	_vent = lerpf(_vent, smoothstep(1.0, 11.0, v), 1.0 - exp(-5.0 * delta))
	var battement := sin(a - 0.8) * _vent
	var souffle := sin(_temps * 2.45 + 0.3 * sin(_temps * 0.62))
	os.set_bone_pose_scale(_tronc, Vector3(1.0 + 0.009 * souffle, 1.0, 1.0))
	_ajouter(_cou, Vector3(-0.042 * battement + 0.009 * souffle, appuis.lacet * 0.07, 0.0))
	_ajouter(_queue, Vector3(-0.18 * _vent - 0.07 * battement, 0.0, -0.14 * appuis.lacet + 0.08 * sin(a) * _vent))
	if souple:
		_crins.external_force = global_basis * Vector3(-0.23 * appuis.lacet, 0.12 * battement, 0.85 * _vent)
	elif not _loin:
		# Sans ressorts, une onde se propage de la nuque au garrot.
		for i in OssatureCheval.CRINS:
			os.set_bone_pose_rotation(_meches[i], Quaternion(Vector3.RIGHT, -_vent * (0.52 + 0.13 * sin(a + i * 0.68))))


func _ajouter(i: int, rotation_locale: Vector3) -> void:
	os.set_bone_pose_rotation(i, os.get_bone_pose_rotation(i) * Quaternion.from_euler(rotation_locale))


## Clin d'œil, oreilles qui écoutent ; couchées vers l'arrière au galop.
func _vivre(delta: float, v: float) -> void:
	_temps += delta
	_clin -= delta
	if _clin < -0.22:
		_clin = randf_range(1.8, 6.0)
	var ferme := sin(PI * clampf(-_clin / 0.22, 0.0, 1.0))
	os.set_bone_pose_position(_paupieres, _haut_paupieres + Vector3(0.0, -0.017 * ferme, 0.002 * ferme))
	var couche := 0.45 * smoothstep(5.0, 11.0, v)
	for i in 2:
		var ecoute := sin(_temps * 0.7 + i * 2.1) * sin(_temps * 0.31 + i)
		os.set_bone_pose_rotation(_oreilles[i], Quaternion.from_euler(Vector3(couche + 0.12 * ecoute, 0.5 * ecoute * (1.0 - couche), 0.0)))
