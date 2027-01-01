class_name Barq
extends CharacterBody3D
## Barq : se monte, se conduit, vient quand on siffle, broute quand on le laisse. Contrat des montures : voir CONTRATS.md.

## Un sabot touche le sol. sabot : 0 à 3 (antérieurs gauche, droit, postérieurs gauche, droit) ; sol : &"terre", &"pierre"...
signal foulee(sabot: int, sol: StringName)
signal ebroue

const PAS := 1.7
const TROT := 4.0
const GALOP := 9.0
const CHARGE := 12.0
# Même sommet discret de 1,425 m à 60 Hz.
const SAUT := 5.206125
const FREIN := 9.0
const NEZ := 1.25
const DECOR := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
const Cavalier := preload("res://cheval/cavalier.gd")
const COTES: Array[float] = [1.0, -1.0]
const DISTANCES: Array[float] = [1.2, 2.2]
const RAYONS: Array[float] = [16.0, 22.0, 12.0]
const HAUTEURS: Array[float] = [0.3, 1.2, 2.0]
var _geste: Cavalier
@onready var _terrain := preload("res://cheval/terrain.gd").new()
@onready var _projections := preload("res://cheval/projections.gd").new()
var _impulsion := SAUT
var _poussee := 0.0
var _appel := 0.0
var _repos_sol := 0.0
var _assiette := Vector2.ZERO
var _retenu := false
var _derniere_distance := INF
var _sans_progres := 0.0

var cavalier: Heros
var _ordre := Vector3.ZERO
var _court := false
var _saute := false
var _appelant: Node3D
var _bloque := 0.0
var _allure := 0.0
var _lacet := 0.0
var _elan := 0.0
var _depart := 0.0
var _relance := 0.0
var _trot := false
var _force := 0.0
## Retenu par un angle ou un poteau : temps d'arrêt, écart de route choisi, temps qu'il le garde, temps de recul.
var _arret := 0.0
var _biais := 0.0
var _detour := 0.0
var _recul := 0.0
var _gene := false
var _barre := false
var _coup_d_oeil := 0.0
var _saut := -1.0
var _duree_saut := 1.0
var _chemin := PackedVector3Array()
var _etape := 0
var _recherche := 0.0
var _essais := 0
var _tranquille := 0.0
var _pause := 5.0
var _souffle := 12.0
var _remous := 0.0
var _penche := Vector2.ZERO
var _sol: StringName = &"terre"
var _guide := GuideCheval.new()
var _gravite: float = ProjectSettings.get_setting("physics/3d/default_gravity")

## Origine du cavalier, tournée vers l'avant : le dessus du siège est 0,716 m plus haut.
@onready var selle: Node3D = $Selle
@onready var corps: CorpsCheval = $Corps
@onready var _tronc: CollisionShape3D = $Tronc
@onready var _coiffe: CollisionShape3D = $Coiffe


func _ready() -> void:
	add_to_group(&"monture")
	Monde.barq = self
	add_child(_terrain)
	add_child(_projections)
	_terrain.preparer(_tronc.shape)
	_guide.preparer(_terrain)
	corps.appuis.pose.connect(_poser)
	selle.transform = corps.assise()


func recevoir(h: Heros) -> void:
	cavalier = h
	_relance = 0.0
	_appelant = null
	_guide.abandonner()
	_ordre = Vector3.ZERO
	corps.broute = false
	corps.regarder(null)
	corps.monte = true
	corps.prise = 0.0 if h.passage.actif else 1.0
	if not h.passage.actif:
		_appui(to_local(h.global_position).x < 0.0)
	if not is_instance_valid(_geste) and h.corps is CorpsAnime:
		_geste = Cavalier.new()
		_geste.preparer(h, self, (h.corps as CorpsAnime).squelette)
	if is_instance_valid(_geste):
		_geste.chevaucher(not h.passage.actif)
	_saute = false
	_court = false
	selle.transform = corps.transform * corps.assise()


func _appui(gauche: bool) -> void:
	if _allure > 1.5:
		return
	corps.vie.soutenir(gauche)
	corps.appuis.soutenir(0 if gauche else 1)
	var p := global_position + global_basis.x * (-0.33 if gauche else 0.33)
	_projections.souffler(p, global_basis, _sol)


