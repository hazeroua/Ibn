class_name PlaceFoule
extends RefCounted
## Une place à occuper : un étal et son vendeur, ou un endroit où l'on bavarde à deux ou trois.

var repere: Node3D
var vendeur := false
var entree := false
var spectateur := false
var au_sol := false
var metier := &""
var centre := Vector3.ZERO
var postes: Array[Vector3] = []
var caps: Array[float] = []
var assis: Array[bool] = []
var gens: Array[PassantFoule] = []
var distance := INF
## Aucune place saine ici : on n'y revient pas.
var refusee := false

var _parleur := 0
var _tic := 0.0
var _tours := 0
const Rencontre := preload("res://foule/liens.gd").Rencontre
const SCENES := [Rencontre.SALUER,Rencontre.MONTRER,Rencontre.RIRE,Rencontre.MARCHANDER,Rencontre.SALUER,Rencontre.BAVARDER,Rencontre.AIDER]
var _theme := -1
var _invite: PassantFoule
var _depart := 0
var _montre := Vector3.ZERO


static func etal(n: Node3D) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	p.vendeur = true
	p.metier = StringName(str(n.get_meta(&"metier", "")))
	p.centre = n.global_position
	# vendeurs.js : le marchand est assis sur la natte, le client à 2,10 m du mât.
	for parasol: Vector3 in [Vector3(23, 0.5, -22), Vector3(30, 0, -23.4), Vector3(49.5, -PI / 2, -5), Vector3(24, 1.2, 4), Vector3(48.8, -PI / 2, 6.6)]:
		var mat := Vector3(parasol.x, Monde.SOL_TUNIS, parasol.z)
		if mat.distance_to(p.centre) < 1.0:
			p.centre = mat + Vector3(sin(parasol.y), 0, cos(parasol.y)) * 0.42
			p._ajouter(p.centre, parasol.y + PI, true)
			return p
	p.postes.append(p.centre)
	p.caps.append(n.global_rotation.y)
	p.assis.append(false)
	return p


## Deux ou trois personnes tournées l'une vers l'autre, jamais en ligne ni à égale distance.
static func groupe(n: Node3D, r: RandomNumberGenerator) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	var devant := -n.global_basis.z
	if n.get_meta(&"assise", false):
		var a := n.global_position
		var b := a + devant.rotated(Vector3.UP, r.randf_range(-0.45, 0.45)) * r.randf_range(1.0, 1.25)
		p.centre = (a + b) * 0.5
		p._ajouter(a, n.global_rotation.y, true)
		p._ajouter(b, _vers(b, a), false)
		return p
	p.centre = n.global_position + devant * 0.35
	var combien := 2 if r.randf() < 0.6 else 3
	var depart := r.randf() * TAU
	for i in combien:
		var angle := depart + (2.78 if combien == 2 else 1.94) * i + r.randf_range(-0.17, 0.17)
		var q := p.centre + Vector3(sin(angle), 0.0, cos(angle)) * r.randf_range(0.65, 0.86)
		p._ajouter(q, _vers(q, p.centre) + r.randf_range(-0.22, 0.22), false)
	return p


static func _vers(de: Vector3, a: Vector3) -> float:
	return atan2(de.x - a.x, de.z - a.z)


func _ajouter(p: Vector3, angle: float, est_assis: bool) -> void:
	postes.append(p)
	caps.append(angle)
	assis.append(est_assis)


func quitter(p: PassantFoule) -> void:
	gens.erase(p)
	for autre in gens:
		if autre.lien.voisin == p:
			autre.lien.voisin = null
			_tic = 0
	if _invite == p:
		_invite = null
	if gens.is_empty():
		_tours = 0
		_tic = 0
		_theme = -1


## Le côté ouvert accueille un marcheur, sans changer la destination des autres.
func accueillir(p: PassantFoule) -> bool:
	if vendeur or spectateur or _invite or gens.size() < 2 or gens.size() >= 3 or p.appele:
		return false
	var d := p.global_position - centre
	if d.length_squared() < 0.68 or d.length_squared() > 2.44 or d.dot(p.global_basis.z) < 0.45:
		return false
	for g in gens:
		if g.protege() or g.corps.equilibre._impact>0 or g.global_position.distance_squared_to(p.global_position) < 0.8:
			return false
	_invite = p
	p.etat = PassantFoule.Etat.FLANEUR
	p.poste = p.global_position
	p.cap = _vers(p.poste, centre)
	p.place = self
	p.agent.velocity = Vector3.ZERO
	p.agent.avoidance_priority = 1.0
	p.lien.curiosite = 19.0
	p.sans_but = false
	gens.append(p)
	_depart = _tours + randi_range(2, 4)
	_tic = 0
	return true

