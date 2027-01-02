extends RefCounted
## Mémoire courte d'une rencontre. Rien ne survit au retour dans la réserve.
const SALUT := [&"coeur", &"bonjour", &"oui"]
const HEURT := [&"refuse", &"proteste", &"surpris"]
enum Rencontre { SALUER, BAVARDER, RIRE, MARCHANDER, DUO, MONTRER }
const Vie := preload("res://foule/activites.gd")
var solo := preload("res://foule/solo.gd").new()
var tache: Vie.Poste
var scene := -1
var precedent := -1
var dernier := &""
var reponses := 0
var cheval := false
var croise := false
var occupation := 0.0
var delai := 0.0
var suivi := 0.0
var curiosite := 0.0
var voisin: PassantFoule
var partenaire: PassantFoule
var fin := 0.0
var meneur := false
var sujet := Vector3.ZERO
var phase := 0
var prochain := 0.0
var outil := &""
var allure := 1.0
var repos := 0.0
var vise := Vector3.INF
var regard := 0.0
var oriente := 0.0
var installation := 0.

func oublier() -> void:
	tache = null
	rompre(false)
	voisin = null
	cheval = false
	croise = false
	occupation = 0
	suivi = 0
	curiosite = 0
	delai = 0
	precedent = -1
	dernier = &""
	outil = &""
	repos = 0
	regard = 0
	oriente = 0
	allure = 1.0

func rompre(separer := true) -> void:
	if not is_instance_valid(partenaire):
		partenaire=null
		return
	var autre:=partenaire
	var moi:=autre.lien.partenaire
	_liberer()
	if is_instance_valid(moi) and moi.lien==self:
		autre.lien._liberer()
		if separer and moi.visible and autre.visible:
			moi.sortie.preparer(moi,autre,meneur)
			autre.sortie.preparer(autre,moi,not meneur)
		moi.geste.terminer()
		autre.geste.terminer()

func _liberer() -> void:
	scene=-1
	partenaire=null
	voisin=null
	oriente=0.
	regard=0.

func temps(p: PassantFoule, dt: float) -> void:
	occupation -= dt
	delai -= dt
	curiosite -= dt
	repos -= dt
	oriente -= dt
	p.geste.avancer(dt)
	if regard > 0.0:
		regard -= dt
		if regard <= 0.0:
			if p.distrait():
				p.voir(vise, 0.9)
			else:
				regard = 0.01
	if not is_instance_valid(partenaire) and scene>=0:
		_liberer()
		p.geste.terminer()
	if is_instance_valid(voisin) and voisin.visible:
		if p.distrait():
			p.corps.regarder(voisin.tete())
	if partenaire:
		if scene!=Rencontre.DUO and not p.geste.present():
			installation-=dt
			if installation<=0 or not partenaire.visible or partenaire.protege() or partenaire.corps.equilibre._impact>0:
				rompre()
			return
		installation=0.
		if meneur: fin -= dt
		if (meneur and fin <= 0) or p.appele or partenaire.appele or p.s_ecarte() or partenaire.s_ecarte() or not partenaire.visible or (scene!=Rencontre.DUO and p.etat==PassantFoule.Etat.MARCHE):
			rompre()
		elif scene==Rencontre.DUO:
			if p.etat!=PassantFoule.Etat.MARCHE or p.position.distance_squared_to(partenaire.position)>5 or p.global_basis.z.dot(partenaire.global_basis.z)<0.6:
				rompre()
			elif prochain<=0:
				p.voir(partenaire.tete(),0.53)
				prochain = randf_range(1.7,3.8)
			else:
				prochain -= dt
		elif meneur:
			_echanger(p, dt)

func sursauter(p: PassantFoule, q: Vector3) -> void:
	if p.protege() or cheval:
		return
	rompre()
	regard = 0
	voisin = null
	var choix: Array = HEURT
	var i := randi() % choix.size()
	for k in choix.size():
		if choix[i] != dernier and choix[i] != p.geste.dernier:
			break
		i = (i + 1) % choix.size()
	dernier = choix[i]
	reponses += 1
	occupation = randf_range(0.94, 1.68)
	p.voir(q, occupation)
	p.geste.jouer(dernier, occupation * 0.82, 5, q)
	if not p.assis and (p.etat == PassantFoule.Etat.VENDEUR or p.etat == PassantFoule.Etat.PAUSE):
		p.poser(&"attendre")
		delai = occupation

