extends RefCounted
## Les postes décrivent ce qu'on peut voir d'un lieu pendant la visite.
## Hors de portée, seuls les repères subsistent. Les habitants empruntent la réserve commune.
const Donnee := preload("res://foule/donnee_population.gd")
const Piste := preload("res://terre/outils/piste.gd")
const Abri := preload("res://foule/abri.gd")
const Rencontre := preload("res://foule/route_habitee.gd").Rencontre
const Etat := PassantFoule.Etat
const PORTEE := 90.0
const POSE := 86.0
const OUBLI := 75.0
const LIBRE := 0.58
class Poste:
	var place := PlaceFoule.new()
	var options: Dictionary
	var voulu := false
	var chemin := PackedVector3Array()
	var gens: Array[PassantFoule] = []
	var etapes := PackedInt32Array()
	var reprises := PackedFloat32Array()
	var sorties := PackedVector3Array()
	var dernier := PackedInt32Array()
class Lieu:
	var donnee: Donnee
	var piste: Piste
	var centre: Vector2
	var visite: float
	var entree := Vector3.INF
	var porche := Vector3.INF
	var approche := Vector3.INF
	var seuil_oratoire := Vector3.INF
	var priere: PriereFoule
	var seuils := PackedVector3Array()
	var postes: Array[Poste] = []
	var ordre: Array[Poste] = []
	var bande := -1
	var effectif := 0
	var route_armee := false
var lieu: Lieu
var chemin: Lieu
var rencontres: Array[Rencontre] = []
var lieux: Array[Lieu] = []
var actif := false
var autorise := true
var limite_route := 0
var _foule: Foule
var _appel: Array[PassantFoule] = []
var _hasard := RandomNumberGenerator.new()
var _projection := Vector2(0, INF)
var _vue := Vector3.ZERO
var _derniere_selection := Vector3.INF
var _horloge := 0.0
var _tour := 0

func preparer(f: Foule) -> void:
	_foule = f
	autorise = "--temoin-foule" not in OS.get_cmdline_user_args()
	if not autorise:
		return
	_hasard.randomize()
	var dossier := "res://terre/donnees/"
	for fichier in ResourceLoader.list_directory(dossier):
		if not fichier.begins_with("population_") or not fichier.ends_with(".tres"):
			continue
		var d := load(dossier + fichier) as Donnee
		if not d or not d.geographie:
			continue
		var l := Lieu.new()
		l.donnee = d
		var carte: Vector3 = Monde.LIEUX.get(d.geographie.cle, d.geographie.lieu())
		l.centre = Vector2(carte.x, carte.y)
		l.visite = carte.z
		if not d.route.is_empty():
			l.piste = Piste.new(d.geographie)
		lieux.append(l)

func ouvrir() -> void:
	for l in lieux:
		for v in l.donnee.abris:
			var abri := Abri.new()
			abri.position = _point(l.centre + Vector2(v.x,v.y))
			abri.installer(v.z, v.w)
			_foule.add_child(abri)

func _point(p: Vector2) -> Vector3:
	return Vector3(p.x, Monde.hauteur(p.x, p.y), p.y)

func _repere(p: Vector2) -> Vector3:
	return _point(lieu.centre + p)

func _installer() -> void:
	var d := lieu.donnee
	for p in d.seuils:
		lieu.seuils.append(_repere(p))
	for row in d.postes:
		var poste := Poste.new()
		poste.options = row
		var points: PackedVector2Array = row[&"points"]
		var cible: Vector2 = row.get(&"cible", Vector2.INF)
		poste.place.spectateur = points.size() == 1
		poste.gens.resize(points.size())
		poste.etapes.resize(points.size())
		poste.reprises.resize(points.size())
		poste.sorties.resize(points.size())
		poste.dernier.resize(points.size())
		poste.dernier.fill(-1)
		for i in points.size():
			var q := _repere(points[i])
			var orientation := cible if cible.is_finite() else points[(i+1) % points.size()]
			var angle := PlaceFoule._vers(q, _repere(orientation))
			poste.place._ajouter(q, angle, row.get(&"assis", false))
			poste.place.centre += q / points.size()
		for p: Vector2 in row.get(&"marche", PackedVector2Array()):
			poste.chemin.append(_repere(p))
		lieu.postes.append(poste)
		lieu.ordre.append(poste)
	var geo: Resource = d.geographie
	var salle: Transform3D = geo.priere()
	salle.origin.y = Monde.hauteur(lieu.centre.x, lieu.centre.y) + geo.butte.z
	lieu.entree = salle * Vector3(0, 0, 4.1)
	lieu.porche = salle * Vector3(0, 0, 1.65)
	lieu.seuil_oratoire = salle * Vector3(0, 0, 3.05)
	if d.approche_priere.is_finite():
		lieu.approche = _repere(d.approche_priere)
	var rangs: Array[Transform3D] = []
	for p: Vector2 in geo.rangs:
		var rang := salle.translated_local(Vector3(p.x, 0, p.y))
		rang.origin = _foule._au_sol(rang.origin)
		if rang.origin.is_finite() and _foule._tient(rang.origin):
			rangs.append(rang)
	if not rangs.is_empty():
		lieu.priere = PriereFoule.new()
		_foule.add_child(lieu.priere)
		lieu.priere.preparer(_foule, rangs)

