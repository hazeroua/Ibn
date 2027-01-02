class_name Foule
extends Node3D
## Les gens de Tunis : une réserve de corps fabriqués une fois, posés autour du joueur là où il ne regarde pas.
## Vendeurs à leur étal, travaux aux seuils, passants qui marchent ; à l'appel, une part d'entre eux va prier.
## Pour les sons : groupe `passant` (visibles seulement s'ils sont là), un vendeur se tient sur le repère de son étal.

## Quelqu'un vient d'être posé, ou va être retiré (mesures).
var ouverture := preload("res://foule/ouverture.gd").new()
signal apparu(qui: Node3D)
signal disparu(qui: Node3D)

const RESERVE := 48
const VENDEURS := 14
const FLANEURS := 14
## On peuple jusque-là, on retire au-delà (m).
const RAYON := 60.0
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
const RYTHME := preload("res://foule/donnees/boucles.gd").HEURES
var vie := preload("res://foule/activites.gd").new()

var gens: Array[PassantFoule] = []
var _ecoules := PackedFloat32Array()
var total_us := 0
var places: Array[PlaceFoule] = []
var priere: PriereFoule
var _quartiers := preload("res://foule/quartiers.gd").new()
var _passages := preload("res://foule/croisements.gd").new()
var _garde := 0
var _passes := 0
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
var _circulation := preload("res://foule/circulation.gd").new()
var rues := preload("res://foule/rues.gd").new()
var _buts: Array[Vector3] = []
var _proches: Array[Vector3] = []
var _hasard := RandomNumberGenerator.new()
@onready var attention := preload("res://foule/attention.gd").new()
var _tour := 0
var _curseurs: Array[int] = [0, 0]
var _pret := false
var _partants: Array[PassantFoule] = []
@onready var _sol := RayCast3D.new()
@onready var _volume := ShapeCast3D.new()
var _coiffes: Dictionary[StringName, int] = {}
var _voisins: Dictionary[StringName, int] = {}
var _croisements: Dictionary[StringName, int] = {}
# Corps déjà équipés pour la pose en tailleur.
var _tailleurs := PackedByteArray()
var _choix := 0
@onready var _visibilite := preload("res://foule/visibilite_foule.gd").new()
var _obstacle_barq: NavigationObstacle3D
var hameaux := preload("res://foule/hameaux.gd").new()
func _ready() -> void:
	add_child(_visibilite)
	# Témoin pour les essais : le même jeu, sans personne.
	if "--sans-foule" in OS.get_cmdline_user_args():
		set_physics_process(false)
		_sol.free()
		_volume.free()
		attention.sonde.free()
		return
	_hasard.seed = 1347
	Corps.precharger()
	_tailleurs.resize(RESERVE)
	for i in RESERVE:
		var p := PassantFoule.new()
		p.name = "Passant_%d" % i
		add_child(p)
		p.preparer(i, preload("res://corps/couture/personne.gd").tenue_de_rue(PROFILS, i, METIERS))
		gens.append(p)
	_quartiers.preparer(self)
	_ecoules.resize(gens.size())
	attention.preparer(self)
	priere = PriereFoule.new()
	priere.name = "Priere"
	add_child(priere)
	priere.preparer(self)
	_obstacle_barq = _obstacle(1.2)
	_sondes()
	Heure.priere.connect(_sur_priere)
	Monde.remous.connect(_sur_remous)
	Monde.pret.connect(_ouvrir)
	hameaux.preparer(self)
	hameaux.ouvrir()
	preload("res://foule/preparation.gd").charger(self)
	vie.disposer(self)
	_preparer_assises()

# Le premier passage en tailleur fabrique les six maillages de la pose.
# Le faire avec les autres formes au chargement, avant la première image.
func _preparer_assises() -> void:
	var commerces := {}
	for pl in places:
		if pl.vendeur and pl.assis[0]:
			commerces[pl.metier] = true
	for p in gens:
		if not commerces.has(p.metier) and p.numero not in [14,17,19,21,25,29,33,42,44]:
			continue
		p.poser(&"assis")
		p.poser(&"debout")
		_tailleurs[p.numero] = 1

