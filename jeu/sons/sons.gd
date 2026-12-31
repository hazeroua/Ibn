class_name Sons
extends Node3D
## De vrais enregistrements, chacun avec une cause qu'on peut voir : pas, sabots, fontaine, marteau du dinandier,
## foule selon les gens proches, oiseaux le jour, grillons la nuit, vent. L'appel à la prière part du minaret.
## Rien n'est calculé, aucune musique. Sources et licences : ressources/LICENCES.md.

const PRISES := "res://sons/prises/"
## Fichiers par son ponctuel : <nom>_1.ogg à <nom>_n.ogg.
const NOMBRES: Dictionary[StringName, int] = {
	&"pas_pierre": 8, &"pas_terre": 8, &"pas_sable": 6, &"reception": 2, &"sabot_pierre": 8, &"sabot_terre": 6,
	&"galop_pierre": 6, &"galop_terre": 6, &"hennir": 3, &"ebrouer": 1, &"marteau": 8,
}
const SEMIS := "res://terre/donnees/semis.res"
const CASE := 40.0
const APPEL := "appel_marrakech.mp3"
## Coups de marteau d'une série, et temps entre deux coups (s).
const CADENCE := 1.15
const OUIE_MARTEAU := 45.0
const OUIE_FONTAINE := 26.0
## Pendant l'appel, la ville baisse la voix.
const RETENUE := -10.0

var _tirages: Dictionary[StringName, AudioStreamRandomizer] = {}
var _voulus: Dictionary[AudioStreamPlayer3D, float] = {}
var _pas: AudioStreamPlayer3D
var _chute: AudioStreamPlayer3D
var _sabots: AudioStreamPlayer3D
var _voix_barq: AudioStreamPlayer3D
var _marteau: AudioStreamPlayer3D
var _fontaine: AudioStreamPlayer3D
var _foule: AudioStreamPlayer3D
var _rumeur: AudioStreamPlayer3D
var _oiseaux: AudioStreamPlayer3D
var _grillons: AudioStreamPlayer3D
var _vent: AudioStreamPlayer
var _vent_voulu := 0.0
var appel: AudioStreamPlayer3D

var _chemin := 0.0
var _chemin_barq := 0.0
var _ou := Vector3.INF
var _ou_barq := Vector3.INF
var _en_l_air := 0.0
var _tic := 0.0
var _coup := 0.0
var _coups := 0
var _dinandier: Node3D
var _appel_en_attente := false
var _foulee_dite := false
var _fontaines: Array[Node3D] = []
var _dinandiers: Array[Node3D] = []
## Là où chantent oiseaux et grillons : les arbres et les buissons, rangés par cases de CASE mètres.
var _arbres: Dictionary[Vector2i, PackedVector3Array] = {}
var _buissons: Dictionary[Vector2i, PackedVector3Array] = {}


