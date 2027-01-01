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
var _arbre: AnimationTree
var _cible: Node3D
var _loin := false
var _fines := false
var _meches := PackedInt32Array()
var _os: Dictionary[StringName, int]
var _queue := PackedInt32Array()
var _oreilles := PackedInt32Array()
var _boulets := PackedInt32Array()
var _haut_paupieres := Vector3.ZERO
var _dos_vu := Transform3D.IDENTITY
var _dos_inverse := Transform3D.IDENTITY
var vie := preload("res://cheval/vie.gd").new()
var prise := 1.0
var monte := false
var phase_vue := 0.0
var vitesse_vue := 0.0
var galop_vu := 0.0
var main := Vector3.ZERO


func _ready() -> void:
	os = OssatureCheval.squelette()
	os.name = "Os"
	add_child(os)
	_habiller()
	_animer()
	appuis = AppuisCheval.new()
	appuis.name = "Appuis"
	os.add_child(appuis)
	appuis.preparer(os)
	_os = OssatureCheval.rangs()
	_dos_inverse = os.get_bone_global_rest(_os[&"tronc"]).affine_inverse()
	for i in OssatureCheval.CRINS:
		for nom: String in ["A", "B", "C"]:
			_meches.append(os.find_bone("crin%s%d" % [nom, i + 1]))
	for i in 5:
		_queue.append(os.find_bone("queue%d" % (i + 1)))
	_haut_paupieres = os.get_bone_rest(_os[&"paupieres"]).origin
	_oreilles = PackedInt32Array([_os[&"oreilleG"], _os[&"oreilleD"]])
	_boulets = PackedInt32Array([_os[&"bouletPG"], _os[&"bouletPD"]])
	Monde.remous.connect(_entendre)


func _entendre(p: Vector3, force: float, _cause: StringName) -> void:
	var local := to_local(p)
	if vitesse < 0.3 and local.length_squared() < pow(6.0 + force * 18.0, 2) and local.length_squared() > 0.5:
		vie.bruit(atan2(-local.x, -local.z))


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
		i.lod_bias = 0.65 if Reglages.qualite == 0 else 1.0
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
	_v_avant = 0.0
	vitesse = 0.0
	_en_l_air = 0.0


func regarder(n: Node3D) -> void:
	_cible = n


func ebrouer() -> void:
	_arbre.set(&"parameters/ebroue/request", AnimationNodeOneShot.ONE_SHOT_REQUEST_FIRE)


## Repère des étriers et du pommeau, exprimé dans les coordonnées de la maille au repos.
func dos() -> Transform3D:
	return _dos_vu


func assise() -> Transform3D:
	var c := AlluresCheval.corps(vitesse, phase()) * (1.0 - _en_l_air)
	c.x -= 0.008 * (1.0 - AlluresCheval.allant(vitesse))
	if _en_l_air > 0.0:
		c.y += AlluresCheval.tangage_saut(saut if saut >= 0.0 else 1.0) * _en_l_air
	var p := OS_CORPS + Vector3.UP * c.x + Basis.from_euler(Vector3(c.y, 0.0, c.z)) * (SIEGE - OS_CORPS)
	var b := Basis(Vector3.RIGHT, c.y * 0.35)
	return Transform3D(b, p - b.y * SOUS_SIEGE)


func siege_vu() -> Vector3:
	return os.get_global_transform_interpolated() * (_dos_vu * SIEGE)


