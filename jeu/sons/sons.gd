class_name Sons
extends Node3D
## Les prises et leurs causes sont décrites dans ECOUTE.md.

const PRISES := "res://sons/prises/"
const APPEL := "appel_marrakech.mp3"
const CASE := 40.0
const PAS_ECOUTE := 0.25
const SOUK := Rect2(22.8, 24.0, 14.4, 64.0)
const GESTES := &"Gestes"
const AMBIANCE := &"Ambiance"
const NOMBRES: Dictionary[StringName, int] = {
	&"pas_pierre": 8, &"pas_terre": 8, &"pas_sable": 6, &"reception": 2,
	&"sabot_pierre": 8, &"sabot_terre": 6, &"galop_pierre": 6, &"galop_terre": 6,
	&"ebrouer": 1, &"hennir": 3, &"souffle": 1, &"tissu": 1, &"pluie": 1,
	&"marteau": 8, &"mouton": 3, &"foule_proche": 1, &"fontaine": 1,
	&"vent": 1, &"oiseaux": 1, &"grillons": 1, &"rivage": 1,
}
const AXES: Array[Vector3] = [Vector3.RIGHT, Vector3.FORWARD]
const DIRECTIONS: Array[Vector2] = [
	Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1),
	Vector2(0.707, 0.707), Vector2(-0.707, 0.707), Vector2(0.707, -0.707), Vector2(-0.707, -0.707),
]

class Voix extends AudioStreamPlayer3D:
	var duree := 0.0
	var debut := 0.0
	var attente := 0.0
	var gain := 0.0
	var voulu := 0.0
	var cause := Vector3.INF
	var extrait := 0.0
	var pause_min := 0.0
	var pause_max := 0.0
	var prise: StringName

var _prises: Dictionary[StringName, Array] = {}
var _precedents: Dictionary[StringName, int] = {}
var _derniere_corne: AudioStream
var _voix: Array[Voix] = []
var _ambiances: Array[Voix] = []
var _sabots: Array[Voix] = []
var _pas: Voix
var _chute: Voix
var _souffle: Voix
var _harnais: Voix
var _voix_barq: Voix
var _marteau: Voix
var _mouton: Voix
## Rumeur des gens qui parlent : coupée à la demande de l'auteur, en attendant mieux.
var rumeur := false
var _foule: Voix
var _fontaine: Voix
var _vent: Voix
var _oiseaux: Voix
var _grillons: Voix
var _rivage: Voix
var appel: AudioStreamPlayer3D

var _terre: Node3D
var _lumiere: Node3D
var _mer: Node3D
var _relief: DonneesRelief
var _minaret: Node3D
var _barq: CharacterBody3D
var _dinandier: Node3D
var _outil: Node3D
var _fontaines: Array[Node] = []
var _troupeaux: Array[Node] = []
var _pres: Array[Node] = []
var _arbres: Dictionary[Vector2i, PackedVector3Array] = {}
var _buissons: Dictionary[Vector2i, PackedVector3Array] = {}
var _rayon := PhysicsRayQueryParameters3D.new()

var _chemin := 0.0
var _ou := Vector3.INF
var _en_l_air := 0.0
var _tic := 0.0
var _coup := 0.0
var _souffle_apres := 0.0
var _harnais_apres := 0.0
var _hennir_apres := -1.0
var _appel_apres := -1.0
var _appel_en_attente := false
var _index_sabot := 0
var _eau_aigu := false
var _menu_db := 0.0
var _appel_db := 0.0
var _couvert := 0.0
var _couvert_voulu := 0.0
var _vent_fourni := Vector4.ZERO
var _vent_externe := false