func _ready() -> void:
	for nom: StringName in [&"Gestes", &"Ambiance", &"Appel"]:
		if AudioServer.get_bus_index(nom) < 0:
			AudioServer.add_bus()
			AudioServer.set_bus_name(AudioServer.bus_count - 1, nom)
	for nom in NOMBRES:
		_tirages[nom] = _tirage(nom)
	_pas = _source(&"Gestes", 0.3, 5.0, 30.0)
	_chute = _source(&"Gestes", 0.4, 5.0, 30.0)
	_sabots = _source(&"Gestes", 0.44, 7.0, 70.0, 3)
	_voix_barq = _source(&"Gestes", 0.5, 22.0, 180.0)
	_marteau = _source(&"Ambiance", 0.34, 10.0, 70.0)
	_marteau.stream = _tirages[&"marteau"]
	_fontaine = _boucle("fontaine_1.ogg", 5.0, OUIE_FONTAINE + 4.0)
	_pas.name = "Pas"
	_foule = _boucle("foule_proche_1.ogg", 8.0, 60.0)
	_rumeur = _boucle("foule_loin_1.ogg", 30.0, 140.0)
	_oiseaux = _boucle("oiseaux_1.ogg", 18.0, 120.0)
	_grillons = _boucle("grillons_1.ogg", 12.0, 90.0)
	_foule.name = "Foule"
	_rumeur.name = "Rumeur"
	_oiseaux.name = "Oiseaux"
	_grillons.name = "Grillons"
	_fontaine.name = "Fontaine"
	_vent = AudioStreamPlayer.new()
	_vent.name = "Vent"
	_vent.stream = _en_boucle("vent_1.ogg")
	_vent.bus = &"Ambiance"
	_vent.volume_linear = 0.0
	add_child(_vent)
	_preparer_appel()
	for n in get_tree().get_nodes_in_group(&"fontaine"):
		_fontaines.append(n as Node3D)
	for n in get_tree().get_nodes_in_group(&"etal"):
		if str(n.get_meta(&"metier", "")).begins_with("cuivre"):
			_dinandiers.append(n as Node3D)
	_ranger_les_arbres()
	Heure.priere.connect(_sur_priere)
	Monde.remous.connect(_sur_remous)
	if Monde.barq and Monde.barq.has_signal(&"foulee"):
		_foulee_dite = true
		Monde.barq.connect(&"foulee", _sur_foulee)
	if Monde.barq and Monde.barq.has_signal(&"ebroue"):
		Monde.barq.connect(&"ebroue", _sur_ebroue)


func _physics_process(delta: float) -> void:
	if Monde.heros == null:
		return
	_marcher(delta)
	if not _foulee_dite and Monde.barq:
		_trotter()
	_marteler(delta)
	_tic -= delta
	if _tic <= 0.0:
		_tic = 0.5
		_ecouter()
	for s: AudioStreamPlayer3D in _voulus:
		_fondre(s, _voulus[s], delta)
	_vent.volume_linear = move_toward(_vent.volume_linear, _vent_voulu, delta * 0.2)
	if not _vent.playing:
		_vent.play(randf() * 20.0)


## Un pas à chaque longueur de pas : elle s'allonge avec l'allure, comme le corps.
func _marcher(delta: float) -> void:
	var h := Monde.heros
	var p := h.global_position
	var au_sol := h.is_on_floor()
	if _ou == Vector3.INF or p.distance_to(_ou) > 3.0:
		_ou = p
	var d := Vector2(p.x - _ou.x, p.z - _ou.z).length()
	_ou = p
	if h.get(&"monture") != null:
		_en_l_air = 0.0
		return
	if not au_sol:
		_en_l_air += delta
		return
	if _en_l_air > 0.35:
		_jouer(_chute, &"reception", p, clampf(_en_l_air * 1.4, 0.5, 1.0))
		_chemin = 0.0
	_en_l_air = 0.0
	var allure := d / delta
	if allure < 0.3:
		_chemin = 0.35
		return
	_chemin += d
	if _chemin >= lerpf(0.72, 1.18, clampf((allure - 1.9) / 3.5, 0.0, 1.0)):
		_chemin = 0.0
		_jouer(_pas, StringName("pas_" + _sol(p, h)), p, clampf(0.6 + allure * 0.09, 0.6, 1.0))


## Pour une monture qui ne dit pas quand son sabot touche terre : un coup par longueur de foulée.
func _trotter() -> void:
	var b := Monde.barq
	var p := b.global_position
	if _ou_barq == Vector3.INF or p.distance_to(_ou_barq) > 4.0:
		_ou_barq = p
	var d := Vector2(p.x - _ou_barq.x, p.z - _ou_barq.z).length()
	_ou_barq = p
	if not b.is_on_floor():
		return
	_chemin_barq += d
	var allure := Vector2(b.velocity.x, b.velocity.z).length()
	if _chemin_barq >= (0.45 if allure < 2.5 else 1.1 if allure < 6.0 else 1.6):
		_chemin_barq = 0.0
		_sur_foulee(0, StringName(_sol(p, b)))


