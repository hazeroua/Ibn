class_name Foule
extends Node3D
## Les gens de Tunis : une réserve de corps fabriqués une fois, posés autour du joueur là où il ne regarde pas.
## Vendeurs à leur étal, groupes qui bavardent, passants qui marchent ; à l'appel, une part d'entre eux va prier.
## Pour les sons : groupe `passant` (visibles seulement s'ils sont là), un vendeur se tient sur le repère de son étal.

## Quelqu'un vient d'être posé, ou va être retiré (mesures).
signal apparu(qui: Node3D)
signal disparu(qui: Node3D)

const RESERVE := 48
const VENDEURS := 14
const FLANEURS := 24
## On peuple jusque-là, on retire au-delà (m).
const RAYON := 60.0
## Deux personnes de même visage ne se tiennent jamais plus près.
const SOSIES := 14.0
## Un marchand reste, un passant avance : même visage, ils finiraient par se croiser.
const SOSIES_EN_MARCHE := 45.0
const OUBLI := 74.0
## Part des hommes proches qui répondent à l'appel, et distance d'où ils y vont.
const PART_PRIERE := 0.7
const CHEMIN_PRIERE := 115.0
## Échoppes sans comptoir : personne derrière.
const SANS_COMPTOIR: Array[Vector2] = [Vector2(-88, -61), Vector2(-69, 29)]
const METIERS: Array[StringName] = [&"cuivres", &"pain", &"epices", &"tissus", &"cuir", &"fruits", &"poteries", &"menthe", &"babouches", &"olives", &"lanternes", &"tapis", &"parfums", &"dattes"]
## Heure, part du monde dehors.
const RYTHME: Array[Vector2] = [Vector2(0, 0.1), Vector2(4.8, 0.1), Vector2(6.5, 0.5), Vector2(8.5, 1.0), Vector2(18.0, 1.0), Vector2(20.0, 0.55), Vector2(22.0, 0.15), Vector2(24, 0.1)]

var gens: Array[PassantFoule] = []
var places: Array[PlaceFoule] = []
var priere: PriereFoule
var _quartiers := preload("res://foule/quartiers.gd").new()
var _garde := 0
## Temps du dernier pas, en microsecondes.
var cout_us := 0
## Le pire de chaque travail d'intendance (0 à 5), puis des corps eux-mêmes (6).
var pires: PackedInt32Array = [0, 0, 0, 0, 0, 0, 0]

# Chaque profil possède quatre visages exportés. On ne réutilise jamais le même couple.
const PROFILS := [
	&"forgeron", &"boulanger", &"marchand", &"tisseuse", &"apprenti", &"mere", &"paysan",
	&"tisseuse", &"boulanger", &"marchand", &"forgeron", &"ancien", &"lettre", &"porteuse",
	&"garcon", &"fillette", &"paysan", &"mere", &"apprenti", &"ancien", &"lettre", &"porteuse",
	&"tisseuse", &"garcon", &"fillette", &"paysan", &"mere", &"apprenti", &"ancien", &"lettre",
	&"porteur", &"tisseuse", &"marchand", &"paysan", &"mere", &"apprenti", &"ancien", &"lettre", &"porteuse", &"porteur",
	&"forgeron", &"boulanger", &"marchand", &"garcon", &"fillette", &"porteuse",
	&"forgeron", &"boulanger",
]
const ORDRE := [true, false]
var _choisis: Array[PassantFoule] = []
var _aucun: Array[PassantFoule] = []
var _passages: Array[Vector3] = []
var _buts: Array[Vector3] = []
var _proches: Array[Vector3] = []
var _dedans: Array[PlaceFoule] = []
var _hasard := RandomNumberGenerator.new()
var _passage_initial := 0
var _tour := 0
var _curseurs: Array[int] = [0, 0]
var _pret := false
var _partants: Array[PassantFoule] = []
var _sol := PhysicsRayQueryParameters3D.new()
var _volume := PhysicsShapeQueryParameters3D.new()
@onready var _visibilite := preload("res://foule/visibilite_foule.gd").new()
var _obstacle_heros: NavigationObstacle3D
var _obstacle_barq: NavigationObstacle3D