## Même contrôle pour les groupes et les couples de passage. Aucune
## réservation permanente, seuls les gens encore présents comptent.
static func occupe(f: Foule, scene: int, ici: Vector3, sauf: PlaceFoule=null) -> bool:
	for p in f.gens:
		if not p.visible or p.position.distance_squared_to(ici)>=100:
			continue
		if p.lien.scene==scene:
			return true
		var groupe := p.place
		if groupe and groupe!=sauf and groupe._theme>=0 and groupe._tic>0 and groupe.gens.size()>=2 and SCENES[groupe._theme]==scene:
			return true
	return false

func converser(delta: float) -> void:
	_tic -= delta
	if spectateur or gens.size() < 2 or _tic > 0.0:
		return
	for g in gens:
		if g.geste.importance>0:
			_tic = maxf(.12,g.geste.duree-g.geste.temps+.1)
			return
	var precedent := _parleur
	_tours += 1
	_tic = randf_range(1.86, 4.12)
	if _invite and _tours >= _depart and not _invite.appele:
		_invite.sans_but = true
		return
	var premier := _tours == 1 or (_invite and _invite.lien.curiosite > 18.5)
	var n := gens.size()
	_parleur = (_parleur + randi_range(1, n - 1)) % n
	var enfant: PassantFoule
	var porteur: PassantFoule
	for i in n:
		var g := gens[i]
		if g.enfant:
			enfant = g
		if g.geste._charge == &"panier":
			porteur = g
		if i!=precedent and g.profil == &"ancien" and _theme != 5 and randf() < 0.46:
			_parleur = i
	var parle := gens[_parleur]
	if parle.protege() or parle.corps.equilibre._impact>0 or parle.s_ecarte() or parle.lien.occupation > 0:
		_tic = 0.42
		return
	var autre := gens[(_parleur + 1) % n]
	if premier:
		_theme = 0
	elif parle.profil == &"ancien":
		_theme = 5
		_tic += 1.15
	elif porteur and gens.find(porteur)!=precedent and _theme != 6 and randf() < 0.31:
		_theme = 6
		parle = porteur
		_parleur = gens.find(parle)
		autre = gens[(gens.find(parle)+1) % n]
	elif enfant and parle != enfant and _theme != 4 and randf() < 0.31:
		_theme = 4
		autre = enfant
	else:
		var choix := randi_range(1, 3)
		_theme = (choix % 3 + 1) if choix == _theme else choix
	var f := parle.get_parent() as Foule
	if f and occupe(f,SCENES[_theme],parle.position,self):
		_theme = -1
		_tic = randf_range(0.55,1.3)
		return
	var voix := &""
	var reponse := &""
	match _theme:
		0:
			voix = &"coeur"
			reponse = &"oui"
		1:
			voix = &"montre"
			_montre = cible(parle)
		2:
			voix = &"rire"
			reponse = &"rire"
		3:
			voix = &"offre"
			reponse = &"oui"
		4:
			voix = &"appel"
			reponse = &"oui"
		5:
			voix = &"offre"
		6:
			voix = &"charger"
			reponse = &"aider"
	for g in gens:
		if g.protege() or g.corps.equilibre._impact>0 or g.s_ecarte() or g.lien.occupation > 0 or g.lien.partenaire:
			continue
		var dirige := g == parle
		var ponctuation := voix if dirige else (reponse if g == autre or _theme == 2 else &"")
		var retard := 0.0 if dirige else randf_range(0.28, 0.72)
		if _theme == 5 and not dirige and g.geste.importance < 4:
			g.geste.effacer()
		g.lien.preter_attention(g, autre if dirige else parle, dirige, ponctuation, retard)
		if _theme == 1:
			if dirige:
				g.geste.but = _montre
			g.lien.suivre_du_regard(_montre, 0.39 if dirige else retard + 0.56)
		elif _theme == 6:
			g.lien.suivre_du_regard(parle.tete() - Vector3.UP * 0.51, 0.47)
	# Quand la discussion s'épuise, un des badauds reprend la rue.
	if _tours >= 6 and not _invite and not autre.siege and autre.numero < Foule.RESERVE and not autre.appele and not autre.s_ecarte() and randf() < 0.24:
		autre.sans_but = true
		_tours = 1