func _choisir_lieu(h: Vector3) -> void:
	var p := Vector2(h.x, h.z)
	var village: Lieu
	var piste: Lieu
	var meilleur := INF
	_projection = Vector2(0, INF)
	for l in lieux:
		var d := l.centre.distance_squared_to(p)
		if d < meilleur and d < (l.visite + (48.0 if l == lieu else 40.0)) ** 2:
			village = l
			meilleur = d
		if not l.piste:
			continue
		var q := l.piste.projection(p)
		var r := l.donnee.route
		if q.x >= float(r[&"debut"]) and q.x <= l.piste.longueur - float(r[&"fin_avant_lieu"]) and absf(q.y) < minf(38.0, absf(_projection.y)):
			piste = l
			_projection = q
	if lieu != village:
		if lieu:
			_quitter_lieu(lieu)
		lieu = village
		if lieu:
			if lieu.postes.is_empty():
				_installer()
			lieu.bande = -1
		var heros := Monde.heros as Heros
		heros.salle = lieu.priere if lieu and lieu.priere else _foule.priere
	if chemin != piste:
		chemin = piste
		if chemin:
			_armer_route()
	actif = lieu != null or chemin != null
	for rencontre in rencontres:
		actif = actif or rencontre.p != null
	for l in lieux:
		for poste in l.postes:
			for g in poste.gens:
				actif = actif or (g != null and g.local)

func _quitter_lieu(l: Lieu) -> void:
	for poste in l.postes:
		for i in poste.gens.size():
			var p := poste.gens[i]
			if p and not _foule.protege(p.global_position):
				_ranger(p)
				poste.gens[i] = null
			poste.voulu = false

func suivre(delta: float, tour: int) -> bool:
	if not autorise:
		return false
	_tour = tour
	_vue = Monde.heros.global_position
	if tour % 6 == 1 and (actif or _derniere_selection.distance_squared_to(_vue) >= 4):
		_derniere_selection = _vue
		_choisir_lieu(_vue)
	if not actif:
		return false
	_horloge += delta
	for p in _foule.gens:
		if p.etat != Etat.RESERVE and p.global_position.distance_squared_to(_vue) >= PORTEE*PORTEE:
			if p.local:
				_ranger(p)
			elif not _foule.protege(p.global_position):
				_foule.disparu.emit(p)
				p.ranger()
	if tour % 6 == 0:
		if lieu:
			_peupler_lieu()
		_suivre_route()
	if tour % 6 == 2:
		for l in lieux:
			_suivre_postes(l)
	return true

func _plage(p: Poste) -> bool:
	for v: Vector2 in p.options[&"plages"]:
		if Heure.heure >= v.x and Heure.heure < v.y:
			return true
	return false

func _choisir_postes() -> void:
	var h := lieu.donnee.heures
	var bande := h.size()-1
	while bande > 0 and Heure.heure < h[bande].x:
		bande -= 1
	if bande == lieu.bande:
		return
	lieu.bande = bande
	lieu.effectif = _hasard.randi_range(int(h[bande].y), int(h[bande].z))
	# Fisher-Yates dans la réserve des postes, sans allocation au fil des pas.
	for i in range(lieu.ordre.size()-1, 0, -1):
		var j := _hasard.randi_range(0, i)
		var p := lieu.ordre[i]
		lieu.ordre[i] = lieu.ordre[j]
		lieu.ordre[j] = p
	var places_prises := 0
	for p in lieu.ordre:
		p.voulu = false
	for option in 2:
		for p in lieu.ordre:
			if int(p.options.get(&"option", false)) != option or not _plage(p):
				continue
			if places_prises + p.gens.size() <= lieu.effectif:
				places_prises += p.gens.size()
				p.voulu = true
	lieu.effectif = places_prises

