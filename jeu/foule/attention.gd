extends RefCounted
## Les rencontres dépendent uniquement de ce qui est à portée au moment de passer.
const Rencontre := preload("res://foule/liens.gd").Rencontre
const Etat := PassantFoule.Etat
const BASSIN := Vector3(30, 12, -14)
const CHALEUR := 11.0
const OUTILS := {&"tissus": &"plier", &"tapis": &"tisser", &"epices": &"peser", &"fruits": &"peser",
	&"dattes": &"peser", &"olives": &"peser", &"menthe": &"peser", &"parfums": &"peser"}
var lampes := PackedVector3Array()
var bassin := PackedVector3Array()
var abris := PackedVector3Array()
var minaret := Vector3.INF
var sonde := RayCast3D.new()
var soleil := Vector3.UP
var _curieux: PassantFoule

func preparer(f: Foule) -> void:
	for i in 24:
		bassin.append(BASSIN + Vector3.FORWARD.rotated(Vector3.UP, i*TAU/24) * 2.85)
	f.add_child(sonde)
	sonde.enabled = false
	sonde.collision_mask = Monde.COUCHE_DECOR
	for n: Node3D in f.get_tree().get_nodes_in_group(&"lampe"):
		lampes.append(n.global_position)
	for n: Node3D in f.get_tree().get_nodes_in_group(&"minaret"):
		minaret = n.global_position
	for pl in f.places:
		if pl.vendeur:
			abris.append(pl.centre + Vector3.FORWARD.rotated(Vector3.UP, pl.caps[0]) * (1.7 if pl.assis[0] else 2.45))

func libre(a: Vector3, b: Vector3) -> bool:
	sonde.global_position = a
	sonde.target_position = b - a
	sonde.force_raycast_update()
	return not sonde.is_colliding()

func appel(p: PassantFoule, salle: Vector3, voix := Vector3.INF) -> void:
	if p.etat == Etat.RESERVE or p.etat == Etat.RANG:
		return
	p.lien.rompre()
	p.lien.voisin = null
	p.lien.regard = 0
	p.lien.suivi = 0
	p.lien.occupation = randf_range(1.7, 3.2)
	var vers := (voix if voix.is_finite() else (minaret if minaret.is_finite() else salle + Vector3.UP * 22)) - p.tete()
	var local := p.global_basis.inverse() * vers.normalized()
	local.z = minf(-0.75, local.z)
	local.y = maxf(0.52, local.y)
	var q := p.tete() + p.global_basis * local * 5.0
	p.voir(q, p.lien.occupation)
	p.geste.effacer()
	p.geste.jouer(&"ecoute", p.lien.occupation, 6, q, randf_range(0, 0.26))
	if not p.assis and (p.etat == Etat.FLANEUR or p.etat == Etat.VENDEUR):
		p.poser(&"ecouter")

func barq(p: PassantFoule, b: CharacterBody3D, vitesse: Vector3, dt: float) -> void:
	var l := p.lien
	var q := b.to_local(p.global_position)
	var d := q.length_squared()
	if d > 64 or p.appele or p.etat == Etat.RANG or p.geste.importance == 6:
		l.cheval = false
		l.suivi = 0
		if _curieux == p:
			_curieux = null
		return
	var allure := vitesse.length_squared()
	var cou := b.global_position + b.global_basis * Vector3(signf(q.x)*0.23,1.33,-0.73)
	if allure > 25 and d < 30 and absf(q.x) < 2.4:
		if not l.cheval:
			l.sursauter(p, cou)
			l.cheval = true
		p.corps.regarder(cou)
		l.suivi = 0
		return
	if d > 10:
		l.cheval = false
	if p.etat == Etat.VENDEUR or p.assis or p.rentre or p.s_ecarte():
		if l.suivi > 0:
			l.suivi = maxf(0, l.suivi - dt)
		return
	if allure < 0.09 and absf(q.x) < 1.18 and absf(q.x) > 0.48 and absf(q.z + 0.73) < 0.62:
		if not l.cheval and l.occupation <= 0 and p.geste.dernier != &"caresse" and libre(p.tete(), cou):
			l.rompre()
			l.cheval = true
			l.suivi = 0
			l.occupation = randf_range(1.5, 2.6)
			l._arreter(p, l.occupation)
			p.voir(cou, l.occupation)
			p.geste.jouer(&"caresse", l.occupation, 4, cou)
		return
	if p.geste.nom == &"caresse":
		p.geste.effacer()
	if not p.enfant or p.siege:
		return
	if l.suivi > 0:
		l.suivi -= dt
		p.corps.regarder(cou)
		if l.suivi <= 0 or p.bloque > 0:
			l.suivi = 0
			p.sans_but = true
			return
		if l.delai <= 0 and d > 4:
			l.delai = 0.48
			var cote := 1.0 if q.x >= 0 else -1.0
			var but := b.global_position + b.global_basis * Vector3(cote * 1.26, 0, 1.65 if allure > 0.16 else -0.6)
			if p.etat == Etat.MARCHE:
				p.agent.target_position = but
			else:
				p.marcher_vers(but)
	elif d < 26 and l.curiosite <= 0 and allure < 19 and (_curieux == null or _curieux.lien.suivi <= 0):
		if not libre(p.tete(), cou):
			return
		_curieux = p
		l.suivi = randf_range(3.2, 5.6)
		l.curiosite = randf_range(19, 34)
		l.delai = 0.25
		p.voir(cou, l.suivi)
		p.geste.jouer(&"bonjour" if p.geste.dernier != &"bonjour" else &"oui", 0.96, 4, cou)