func _ready() -> void:
	add_child(_visibilite)
	# Témoin pour les essais : le même jeu, sans personne.
	if "--sans-foule" in OS.get_cmdline_user_args():
		set_physics_process(false)
		return
	_hasard.seed = 1347
	Corps.precharger()
	for n in get_tree().get_nodes_in_group(&"etal"):
		var e := n as Node3D
		var p := Vector2(e.global_position.x, e.global_position.z)
		_buts.append(e.global_position - e.global_basis.z * 2.7)
		if not SANS_COMPTOIR.any(func(q: Vector2) -> bool: return q.distance_to(p) < 1.2):
			places.append(PlaceFoule.etal(e))
	for n in get_tree().get_nodes_in_group(&"flanerie"):
		# Les haltes de la fontaine et du conteur remplacent les deux groupes génériques.
		var q := (n as Node3D).global_position
		if q.distance_squared_to(Vector3(30, 12, -14)) < 16.0 or q.distance_squared_to(Vector3(38, 12, 12)) < 16.0:
			continue
		places.append(PlaceFoule.groupe(n as Node3D, _hasard))
		_buts.append((n as Node3D).global_position - (n as Node3D).global_basis.z * 1.8)
	PlaceFoule.peupler_place(places, _passages)
	_buts.append_array(_passages)
	PlaceFoule.ajouter_passages(_buts)
	var variantes := {}
	for i in RESERVE:
		var p := PassantFoule.new()
		p.name = "Passant_%d" % i
		add_child(p)
		var profil: StringName = PROFILS[i]
		var variante: int = variantes.get(profil, 0)
		variantes[profil] = variante + 1
		var options := {"profil": profil, "variante": variante}
		if i < VENDEURS:
			options["metier"] = METIERS[i]
		p.preparer(i, options)
		gens.append(p)
	_quartiers.preparer(self)
	priere = PriereFoule.new()
	priere.name = "Priere"
	add_child(priere)
	priere.preparer(self)
	_obstacle_heros = _obstacle(0.5)
	_obstacle_barq = _obstacle(1.2)
	_sol.collision_mask = Monde.COUCHE_DECOR
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.24
	capsule.height = 1.3
	_volume.shape = capsule
	_volume.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	Heure.priere.connect(_sur_priere)
	Monde.remous.connect(_sur_remous)
	Monde.pret.connect(_ouvrir)

func _obstacle(rayon: float) -> NavigationObstacle3D:
	var o := NavigationObstacle3D.new()
	o.radius = rayon
	o.height = 2.0
	add_child(o)
	return o


## Encore derrière le menu : la ville se remplit d'un coup.
func _ouvrir() -> void:
	_pret = true
	_trier()
	for pl in places:
		if pl.distance > RAYON:
			break
		if pl.vendeur and pl.assis[0] and _compter(VENDRE) < _quota(VENDRE):
			_occuper(pl)
	for i in _quartiers.foyers.size():
		_quartiers.actualiser(self, true)
	# Les deux bouts du marché sont en vue dès l'ouverture. Garder des clients côté porte.
	var cible := roundi(9.0 * part_dehors() * float(Reglages.niveau()["foule"]))
	for pl in places:
		if _compter(FLANER) >= cible:
			break
		if pl.entree and pl.postes.size() <= cible and pl.centre.distance_to(Monde.heros.global_position) < RAYON:
			_occuper(pl)
	_trier()
	_passage_initial = 0
	for i in 80:
		_peupler(true)

func _physics_process(delta: float) -> void:
	if not _pret or Monde.heros == null:
		return
	var debut := Time.get_ticks_usec()
	_tour += 1
	_surveiller_le_joueur()
	for p in gens:
		if p.etat == PassantFoule.Etat.RESERVE:
			continue
		if p.appele and p.etat != PassantFoule.Etat.VERS_RANG and p.etat != PassantFoule.Etat.RANG:
			p.attente -= delta
			if p.attente <= 0.0:
				var t := priere.rang_de(p)
				p.aller_au_rang(t.origin, t.basis.get_euler().y)
		p.vivre(delta)
	for pl in _quartiers.foyers:
		if not pl.gens.is_empty() and pl.centre.distance_squared_to(Monde.heros.global_position) < 1600.0:
			pl.converser(delta)
	for pl in _dedans:
		pl.converser(delta)
	var milieu := Time.get_ticks_usec()
	pires[6] = maxi(pires[6], milieu - debut)
	# Un seul travail d'intendance par pas, chacun à son tour.
	match _tour % 6:
		0:
			_peupler(false)
		1:
			_retirer()
			_quartiers.actualiser(self, false)
		2:
			_donner_un_but()
		3:
			_attirer_les_regards()
		4:
			if _tour % 60 == 4:
				_trier()
		5:
			_suivre_la_priere()
	pires[_tour % 6] = maxi(pires[_tour % 6], Time.get_ticks_usec() - milieu)
	cout_us = Time.get_ticks_usec() - debut