func _sondes() -> void:
	_sol.enabled = false
	_sol.target_position = Vector3.DOWN * 3.7
	add_child(_sol)
	_volume.enabled = false
	_volume.max_results = 1
	_volume.target_position = Vector3.ZERO
	add_child(_volume)
	_sol.collision_mask = Monde.COUCHE_DECOR
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.24
	capsule.height = 1.3
	_volume.shape = capsule
	_volume.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS

func _obstacle(rayon: float) -> NavigationObstacle3D:
	var o := NavigationObstacle3D.new()
	o.radius = rayon
	o.height = 2.0
	add_child(o)
	return o
func _ouvrir() -> void:
	await ouverture.peupler(self)
	_pret = true

func _physics_process(delta: float) -> void:
	if not _pret or Monde.heros == null:
		return
	var debut := Time.get_ticks_usec()
	_tour += 1
	var precedent := hameaux.lieu
	var dehors := hameaux.suivre(delta, _tour)
	if hameaux.lieu and hameaux.lieu!=precedent:
		# La pause entre deux voyageurs vaut pour une visite. Au retour
		# les postes sont tirés de nouveau, avant la prochaine mise en place.
		for poste in hameaux.lieu.postes:
			poste.reprises.fill(0.0)
	_suivre_barq(delta)
	_passages.prevoir(self,_tour)
	for i in gens.size():
		var p := gens[i]
		if p.etat == PassantFoule.Etat.RESERVE:
			_ecoules[i] = 0
			continue
		# Regrouper les horloges des postes fixes à la cadence de leur pose.
		# Toute impulsion, alerte ou convocation reprend les 60 pas par seconde.
		var cadence := 3 if p.etat==PassantFoule.Etat.MARCHE and p.corps.distance<30 and not p.corps._hors_champ else 6
		if (_tour+i)%cadence and p.au_loin():
			_ecoules[i] += delta
			continue
		if _ecoules[i]>0 and not p._proche:
			p.corps._tour += 5-p.corps._tour%6 if cadence==6 else 2
		if not p.local and p.appele and p.etat != PassantFoule.Etat.VERS_RANG and p.etat != PassantFoule.Etat.RANG:
			p.attente -= delta
			if p.attente <= 0.0:
				var t := priere.rang_de(p)
				p.aller_au_rang(t.origin, t.basis.get_euler().y)
		if p.lien.tache and not p.lien.solo.actif() and (_tour+i)%6==0 and p.corps.distance<38:
			vie.avancer(p,delta*6)
		p.vivre(delta+_ecoules[i])
		_ecoules[i] = 0
	var milieu := Time.get_ticks_usec()
	pires[6] = maxi(pires[6], milieu - debut)
	# Un seul travail d'intendance par pas, chacun à son tour.
	match _tour % 6 if not dehors or _tour % 6 == 3 else -1:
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
	total_us += cout_us
	if gens[0].corps._distances:
		gens[0].corps._distances.compter(cout_us)

# ——— Qui est où ———

func part_dehors() -> float:
	var h := Heure.heure
	for i in range(1, RYTHME.size()):
		if h <= RYTHME[i].x:
			return minf(1,1.22*remap(h, RYTHME[i - 1].x, RYTHME[i].x, RYTHME[i - 1].y, RYTHME[i].y))
	return RYTHME[0].y
func _quota(etats: Array[PassantFoule.Etat]) -> int:
	var k := part_dehors() * float(Reglages.niveau()["foule"])
	if etats.has(PassantFoule.Etat.VENDEUR):
		return roundi(VENDEURS * k) if Heure.heure > 7.0 and Heure.heure < 19.6 else 0
	if etats.has(PassantFoule.Etat.FLANEUR):
		return roundi(FLANEURS * k) if Heure.heure < 19.6 else 0
	# Les meneurs de la prière comptent parmi les corps animés.
	return maxi(2, roundi(11 * k) + (5 if Heure.heure>=19.6 and Heure.heure<20.8 else 0) - (priere.meneurs.size() if priere.temps != PriereFoule.Temps.RIEN else 0))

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
	_proches.clear()
	for b in _buts:
		if b.distance_to(h) < RAYON + 15.0:
			_proches.append(b)