func liberer(gauche := true) -> void:
	if is_instance_valid(_geste):
		_geste.chevaucher(false)
	corps.monte = false
	corps.prise = 0.0
	if not cavalier or not cavalier.passage.actif:
		_appui(gauche)
	cavalier = null
	_ordre = Vector3.ZERO
	_coiffe.disabled = true
	_tranquille = 0.0


## Ordre du cavalier, à chaque pas de physique. d : direction voulue dans le monde, longueur de 0 à 1.
func conduire(d: Vector3, courir: bool, sauter: bool) -> void:
	_ordre = d.limit_length(1.0)
	_court = courir
	_saute = _saute or sauter


func venir(vers: Node3D) -> void:
	_appelant = vers
	_appel = 1.2
	corps.broute = false
	_derniere_distance = INF
	_sans_progres = 0.0
	_bloque = 0.0
	_recherche = 0.0
	_essais = 0
	_etape = 0
	_chemin = PackedVector3Array()
	_guide.abandonner()


func _physics_process(delta: float) -> void:
	if cavalier == null:
		_repondre(delta)
	# Pour avancer, il voit aussi les gens ; pour choisir sa route de loin, seulement le décor.
	_terrain.balai.collision_mask = DECOR | Monde.COUCHE_PASSANTS
	_contourner(delta)
	var voulu := _vitesse_voulue(delta)
	_tourner(delta)
	var avant := -global_basis.z
	if is_on_floor():
		_retenu = _terrain.au_pas(global_position, avant, _allure, delta)
		if _retenu:
			voulu = minf(voulu, PAS)
			_saute = false
			_elan = 0.0
		voulu = _prudence(avant, voulu) if _recul <= 0.0 else -0.7
		# La poussée monte en deux dixièmes. Le frein conserve toute sa course de sécurité.
		_poussee = move_toward(_poussee, (6.5 if _court else 3.4) if voulu > _allure else 0.0, 32.0 * delta)
		var frein := FREIN if _barre or _retenu or _recul > 0.0 else lerpf(3.9, FREIN, smoothstep(0.0, TROT, _allure))
		_allure = move_toward(_allure, voulu, (frein if voulu < _allure else _poussee) * delta)
	_terrain.balai.collision_mask = DECOR
	_sauter(delta)
	var chute := velocity.y - _gravite * delta
	if is_on_floor() and _saut < 0.0:
		chute = 0.0
	elif _saut == 0.0:
		chute = _impulsion
	velocity = Vector3(avant.x * _allure, chute, avant.z * _allure)
	move_and_slide()
	# Contre un mur, les jambes ne courent pas dans le vide.
	if is_on_wall():
		_allure = minf(_allure, maxf(get_real_velocity().dot(avant), 0.35 * _allure))
	if global_position.y < Monde.hauteur(global_position.x, global_position.z) - 4.0:
		_remonter()
	_montrer(delta)
	_vivre(delta)


## Lancé vers un angle ou un poteau, il s'en écarte un peu. Arrêté, il prend l'ouverture la plus proche de sa route,
## et recule s'il ne peut tourner.
## Droit contre un mur, sans ouverture, il attend.
func _contourner(delta: float) -> void:
	_detour = maxf(_detour - delta, 0.0)
	_recul = maxf(_recul - delta, 0.0)
	if _ordre.length_squared() < 0.04 or not is_on_floor():
		_arret = 0.0
		_detour = 0.0
		_recul = 0.0
		return
	if _recul > 0.0 and not _tient(global_position + global_basis.z * 0.12, global_basis):
		_recul = 0.0
	_arret = _arret + delta if absf(_allure) < 0.3 else 0.0
	if _arret > (0.08 if _gene else 0.2) and _recul <= 0.0:
		_arret = 0.0
		if _gene:
			# La croupe a de la place. Reculer d'un pas avant de reprendre le virage.
			_recul = 1.05
			_detour = 0.0
		else:
			_biais = _ouverture(8, 2.6)
			if _biais == 0.0 and _isole():
				_biais = _ouverture(14, 2.6)
			if _biais == 0.0:
				_biais = _coin()
			_detour = 0.8 + absf(_biais) if _biais != 0.0 else 0.0
	_coup_d_oeil -= delta
	if _barre and _detour < 0.2 and _coup_d_oeil <= 0.0 and _allure > 0.3:
		_coup_d_oeil = 0.15
		var a := _ouverture(4, 4.5)
		if a != 0.0:
			_biais = a
			_detour = 0.35
	if _detour > 0.0:
		_ordre = _ordre.rotated(Vector3.UP, _biais)


