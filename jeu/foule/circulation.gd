extends RefCounted
## Départs et destinations des marcheurs, dans le quota courant de la foule.

var departs: Dictionary[Vector3, Vector3] = {}
var passages: Array[Vector3] = []
const Etat := PassantFoule.Etat
const Rencontre := preload("res://foule/liens.gd").Rencontre
# Une réservation par passant, réutilisée d'une rencontre à l'autre.
# Le second reste à l'arrêt jusqu'à ce que le premier ait dégagé le couloir.
class Sortie:
	const PLAN := Vector3(1,0,1)
	var autre: PassantFoule
	var but := Vector3.INF
	var repere := Vector3.ZERO
	var blocage := 0.
	var premier := false
	var delai := 0.
	var essai := 0.

	func preparer(p: PassantFoule,g: PassantFoule,devant: bool) -> void:
		if p.etat!=Etat.PAUSE or p.protege() or not p.visible: return
		autre=g
		but=Vector3.INF
		premier=devant or g.etat!=Etat.PAUSE or g.protege()
		delai=.35
		essai=0.
		p.attente=.35
		p.sans_but=false

	func annuler() -> void:
		autre=null
		but=Vector3.INF

	func _libre(p: PassantFoule,pas: Vector3) -> bool:
		if p.test_move(p.global_transform.translated(Vector3.UP*.08),pas): return false
		var foule:=p.get_parent() as Foule
		if not foule: return true
		var cible:=p.position+pas
		for g in foule.gens:
			if p==g or not g.visible: continue
			var pied:=Geometry3D.get_closest_point_to_segment(g.position,p.position,cible)
			if pied.distance_squared_to(g.position)<.55: return false
			if g.sortie.but.is_finite():
				# Deux segments peuvent se couper même si leurs extrémités sont libres.
				var a:=g.position-p.position
				var b:=g.sortie.but-g.position
				var det:=pas.cross(b).y
				if absf(det)>.0001:
					var t:=a.cross(b).y/det
					var u:=a.cross(pas).y/det
					if t>=0 and t<=1 and u>=0 and u<=1: return false
				var point:=Geometry3D.get_closest_point_to_segment(g.sortie.but,p.position,cible)
				if point.distance_squared_to(g.sortie.but)<.55: return false
				point=Geometry3D.get_closest_point_to_segment(cible,g.position,g.sortie.but)
				if point.distance_squared_to(cible)<.55: return false
		return true

	func _reserver(p: PassantFoule) -> bool:
		var axe:=((autre.position-p.position)*PLAN).normalized()
		var cote:=Vector3(-axe.z,0,axe.x)
		for i in 4:
			var pas:=cote*(1.12 if i%2==0 else -1.12)+axe*(.12 if i<2 else -.65)
			if _libre(p,pas):
				repere=p.position
				blocage=0.
				but=p.position+pas
				p.poser(&"debout")
				return true
		return false

	func avancer(p: PassantFoule,dt: float) -> bool:
		if not is_instance_valid(autre) or not autre.visible or p.protege() or p.s_ecarte() or p.corps.equilibre._impact>0:
			annuler()
			return false
		delai-=dt
		if delai>0 or p.geste.retrait>0 or autre.geste.retrait>0:
			p._immobile(dt)
			return true
		if not premier:
			if autre.sortie.autre==p:
				p._immobile(dt)
				return true
			annuler()
			return false
		if not but.is_finite():
			essai-=dt
			if essai>0 or not _reserver(p):
				if essai<=0:
					essai=.4
					if autre.sortie.autre==p:
						premier=false
						autre.sortie.premier=true
				p._immobile(dt)
				return true
		var reste: Vector3=(but-p.position)*PLAN
		if reste.length_squared()<.012:
			annuler()
			return false
		if ((repere-p.position)*PLAN).length_squared()>.01:
			repere=p.position
			blocage=0.
		blocage+=dt
		if blocage>.8:
			# Quelqu'un est entré dans la voie réservée. Refaire le choix à l'arrêt.
			but=Vector3.INF
			p.poser(&"attendre")
			p._immobile(dt)
			return true
		p._bouger((reste*4.).limit_length(1.16),dt,true)
		return true

var prochain_duo := 0
var _turn := 0


func ajouter(f: Foule, libre: bool) -> void:
	var nombre := f._compter(Foule.MARCHER)
	if nombre >= f._quota(Foule.MARCHER) or f._proches.is_empty():
		return
	var local := _sur_place()
	if not local and _axe(f) and _arrivee(f,libre):
		return
	var voies := passages if local and nombre < 8 and not passages.is_empty() else f._proches
	var b := voies[f._hasard.randi() % voies.size()]
	if not local:
		for essai in 12:
			if b.distance_squared_to(Monde.heros.global_position) < 441.0:
				break
			b = voies[f._hasard.randi() % voies.size()]
	_poser(f, b, libre)