func _ready() -> void:
	# La carte et le livre mettent l'arbre en pause. Le mix doit pouvoir descendre.
	process_mode = Node.PROCESS_MODE_ALWAYS
	_canal(GESTES)
	_canal(AMBIANCE)
	_canal(&"Appel")
	for nom in NOMBRES:
		var prises: Array[AudioStream] = []
		for i in NOMBRES[nom]:
			var son := load("%s%s_%d.ogg" % [PRISES, nom, i + 1]) as AudioStreamOggVorbis
			son.loop = false
			prises.append(son)
		_prises[nom] = prises
	_pas = _source(&"Pas", GESTES, 0.22, 30.0)
	_chute = _source(&"Reception", GESTES, 0.28, 30.0)
	for i in 3:
		_sabots.append(_source(StringName("Sabot%d" % i), GESTES, 0.28, 34.0))
	_souffle = _source(&"Souffle", GESTES, 0.15, 16.0)
	_harnais = _source(&"Harnais", GESTES, 0.07, 8.0)
	_voix_barq = _source(&"Barq", GESTES, 0.23, 55.0)
	_marteau = _source(&"Marteau", AMBIANCE, 0.14, 11.0)
	_mouton = _source(&"Mouton", AMBIANCE, 0.18, 30.0)
	_fontaine = _nappe(&"fontaine", 0.22, 23.0, 16.0, 0.3, 0.9)
	_foule = _nappe(&"foule_proche", 0.23, 38.0, 13.0, 0.6, 1.8)
	_rivage = _nappe(&"rivage", 0.18, 22.0, 14.0, 0.7, 2.4)
	_vent = _nappe(&"vent", 0.17, 18.0, 11.0, 1.0, 4.0)
	_oiseaux = _nappe(&"oiseaux", 0.14, 32.0, 5.5, 6.0, 16.0)
	_grillons = _nappe(&"grillons", 0.12, 21.0, 8.0, 4.0, 11.0)
	_rayon.collision_mask = Monde.COUCHE_DECOR
	_preparer_appel()
	_reperer()
	Monde.pret.connect(_reperer)
	Monde.remous.connect(_sur_remous)
	Heure.priere.connect(_sur_priere)
func _reperer() -> void:
	_terre = get_node_or_null(^"../Terre") as Node3D
	_lumiere = get_node_or_null(^"../Lumiere") as Node3D
	_mer = _terre.get_node_or_null(^"Mer") as Node3D if _terre else null
	_relief = _terre.get(&"relief") as DonneesRelief if _terre else null
	_fontaines = get_tree().get_nodes_in_group(&"fontaine")
	_pres = get_tree().get_nodes_in_group(&"herbe_sonore")
	_troupeaux = get_tree().get_nodes_in_group(&"troupeau")
	if _terre:
		for chemin: NodePath in [^"Estive/Lac", ^"Estive/Oasis"]:
			var n := _terre.get_node_or_null(chemin)
			if n and not _troupeaux.has(n):
				_troupeaux.append(n)
	_minaret = get_tree().get_first_node_in_group(&"minaret") as Node3D
	_ranger_les_plantes()
	_relier_barq()
func _relier_barq() -> void:
	if _barq == Monde.barq:
		return
	if is_instance_valid(_barq):
		if _barq.has_signal(&"foulee"):
			_barq.disconnect(&"foulee", _sur_foulee)
		if _barq.has_signal(&"ebroue"):
			_barq.disconnect(&"ebroue", _sur_ebroue)
	_barq = Monde.barq
	if is_instance_valid(_barq):
		if _barq.has_signal(&"foulee"):
			_barq.connect(&"foulee", _sur_foulee)
		if _barq.has_signal(&"ebroue"):
			_barq.connect(&"ebroue", _sur_ebroue)

## Le ciel peut transmettre le même vecteur qu'au nuanceur, sans lire le serveur de rendu.
func regler_vent(vent: Vector4) -> void:
	_vent_fourni = vent
	_vent_externe = true