func preter_attention(p: PassantFoule, autre: PassantFoule, parler: bool, geste := &"", attente := 0.0) -> void:
	if p.protege() or p.corps.equilibre._impact>0 or p.s_ecarte() or occupation > 0 or p.geste.importance >= 4:
		return
	voisin = autre
	regard = 0
	if not p.assis:
		p.poser(&"parler" if parler else &"ecouter")
	if autre:
		p.voir(autre.tete(), attente + 0.36)
	if geste != &"":
		if not parler and geste==&"oui":
			geste = &"oui" if p.geste.dernier!=&"oui" else &"ecoute"
		elif partenaire and scene!=Rencontre.SALUER:
			if geste==p.geste.dernier or geste==autre.geste.dernier:
				geste = p.geste.style.autre if p.geste.style.mot in [p.geste.dernier,autre.geste.dernier] else p.geste.style.mot
		elif not partenaire:
			geste = p.geste.style.dire(geste, p.geste.dernier, parler)
		var cible := autre.tete() if autre else Vector3.INF
		var priorite := 4 if partenaire else 2
		p.geste.jouer(geste,randf_range(1.28,1.71)*p.geste.style.lenteur if priorite==4 else 1.45,priorite,cible,attente)

func suivre_du_regard(q: Vector3, retard: float) -> void:
	vise = q
	regard = retard

## Une rencontre s'interrompt dès que l'un des deux est appelé ou doit s'écarter.
func accorder(p: PassantFoule, v: Vector3) -> Vector3:
	if scene!=Rencontre.DUO or not partenaire:
		return v
	var vers := (partenaire.position-p.position)*Vector3(1,0,1)
	var cap := -partenaire.global_basis.z
	if p.enfant!=partenaire.enfant:
		if not p.enfant:
			return v.normalized()*minf(1.34,p.allure)
		var file := vers-cap*1.12
		return (cap*minf(1.34,partenaire.allure)+file.limit_length(.72)).limit_length(1.86)
	var ecart := vers.slide(cap)
	var allure_commune := minf(p.allure,partenaire.allure)
	var ajustement := clampf(vers.dot(cap)*0.84,-0.4,0.4)
	return v.normalized()*(allure_commune+ajustement)+ecart.normalized()*clampf(ecart.length()-0.94,-0.22,0.22)

func rencontrer(p: PassantFoule, g: PassantFoule, choix: int) -> void:
	# Sans prise commune, la corbeille reste au porteur. Aucun prix ni offre.
	if choix!=Rencontre.DUO and (p.geste._charge==&"pain" or g.geste._charge==&"pain"):
		choix=Rencontre.SALUER
	installation=1.
	g.lien.installation=1.
	scene = choix
	g.lien.scene = choix
	precedent = g.numero
	g.lien.precedent = p.numero
	partenaire = g
	g.lien.partenaire = p
	meneur = true
	g.lien.meneur = false
	fin = randf_range(5.1,10.8)
	if scene==Rencontre.SALUER:
		fin = randf_range(1.2,2.4)
	elif scene==Rencontre.DUO:
		fin = randf_range(8.7,17.4)
	phase = 0
	g.lien.phase = 0
	prochain = 0
	sujet = g.global_position.lerp(p.global_position, 0.42) + Vector3.UP * (0.72 if g.assis else 1.04)
	if scene==Rencontre.DUO:
		g.lien.prochain = 0.6
		return
	if scene==Rencontre.MONTRER:
		sujet = PlaceFoule.cible(g)
	_arreter(p, fin)
	_arreter(g, fin)

func _arreter(p: PassantFoule, duree: float) -> void:
	if p.etat == PassantFoule.Etat.MARCHE or p.etat == PassantFoule.Etat.PAUSE:
		p.etat = PassantFoule.Etat.PAUSE
		p.sans_but = false
		p.attente = .35
		p.agent.avoidance_priority = 1.0
		p.agent.velocity = Vector3.ZERO
		p.lien.oriente = duree