func _poser(f: Foule, b: Vector3, libre: bool, traverse := Vector3.INF) -> void:
	var rue := f.rues.ici(b)
	if rue:
		if not f.rues.disponible(f, b, 1):
			return
	b = departs.get(b, Vector3.INF)
	if not b.is_finite():
		return
	var p := f._libre(false, b, f._aucun, &"", true)
	if p and b.distance_to(Monde.heros.global_position) > 6.0 and f._degage(b, 1.0) and (libre or not f.protege(b)):
		p.paraitre(b, f._hasard.randf() * TAU)
		p.etat = Etat.PAUSE
		f.vie.charger(p,f._hasard)
		var but := traverse if traverse.is_finite() else but_pour(f,p)
		if not but.is_finite():
			p.ranger()
			return
		p.rotation.y = PlaceFoule._vers(b,but)
		p.marcher_vers(but)
		f.apparu.emit(p)
		if not p.enfant and f._tour>=prochain_duo and f._compter(Foule.MARCHER)<f._quota(Foule.MARCHER):
			_accompagner(f,p,but,libre)


func _sur_place() -> bool:
	return Monde.heros.global_position.distance_squared_to(Vector3(32, 12, -3)) < 1024.0


func but_pour(f: Foule, p: PassantFoule) -> Vector3:
	if Heure.heure>=19.2 or Heure.heure<5.4:
		for i in 12:
			if f._proches.is_empty():
				break
			var seuil := f._proches[f._hasard.randi()%f._proches.size()]
			var entree: Vector3 = departs.get(seuil,Vector3.INF)
			var ecart := p.position.distance_squared_to(entree)
			if ecart>121 and ecart<900 and not f.protege(entree):
				p.rentre = true
				return entree
	if p.bloque==0 and p.geste._charge!=&"" and not p.rentre:
		for pl in f.places:
			if pl.distance>28:
				break
			if pl.vendeur or not pl.gens.is_empty() or pl.postes.size()!=1 or pl.assis[0] or not f.vie.disponible(pl):
				continue
			var ecart := p.position.distance_squared_to(pl.centre)
			if ecart>36 and ecart<1225 and f.vie.postes[pl][0].objet==p.geste._charge:
				return pl.centre
	var ombre := f.attention.fraicheur(f, p)
	if ombre.is_finite():
		return ombre
	# Traverser les deux rangées par la voie centrale avant de gagner les rues.
	var ici := Vector2(p.global_position.x, p.global_position.z)
	if _sur_place() and Rect2(45, -9, 13, 18).has_point(ici) and p.bloque == 0:
		var voie := Vector3(34, Monde.SOL_TUNIS, clampf(p.global_position.z, -3.0, -1.0))
		return voie
	# Les porteurs reviennent chercher leur charge côté porte.
	if passages.size() >= 3 and p.profil == &"porteur" and _sur_place() and p.global_position.x < 40.0 and p.bloque == 0:
		var porte := passages[p.numero % 3]
		if not f._sosie_pres(p, porte, f._aucun, Foule.SOSIES):
			return porte
	if not p.rentre and p.bloque==0 and not _sur_place() and _axe(f):
		var ici_rue := _troncon.ecart(p.position)
		# Le même passant n'enchaîne pas des allers-retours.
		var sort := p.position.distance_squared_to(_a)<4. or p.position.distance_squared_to(_b)<4.
		if not sort and absf(ici_rue)<_troncon.largeur*1.6:
			var au_bout := _traverser(f,p.position)
			if au_bout.is_finite():
				return au_bout
	var bon := Vector3.INF
	var voies := passages if p.profil == &"porteur" and _sur_place() else f._proches
	for essai in 12:
		if voies.is_empty():
			break
		var b := voies[f._hasard.randi() % voies.size()]
		var d := b.distance_to(p.global_position)
		if d > 12.0 and d<56.0 and f.rues.disponible(f, b, 1):
			bon = b
			if d < 36.0 and not f._sosie_pres(p, b, f._aucun, Foule.SOSIES_EN_MARCHE):
				break
	return bon