## Signal de Barq : un sabot touche ce sol.
func _sur_foulee(_sabot: int, sol: StringName) -> void:
	var b := Monde.barq
	var v := Vector2(b.velocity.x, b.velocity.z).length()
	var dur := sol in [&"pierre", &"pave", &"dalle", &"bois"]
	_jouer(_sabots, StringName(("galop_" if v > 7.0 else "sabot_") + ("pierre" if dur else "terre")), b.global_position, clampf(0.55 + v * 0.05, 0.55, 1.0))


func _sur_ebroue() -> void:
	if not _voix_barq.playing:
		_jouer(_voix_barq, &"ebrouer", Monde.barq.global_position + Vector3.UP * 1.6, 0.6)


func _sur_remous(_p: Vector3, _force: float, cause: StringName) -> void:
	# On siffle, Barq répond de là où il est.
	if cause == &"siffler" and Monde.barq and not _voix_barq.playing:
		await get_tree().create_timer(0.7, false).timeout
		_jouer(_voix_barq, &"hennir", Monde.barq.global_position + Vector3.UP * 1.8, 1.0)


## Pierre dans les murs, sable près de l'eau, terre ailleurs. Un sol peut le dire lui-même par sa méta `sol`.
func _sol(p: Vector3, corps: CharacterBody3D) -> String:
	for i in corps.get_slide_collision_count():
		var c := corps.get_slide_collision(i).get_collider()
		if c and c.has_meta(&"sol"):
			var s := str(c.get_meta(&"sol"))
			return s if s in ["pierre", "terre", "sable"] else "terre"
	if absf(p.x) < 172.0 and absf(p.z) < 152.0:
		return "pierre"
	return "sable" if p.y < 2.0 else "terre"


## Le marteau sonne si un homme se tient à un étal de cuivre, le jour, par séries avec un temps de repos.
func _marteler(delta: float) -> void:
	if _dinandier == null or appel.playing:
		return
	_coup -= delta
	if _coup > 0.0:
		return
	_coups -= 1
	_coup = CADENCE
	if _coups <= 0:
		_coups = randi_range(6, 13)
		_coup = randf_range(5.0, 12.0)
		return
	_marteau.global_position = _dinandier.global_position + _dinandier.global_basis * Vector3(0.3, 0.8, -0.7)
	_marteau.volume_linear = randf_range(0.24, 0.34)
	_marteau.play()


## Deux fois par seconde : qui est là, et combien.
func _ecouter() -> void:
	var p := Monde.heros.global_position
	var proches := 0
	var autour := 0
	var centre := Vector3.ZERO
	var voisin := INF
	var gens := get_tree().get_nodes_in_group(&"passant")
	for n in gens:
		var g := n as Node3D
		if g == null or not g.is_visible_in_tree():
			continue
		var d := g.global_position.distance_to(p)
		if d < 18.0:
			proches += 1
			centre += g.global_position
		elif d < 70.0:
			autour += 1
			if d < voisin:
				voisin = d
				_rumeur.global_position = g.global_position + Vector3.UP * 1.6
	var calme := 0.0 if appel.playing else 1.0
	if proches > 0:
		_foule.global_position = _foule.global_position.lerp(centre / proches + Vector3.UP * 1.5, 1.0 if not _foule.playing else 0.3)
	_voulus[_foule] = clampf((proches - 3) / 14.0, 0.0, 1.0) * 0.5 * calme
	_voulus[_rumeur] = clampf((autour - 5) / 40.0, 0.0, 1.0) * 0.28 * calme
	var f := _plus_proche(_fontaines, p, OUIE_FONTAINE)
	if f:
		_fontaine.global_position = f.global_position + Vector3.UP
	_voulus[_fontaine] = 0.5 if f else 0.0
	_dinandier = null
	if not Heure.est_nuit():
		var e := _plus_proche(_dinandiers, p, OUIE_MARTEAU)
		if e and _tenu(e, gens):
			_dinandier = e
	_entendre_dehors(p)