## Écart de route, en radians, vers la direction dégagée la plus proche ; 0 s'il n'y en a pas.
func _ouverture(essais: int, longueur: float) -> float:
	# Tant que l'axe est ouvert, choisir un côté au hasard ferait zigzaguer en freinant.
	if _libre_vers(global_position, _ordre.normalized()) >= longueur:
		return 0.0
	var meilleur := 0.0
	var note := 0.0
	for i in essais:
		var a := deg_to_rad(12.0 * floorf(i / 2.0 + 1.0)) * (1.0 if i % 2 else -1.0)
		var axe := _ordre.normalized().rotated(Vector3.UP, a)
		var l := _libre_vers(global_position, axe)
		if l >= longueur and l - absf(a) * 2.0 > note:
			note = l - absf(a) * 2.0
			meilleur = a
	return meilleur


## Face à l'angle d'une maison : l'écart le plus court d'où la route voulue se rouvre après un ou deux mètres.
## Devant un mur plat il n'y en a pas, et Barq reste arrêté.
func _coin() -> float:
	var route := _ordre.normalized()
	var assez := maxf(2.4, _libre_vers(global_position, route) + 1.0)
	for i in 14:
		var a := deg_to_rad(12.0 * floorf(i / 2.0 + 1.0)) * (1.0 if i % 2 else -1.0)
		var axe := route.rotated(Vector3.UP, a)
		var l := _libre_vers(global_position, axe)
		for d in DISTANCES:
			if l >= d + 0.4 and _libre_vers(global_position + axe * d, route) >= assez:
				return a
	return 0.0


func _libre_vers(p: Vector3, axe: Vector3) -> float:
	var l := minf(_voir(p + Vector3.UP * 0.48, axe, 5.0, 0.36), _voir(p + Vector3.UP * 1.05, axe, 5.0, 0.38))
	return l if _coiffe.disabled else minf(l, _voir(p + Vector3.UP * 2.2, axe, 5.0, 0.3))


## Un banc, un bac, un arbre : on voit par-dessus ou à côté. Un mur, lui, bouche tout.
func _isole() -> bool:
	for i in 5:
		var axe := _ordre.normalized().rotated(Vector3.UP, (i - 2) * 0.42)
		if _voir(global_position + Vector3.UP * 1.05, axe, 5.0, 0.38) >= 4.5:
			return true
	return false


## Une seconde impulsion demande le trot. Le rappel autonome garde son allure.
func _vitesse_voulue(delta: float) -> float:
	var l := _ordre.length()
	_relance = maxf(0,_relance-delta)
	if l < 0.1:
		_elan = 0.0
		_depart = 0.0
		_force = 0.0
		return 0.0
	if _depart==0.0:
		_trot = _relance>0
		_relance = .42
	elif _force<.55 and l>=.55:
		_trot = true
	_force = l
	_depart += delta
	if _court:
		_trot = true
		_elan += delta if _allure > GALOP - 0.5 else 0.0
		return lerpf(GALOP, CHARGE, smoothstep(0.6, 3.0, _elan)) * smoothstep(0.0, 0.7, l)
	_elan = 0.0
	if cavalier:
		return TROT if _trot and l>=.55 else PAS
	return PAS if l < .55 or (_depart < .8 and _allure < 2.5) else TROT


## Il tourne court au pas et large au galop ; pour un virage serré il ralentit d'abord.
func _tourner(delta: float) -> void:
	var but := 0.0
	if _ordre.length_squared() > 0.01 and is_on_floor():
		var ecart := angle_difference(rotation.y, atan2(-_ordre.x, -_ordre.z))
		var agile := remap(_allure, 0.0, 4.0, 1.6, 1.9) if _allure < 4.0 else remap(minf(_allure, 11.0), 4.0, 11.0, 1.9, 0.95)
		but = clampf(ecart * 3.0, -1.0, 1.0) * agile
	_lacet = move_toward(_lacet, but, 7.0 * delta)
	_gene = false
	if absf(_lacet) < 0.001:
		return
	var tourne := global_basis.rotated(Vector3.UP, _lacet * delta)
	if _tient(global_position, tourne) or not _tient(global_position, global_basis):
		global_basis = tourne.orthonormalized()
		return
	# Tête ou croupe toucherait : il se décale du mur en tournant, sinon il attend.
	for cote in COTES:
		var p := global_position + global_basis.x * cote * 0.035
		if _tient(p, tourne):
			global_position = p
			global_basis = tourne.orthonormalized()
			return
	_lacet = 0.0
	_gene = true