func _process(delta: float) -> void:
	if delta <= 0.0:
		return
	var distance := global_position.distance_squared_to(Monde.camera.global_position) if is_instance_valid(Monde.camera) else 0.0
	_loin = distance > (900.0 if _loin else 1225.0)
	var f := Engine.get_physics_interpolation_fraction()
	var vue := lerpf(_phase_avant, _phase, f)
	var v := lerpf(_v_avant, vitesse, f)
	appuis.au_sol = au_sol
	# Un intervalle commun à la pose, aux contacts et au cavalier.
	vitesse_vue = v
	var s := AlluresCheval.situer(v)
	var de := AlluresCheval.LIGNES[int(s.x)]
	var vers := AlluresCheval.LIGNES[int(s.x) + 1]
	galop_vu = lerpf(de[AlluresCheval.GALOP], vers[AlluresCheval.GALOP], s.y)
	var appui := lerpf(de[AlluresCheval.APPUI], vers[AlluresCheval.APPUI], s.y)
	var longueur := lerpf(de[AlluresCheval.FOULEE], vers[AlluresCheval.FOULEE], s.y)
	appuis.duree = appui * longueur / maxf(v, AlluresCheval.LIGNES[0][0])
	for i in 4:
		var poser := lerpf(AlluresCheval.instant_poser(de, i), AlluresCheval.instant_poser(vers, i), s.y)
		appuis.porte[i] = v < 0.05 or fposmod(vue - poser, 1.0) < appui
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
	phase_vue = fposmod(vue, 1.0)
	var vise := INF
	if is_instance_valid(_cible):
		var cible := to_local(_cible.global_position)
		vise = clampf(atan2(-cible.x, -cible.z), -1.02, 1.02)
	var calme := (1.0 - AlluresCheval.allant(v)) * (1.0 - b)
	vie.avancer(delta, v, appuis.lacet, vise, calme)
	var a := TAU * phase_vue
	var g := galop_vu
	_respirer(a, g, calme)
	_balancier(a, g, calme)
	_coiffer(a, g)
	# Repère réel du cuir après flexion et transfert de poids, à l'instant du rendu.
	var t := _os[&"tronc"]
	_dos_vu = os.get_bone_global_pose(t) * _dos_inverse


func _ajouter(i: int, rotation_locale: Vector3) -> void:
	os.set_bone_pose_rotation(i, os.get_bone_pose_rotation(i) * Quaternion.from_euler(rotation_locale))


func _respirer(a: float, g: float, calme: float) -> void:
	var appui := vie.transfert * vie.cote
	var roule := vie.repos * calme
	appuis.reposer(roule, vitesse < 0.05 and au_sol)
	var r := _os[&"corps"]
	var poids := 0.032 * roule + 0.041 * appui
	var lateral := -0.0175 * AlluresCheval.allant(vitesse_vue) * (1.0 - g) * sin(a)
	os.set_bone_pose_position(r, os.get_bone_pose_position(r) + Vector3(lateral + poids,
			0.003 * vie.souffle - 0.012 * absf(roule) - 0.029 * vie.transfert, 0))
	_ajouter(r, Vector3(0, 0, -poids))
	_ajouter(_os[&"bassin"], Vector3(0, 0.03 * vie.virage, -0.048 * roule))
	_ajouter(_os[&"poitrail"], Vector3(0, 0.067 * vie.virage, 0.015 * appui))
	# Les côtes se dilatent sous le tapis. Le ventre retombe après la détente des reins.
	var t := _os[&"tronc"]
	var cambre := lerpf(0.43 * sin(2.0 * a - 0.67), sin(a - TAU * 0.15), g) * AlluresCheval.allant(vitesse_vue)
	os.set_bone_pose_position(t, os.get_bone_rest(t).origin + Vector3(0, 0.016 * cambre, 0.008 * g * cos(a)))
	os.set_bone_pose_rotation(t, Quaternion(Vector3.RIGHT, -0.034 * cambre))
	var flanc := _os[&"ventre"]
	var onde := lerpf(sin(2.0 * a - 0.8), sin(a - 1.6), g) * AlluresCheval.allant(vitesse_vue)
	os.set_bone_pose_scale(flanc, Vector3(1.0 + 0.026 * vie.souffle + 0.018 * onde, 1.0 + 0.018 * vie.souffle - 0.044 * onde, 1.0))
	# La pince du postérieur libre reste au sol. Le jarret cède du côté déchargé.
	for i in 2:
		var k := smoothstep(0.32, 0.94, roule if i == 0 else -roule)
		_ajouter(_boulets[i], Vector3(-0.53 * k, 0, 0))
		_ajouter(_boulets[i] + 1, Vector3(-0.12 * k, 0, 0))
	var renes := _os[&"renes"]
	# Les mains avancent avec la bouche. Le cuir et les poignets emploient
	# exactement le même décalage dans le repère du siège.
	var cede := g * (0.5 + 0.5 * sin(a - 1.96)) + 0.31 * (1.0 - g) * sin(2.0 * a + 0.58) * AlluresCheval.allant(vitesse_vue)
	main = Vector3(0, -0.013 * cede, -0.042 * cede - 0.018 * vie.bas)
	os.set_bone_pose_position(renes, os.get_bone_rest(renes).origin + Vector3(0, -0.085, 0.028).lerp(main, prise if monte else 0.0))