func _physics_process(delta: float) -> void:
	var pause := get_tree().paused
	_couvert = move_toward(_couvert, _couvert_voulu, delta * 2.0)
	_mixer(delta, pause)
	var h := Monde.heros
	if is_instance_valid(h) and not pause:
		_marcher(h, delta)
		_tic -= delta
		if _tic <= 0.0:
			_tic = PAS_ECOUTE
			_relier_barq()
			_ecouter(h.global_position)
		_marteler(h.global_position, delta)
		_hennir(h.global_position, delta)
		_souffle_apres -= delta
		_harnais_apres -= delta
	if _appel_apres >= 0.0 and not pause:
		_appel_apres -= delta
		if _appel_apres <= 0.0:
			_appel_apres = -1.0
			_sur_priere(&"")
	# Six décors se partagent quatre voix, dans l'ordre de proximité utile.
	var places := 3 - int(_marteau.duree > 0.0) - int(_mouton.duree > 0.0)
	for s in _ambiances:
		if s.duree > 0.0:
			places -= 1
	for s in _voix:
		_actualiser(s, delta, pause)
	if pause or not is_instance_valid(h):
		return
	for s in _ambiances:
		if places > 0 and s.attente <= 0.0 and s.duree <= 0.0 and s.voulu > 0.001:
			var longueur := s.stream.get_length()
			var debut := randf_range(0.0, maxf(0.0, longueur - s.extrait))
			s.volume_linear = 0.0
			_lancer(s, s.cause, minf(s.extrait, longueur), debut)
			places -= 1
func _mixer(delta: float, pause: bool) -> void:
	_menu_db = move_toward(_menu_db, -16.0 if pause else 0.0, delta * 36.0)
	_appel_db = move_toward(_appel_db, -12.0 if appel.playing else 0.0, delta * (18.0 if appel.playing else 4.0))
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index(GESTES), _menu_db)
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index(AMBIANCE), _menu_db + _appel_db)
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index(&"Appel"), _menu_db)
func _marcher(h: CharacterBody3D, delta: float) -> void:
	var p := h.global_position
	if _ou == Vector3.INF or p.distance_squared_to(_ou) > 9.0:
		_ou = p
		_chemin = 0.0
		_en_l_air = 0.0
	var d := Vector2(p.x - _ou.x, p.z - _ou.z).length()
	_ou = p
	if h.get(&"monture") != null:
		_en_l_air = 0.0
		return
	if not h.is_on_floor():
		_en_l_air += delta
		return
	if _en_l_air > 0.35:
		_jouer(_chute, &"reception", p, clampf(_en_l_air, 0.5, 1.0))
		_chemin = 0.0
	_en_l_air = 0.0
	var allure := d / delta
	if allure < 0.3:
		_chemin = 0.35
		return
	_chemin += d
	if _chemin >= lerpf(0.72, 1.18, clampf((allure - 1.9) / 3.5, 0.0, 1.0)):
		_chemin = 0.0
		var sol := _pas_du_heros(h, p)
		_jouer(_pas, sol, p, clampf(0.55 + allure * 0.08, 0.55, 1.0))
func _pas_du_heros(h: CharacterBody3D, p: Vector3) -> StringName:
	for i in h.get_slide_collision_count():
		var contact := h.get_slide_collision(i)
		var objet := contact.get_collider()
		if objet and contact.get_normal().y > 0.6 and objet.has_meta(&"sol"):
			match StringName(objet.get_meta(&"sol")):
				&"pierre", &"dalle", &"pave", &"bois": return &"pas_pierre"
				&"terre", &"herbe": return &"pas_terre"
				&"sable": return &"pas_sable"
	return &"pas_pierre" if _en_ville(p) else (&"pas_sable" if p.y < 2.0 else &"pas_terre")

func _sur_foulee(sabot: int, sol: StringName) -> void:
	if not _valide(_barq) or not is_instance_valid(Monde.heros) or get_tree().paused:
		return
	var p := _barq.global_position
	var selle := p + Vector3.UP * 1.4
	if _barq is Barq:
		var b := _barq as Barq
		p = b.corps.appuis.pinces[sabot]
		p.y = b.corps.appuis.sols[sabot]
		selle = b.selle.global_position
	var auditeur := Monde.heros.global_position
	if p.distance_squared_to(auditeur) >= 34.0 * 34.0:
		return
	var vitesse := Vector2(_barq.velocity.x, _barq.velocity.z).length()
	var rapide := vitesse >= 7.0
	var prise := &"sabot_terre"
	var poids := clampf(0.48 + vitesse * 0.043, 0.48, 0.95)
	if sol == &"pierre" or sol == &"dalle" or sol == &"pave" or sol == &"bois":
		prise = &"galop_pierre" if rapide else &"sabot_pierre"
	elif sol == &"herbe" or (sol == &"terre" and _herbe(p) > 0.55):
		prise = &"galop_terre"
		poids *= 0.78
	var voix := _sabots[_index_sabot]
	_index_sabot = (_index_sabot + 1) % _sabots.size()
	if sol == &"eau":
		# Une fraction de la prise de gouttes dans une flaque, calée sur l'appui.
		_jouer(voix, &"pluie", p, poids * 0.80, true, randf_range(12.0, 20.0) if _eau_aigu else randf_range(0.2, 10.0), 0.15)
		_eau_aigu = not _eau_aigu
	else:
		_jouer(voix, prise, p, poids * (1.0 if sabot >= 2 else 0.88), true)
	if rapide and _souffle_apres <= 0.0 and p.distance_squared_to(auditeur) < 16.0 * 16.0:
		_jouer(_souffle, &"souffle", p - _barq.global_basis.z * 1.1 + Vector3.UP * 1.45, poids)
		_souffle_apres = randf_range(2.4, 3.7)
	if sabot == 0 and vitesse > 2.4 and _harnais_apres <= 0.0 and selle.distance_squared_to(auditeur) < 64.0:
		_jouer(_harnais, &"tissu", selle, poids)
		_harnais_apres = randf_range(1.0, 1.9)