## Un examen réparti sur plusieurs pas, sans interroger le décor pour les gens lointains.
func observer(f: Foule, p: PassantFoule) -> void:
	var l := p.lien
	if p.protege() or p.corps.equilibre._impact>0 or p.rentre or p.s_ecarte() or l.suivi > 0 or l.partenaire or l.occupation > 0 or not p.distrait():
		return
	if p.etat == Etat.VENDEUR:
		_travailler(p)
		return
	if p.etat == Etat.FLANEUR and not p.place.spectateur and p.place.gens.size() >= 2:
		return
	if p.geste.importance > 0:
		return
	var ici := p.global_position
	var pres := 34.0
	var meilleur := 34.0
	var voisin: PassantFoule
	for g in f.gens:
		if g == p or g.etat == Etat.RESERVE or g.etat == Etat.RANG or g.appele:
			continue
		var d := g.global_position - ici
		if d.length_squared()<34 and d.dot(p.global_basis.z)<0.24:
			var note := d.length_squared()*randf_range(0.62,1.52)
			if g.numero==l.precedent:
				note *= 2.5
			if note<meilleur:
				meilleur = note
				voisin = g
				pres = d.length_squared()
	if voisin and not libre(p.tete(), voisin.tete()):
		voisin = null
	if voisin and voisin.etat == Etat.FLANEUR and p.etat == Etat.MARCHE and not p.local and l.curiosite <= 0 and not p.s_ecarte() and not p.sans_but and p.numero < Foule.RESERVE:
		if voisin.place.accueillir(p):
			return
	if voisin and voisin.geste._charge!=&"" and voisin.etat==Etat.MARCHE and l.delai<=0 and randf()<0.38:
		p.voir(voisin.tete()-Vector3.UP*0.44,randf_range(0.55,1.15))
		l.delai = 4
		return
	if voisin and _rencontre(f,p, voisin, pres):
		return
	if l.delai > 0:
		return
	l.delai = randf_range(1.45, 4.1)
	l.voisin = null
	var eau := ici.distance_squared_to(BASSIN)
	if eau < 12.96 and p.etat != Etat.MARCHE and p.to_local(BASSIN).z < 0:
		p.voir(BASSIN + Vector3.UP * 0.72, 1.96)
		var remplir := p.geste.dernier != &"puiser" and (p.profil == &"porteuse" or randf() < 0.57)
		var nom := &"puiser" if remplir else &"fraicheur"
		p.geste.jouer(nom, randf_range(2.4, 3.6), 2)
		l.delai += 2.6
		return
	if Heure.est_nuit() or Heure.heure >= 18.2:
		var lumiere := Vector3.INF
		var proche := 100.0
		for lampe in lampes:
			var d := lampe - ici
			if d.length_squared() < proche and d.dot(p.global_basis.z) < -0.3:
				lumiere = lampe
				proche = d.length_squared()
		if lumiere.is_finite() and libre(p.tete(), lumiere) and (not voisin or randf() < 0.56):
			p.voir(lumiere, randf_range(0.84, 1.54))
			return
	elif soleil.y > 0.04 and -p.global_basis.z.dot(soleil) > 0.32 and randf() < 0.36 and libre(p.tete(), p.tete()+soleil*18):
		p.geste.jouer(&"soleil", randf_range(1.5, 2.8), 1)
		l.delai += 3.4
	if not voisin and p.etat==Etat.PAUSE and randf()<0.43:
		p.poser(&"attendre")
		p.geste.jouer(&"front",randf_range(1.3,2.1),1)
	elif voisin:
		p.voir(voisin.tete(), 0.74)
		l.voisin = voisin
	elif p.etat == Etat.FLANEUR:
		p.voir(Vector3(38,13.55,11.6) if ici.distance_squared_to(Vector3(38,12,11.6)) < 36 else ici - p.global_basis.z * 1.6 + Vector3.UP, 1.4)
	elif p.etat == Etat.MARCHE:
		p.voir(ici + p.velocity.normalized() * 4.5 + Vector3.UP * 1.27, 0.65)
	else:
		p.voir(ici - p.global_basis.z * 3 + p.global_basis.x * randf_range(-1.7, 1.7) + Vector3.UP * 1.35, 1.36)