func _tient(p: Vector3, b: Basis) -> bool:
	return _terrain.tient(Transform3D(b, p) * _tronc.transform)


## Regarde devant : ralentit pour s'arrêter avant un mur, saute un muret s'il est lancé.
func _prudence(avant: Vector3, voulu: float) -> float:
	_barre = false
	var ecart := angle_difference(rotation.y, atan2(-_ordre.x, -_ordre.z)) if _ordre.length_squared() > 0.01 else 0.0
	voulu *= clampf(1.25 - absf(ecart) * 0.5, 0.4, 1.0)
	if voulu < 0.1 and _allure < 0.1:
		return voulu
	var axe := (avant - get_floor_normal() * avant.dot(get_floor_normal())).normalized()
	var portee := _allure * _allure / (2.0 * FREIN) + 3.0
	var libre := portee
	var bas := _voir(global_position + Vector3.UP * 0.42, axe, portee, 0.2)
	if bas < portee:
		var h := _hauteur_obstacle(global_position + axe * (bas + 0.45))
		if h > 0.2 and h < 1.05 and _allure > 5.5 and voulu > 3.0 and not _retenu:
			var impulsion := sqrt(2.0 * _gravite * (h + 0.36)) + 0.1 * sqrt(_gravite / 14.0)
			var duree := 2.0 * impulsion / _gravite
			if _terrain.franchissable(global_position, axe, bas, _allure, h, duree):
				if bas < _allure * duree * 0.42 + 0.15:
					_impulsion = impulsion
					_saute = true
				return voulu
		if h > 0.2:
			libre = bas
	libre = minf(libre, _voir(global_position + Vector3.UP * 1.05, axe, portee, 0.38))
	if not _coiffe.disabled:
		libre = minf(libre, _voir(global_position + Vector3.UP * 2.2, axe, portee, 0.3) + NEZ - 0.55)
	if libre >= portee:
		return voulu
	_barre = true
	if libre < NEZ + 0.65 * _allure:
		_saute = false
	return minf(voulu, sqrt(2.0 * FREIN * 0.75 * maxf(libre - NEZ, 0.0)))


## Longueur libre pour une boule poussée depuis p. Une pente que l'on peut monter n'est pas un mur.
func _voir(p: Vector3, axe: Vector3, portee: float, rayon: float) -> float:
	return _terrain.voir(p, axe, portee, rayon)


func _hauteur_obstacle(p: Vector3) -> float:
	return _terrain.hauteur(p, 2.6, 1.0) - p.y


func _sauter(delta: float) -> void:
	if _saut >= 0.0:
		_saut += delta / _duree_saut
		if _saut > 0.25 and is_on_floor() or _saut > 3.0:
			_saut = -1.0
			_impulsion = SAUT
	elif _saute and is_on_floor() and _allure > 2.5:
		_saut = 0.0
		_duree_saut = 2.0 * _impulsion / _gravite
	_saute = false


## Tombé sous le monde : il revient à la surface, avec son cavalier.
func _remonter() -> void:
	var p := global_position
	p.y = Monde.sol_sous(Vector3(p.x, Monde.hauteur(p.x, p.z), p.z), 3.0) + 0.1
	_poser_a(p, rotation.y)


func _poser_a(p: Vector3, angle: float) -> void:
	global_transform = Transform3D(Basis(Vector3.UP, angle), p)
	velocity = Vector3.ZERO
	_allure = 0.0
	_poussee = 0.0
	_repos_sol = 0.0
	_detour = 0.0
	_recul = 0.0
	_barre = false
	_impulsion = SAUT
	_lacet = 0.0
	_saut = -1.0
	corps.oublier()
	reset_physics_interpolation()