func _sur_ebroue() -> void:
	if _valide(_barq) and _voix_barq.duree <= 0.0 and is_instance_valid(Monde.heros):
		_voix_de_barq(&"ebrouer", Monde.heros.global_position, 0.65)
func _sur_remous(_p: Vector3, _force: float, cause: StringName) -> void:
	if cause == &"siffler" and _valide(_barq) and _voix_barq.duree <= 0.0 and _hennir_apres < 0.0:
		_hennir_apres = 0.7
func _hennir(p: Vector3, delta: float) -> void:
	if _hennir_apres < 0.0:
		return
	_hennir_apres -= delta
	if _hennir_apres <= 0.0:
		_hennir_apres = -1.0
		if _valide(_barq) and _voix_barq.duree <= 0.0:
			_voix_de_barq(&"hennir", p, 1.0)
func _voix_de_barq(prise: StringName, p: Vector3, force: float) -> void:
	var tete := _barq.global_position + Vector3.UP * 1.6
	if tete.distance_squared_to(p) < 55.0 * 55.0:
		_jouer(_voix_barq, prise, tete, force)
func _ecouter(p: Vector3) -> void:
	var ville := _en_ville(p)
	_couvert_voulu = _abri(p) if ville else 0.0
	var nuit := Heure.est_nuit()
	var effectif := 0.0
	var proche := 38.0 * 38.0
	var origine := Vector3.INF
	_dinandier = null
	_outil = null
	var distance_metier := 11.0 * 11.0
	if ville:
		for n in get_tree().get_nodes_in_group(&"passant"):
			var g := n as Node3D
			if not _valide(g):
				continue
			var d := g.global_position.distance_squared_to(p)
			if d < 38.0 * 38.0:
				effectif += 1.0 - sqrt(d) / 38.0
				if d < proche:
					proche = d
					origine = g.global_position + Vector3.UP * 1.45
			if not nuit and d < distance_metier and n is PassantFoule:
				var passant := n as PassantFoule
				if passant.corps and passant.corps._etat == &"marteler" and _valide(passant.corps._marteau):
					_dinandier = passant
					_outil = passant.corps._marteau
					distance_metier = d
		if not nuit and not _outil:
			_outil = _plus_proche(get_tree().get_nodes_in_group(&"marteau_sonore"), p, 11.0)
			_dinandier = _outil
	_cible(_foule, origine if rumeur else Vector3.INF, clampf((effectif - 2.5) / 10.0, 0.0, 1.0) * (0.25 if nuit else 1.0))
	var f := _plus_proche(_fontaines, p, 23.0)
	_cible(_fontaine, f.global_position + Vector3.UP if f else Vector3.INF)
	var arbres := Vector3.INF if nuit else _plante(_arbres, p, 30.0)
	var buissons := _plante(_buissons, p, 20.0) if nuit else Vector3.INF
	_cible(_oiseaux, arbres + Vector3.UP * 2.5, 1.0 if not ville else 0.65)
	_cible(_grillons, buissons + Vector3.UP * 0.35, 1.0 if not ville else 0.45)
	var herbe := Vector3.INF
	var densite := 0.0
	if not ville:
		var pre := _plus_proche(_pres, p, 16.0)
		densite = 1.0 if pre else _herbe(p)
		if densite > 0.12:
			herbe = pre.global_position if pre else Vector3(p.x, Monde.hauteur(p.x, p.z) + 0.5, p.z)
	var vent := _vent_en_cours()
	var onde := (herbe.x * vent.x + herbe.z * vent.y) * 0.055 - vent.z * 1.15 if herbe.is_finite() else 0.0
	var rafale := clampf(0.45 + 0.45 * sin(onde) + 0.25 * sin(onde * 2.7 + p.x * 0.1), 0.0, 1.0)
	_cible(_vent, herbe, densite * clampf(vent.w, 0.0, 1.0) * (0.25 + 0.75 * rafale))
	_cible(_rivage, _rive(p) if not ville else Vector3.INF)
	var troupeau := _plus_proche(_troupeaux, p, 29.0)
	_mouton.attente = maxf(0.0, _mouton.attente - PAS_ECOUTE)
	if troupeau and _mouton.attente <= 0.0 and _place_ambiance():
		_jouer(_mouton, &"mouton", troupeau.global_position + Vector3.UP * 0.7, 0.55 if nuit else 0.85)
		_mouton.attente = randf_range(8.0, 20.0)
	elif not troupeau:
		_arreter(_mouton)