func _peupler_lieu() -> void:
	_choisir_postes()
	var n := lieu.ordre.size()
	for j in n:
		@warning_ignore("integer_division")
		var p := lieu.ordre[(_tour/6 + j) % n]
		if not p.voulu:
			continue
		for i in p.gens.size():
			if (not p.gens[i] or p.gens[i].etat == Etat.RESERVE) and p.reprises[i] <= _horloge and _poser(p, i):
				return

func _poser(poste: Poste, i: int) -> bool:
	var ici := _foule._au_sol(poste.place.postes[i])
	if not ici.is_finite() or not _foule._tient(ici):
		return false
	var q := ici
	var marche := not poste.chemin.is_empty()
	if not _admis(ici, LIBRE):
		q = _seuil(lieu, ici)
	if not q.is_finite():
		return false
	var profils: Array = poste.options[&"profils"]
	var p := _libre(profils[i % profils.size()], q, poste.dernier[i])
	if not p:
		return false
	p.local = true
	p.salle_locale = lieu.priere
	p.agent.target_desired_distance = 0.26
	poste.gens[i] = p
	poste.dernier[i] = p.numero
	poste.reprises[i] = 0
	poste.sorties[i] = Vector3.INF
	poste.etapes[i] = 0 if marche and q == ici else -1
	poste.place.postes[i] = ici
	if not marche and q == ici:
		_tenir(p, poste, i, false)
	else:
		var but := poste.chemin[0] if poste.etapes[i] == 0 else ici
		p.paraitre(q, PlaceFoule._vers(q, but))
		_marcher(p, but, poste.options.get(&"objet", &""))
	_foule.apparu.emit(p)
	return true

func _admis(q: Vector3, marge: float) -> bool:
	return q.distance_squared_to(_vue) < POSE*POSE and _foule._degage(q, marge) and not _foule.protege(q)

func _seuil(l: Lieu, vers: Vector3, cacher := true) -> Vector3:
	var meilleur := 1600.0
	var retenu := Vector3.INF
	for q in l.seuils:
		var d := q.distance_squared_to(vers)
		if d >= meilleur or d < 4.0 or (cacher and not _admis(q, 0.95)):
			continue
		var sol := _foule._au_sol(q)
		if sol.is_finite() and absf(sol.y-q.y)<0.6 and _foule._tient(sol):
			meilleur = d
			retenu = sol
	return retenu

func _libre(profils: Array, q: Vector3, dernier := -1) -> PassantFoule:
	var premier := _hasard.randi_range(0, _foule.gens.size()-1)
	var bon: PassantFoule
	var note := -1
	for i in _foule.gens.size():
		var p := _foule.gens[(premier+i) % _foule.gens.size()]
		if p.etat != Etat.RESERVE or p.numero == dernier or profils.find(p.profil) < 0:
			continue
		var choix := 2
		for g in _foule.gens:
			if g.etat != Etat.RESERVE and g.global_position.distance_squared_to(q) < 196:
				if g.coiffe == p.coiffe and g.profil == p.profil:
					choix = -1
					break
				if g.coiffe == p.coiffe:
					choix = 0
		if choix > note:
			bon = p
			note = choix
			if choix == 2:
				break
	return bon

func _tenir(p: PassantFoule, poste: Poste, i: int, sur_place: bool) -> void:
	var place := poste.place
	p.tenir(place, place.postes[i], place.caps[i], place.assis[i], sur_place)
	place.gens.append(p)
	var travail: StringName = poste.options.get(&"travail", &"")
	p.geste.equiper(poste.options.get(&"metier", &""), poste.options.get(&"objet", &""))
	if travail != &"":
		p.lien.delai = _hasard.randf_range(0.1, 1.5)

func _marcher(p: PassantFoule, q: Vector3, objet: StringName) -> void:
	p.marcher_vers(q)
	p.geste.equiper(&"", objet)
	p.geste.amorcer()

func _ranger(p: PassantFoule) -> void:
	if p.salle_locale:
		p.salle_locale.retirer(p)
	_foule.disparu.emit(p)
	p.ranger()
	for l in lieux:
		for poste in l.postes:
			var i := poste.gens.find(p)
			if i >= 0:
				poste.gens[i] = null
	for r in rencontres:
		if r.p == p:
			r.p = null