## Une destination commune et deux agents. Dans un passage étroit, le petit
## suit dans le sillage de l'adulte. Aucune parenté ne survit à la traversée.
func _accompagner(f: Foule, p: PassantFoule, but: Vector3, libre: bool) -> void:
	var enfant := _turn%2==0
	var a := p.global_basis
	var q := p.position + (a.z*1.14 if enfant else a.x*1.06)
	if not f._degage(q,.88) or not f.rues.disponible(f,q,1) or (not libre and f.protege(q)):
		return
	q = f._au_sol(q)
	if not q.is_finite() or absf(q.y-p.position.y)>.12 or not f._tient(q):
		return
	for i in range(Foule.VENDEURS,Foule.RESERVE):
		var g := f.gens[i]
		if g.enfant!=enfant or g.visible or f._sosie_pres(g,q,f._aucun,Foule.SOSIES):
			continue
		g.paraitre(q,p.rotation.y)
		g.marcher_vers(but)
		g.geste.equiper(&"",&"libre")
		g.geste.amorcer()
		p.lien.rencontrer(p,g,Rencontre.DUO)
		f.apparu.emit(g)
		_turn += 1
		prochain_duo = f._tour+420
		return

## Retrouver un poste vide au bout du trajet sans aimanter le marcheur.
func arriver(f: Foule,p: PassantFoule) -> bool:
	if p.etat!=Etat.PAUSE or p.rentre or p.bloque>0 or Heure.heure>=19.2:
		return false
	if f._compter(Foule.FLANER)>=f._quota(Foule.FLANER):
		return false
	for pl in f.places:
		if pl.distance>Foule.RAYON:
			break
		if pl.vendeur or not pl.gens.is_empty() or pl.postes.size()!=1 or pl.assis[0]:
			continue
		if p.position.distance_squared_to(pl.centre)>.86 or not f.vie.disponible(pl):
			continue
		var a: Object = f.vie.postes[pl][0]
		if pl.depot or a.objet!=p.geste._charge:
			continue
		p.tenir(pl,p.position,pl.caps[0],false,true)
		pl.gens.append(p)
		f.vie.occuper(p,pl,0,true)
		return true
	return false

# Une artère relie deux débouchés. Les seuils restent ceux du plan
# navigable. Aucune destination n'est le joueur, ni le centre du cadre.
const Rues := preload("res://foule/rues.gd")
var _troncon: Rues.Rue
var _entrees: Array[Vector3] = []
var _a := Vector3.INF
var _b := Vector3.INF
var _rang := 0

func _axe(f: Foule) -> bool:
	if Heure.heure<7. or Heure.heure>=19.2 or f.priere.temps!=PriereFoule.Temps.RIEN:
		return false
	var rue := f.rues.ici(Monde.heros.position)
	if not rue or rue.largeur<3.8 or rue.longueur<14.:
		return false
	if rue!=_troncon:
		_troncon = rue
		_entrees.clear()
		_a = Vector3.INF
		_b = Vector3.INF
		_rang = 0
		var mini := INF
		var maxi := -INF
		for point in f._proches:
			var u := (point-rue.debut).dot(rue.axe)
			if absf(rue.ecart(point))>rue.largeur*.48 or u< -9 or u>rue.longueur+9:
				continue
			if u<mini:
				_a = point
				mini = u
			if u>maxi:
				_b = point
				maxi = u
			if departs.has(point) and not _entrees.has(point):
				_entrees.append(point)
	return _entrees.size()>=3 and _a.distance_squared_to(_b)>225.

# Garder des marcheurs espacés dans les deux sens. Compter ceux qui se
# dirigent déjà vers la sortie évite de les envoyer tous au même endroit.
func _traverser(f: Foule, depuis: Vector3) -> Vector3:
	var d := _a if depuis.distance_squared_to(_b)<depuis.distance_squared_to(_a) else _b
	var proches := 0
	for autre in f.gens:
		if autre.etat!=Etat.MARCHE:
			continue
		var but := autre.agent.target_position
		if but==d:
			proches += 1
			if proches>=2 or depuis.distance_squared_to(autre.position)<100.:
				return Vector3.INF
	return d if f.rues.disponible(f,d,1) else Vector3.INF

func _arrivee(f: Foule, libre: bool) -> bool:
	# La réserve dessert la rue par ses entrées hors champ. En ouverture
	# seulement, un pas déjà entamé peut se trouver entre deux seuils.
	var n := _entrees.size()
	for i in mini(4,n):
		_rang = (_rang+1)%n
		var q := _entrees[_rang]
		var entree := departs[q]
		if entree.distance_squared_to(Monde.heros.position)<36 or not f._degage(entree,1.35):
			continue
		if not libre and f.protege(entree):
			continue
		var but := _traverser(f,entree)
		if but.is_finite():
			_poser(f,q,libre,but)
			return true
	return false