func _marteler(p: Vector3, delta: float) -> void:
	if not _valide(_dinandier) or not _valide(_outil) or Heure.est_nuit() or appel.playing:
		_arreter(_marteau)
		_coup = 0.0
		return
	if _outil.global_position.distance_squared_to(p) >= 121.0:
		_arreter(_marteau)
		return
	_coup -= delta
	if _coup <= 0.0 and _place_ambiance():
		_jouer(_marteau, &"marteau", _outil.global_position, randf_range(0.72, 1.0))
		_coup = randf_range(0.8, 2.4)
func _place_ambiance() -> bool:
	var n := int(_marteau.duree > 0.0) + int(_mouton.duree > 0.0)
	for s in _ambiances:
		n += int(s.duree > 0.0)
	return n < 3
func _en_ville(p: Vector3) -> bool:
	return absf(p.x) < 174.6 and absf(p.z) < 154.6
func _abri(p: Vector3) -> float:
	var bord := minf(minf(p.x - SOUK.position.x, SOUK.end.x - p.x), minf(p.z - SOUK.position.y, SOUK.end.y - p.z))
	var toit := smoothstep(-1.5, 2.0, bord) * smoothstep(0.0, 1.0, 18.4 - p.y)
	if toit > 0.0:
		return toit * 0.72
	# Deux murs proches de part et d'autre caractérisent une ruelle.
	var haut := p + Vector3.UP * 1.5
	var espace := get_world_3d().direct_space_state
	for axe in AXES:
		_rayon.from = haut
		_rayon.to = haut + axe * 2.55
		if not espace.intersect_ray(_rayon).is_empty():
			_rayon.to = haut - axe * 2.55
			if not espace.intersect_ray(_rayon).is_empty():
				return 1.0
	return 0.0
func _herbe(p: Vector3) -> float:
	if not _relief or _en_ville(p) or p.y < 0.10 or absf(p.y - _relief.hauteur(p.x, p.z)) > 1.2:
		return 0.0
	var x := clampi(roundi((p.x + DonneesRelief.DEMI) / (DonneesRelief.PAS * 2.0)), 0, 1024)
	var z := clampi(roundi((p.z + DonneesRelief.DEMI) / (DonneesRelief.PAS * 2.0)), 0, 1024)
	var m := _relief.milieux.get_pixel(x, z)
	var s := _relief.sols.get_pixel(x * 2, z * 2)
	return smoothstep(0.25, 0.76, m.b) * (1.0 - m.r) * (1.0 - m.g) * (1.0 - s.a) * smoothstep(0.24, 0.43, s.r)