# ——— Qui est où ———

func part_dehors() -> float:
	var h := Heure.heure
	for i in range(1, RYTHME.size()):
		if h <= RYTHME[i].x:
			return remap(h, RYTHME[i - 1].x, RYTHME[i].x, RYTHME[i - 1].y, RYTHME[i].y)
	return RYTHME[0].y

func _quota(etats: Array[PassantFoule.Etat]) -> int:
	var k := part_dehors() * float(Reglages.niveau()["foule"])
	if etats.has(PassantFoule.Etat.VENDEUR):
		return roundi(VENDEURS * k) if Heure.heure > 7.0 and Heure.heure < 19.6 else 0
	if etats.has(PassantFoule.Etat.FLANEUR):
		return roundi(FLANEURS * k)
	# Les meneurs de la prière comptent parmi les corps animés.
	return maxi(2, roundi((RESERVE - VENDEURS - FLANEURS) * k) - (priere.meneurs.size() if priere.temps != PriereFoule.Temps.RIEN else 0))


const VENDRE: Array[PassantFoule.Etat] = [PassantFoule.Etat.VENDEUR]
const FLANER: Array[PassantFoule.Etat] = [PassantFoule.Etat.FLANEUR]
const MARCHER: Array[PassantFoule.Etat] = [PassantFoule.Etat.MARCHE, PassantFoule.Etat.PAUSE, PassantFoule.Etat.VERS_RANG, PassantFoule.Etat.RANG]

func _compter(etats: Array[PassantFoule.Etat]) -> int:
	var n := 0
	for i in RESERVE:
		if etats.has(gens[i].etat):
			n += 1
	return n

func _trier() -> void:
	var h := Monde.heros.global_position
	for pl in places:
		pl.distance = pl.centre.distance_to(h)
	places.sort_custom(func(a: PlaceFoule, b: PlaceFoule) -> bool: return a.distance < b.distance)
	_curseurs.fill(0)
	_dedans.clear()
	for pl in places:
		if not pl.gens.is_empty() and not pl.vendeur:
			_dedans.append(pl)
	_proches.clear()
	for b in _buts:
		if b.distance_to(h) < RAYON + 15.0:
			_proches.append(b)


## Pose au plus une place ou un passant, jamais sous les yeux du joueur.
func _peupler(libre: bool) -> void:
	for vendre: bool in ORDRE:
		var etats := VENDRE if vendre else FLANER
		if _compter(etats) >= _quota(etats):
			continue
		# Du plus proche au plus loin ; peu de places par pas, la recherche reprend là où elle s'est arrêtée.
		var regardees := 0
		for i in places.size():
			var pl := places[_curseurs[int(vendre)] % places.size()]
			if pl.distance > RAYON:
				_curseurs[int(vendre)] = 0
				break
			_curseurs[int(vendre)] += 1
			if pl.vendeur != vendre or not pl.gens.is_empty() or pl.refusee:
				continue
			regardees += 1
			if (libre or not _place_vue(pl)) and _occuper(pl):
				return
			if regardees >= 3 and not libre:
				break
	if _compter(MARCHER) < _quota(MARCHER) and not _proches.is_empty():
		var local := _sur_place()
		var voies := _passages if local and _compter(MARCHER) < 6 else _proches
		var b := voies[_hasard.randi() % voies.size()]
		if not local:
			for essai in 5:
				if b.distance_squared_to(Monde.heros.global_position) < 784.0:
					break
				b = voies[_hasard.randi() % voies.size()]
		if libre and local and _passage_initial < 3:
			b = _passages[_passage_initial]
			_passage_initial += 1
		var p := _libre(false, b, _aucun, &"", true)
		if p and b.distance_to(Monde.heros.global_position) > 6.0 and _degage(b, 1.0) and _tient(b) and (libre or not protege(b)):
			b = _au_sol(b)
			if b == Vector3.INF:
				return
			p.paraitre(b, _hasard.randf() * TAU)
			p.etat = PassantFoule.Etat.PAUSE
			p.attente = 0.0
			p.poser(&"debout")
			p.sans_but = true
			apparu.emit(p)

func _place_vue(pl: PlaceFoule) -> bool:
	for q in pl.postes:
		if protege(q):
			return true
	return false