static func cible(p: PassantFoule) -> Vector3:
	var q := p.tete() - p.global_basis.z * 3.8
	var score := 121.0
	for pl in (p.get_parent() as Foule).places:
		var d := pl.centre.distance_squared_to(p.global_position)
		if pl.vendeur and d < score and p.to_local(pl.centre).z < 0:
			score = d
			q = pl.centre + Vector3.UP * 1.12
	return q


## Haltes de personnages/ville/habitants.js. Dans Godot, l'avant est -Z.
static func peupler_place(places: Array[PlaceFoule], chemins: Array[Vector3]) -> void:
	for cercle: Vector4 in [Vector4(55.8, 2.8, 3, 0.1), Vector4(53.3, -3.1, 2, 0.3), Vector4(44.2, 2.6, 2, 0.8), Vector4(25.4, -20.6, 4, 0.2), Vector4(17.9, -6.9, 4, 2.2), Vector4(36.2, 21.2, 4, 0.5), Vector4(22.6, 18.2, 3, 0.1)]:
		var p := PlaceFoule.new()
		p.centre = Vector3(cercle.x, Monde.SOL_TUNIS, cercle.y)
		p.entree = cercle.x > 43.0
		var n := int(cercle.z)
		for k in n:
			var a := cercle.w + TAU * k / n + 0.25 * sin(k * 5 + cercle.x)
			var r := (0.55 + n * 0.07) * (0.9 + 0.2 * absf(sin(k * 3 + cercle.y)))
			p._ajouter(p.centre + Vector3(sin(a), 0, cos(a)) * r, a, false)
		places.append(p)
	for a: float in [0.4, 1.9, 3.2, 4.7]:
		_halte(places, Vector3(30, 12, -14) + Vector3(sin(a), 0, cos(a)) * 2.95, a)
	for i in places.size():
		var p := places[i]
		if p.vendeur and p.assis[0]:
			var a := p.caps[0] - PI
			_halte(places, p.centre + Vector3(sin(a), 0, cos(a)) * 1.68, a)
			places.back().entree = p.centre.x > 45.0
	for k in 5:
		var a := 2.2 + k * 1.9 / 4
		var r := 4.7 + 0.4 * sin(k * 4.1 + 38)
		_halte(places, Vector3(38, 12, 11.6) + Vector3(sin(a), 0, cos(a)) * r, a)
	for q: Vector2 in [Vector2(33.6, 8.5), Vector2(35.1, 7), Vector2(36.6, 7.4), Vector2(40.2, 6.4), Vector2(41.9, 8.4)]:
		_halte(places, Vector3(q.x, 12, q.y), atan2(q.x - 38, q.y - 12), true)
	# Les trois premiers passages alimentent la voie centrale dès l’ouverture.
	for q: Vector2 in [Vector2(52, 0), Vector2(53.6, -2), Vector2(55, -0.5), Vector2(46, -1), Vector2(40, -2), Vector2(28.4, -3), Vector2(21.4, -2.2), Vector2(16.8, -1.6), Vector2(16.4, -18), Vector2(30, -26), Vector2(26.4, -17.4), Vector2(26, -12.6), Vector2(27.4, -8), Vector2(33.6, -7.4), Vector2(43.8, -8.6), Vector2(28.6, 7), Vector2(30.6, 19.4), Vector2(43.2, 17.8)]:
		chemins.append(Vector3(q.x, Monde.SOL_TUNIS, q.y))


static func _halte(places: Array[PlaceFoule], q: Vector3, angle: float, assis_par_terre := false) -> void:
	var p := PlaceFoule.new()
	p.centre = q
	p.spectateur = true
	p.au_sol = assis_par_terre
	p._ajouter(q, angle, assis_par_terre)
	places.append(p)


## Allées entre les boutiques et débouchés de la rue, reliés aux étals par la navigation.
static func ajouter_passages(buts: Array[Vector3]) -> void:
	for q: Vector2 in [Vector2(29, 42), Vector2(30.8, 53), Vector2(29.3, 66), Vector2(30, 82), Vector2(105, -2), Vector2(114, -1.5), Vector2(125, -2.5), Vector2(134, -3)]:
		buts.append(Vector3(q.x, Monde.SOL_TUNIS, q.y))