func _balancier(a: float, g: float, calme: float) -> void:
	var baisse := vie.bas + calme * (0.038 * vie.souffle + vie.frisson)
	var tour := vie.virage * 0.08
	var vise := vie.regard
	_ajouter(_os[&"cou1"], Vector3(-baisse + 0.012 * vie.souffle, tour * 1.6 + 0.3 * vise, 0))
	_ajouter(_os[&"cou2"], Vector3(-0.47 * baisse, tour + 0.35 * vise, 0))
	_ajouter(_os[&"tete"], Vector3(0.68 * baisse, tour + 0.3 * vise, -0.08 * vise + calme * vie.frisson))
	var dilate := (0.5 + 0.5 * lerpf(vie.souffle, sin(a - 0.9), g)) * (0.085 + 0.075 * vie.vent)
	os.set_bone_pose_scale(_os[&"naseaux"], Vector3(1.0 + dilate, 1.0 + dilate, 1.0))
	os.set_bone_pose_position(_os[&"paupieres"], _haut_paupieres + Vector3(0, -0.017, 0.002) * vie.clin)
	for i in 2:
		var ecoute := vie.ecoute[i] * (1.0 - 0.8 * g)
		os.set_bone_pose_rotation(_oreilles[i], Quaternion.from_euler(Vector3(0.55 * g + 0.28 * absf(ecoute), ecoute, 0.14 * ecoute)))


func _coiffer(a: float, g: float) -> void:
	var vent := vie.vent
	var ondule := AlluresCheval.allant(vitesse_vue)
	const PORT: Array[float] = [0.71, 0.2, 0.09, -0.13, -0.2]
	for i in 5:
		var onde := sin(a - 0.94 - i * 0.48)
		var fouet := vie.fouet(i * 0.066)
		var pli := -vent * PORT[i] - (0.043 + 0.015 * i) * g * onde - 0.09 * absf(fouet)
		# La queue absorbe le tangage du bassin avant de décrire sa propre onde.
		if i == 0:
			pli -= g * (0.061 * cos(a - 0.72) - 0.083 * sin(a - 0.94))
		var z := 0.37 * fouet + (0.055 + 0.012 * i) * onde * ondule - 0.044 * vie.virage
		os.set_bone_pose_rotation(_queue[i], Quaternion.from_euler(Vector3(pli, 0.0, z)))
	if _loin:
		return
	os.set_bone_pose_rotation(_os[&"toupet1"], Quaternion(Vector3.RIGHT, 0.5 * vent + vie.frisson))
	os.set_bone_pose_rotation(_os[&"toupet2"], Quaternion(Vector3.RIGHT, 0.14 * g * sin(a - 1.8)))
	var fin := Reglages.qualite > 0
	if _fines and not fin:
		for i in OssatureCheval.CRINS:
			os.set_bone_pose_rotation(_meches[i * 3 + 1], Quaternion.IDENTITY)
			os.set_bone_pose_rotation(_meches[i * 3 + 2], Quaternion.IDENTITY)
	_fines = fin
	for i in OssatureCheval.CRINS:
		var retard := (4 - i) * 0.36
		for j in (3 if fin else 1):
			var onde := sin(a - 1.2 - retard - j * 0.53)
			var rafale := vent * sin(vie.temps * 7.3 + i * 1.2 - j) * 0.09
			var x := vent * (0.69 + 0.032 * i) + 0.22 * g * onde + rafale + vie.frisson
			var z := 0.27 * vent + 0.055 * onde * g + 0.08 * vie.virage + 0.038 * sin(vie.temps * 1.84 - retard)
			var part := (0.74 if j == 0 else 0.16) if fin else float(j == 0)
			os.set_bone_pose_rotation(_meches[i * 3 + j], Quaternion.from_euler(Vector3(-x, 0, z) * part))