func _vent_en_cours() -> Vector4:
	if _vent_externe:
		return _vent_fourni
	if not is_instance_valid(_lumiere):
		return Vector4.ZERO
	# Même horloge et même souffle que Lumiere, sans synchroniser le fil de rendu.
	var t := float(_lumiere.get(&"_temps"))
	var souffle := 1.0 + 0.16 * (sin(t * 0.43) * sin(t * 0.17 + 2.0) + 0.4 * sin(t * 1.3))
	return Vector4(0.8, 0.6, t, souffle * 0.9)
func _rive(p: Vector3) -> Vector3:
	var repere := get_tree().get_first_node_in_group(&"rive_sonore") as Node3D
	if _valide(repere) and repere.global_position.distance_squared_to(p) < 22.0 * 22.0:
		return repere.global_position
	var lac: Vector3 = Monde.LIEUX[&"lac"]
	if not _valide(_mer) or not _relief or p.y > 8.0 or Vector2(p.x - lac.x, p.z - lac.y).length_squared() > 435.0 * 435.0:
		return Vector3.INF
	var meilleur := Vector3.INF
	var distance := 22.0 * 22.0
	for direction in DIRECTIONS:
		for rayon in range(3, 22, 3):
			var q := Vector3(p.x + direction.x * rayon, 0.05, p.z + direction.y * rayon)
			var d := q.distance_squared_to(p)
			if d >= distance:
				break
			if _relief.hauteur(q.x, q.z) < -0.08:
				meilleur = q
				distance = d
				break
	return meilleur
func _ranger_les_plantes() -> void:
	_arbres.clear()
	_buissons.clear()
	for n in get_tree().get_nodes_in_group(&"coin"):
		if n.has_meta(&"arbre") and _valide(n as Node3D):
			_ranger(_arbres, (n as Node3D).global_position)
	if not _terre:
		return
	var semis := _terre.get_node_or_null(^"Semis") as SemisTerre
	if not semis or not semis.semis:
		return
	for nom in semis.semis.places:
		var arbre := not SemisTerre.FAMILLES.has(nom)
		var famille: Array = SemisTerre.FAMILLES.get(nom, SemisTerre.ARBRE)
		if not arbre and famille != SemisTerre.PALMIER and famille != SemisTerre.BUISSON and famille != SemisTerre.ROSEAU:
			continue
		var t := semis.semis.places[nom]
		for i in range(0, t.size() - 11, 12):
			var q := Vector3(t[i + 3], t[i + 7], t[i + 11])
			_ranger(_buissons if famille == SemisTerre.BUISSON or famille == SemisTerre.ROSEAU else _arbres, q)
func _ranger(cases: Dictionary[Vector2i, PackedVector3Array], q: Vector3) -> void:
	var c := Vector2i(floori(q.x / CASE), floori(q.z / CASE))
	if not cases.has(c):
		cases[c] = PackedVector3Array()
	cases[c].append(q)
func _plante(cases: Dictionary[Vector2i, PackedVector3Array], p: Vector3, portee: float) -> Vector3:
	var bon := Vector3.INF
	var mini := portee * portee
	var c := Vector2i(floori(p.x / CASE), floori(p.z / CASE))
	for x in range(-1, 2):
		for z in range(-1, 2):
			var k := c + Vector2i(x, z)
			if not cases.has(k):
				continue
			for q in cases[k]:
				var d := q.distance_squared_to(p)
				if d < mini:
					mini = d
					bon = q
	return bon
func _valide(n: Node3D) -> bool:
	return is_instance_valid(n) and n.is_visible_in_tree()
func _plus_proche(liste: Array[Node], p: Vector3, portee: float) -> Node3D:
	var proche: Node3D = null
	var mini := portee * portee
	for n in liste:
		var source := n as Node3D
		if _valide(source):
			var d := source.global_position.distance_squared_to(p)
			if d < mini:
				mini = d
				proche = source
	return proche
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
func _sur_priere(_nom: StringName) -> void:
	if not _valide(_minaret):
		return
	if appel.playing:
		_appel_en_attente = true
		return
	_appel_apres = -1.0
	_appel_en_attente = false
	appel.global_position = _minaret.global_position
	appel.play()
func _sur_fin_appel() -> void:
	if _appel_en_attente:
		_appel_apres = 8.0