func _occuper(pl: PlaceFoule) -> bool:
	var l := _choisis
	l.clear()
	for i in pl.postes.size():
		var p := _libre(pl.vendeur, pl.postes[i], l, pl.metier)
		if p == null:
			return false
		l.append(p)
	for i in pl.postes.size():
		var q := _au_sol(pl.postes[i])
		if q == Vector3.INF or (not pl.vendeur and (not _degage(q, 0.5) or not _tient(q))):
			# Un mur ou un objet : on n'installe pas quelqu'un dedans.
			pl.refusee = pl.vendeur or not _tient(pl.postes[i] if q == Vector3.INF else q)
			return false
		pl.postes[i] = q
	for i in l.size():
		l[i].tenir(pl, pl.postes[i], pl.caps[i], pl.assis[i])
		l[i].corps.decaler()
		pl.gens.append(l[i])
		apparu.emit(l[i])
	if not pl.vendeur and not _dedans.has(pl):
		_dedans.append(pl)
	return true


## Quelqu'un de la réserve pour cet endroit : du métier, et sans son sosie à côté. À défaut, éviter le sosie passe avant.
func _libre(vendeur: bool, ou: Vector3, pris: Array[PassantFoule], metier := &"", marche := false) -> PassantFoule:
	var bon: PassantFoule = null
	var note := -1
	var depart := _hasard.randi() % RESERVE
	for i in RESERVE:
		var p := gens[(depart + i) % RESERVE]
		if not marche and p.profil == &"porteur":
			continue
		if p.etat != PassantFoule.Etat.RESERVE or (p.metier != &"") != vendeur or pris.has(p):
			continue
		# Jamais deux mêmes visages côte à côte : mieux vaut une place vide un moment.
		if _sosie_pres(p, ou, pris, SOSIES):
			continue
		var n := (1 if not vendeur or p.metier == metier else 0) + (0 if _sosie_pres(p, ou, pris, SOSIES_EN_MARCHE) else 2)
		if marche and p.profil == &"porteur":
			return p
		if n == 3 and not marche:
			return p
		if n > note:
			note = n
			bon = p
	return bon

func _sosie_pres(p: PassantFoule, ou: Vector3, pris: Array[PassantFoule], rayon: float) -> bool:
	var qui: StringName = p.profil
	for g in gens:
		var loin := SOSIES if (g.metier == &"") == (p.metier == &"") else rayon
		if g != p and g.profil == qui and (pris.has(g) or (g.etat != PassantFoule.Etat.RESERVE and g.global_position.distance_squared_to(ou) < loin * loin)):
			return true
	return false

func _au_sol(p: Vector3) -> Vector3:
	_sol.from = p + Vector3.UP * 1.2
	_sol.to = p + Vector3.DOWN * 2.5
	var r := get_world_3d().direct_space_state.intersect_ray(_sol)
	return r["position"] if r else Vector3.INF


## Assez de place pour un corps, entre les murs et les objets.
func _tient(p: Vector3) -> bool:
	_volume.transform = Transform3D(Basis.IDENTITY, p + Vector3.UP * 1.05)
	return get_world_3d().direct_space_state.intersect_shape(_volume, 1).is_empty()

func _degage(p: Vector3, rayon: float) -> bool:
	if Monde.heros.global_position.distance_to(p) < 3.0 or (Monde.barq and Monde.barq.global_position.distance_to(p) < 3.0):
		return false
	for g in gens:
		if g.etat != PassantFoule.Etat.RESERVE and g.global_position.distance_to(p) < rayon:
			return false
	return true


## Un à la fois : trop loin, ou de trop à cette heure, et hors de vue.
func _retirer() -> void:
	@warning_ignore("integer_division")
	var p := gens[(_tour / 6) % gens.size()]
	if p.etat == PassantFoule.Etat.RESERVE or p.appele or p.etat == PassantFoule.Etat.RANG or (p.numero >= RESERVE and p.place != null):
		return
	var d := p.global_position.distance_to(Monde.heros.global_position)
	var etats := VENDRE if p.etat == PassantFoule.Etat.VENDEUR else (FLANER if p.etat == PassantFoule.Etat.FLANEUR else MARCHER)
	if not p.rentre and p.numero < RESERVE and d < OUBLI and p.bloque < 3 and _compter(etats) <= _quota(etats) and p.global_position.y > -20.0:
		if d < 32.0 or not p.place or (p.place.vendeur and p.assis) or not _place_proche_libre(p.place.vendeur):
			return
	# Un groupe s'en va d'un bloc : jamais quelqu'un qui parle à personne.
	var partants := _partants
	partants.clear()
	partants.append(p)
	if p.etat == PassantFoule.Etat.FLANEUR and p.place:
		partants.assign(p.place.gens)
	for g in partants:
		if protege(g.global_position):
			if part_dehors() < 0.3:
				for voisin in partants:
					_quartiers.rentrer(self, voisin)
			return
	for g in partants:
		disparu.emit(g)
		g.ranger()