## Image, selle, poussière : tout part de la vitesse réelle.
func _montrer(delta: float) -> void:
	corps.au_sol = is_on_floor() and _saut < 0.0
	corps.saut = clampf(_saut, 0.0, 1.0) if _saut >= 0.0 else -1.0
	corps.appuis.lacet = _lacet
	var vitesse := absf(_allure)
	if corps.au_sol:
		vitesse = minf(vitesse + 0.35, get_real_velocity().length())
	corps.avancer(vitesse, delta)
	var devant := global_position - global_basis.z * 0.5
	var derriere := global_position + global_basis.z * 0.55
	var voulu := Vector2(0.0, clampf(atan(_allure * _lacet / 9.8) * 0.55, -0.24, 0.24))
	_repos_sol -= delta
	if not is_on_floor():
		_assiette = Vector2.ZERO
		_repos_sol = 0.0
	elif _repos_sol <= 0.0 or vitesse > 0.01 or absf(_lacet) > 0.01:
		_repos_sol = 0.18 if _tranquille > 1.5 else 0.0
		var a := _terrain.hauteur(devant, 0.8, 1.2)
		var b := _terrain.hauteur(derriere, 0.8, 1.2)
		_assiette = Vector2.ZERO
		if absf(a - b) < 1.1:
			_assiette.x = atan2(a - b, 1.05)
			_assiette.y = clampf((a + b) * 0.5 - global_position.y, -0.12, 0.12)
		_terrain.sonder(corps.appuis)
	voulu.x = _assiette.x
	_penche = _penche.lerp(voulu, 1.0 - exp(-9.0 * delta))
	corps.rotation = Vector3(_penche.x, 0.0, _penche.y)
	corps.position.y = lerpf(corps.position.y, _assiette.y, 1.0 - exp(-9.0 * delta))
	selle.transform = corps.transform * corps.assise()
	if cavalier and _coiffe.disabled:
		_coiffe.disabled = not _terrain.libre(global_position + Vector3.UP * 2.2)


func _poser(membre: int) -> void:
	var p := corps.appuis.pinces[membre]
	p.y = corps.appuis.sols[membre]
	_sol = _terrain.sols[membre]
	if p.y <= 0.025 and p.y > -0.85:
		_sol = &"eau"
		p.y = 0.015
	elif _sol == &"":
		_sol = &"pierre" if absf(global_position.x) < 170.0 and absf(global_position.z) < 150.0 else &"terre"
	if _allure > 0.3:
		foulee.emit(membre, _sol)
		_projections.jeter(p, global_basis, _allure, membre % 2 == 0, _sol)


func _vivre(delta: float) -> void:
	_appel = maxf(0.0, _appel - delta)
	_remous -= delta
	if _allure > 6.0 and _remous <= 0.0:
		_remous = 0.4
		if _terrain.gens_proches():
			Monde.remous.emit(global_position, clampf(_allure / CHARGE, 0.5, 1.0), &"galop")
	_souffle -= delta
	if _souffle <= 0.0 and _allure < 0.2:
		_souffle = randf_range(18.0, 45.0)
		corps.ebrouer()
		ebroue.emit()
	_tranquille = 0.0 if _allure > 0.1 or cavalier or _appelant else _tranquille + delta
	if _tranquille <= 0.0 or _sol != &"terre":
		corps.broute = false
		_pause = 5.0
	else:
		_pause -= delta
		if _pause <= 0.0:
			corps.broute = not corps.broute
			_pause = corps.vie.hasard.randf_range(4.0, 14.0) if corps.broute else corps.vie.hasard.randf_range(5.0, 18.0)
	if _appel > 0.0 and is_instance_valid(_appelant):
		corps.regarder(_appelant)
	elif _tranquille > 0.0 and is_instance_valid(Monde.heros) and not corps.broute:
		var d := global_position.distance_to(Monde.heros.global_position)
		corps.regarder(Monde.heros if d > 0.75 and d < 9.0 else null)
	else:
		corps.regarder(null)