func _suivre_postes(l: Lieu) -> void:
	if l.priere:
		l.priere.compter_arrives()
	for poste in l.postes:
		if poste.place.gens.size() > 1 and poste.place.centre.distance_squared_to(_vue) < 1600:
			poste.place.converser(0.1)
		for i in poste.gens.size():
			var p := poste.gens[i]
			if not p:
				continue
			if p.etat == Etat.RESERVE or not p.local:
				poste.gens[i] = null
				continue
			if p.protege():
				_rang(l, poste, i, p)
				continue
			if not poste.voulu:
				_sortir(l, poste, i, p)
				continue
			if poste.sorties[i].is_finite():
				if p.global_position.distance_squared_to(poste.sorties[i]) > 1.7 and p.bloque < 3:
					continue
				poste.sorties[i] = Vector3.INF
			if p.place:
				_travailler(poste, p)
			elif not p.s_ecarte() and p.lien.suivi <= 0:
				_avancer(poste, i, p)

func _sortir(l: Lieu, poste: Poste, i: int, p: PassantFoule) -> void:
	if not _foule.protege(p.global_position):
		_ranger(p)
		poste.gens[i] = null
	elif not poste.sorties[i].is_finite():
		var q := _seuil(l, p.global_position, false)
		if q.is_finite():
			poste.sorties[i] = q
			p.marcher_vers(q)

func _avancer(poste: Poste, i: int, p: PassantFoule) -> void:
	var etape := poste.etapes[i]
	var trajet := poste.chemin
	var q := poste.place.postes[i] if etape < 0 else trajet[etape]
	if p.agent.target_position != q and p.lien.partenaire == null:
		p.marcher_vers(q)
	if Vector2(p.position.x-q.x, p.position.z-q.z).length_squared() > 0.13 or not p.is_on_floor():
		return
	if trajet.is_empty():
		_tenir(p, poste, i, true)
	elif etape+1 < trajet.size():
		poste.etapes[i] += 1
		p.marcher_vers(trajet[etape+1])
	elif poste.options.get(&"halte", false):
		p.etat = Etat.PAUSE
		p.poser(&"attendre")
		p.sans_but = false
	elif not poste.options.get(&"boucle", false) and not _foule.protege(p.global_position):
		_ranger(p)
		poste.gens[i] = null
		poste.reprises[i] = _horloge + _hasard.randf_range(26, 85)
	else:
		# Une halte irréductible reste vivante ; l'enfant repart vers son jeu.
		poste.etapes[i] = -1
		p.marcher_vers(poste.place.postes[i])

func _travailler(poste: Poste, p: PassantFoule) -> void:
	if p.global_position.distance_squared_to(_vue) > 1600 or p.lien.delai > 0 or p.geste.importance > 0:
		return
	var travail: StringName = poste.options.get(&"travail", &"")
	if travail == &"":
		return
	var nom: StringName = travail if p.geste.dernier != travail else poste.options.get(&"pause_geste", &"")
	var duree := _hasard.randf_range(2.4, 4.7)
	var cible := _repere(poste.options[&"cible"]) + Vector3.UP*0.65
	if nom == &"":
		p.poser(&"ecouter")
		p.geste.dernier = &""
	elif p.geste.jouer(nom, duree, 3, cible):
		p.poser(poste.options.get(&"pose", &"ecouter"))
	p.lien.delai = duree + _hasard.randf_range(0.3, 2.4)

func appel() -> void:
	if not lieu or not lieu.priere or lieu.priere.temps != PriereFoule.Temps.RIEN:
		return
	_appel.clear()
	for poste in lieu.postes:
		for p in poste.gens:
			if not p or not p.local or not p.homme or p.assis:
				continue
			if p.global_position.distance_squared_to(lieu.priere.salle) < 1225:
				_appel.append(p)
	if _appel.is_empty():
		return
	var centre := lieu.priere.salle
	_appel.sort_custom(func(a: PassantFoule, b: PassantFoule) -> bool:
		return a.global_position.distance_squared_to(centre) < b.global_position.distance_squared_to(centre))
	var max_appel := mini(_appel.size(), mini(lieu.priere.places.size(), maxi(1, lieu.effectif-2)))
	_appel.resize(mini(max_appel, maxi(2, roundi(_appel.size()*_hasard.randf_range(0.64,0.93)))))
	for p in _appel:
		_foule.attention.appel(p, centre, centre + Vector3.UP * 8)
	lieu.priere.appeler(_appel)
	for i in _appel.size():
		_appel[i].attente = _hasard.randf_range(0.6, 2.4) + i*1.35