func _place_proche_libre(vendeur: bool) -> bool:
	for pl in places:
		if pl.distance > 18.0:
			break
		if pl.vendeur == vendeur and not pl.refusee and pl.gens.is_empty():
			return true
	return false


func vu(p: Vector3) -> bool:
	return _visibilite.vu(get_viewport().get_camera_3d(), p)

func protege(p: Vector3) -> bool:
	return _visibilite.protege(get_viewport().get_camera_3d(), p)


# ——— Où aller, quoi regarder ———

func _donner_un_but() -> void:
	_eviter_un_sosie()
	for p in gens:
		if p.etat == PassantFoule.Etat.FLANEUR and p.place and not p.place.spectateur and p.place.gens.size() < 2 and not p.assis and not p.appele:
			# Son compagnon est parti : il s'en va aussi, plutôt que de rester seul face au vide.
			p.sans_but = true
		if not p.sans_but:
			continue
		p.sans_but = false
		var but := _but_pour(p)
		if but != Vector3.INF:
			p.marcher_vers(but)
		return


## Un passant qui marche droit vers quelqu'un de même visage prend une autre rue avant de le croiser.
func _eviter_un_sosie() -> void:
	for k in 10:
		_garde = (_garde + 1) % gens.size()
		var p := gens[_garde]
		if p.etat != PassantFoule.Etat.MARCHE or p.appele:
			continue
		var g := _sosie_devant(p)
		if g:
			_fuir(p, g.global_position - p.global_position)
			return

func _sosie_devant(p: PassantFoule) -> PassantFoule:
	var qui: StringName = p.profil
	for g in gens:
		if g == p or g.etat == PassantFoule.Etat.RESERVE or g.profil != qui:
			continue
		var vers := g.global_position - p.global_position
		if vers.length() < SOSIES and vers.dot(-p.global_basis.z) > 0.0:
			return g
	return null

func _fuir(p: PassantFoule, vers: Vector3) -> void:
	if not protege(p.global_position):
		disparu.emit(p)
		p.ranger()
		return
	var bon := Vector3.INF
	for b in _proches:
		var d := b - p.global_position
		if d.length() > 12.0 and d.dot(vers) < 0.0 and _visibilite.ecart(b).length_squared() > 3.24 and (bon == Vector3.INF or _hasard.randf() < 0.3):
			bon = b
	if bon != Vector3.INF:
		p.marcher_vers(bon)

func _sur_place() -> bool:
	return Monde.heros.global_position.distance_squared_to(Vector3(32, 12, -3)) < 1024.0

func _but_pour(p: PassantFoule) -> Vector3:
	var bon := Vector3.INF
	var voies := _passages if p.profil == &"porteur" and _sur_place() else _proches
	for essai in 8:
		if voies.is_empty():
			break
		var b := voies[_hasard.randi() % voies.size()]
		var d := b.distance_to(p.global_position)
		if d > 14.0 and _visibilite.ecart(b).length_squared() > 3.24:
			bon = b
			if d < 60.0 and not _sosie_pres(p, b, _aucun, SOSIES_EN_MARCHE):
				break
	return bon


## Les yeux se posent sur quelqu'un ou quelque chose : le joueur s'il passe près, un voisin, un étal.
func _attirer_les_regards() -> void:
	var h := Monde.heros.global_position
	@warning_ignore("integer_division")
	var tranche := (_tour / 6) % 4
	for i in range(tranche, gens.size(), 4):
		var p := gens[i]
		if p.etat == PassantFoule.Etat.RESERVE or p.etat == PassantFoule.Etat.RANG or not p.distrait():
			continue
		var d := p.global_position.distance_to(h)
		if d > 20.0:
			continue
		if d < 3.6 and p.lasse <= 0.0:
			p.voir(h + Vector3.UP * 1.6, _hasard.randf_range(1.2, 2.8))
			p.lasse = _hasard.randf_range(5.0, 12.0)
			continue
		if p.etat == PassantFoule.Etat.FLANEUR and (p.place.spectateur or p.place.gens.size() > 1):
			continue
		var voisin: PassantFoule = null
		var proche := 5.5
		for g in gens:
			if g == p or g.etat == PassantFoule.Etat.RESERVE:
				continue
			var l := p.to_local(g.global_position)
			if l.z < -0.3 and l.length() < proche:
				proche = l.length()
				voisin = g
		if voisin:
			p.voir(voisin.tete(), 0.0)
		else:
			p.corps.ne_plus_regarder()