## Appelé : droit au but si la voie est libre, sinon par un chemin qui contourne.
func _repondre(delta: float) -> void:
	_ordre = Vector3.ZERO
	_court = false
	if not is_instance_valid(_appelant):
		_appelant = null
		return
	var but := _appelant.global_position
	var distance := GuideCheval.plat(but, global_position)
	if distance < 2.65 and absf(but.y - global_position.y) < 2.5 and _voie_libre(but):
		_appelant = null
		return
	if distance > 90.0 and _recherche <= 0.0 and _reapparaitre():
		return
	_recherche -= delta
	if _guide.cherche():
		var c := _guide.continuer()
		if not _guide.cherche():
			_suivre(c)
			if c.size() < 2:
				_bloque += 1.5
	elif _recherche <= 0.0:
		_recherche = 1.5
		_chercher(but, distance)
	var vise := _viser(but)
	var v := vise - global_position
	v.y = 0.0
	if not _guide.cherche() or not _chemin.is_empty():
		_ordre = v.normalized() * (0.4 if distance < 6.0 else 1.0)
		_court = distance > 16.0 and v.length() > 5.0
	_bloque = _bloque + delta if _allure < 0.4 else maxf(_bloque - delta, 0.0)
	if distance + 0.65 < _derniere_distance:
		_derniere_distance = distance
		_sans_progres = 0.0
	else:
		_sans_progres += delta
	if _bloque > 2.0 or _sans_progres > 8.0:
		_sans_progres = 0.0
		_derniere_distance = distance
		_bloque = 0.0
		_essais += 1
		_chemin = PackedVector3Array()
		if _essais > 1 and _reapparaitre():
			return
		_guide.chercher(global_position, but)

func _chercher(but: Vector3, distance: float) -> void:
	if _voie_libre(but):
		_chemin = PackedVector3Array()
		return
	var c := GuideCheval.par_navigation(get_world_3d(), global_position, but)
	if c.size() > 1:
		_suivre(c)
	elif _chemin.is_empty() and distance < 60.0:
		_guide.chercher(global_position, but)

func _suivre(c: PackedVector3Array) -> void:
	_chemin = c
	_etape = 0

func _voie_libre(but: Vector3) -> bool:
	var v := but - global_position
	return _voir(global_position + Vector3.UP * 1.05, v.normalized(), v.length(), 0.5) >= v.length() - 0.01

## Prochain point du chemin ; on coupe les étapes que l'on voit déjà.
func _viser(but: Vector3) -> Vector3:
	while _etape < _chemin.size() and GuideCheval.plat(_chemin[_etape], global_position) < 1.5:
		_etape += 1
	if _etape + 2 < _chemin.size() and _voie_libre(_chemin[_etape + 2]):
		_etape += 1
	return _chemin[_etape] if _etape < _chemin.size() else but

## Trop loin ou coincé : il arrive d'un endroit libre, au sol, que la caméra ne voit pas.
func _reapparaitre() -> bool:
	if not is_instance_valid(Monde.camera) or _visible(global_position):
		return false
	var h := _appelant.global_position
	var arriere := atan2(Monde.camera.global_basis.z.x, Monde.camera.global_basis.z.z)
	for r in RAYONS:
		for i in 60:
			# De derrière la caméra vers les côtés, une fois à gauche, une fois à droite.
			@warning_ignore("integer_division")
			var a := arriere + (i + 1) / 2 * (TAU / 60.0) * (1.0 if i % 2 else -1.0)
			var p := h + Vector3(sin(a), 0.0, cos(a)) * r
			p.y = _terrain.hauteur(Vector3(p.x, h.y, p.z), 2.0, 6.0) + 0.05
			if absf(p.y - h.y) > 1.5 and absf(p.y - Monde.hauteur(p.x, p.z)) > 0.4:
				continue
			var angle := atan2(p.x - h.x, p.z - h.z)
			if _tient(p + Vector3.UP * 0.1, Basis(Vector3.UP, angle)) and not _enferme(p, h) and not _visible(p):
				_poser_a(p, angle)
				_chemin = PackedVector3Array()
				_bloque = 0.0
				_recherche = 0.0
				return true
	return false

## Aucune route simple de ce point jusqu'à l'appelant : ce serait une cour ou une maison.
func _enferme(p: Vector3, h: Vector3) -> bool:
	if not _terrain.masque(p + Vector3.UP * 1.2, h + Vector3.UP * 1.2):
		return false
	return GuideCheval.par_navigation(get_world_3d(), p, h).is_empty()

func _visible(p: Vector3) -> bool:
	var c := Monde.camera
	for y in HAUTEURS:
		var q := p + Vector3.UP * y
		if c.is_position_in_frustum(q) and c.global_position.distance_to(q) < 220.0:
			if not _terrain.masque(c.global_position, q):
				return true
	return false