## Pose au plus une place ou un passant, jamais sous les yeux du joueur.
func _peupler(libre: bool) -> void:
	for vendre: bool in ORDRE:
		var etats := VENDRE if vendre else FLANER
		if _compter(etats) >= _quota(etats) or (not vendre and _compter(MARCHER)>_quota(MARCHER)+2):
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
	_circulation.ajouter(self, libre)
func _place_vue(pl: PlaceFoule) -> bool:
	for q in pl.postes:
		if protege(q):
			return true
	return false
func _occuper(pl: PlaceFoule) -> bool:
	if not choisir_groupe(pl):
		return false
	for i in _choisis.size():
		installer_personne(pl,i)
	return true

func choisir_groupe(pl: PlaceFoule) -> bool:
	if pl.refusee or not pl.gens.is_empty() or not vie.disponible(pl):
		return false
	if not pl.vendeur and not rues.disponible(self, pl.centre, pl.postes.size(), pl):
		return false
	var l := _choisis
	l.clear()
	for i in pl.postes.size():
		var natte := pl.assis[i] and (pl.au_sol or pl.vendeur)
		var p := _libre(pl.vendeur, pl.postes[i], l, pl.metier, false, natte)
		if p == null:
			return false
		l.append(p)
	for i in pl.postes.size():
		var q := pl.postes[i]
		if not (_libre_vendeur(q) if pl.vendeur else _degage(q, 0.61)):
			return false
	return true

func installer_personne(pl: PlaceFoule, i: int) -> void:
	var p := _choisis[i]
	p.tenir(pl, pl.postes[i], pl.caps[i], pl.assis[i])
	if pl.assis[i] and (pl.au_sol or pl.vendeur):
		_tailleurs[p.numero] = 1
	pl.gens.append(p)
	vie.occuper(p,pl,i)
	apparu.emit(p)

## Quelqu'un de la réserve pour cet endroit : du métier, et sans son sosie à côté. À défaut, éviter le sosie passe avant.
func _libre(vendeur: bool, ou: Vector3, pris: Array[PassantFoule], metier := &"", marche := false, tailleur := false) -> PassantFoule:
	var bon: PassantFoule = null
	var note := -1
	var depart := _hasard.randi() % RESERVE
	var presents := 0
	var manteaux := 0
	_choix += 1
	for g in gens:
		var reserve := g.etat == PassantFoule.Etat.RESERVE
		if reserve and not pris.has(g):
			continue
		presents += 1
		manteaux += int(g.corps.get_meta(&"dessus", "") != "")
		var d := 0.0 if reserve else g.global_position.distance_squared_to(ou)
		if d < 16.0:
			_coiffes[g.coiffe] = _choix
		if d < SOSIES * SOSIES:
			_voisins[g.profil] = _choix
		elif d < SOSIES_EN_MARCHE * SOSIES_EN_MARCHE and (g.metier != &"") != vendeur:
			_croisements[g.profil] = _choix
	for i in RESERVE:
		var p := gens[(depart + i) % RESERVE]
		if (tailleur and not _tailleurs[p.numero]) or (not marche and p.profil == &"porteur"):
			continue
		if p.etat != PassantFoule.Etat.RESERVE or (p.metier != &"") != vendeur or pris.has(p):
			continue
		# Compter aussi les membres déjà retenus d'un groupe en formation.
		if (manteaux + 1) * 6 > presents + 1 and p.corps.get_meta(&"dessus", "") != "":
			continue
		# Jamais deux mêmes visages côte à côte : mieux vaut une place vide un moment.
		if _voisins.get(p.profil, 0) == _choix:
			continue
		var n := (1 if not vendeur or p.metier == metier else 0) + (0 if _croisements.get(p.profil, 0) == _choix else 2)
		if marche and p.profil == &"porteur":
			return p
		n = n * 2 + int(_coiffes.get(p.coiffe, 0) != _choix)
		if n == 7 and not marche:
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
	_sol.global_position = p + Vector3.UP * 1.2
	_sol.force_raycast_update()
	return _sol.get_collision_point() if _sol.is_colliding() else Vector3.INF