## Où vont le héros et Barq, à chaque pas : c'est ce qui fait s'écarter les gens à temps.
func _surveiller_le_joueur() -> void:
	var h := Monde.heros
	var en_selle: bool = h.get(&"monture") != null
	var pousse := Entrees.direction().length() > 0.3
	var hp := h.global_position
	_visibilite.cadrer(get_viewport().get_camera_3d(), hp)
	var hv := Vector3(h.velocity.x, 0.0, h.velocity.z)
	_obstacle_heros.global_position = hp
	_obstacle_heros.velocity = hv
	var b := Monde.barq
	var bp := Vector3.INF
	var bv := Vector3.ZERO
	if b:
		bp = b.global_position
		bv = Vector3(b.velocity.x, 0.0, b.velocity.z)
		_obstacle_barq.global_position = bp
		_obstacle_barq.velocity = bv
	for p in gens:
		if p.etat == PassantFoule.Etat.RESERVE:
			continue
		var q := p.global_position
		p.eviter_champ(_visibilite)
		if not en_selle and q.distance_squared_to(hp) < 30.0:
			# Arrêté contre quelqu'un, il ne va plus nulle part : son intention suffit.
			var v := hv if hv.length() > 0.8 or not pousse or q.distance_squared_to(hp) > 1.2 else -h.global_basis.z * 1.5
			p.menacer(hp, v, 0.78, 0.8, 1.7 if v.length() < 3.0 else 2.6)
		if b and q.distance_squared_to(bp) < 500.0:
			var v := bv if bv.length() > 1.0 or not (en_selle and pousse) or q.distance_squared_to(bp) > 7.0 else -b.global_basis.z * 2.0
			p.menacer(bp, v, 1.45, 1.7, 3.4 if v.length() > 5.0 else 2.0)

## Un bruit : on tourne la tête, chacun un peu plus tard que son voisin.
func _sur_remous(ou: Vector3, force: float, _cause: StringName) -> void:
	for p in gens:
		if p.etat == PassantFoule.Etat.RESERVE or p.etat == PassantFoule.Etat.RANG or not p.distrait():
			continue
		if p.global_position.distance_to(ou) < 18.0 * force and _hasard.randf() < 0.35:
			p.voir(ou + Vector3.UP * 1.6, _hasard.randf_range(0.6, 1.6))


# ——— La prière ———

func _sur_priere(_nom: StringName) -> void:
	if not _pret or priere.salle == Vector3.INF:
		return
	var l: Array[PassantFoule] = []
	for p in gens:
		if not p.homme or p.assis or not (FLANER.has(p.etat) or MARCHER.has(p.etat)):
			continue
		if p.global_position.distance_to(priere.salle) < CHEMIN_PRIERE and _hasard.randf() < PART_PRIERE:
			l.append(p)
	priere.appeler(l)

func _suivre_la_priere() -> void:
	if priere.temps == PriereFoule.Temps.RIEN:
		return
	priere.compter_arrives()
	for p in priere.gens:
		if p.etat != PassantFoule.Etat.VERS_RANG:
			continue
		# Coincé en route, ou encore loin quand personne ne regarde : il est déjà arrivé.
		var fini := priere._depuis > 45.0 or p.bloque >= 2
		if fini and p.global_position.distance_to(Monde.heros.global_position) > 12.0 and not vu(p.global_position) and not vu(p.poste):
			p.global_position = _au_sol(p.poste)
			p.reset_physics_interpolation()
			p.se_mettre_en_rang()
			p.reset_physics_interpolation()


## Fin de la prière : chacun repart à son heure.
func liberer(l: Array[PassantFoule]) -> void:
	for p in l:
		if p.etat == PassantFoule.Etat.RANG:
			_relever(p)
		elif p.etat == PassantFoule.Etat.VERS_RANG:
			p.etat = PassantFoule.Etat.MARCHE
			p.sans_but = true

func _relever(p: PassantFoule) -> void:
	await get_tree().create_timer(p.attente, false, true).timeout
	if p.etat != PassantFoule.Etat.RANG:
		return
	var but := _but_pour(p)
	p.quitter_le_rang(but if but != Vector3.INF else _buts[_hasard.randi() % _buts.size()])