func _rencontre(f: Foule, p: PassantFoule, g: PassantFoule, d: float) -> bool:
	if p.sans_but or g.sans_but or g.lien.partenaire or g.s_ecarte() or g.lien.occupation > 0 or g.rentre or g.lien.suivi > 0:
		return false
	var etal := g.etat == Etat.VENDEUR
	if not etal and g.etat != Etat.MARCHE and g.etat != Etat.PAUSE:
		return false
	if p.etat == Etat.FLANEUR and not etal:
		return false
	if d < 0.86 or d > (8.4 if etal else 2.75) or p.s_ecarte() or g.s_ecarte():
		return false
	if p.lien.curiosite>0 or g.lien.curiosite>0 or g.protege() or g.corps.equilibre._impact>0:
		return false
	var duo := p.etat==Etat.MARCHE and g.etat==Etat.MARCHE and p.global_basis.z.dot(g.global_basis.z)>0.84 and absf(p.to_local(g.position).x)>0.68
	if not duo and g.to_local(p.global_position).z>-0.18:
		return false
	if not etal and randf()>0.56:
		return false
	var scene := randi_range(Rencontre.SALUER,Rencontre.RIRE)
	if duo:
		scene = Rencontre.DUO
	elif etal:
		scene = Rencontre.MARCHANDER
	elif g.geste._charge==&"panier":
		scene = Rencontre.AIDER
	elif randf()<0.27:
		scene = Rencontre.MONTRER
	if PlaceFoule.occupe(f,scene,p.position):
		return false
	p.lien.curiosite = randf_range(16, 29)
	g.lien.curiosite = randf_range(16, 29)
	p.lien.rencontrer(p,g,scene)
	return true

func _travailler(p: PassantFoule) -> void:
	var l := p.lien
	if l.delai > 0:
		return
	l.voisin = null
	var q := p.global_position - p.global_basis.z * 0.58 + Vector3.UP * (0.63 if p.assis else 1.0)
	if l.outil != &"":
		l.outil = &""
		l.delai = randf_range(1.35, 4.15)
		if not p.assis:
			p.poser(&"attendre" if randf() < 0.54 else &"ecouter")
		p.voir(q - p.global_basis.z * 1.5 + Vector3.UP * 0.46, 0.88)
		return
	var nom := p.geste._outil if p.geste._outil != &"" else &"vendre"
	var manuel := nom == &"marteler" or nom == &"petrir"
	if (manuel and p.assis) or nom == p.geste.dernier:
		nom = &"offre" if p.geste.dernier != &"offre" else &"oui"
		manuel = false
	var duree := randf_range(2.5, 4.25)
	if manuel:
		duree = (1.1 if nom == &"marteler" else 1.7) * randi_range(1, 3) / p.corps.rythme
	var accepte := p.geste.jouer(nom, duree, 1)
	if not p.assis:
		p.poser(&"travail" if manuel and accepte else (&"vendre" if nom == &"vendre" else &"ecouter"))
	l.outil = nom
	l.delai = duree
	p.voir(q, duree * 0.77)

## Aux heures chaudes, sonder une destination déjà connue, au plus quatre essais par départ.
func fraicheur(f: Foule, p: PassantFoule) -> Vector3:
	if Heure.heure < CHALEUR or Heure.heure > 15.0 or p.appele or p.rentre or p.bloque > 0 or randf() > 0.61:
		return Vector3.INF
	for i in 4:
		var b := Vector3.INF
		if abris.is_empty() or randf() < 0.24:
			if bassin.is_empty():
				continue
			b = bassin[randi() % bassin.size()]
		else:
			b = abris[randi() % abris.size()]
			var tete := b + Vector3.UP * 1.5
			if libre(tete, tete + soleil * 14):
				continue
		var d := b.distance_squared_to(p.global_position)
		if d > 25 and d < 1600 and f._degage(b, 1.1) and f.rues.disponible(f,b,1):
			return b
	return Vector3.INF