## Assez de place pour un corps, entre les murs et les objets.
func _tient(p: Vector3) -> bool:
	_volume.global_position = p + Vector3.UP * 1.05
	_volume.force_shapecast_update()
	return not _volume.is_colliding()
func _libre_vendeur(q: Vector3) -> bool:
	for p in gens:
		if p.etat != PassantFoule.Etat.RESERVE and p.global_position.distance_squared_to(q) < 0.36:
			return false
	return true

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
	if p.etat == PassantFoule.Etat.RESERVE or p.protege() or p.lien.suivi>0:
		return
	var d := p.global_position.distance_to(Monde.heros.global_position)
	var etats := VENDRE if p.etat == PassantFoule.Etat.VENDEUR else (FLANER if p.etat == PassantFoule.Etat.FLANEUR else MARCHER)
	if not p.rentre and d < OUBLI and p.bloque < 3 and _compter(etats) <= _quota(etats) and p.global_position.y > -20.0:
		if d < 32.0 or (not p.place and d < 39.0) or (p.place and ((p.place.vendeur and p.assis) or not _place_proche_libre(p.place.vendeur))):
			return
	# Un groupe s'en va d'un bloc : jamais quelqu'un qui parle à personne.
	var partants := _partants
	partants.clear()
	partants.append(p)
	if p.etat == PassantFoule.Etat.FLANEUR and p.place:
		partants.assign(p.place.gens)
	for g in partants:
		if g.protege() or g.lien.solo.actif():
			return
		if protege(g.global_position):
			if part_dehors() < 0.3 or (p.etat==PassantFoule.Etat.VENDEUR and _quota(VENDRE)==0):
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
		if p.etat == PassantFoule.Etat.FLANEUR and p.place and not p.lien.tache and not p.place.spectateur and p.place.gens.size() < 2 and not p.assis and not p.appele:
			# Son compagnon est parti : il s'en va aussi, plutôt que de rester seul face au vide.
			p.sans_but = true
		if not p.sans_but or p.local or p.appele or p.corps.equilibre._impact>0 or p.lien.suivi > 0 or p.lien.partenaire:
			continue
		if _circulation.arriver(self,p):
			return
		p.sans_but = false
		var but := _circulation.but_pour(self, p)
		if but != Vector3.INF:
			p.marcher_vers(but)
		else:
			p.sans_but = true
		return

## Un passant qui marche droit vers quelqu'un de même visage prend une autre rue avant de le croiser.
func _eviter_un_sosie() -> void:
	for k in 10:
		_garde = (_garde + 1) % gens.size()
		var p := gens[_garde]
		if p.etat != PassantFoule.Etat.MARCHE or p.appele or p.lien.partenaire or p.lien.suivi>0:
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
		if d.length() > 12.0 and d.dot(vers) < 0.0 and (bon == Vector3.INF or _hasard.randf() < 0.3):
			bon = b
	if bon != Vector3.INF:
		p.marcher_vers(bon)

## Les yeux se posent sur quelqu'un ou quelque chose : le joueur s'il passe près, un voisin, un étal.
func _attirer_les_regards() -> void:
	var h := Monde.heros.global_position
	attention.soleil = Heure.direction_soleil()
	@warning_ignore("integer_division")
	var tranche := (_tour / 6) % 4
	for i in range(tranche, gens.size(), 4):
		var p := gens[i]
		if p.etat != PassantFoule.Etat.RESERVE and not p.local and not p.protege() and p.global_position.distance_squared_to(h) < 576:
			attention.observer(self, p)