func _echanger(p: PassantFoule, dt: float) -> void:
	prochain -= dt
	if prochain > 0:
		return
	# Ne passer la parole qu'après le retour des deux mains. L'écoute
	# et son hochement sont décalés à l'intérieur de cette réplique.
	if p.geste.importance or partenaire.geste.importance:
		prochain = .09
		return
	prochain = randf_range(1.66,2.14)
	var g := partenaire
	var marchand := g.etat == PassantFoule.Etat.VENDEUR
	if scene==Rencontre.SALUER and phase>0:
		fin=0.
		return
	if phase==0 and scene==Rencontre.RIRE:
		phase = 2
	if phase==0 and scene==Rencontre.MONTRER:
		phase = 1
	match phase:
		0:
			preter_attention(p, g, true, SALUT[randi()%SALUT.size()])
			g.lien.preter_attention(g, p, false, &"oui", 0.56)
		1:
			g.lien.preter_attention(g, p, true, &"offre" if marchand else (&"montre" if scene==Rencontre.MONTRER else &"compte"))
			preter_attention(p, g, false, &"oui", .55)
			g.geste.but = sujet
			g.lien.suivre_du_regard(sujet, 0.46)
			suivre_du_regard(sujet, 0.74)
		2:
			preter_attention(p, g, true, &"refuse" if marchand else (&"rire" if scene==Rencontre.RIRE else &"oui"))
			g.lien.preter_attention(g, p, false, &"oui", .63)
		3:
			g.lien.preter_attention(g, p, true, &"offre" if marchand else &"coeur")
			preter_attention(p, g, false, &"oui", 0.39)
		_:
			fin = 0
	phase += 1

## Longer un groupe ou une caisse à hauteur de cheville. Tester les deux côtés
## sans créer de requête de physique, uniquement en cas d'arrêt prolongé.
func issue(p: PassantFoule, cap: float, precedente: Vector3) -> Vector3:
	var debut := p.global_transform.translated(Vector3.UP * 0.09)
	var direction := Vector3.FORWARD.rotated(Vector3.UP, cap)
	var meilleure := -INF
	var sortie := Vector3.ZERO
	var angle := randf_range(-0.2, 0.2)
	for k in 10:
		var axe := direction.rotated(Vector3.UP, angle + k * TAU / 10)
		if p.test_move(debut, axe * (0.48 if p._tentatives == 1 else 0.24)):
			continue
		var note := direction.dot(axe) * 0.41 - precedente.dot(axe) * 0.28
		if not p.test_move(debut, axe * 1.34):
			note += 1
		if p._rues:
			note -= p._rues.longer(p.global_position, axe, p._fuite_cote).distance_to(axe)
		if note > meilleure:
			meilleure = note
			sortie = axe
	if sortie == Vector3.ZERO:
		var mur := p.get_wall_normal() if p.is_on_wall() else -direction
		sortie = (mur + Vector3(-mur.z,0,mur.x) * p._fuite_cote).normalized()
	return sortie

## Ne jamais annuler en boucle le démarrage sur un sol légèrement incliné.
func dans_le_cap(p: PassantFoule, avant: Vector3, reel: Vector3, delta: float) -> Vector3:
	var z := p.global_basis.z
	var avance := z.dot(reel)
	if avance>=0. or avance<-.28: return reel
	var ecart := p.global_basis.x.dot(reel)
	if absf(ecart)*delta>.0015 or absf(ecart)<-avance*.24: return reel
	p.global_position-=p.global_basis.x*(ecart*delta)
	return (p.global_position-avant)/delta

func attendre_passage(p: PassantFoule,delta: float) -> bool:
	if p._tentatives<2 or partenaire or tache: return false
	# Attendre calmement que le passage se libère avant de repartir.
	p.bloque = maxi(3,p._tentatives)
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 2.8
	p.sans_but = false
	p.poser(&"attendre")
	p._immobile(delta)
	return true