## Oiseaux du lever au coucher, plus fort à l'aube ; grillons la nuit, surtout hors des murs ; vent avec la hauteur et le galop.
func _entendre_dehors(p: Vector3) -> void:
	var en_ville := absf(p.x) < 172.0 and absf(p.z) < 152.0
	var h := Heure.heure
	var jour := smoothstep(Heure.LEVER - 0.8, Heure.LEVER + 0.3, h) * (1.0 - smoothstep(Heure.COUCHER - 0.6, Heure.COUCHER + 0.2, h))
	var aube := 1.0 - smoothstep(1.0, 4.0, absf(h - Heure.LEVER - 0.5))
	_voulus[_oiseaux] = 0.0 if not _percher(_oiseaux, _arbres, p, 3.0) else jour * (0.16 + 0.2 * aube) * (0.7 if en_ville else 1.0)
	_voulus[_grillons] = 0.0 if not _percher(_grillons, _buissons, p, 0.4) else smoothstep(0.3, 1.0, 1.0 - jour) * (0.08 if en_ville else 0.3)
	var v := Monde.heros.velocity
	if Monde.barq and Monde.heros.get(&"monture") != null:
		v = Monde.barq.velocity
	_vent_voulu = (0.05 if en_ville else 0.15) + clampf((p.y - 20.0) / 120.0, 0.0, 0.2) + clampf(v.length() / 11.0, 0.0, 1.0) * 0.12


func _ranger_les_arbres() -> void:
	for n in get_tree().get_nodes_in_group(&"coin"):
		if n.has_meta(&"arbre"):
			_ranger(_arbres, (n as Node3D).global_position)
			_ranger(_buissons, (n as Node3D).global_position)
	var semis := load(SEMIS) as DonneesSemis if ResourceLoader.exists(SEMIS) else null
	if semis == null:
		return
	for nom in semis.places:
		var arbre := not SemisTerre.FAMILLES.has(nom)
		if not arbre and SemisTerre.FAMILLES[nom] != SemisTerre.BUISSON:
			continue
		var t := semis.places[nom]
		for i in range(0, t.size() - 11, 12):
			var q := Vector3(t[i + 3], t[i + 7], t[i + 11])
			_ranger(_buissons, q)
			if arbre:
				_ranger(_arbres, q)


func _ranger(cases: Dictionary[Vector2i, PackedVector3Array], q: Vector3) -> void:
	var c := Vector2i(floori(q.x / CASE), floori(q.z / CASE))
	if not cases.has(c):
		cases[c] = PackedVector3Array()
	cases[c].append(q)


## Pose un chant dans la plante la plus proche, à moins de 40 m ; il n'en change que si l'autre est bien plus près.
func _percher(s: AudioStreamPlayer3D, cases: Dictionary[Vector2i, PackedVector3Array], p: Vector3, haut: float) -> bool:
	var bon := Vector3.INF
	var mini := CASE
	var c := Vector2i(floori(p.x / CASE), floori(p.z / CASE))
	for x in range(-1, 2):
		for z in range(-1, 2):
			for q in cases.get(c + Vector2i(x, z), PackedVector3Array()) as PackedVector3Array:
				var d := q.distance_to(p)
				if d < mini:
					mini = d
					bon = q
	if bon == Vector3.INF:
		return false
	if not s.playing or s.global_position.distance_to(p) > mini * 1.5 + 6.0:
		s.global_position = bon + Vector3.UP * haut
	return true


func _plus_proche(l: Array[Node3D], p: Vector3, portee: float) -> Node3D:
	var bon: Node3D = null
	for n in l:
		if not is_instance_valid(n):
			continue
		var d := n.global_position.distance_to(p)
		if d < portee:
			portee = d
			bon = n
	return bon