func _rang(l: Lieu, poste: Poste, i: int, p: PassantFoule) -> void:
	var salle := l.priere
	if p.etat == Etat.RANG:
		if not p.appele:
			p.attente -= 0.1
			if p.attente <= 0:
				p.quitter_le_rang(l.entree)
				poste.sorties[i] = l.entree
		return
	if p.etat != Etat.VERS_RANG and p.appele:
		p.attente -= 0.1
		if p.attente <= 0:
			var rang := salle.rang_de(p)
			var q := l.approche if l.approche.is_finite() and p.position.distance_squared_to(l.entree) > 49 else l.entree
			p.aller_au_rang(q, 0.0)
			p.poste = rang.origin
			p.cap = rang.basis.get_euler().y
	if p.etat != Etat.VERS_RANG:
		return
	# Franchir le seuil avant de prendre un angle vers un rang latéral.
	var but := p.agent.target_position
	if but == l.porche and p.global_position.distance_squared_to(l.seuil_oratoire) < 1.45:
		_franchir(p, l.porche)
	if (p.bloque >= 2 or salle._depuis > 48.0) and not _foule.protege(p.position) and _admis(p.poste, LIBRE) and salle.disponible(p.poste, p.cap, p):
		p.position = p.poste
		p.se_mettre_en_rang()
		p.reset_physics_interpolation()
	elif Vector2(p.position.x-but.x, p.position.z-but.z).length_squared() < 0.45:
		if but == l.approche:
			p.agent.target_position = l.entree
		elif but == l.entree:
			p.agent.target_position = l.porche
		elif but == l.porche:
			p.agent.target_position = p.poste

func _franchir(p: PassantFoule, vers: Vector3) -> void:
	# Le ressaut est plus bas qu'une marche et interdit le mouvement horizontal au sol.
	if not p.is_on_floor():
		return
	var avance := vers - p.position
	avance.y = 0.0
	avance = avance.normalized() * 0.41
	var sol := _foule._au_sol(p.position + avance)
	var h := sol.y - p.position.y
	if h < 0.035 or h > 0.24:
		return
	var levee := Vector3.UP * (h + 0.035)
	var haut := p.global_transform.translated(levee)
	if not p.test_move(p.global_transform, levee) and not p.test_move(haut, avance):
		p.global_position += levee

func _armer_route() -> void:
	var r := chemin.donnee.route
	var n: Vector2i = r[&"nombre"]
	limite_route = _hasard.randi_range(n.x, n.y)
	if chemin.route_armee:
		return
	chemin.route_armee = true
	var ecart: float = r[&"espacement"]
	var fin := chemin.piste.longueur - float(r[&"fin_avant_lieu"])
	var s: float = r[&"debut"] + ecart*0.5
	while s < fin:
		var rencontre := Rencontre.new()
		rencontre.lieu = chemin
		rencontre.distance = s + _hasard.randf_range(-4.2, 4.2)
		rencontres.append(rencontre)
		s += ecart

func _suivre_route() -> void:
	var actifs := 0
	for r in rencontres:
		var p := r.p
		if not p:
			continue
		if p.etat == Etat.RESERVE:
			r.p = null
			continue
		actifs += int(r.lieu == chemin)
		var d := p.global_position.distance_squared_to(_vue)
		if (r.lieu != chemin or d > OUBLI*OUBLI or p.bloque >= 3) and not _foule.protege(p.global_position):
			_ranger(p)
			r.p = null
			r.prochaine = _horloge + 22
		else:
			r.avancer(d, _vue)
	if not chemin or actifs >= limite_route:
		return
	var n := rencontres.size()
	@warning_ignore("integer_division")
	var debut := (_tour / 6) % maxi(1,n)
	for j in n:
		var r := rencontres[(debut+j) % n]
		var distance := absf(r.distance-_projection.x)
		if r.lieu == chemin and not r.p and r.prochaine < _horloge and distance < 82 and distance > 9 and _poser_route(r):
			return

func _poser_route(r: Rencontre) -> bool:
	var cote := (1.0 if _hasard.randf() < 0.5 else -1.0) * _hasard.randf_range(1.95, 2.85)
	var q := _foule._au_sol(_point(chemin.piste.point(r.distance, cote)))
	if not q.is_finite() or not _admis(q, 10.0) or not _foule._tient(q):
		return false
	var profils: Array = chemin.donnee.route[&"profils"]
	var profil: Array = profils[_hasard.randi_range(0, profils.size()-1)]
	var p := _libre([profil[0]], q)
	if not p:
		return false
	r.p = p
	r.cote = cote
	r.sens = -1 if _hasard.randf() < 0.35 else 1
	r.objet = profil[1]
	r.salue = _hasard.randf() < 0.55
	r.laisser = 0.0
	p.local = true
	var but := _point(chemin.piste.point(r.distance + r.sens * 20, cote))
	p.paraitre(q, PlaceFoule._vers(q, but))
	_marcher(p, but, r.objet)
	_foule.apparu.emit(p)
	return true