## Seul le cheval occupe la navigation. À pied, seul le contact compte.
func _suivre_barq(delta: float) -> void:
	var hp := Monde.heros.global_position
	var b := Monde.barq
	var bp := Vector3.INF
	var bv := Vector3.ZERO
	if b:
		bp = b.global_position
		bv = Vector3(b.velocity.x, 0.0, b.velocity.z)
		_obstacle_barq.global_position = bp
		_obstacle_barq.velocity = bv
	var galop := bv.length_squared()>25
	var lent := b!=null and not galop
	if _obstacle_barq.avoidance_enabled!=lent:
		_obstacle_barq.avoidance_enabled = lent
	for p in gens:
		if p.etat == PassantFoule.Etat.RESERVE:
			continue
		var q := p.global_position
		if (_tour+p.numero)%6==0:
			var distance_heros := q.distance_squared_to(hp)
			p.proximite(distance_heros)
			if distance_heros>16:
				p.lien.croise = false
			elif distance_heros<1.21 and not p.lien.croise and not p.protege() and Monde.heros.velocity.length_squared()>0.5:
				p.lien.croise = true
				_passes += 1
				if _passes%5==0 and p.distrait() and not p.lien.voisin and not p.lien.partenaire and p.to_local(hp).z<0:
					p.voir(hp+Vector3.UP*1.58,0.34)
		if not b or (q.distance_squared_to(bp)> (225 if galop else 64) and p.lien.suivi<=0 and not p.lien.cheval) or p.protege():
			continue
		if q.distance_squared_to(bp)<64 or p.lien.suivi>0 or p.lien.cheval:
			attention.barq(p, b, bv, delta)
		if galop and q.distance_squared_to(bp) < 225:
			if p.local and not p.salle_locale:
				p.contourner(bp, bv, 1.63, 1.60+0.06*(p.numero%5), 1.9)
			else:
				p.contourner(bp,bv,1.35,0.65+0.035*(p.numero%5),2.85+0.14*(p.numero%5))
		elif lent and bv.length_squared()>0.4 and p.etat!=PassantFoule.Etat.MARCHE and q.distance_squared_to(bp)<12:
			p.contourner(bp,bv,0.94,1.2,1.38)

## Un bruit : on tourne la tête, chacun un peu plus tard que son voisin.
func _sur_remous(ou: Vector3, force: float, _cause: StringName) -> void:
	for p in gens:
		if p.etat == PassantFoule.Etat.RESERVE or p.protege() or not p.distrait():
			continue
		if _cause==&"siffler":
			if p.global_position.distance_squared_to(ou)<1.21:
				p.voir(ou+Vector3.UP*1.58,.3)
			continue
		if p.global_position.distance_to(ou) < 18.0 * force and _hasard.randf() < 0.35:
			p.voir(ou + Vector3.UP * 1.6, _hasard.randf_range(0.6, 1.6))

# ——— La prière ———

func _sur_priere(_nom: StringName) -> void:
	if hameaux.actif:
		hameaux.appel()
		return
	if not _pret or priere.salle == Vector3.INF or priere.temps != PriereFoule.Temps.RIEN:
		return
	var l: Array[PassantFoule] = []
	for p in gens:
		attention.appel(p, priere.salle)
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
		if fini and priere.disponible(p.poste,p.cap,p) and p.global_position.distance_to(Monde.heros.global_position) > 12.0 and not vu(p.global_position) and not vu(p.poste):
			p.global_position = _au_sol(p.poste)
			p.reset_physics_interpolation()
			p.se_mettre_en_rang()
			p.reset_physics_interpolation()

## Fin de la prière : chacun repart à son heure.
func liberer(l: Array[PassantFoule]) -> void:
	for p in l:
		if p.local:
			if p.etat == PassantFoule.Etat.VERS_RANG:
				p.etat = PassantFoule.Etat.MARCHE
			continue
		if p.etat == PassantFoule.Etat.RANG:
			_relever(p)
		elif p.etat == PassantFoule.Etat.VERS_RANG:
			p.etat = PassantFoule.Etat.MARCHE
			p.sans_but = true

func _relever(p: PassantFoule) -> void:
	await get_tree().create_timer(p.attente, false, true).timeout
	if p.etat != PassantFoule.Etat.RANG:
		return
	var but := _circulation.but_pour(self, p)
	p.quitter_le_rang(but if but != Vector3.INF else _buts[_hasard.randi() % _buts.size()])