func _tenu(etal: Node3D, gens: Array[Node]) -> bool:
	for n in gens:
		if n is Node3D and (n as Node3D).global_position.distance_to(etal.global_position) < 1.5:
			return true
	return false


## L'enregistrement tel quel : ni filtre, ni vitesse, ni boucle, ni coupure. Il part du haut du minaret de la Zitouna.
func _preparer_appel() -> void:
	appel = AudioStreamPlayer3D.new()
	appel.name = "Appel"
	appel.stream = load(PRISES + APPEL)
	appel.bus = &"Appel"
	appel.unit_size = 55.0
	appel.max_db = 0.0
	appel.max_distance = 1500.0
	appel.attenuation_filter_cutoff_hz = 20500.0
	appel.finished.connect(_sur_fin_appel)
	add_child(appel)
	# Le minaret porte la plus haute lampe de la ville.
	var haut := Monde.SOL_TUNIS + 20.0
	appel.set_meta(&"minaret", false)
	for n in get_tree().get_nodes_in_group(&"lampe"):
		var l := n as Node3D
		if l and l.global_position.y > haut:
			haut = l.global_position.y
			appel.global_position = l.global_position
			appel.set_meta(&"minaret", true)


func _sur_priere(_nom: StringName) -> void:
	if not appel.get_meta(&"minaret"):
		return
	# Deux prières sont parfois proches dans une journée courte : le premier appel va au bout, l'autre attend.
	if appel.playing:
		_appel_en_attente = true
		return
	_appel_en_attente = false
	create_tween().tween_method(_baisser, 0.0, RETENUE, 3.0)
	appel.play()


func _sur_fin_appel() -> void:
	create_tween().tween_method(_baisser, RETENUE, 0.0, 6.0)
	if _appel_en_attente:
		await get_tree().create_timer(8.0, false).timeout
		_sur_priere(&"")


func _baisser(db: float) -> void:
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index(&"Ambiance"), db)


func _jouer(s: AudioStreamPlayer3D, nom: StringName, p: Vector3, force: float) -> void:
	if s.stream != _tirages[nom]:
		s.stream = _tirages[nom]
	s.global_position = p
	s.volume_linear = float(s.get_meta(&"gain")) * force
	s.play()


func _fondre(s: AudioStreamPlayer3D, voulu: float, delta: float) -> void:
	if voulu > 0.0 and not s.playing:
		s.volume_linear = 0.0
		# Chaque boucle entre au hasard : la ville ne recommence jamais au même point.
		s.play(randf() * maxf(s.stream.get_length() - 1.0, 0.0))
	if s.playing:
		s.volume_linear = move_toward(s.volume_linear, voulu, delta * 0.25)
		if voulu <= 0.0 and s.volume_linear <= 0.001:
			s.stop()


func _tirage(nom: StringName) -> AudioStreamRandomizer:
	var t := AudioStreamRandomizer.new()
	t.playback_mode = AudioStreamRandomizer.PLAYBACK_RANDOM_NO_REPEATS
	t.random_pitch = 1.05
	for i in NOMBRES[nom]:
		t.add_stream(-1, load("%s%s_%d.ogg" % [PRISES, nom, i + 1]) as AudioStream)
	return t


func _source(bus: StringName, gain: float, taille: float, portee: float, voix := 1) -> AudioStreamPlayer3D:
	var s := AudioStreamPlayer3D.new()
	s.bus = bus
	s.volume_linear = gain
	s.set_meta(&"gain", gain)
	s.unit_size = taille
	s.max_distance = portee
	s.max_polyphony = voix
	add_child(s)
	return s


func _boucle(fichier: String, taille: float, portee: float) -> AudioStreamPlayer3D:
	var s := _source(&"Ambiance", 0.0, taille, portee)
	s.stream = _en_boucle(fichier)
	_voulus[s] = 0.0
	return s


func _en_boucle(fichier: String) -> AudioStream:
	var o := load(PRISES + fichier) as AudioStreamOggVorbis
	o.loop = true
	return o