func _source(nom: StringName, bus: StringName, gain: float, portee: float) -> Voix:
	var s := Voix.new()
	s.name = nom
	s.bus = bus
	s.gain = gain
	s.unit_size = portee * 0.4
	s.max_distance = portee
	s.max_db = 0.0
	s.attenuation_filter_cutoff_hz = 19000.0
	add_child(s)
	_voix.append(s)
	return s
func _nappe(nom: StringName, gain: float, portee: float, extrait: float, mini: float, maxi: float) -> Voix:
	var s := _source(nom, AMBIANCE, gain, portee)
	s.stream = _prises[nom][0]
	s.extrait = extrait
	s.pause_min = mini
	s.pause_max = maxi
	_ambiances.append(s)
	return s
func _cible(s: Voix, p: Vector3, force := 1.0) -> void:
	s.cause = p
	s.voulu = s.gain * clampf(force, 0.0, 1.0) if p.is_finite() else 0.0
	if not p.is_finite():
		_arreter(s)
	elif s.duree > 0.0:
		s.global_position = p if s.global_position.distance_squared_to(p) > 25.0 else s.global_position.lerp(p, 0.30)
func _actualiser(s: Voix, delta: float, pause: bool) -> void:
	if s.extrait > 0.0 and not pause:
		s.attente -= delta
	if s.duree <= 0.0:
		return
	s.duree -= delta
	if s.duree <= 0.0:
		_arreter(s)
		if s.extrait > 0.0:
			s.attente = randf_range(s.pause_min, s.pause_max)
		return
	if s == _souffle or s == _harnais or s == _voix_barq:
		if not _valide(_barq):
			_arreter(s)
			return
		var point := _barq.global_position + Vector3.UP * 1.6
		if s == _souffle:
			point -= _barq.global_basis.z * 1.1
		elif s == _harnais and _barq is Barq:
			point = (_barq as Barq).selle.global_position
		s.cause = point
		s.global_position = point
	if s.extrait > 0.0:
		var interieur := lerpf(1.0, 0.56 if s == _foule else 0.72, _couvert)
		var cible := s.voulu * interieur * smoothstep(0.0, 0.85, s.duree)
		s.volume_linear = move_toward(s.volume_linear, cible, s.gain * delta * 1.65)
	elif s.prise == &"pluie":
		s.volume_linear = minf(s.volume_linear, s.gain * smoothstep(0.0, 0.06, s.duree))
	s.attenuation_filter_cutoff_hz = lerpf(19000.0, 2200.0, _couvert)
func _jouer(s: Voix, nom: StringName, p: Vector3, force: float, sabot := false, debut := 0.0, limite := INF) -> void:
	var prises: Array = _prises[nom]
	var ancien := _precedents.get(nom, -1) as int
	var exclu := ancien if not sabot or (ancien >= 0 and _derniere_corne == prises[ancien]) else -1
	var index := randi_range(0, prises.size() - 1 - int(exclu >= 0 and prises.size() > 1))
	if prises.size() > 1 and exclu >= 0 and index >= exclu:
		index += 1
	_precedents[nom] = index
	var son := prises[index] as AudioStream
	if sabot:
		_derniere_corne = son
	s.stop()
	s.stream = son
	s.prise = nom
	s.pitch_scale = randf_range(0.94, 1.06)
	s.volume_linear = s.gain * force
	_lancer(s, p, minf(limite, (son.get_length() - debut) / s.pitch_scale), debut)
func _lancer(s: Voix, p: Vector3, duree: float, debut: float) -> void:
	s.cause = p
	s.duree = maxf(0.02, duree)
	s.debut = debut
	s.global_position = p
	s.attenuation_filter_cutoff_hz = lerpf(19000.0, 2200.0, _couvert)
	s.reset_physics_interpolation()
	s.play(debut)
func _arreter(s: Voix) -> void:
	if s.duree != 0.0 or s.playing:
		s.stop()
	s.duree = 0.0
	s.volume_linear = 0.0
func _canal(nom: StringName) -> int:
	var i := AudioServer.get_bus_index(nom)
	if i < 0:
		AudioServer.add_bus()
		i = AudioServer.bus_count - 1
		AudioServer.set_bus_name(i, nom)
	return i

