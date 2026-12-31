extends RefCounted
## Mémoire courte d'une rencontre. Rien ne survit au retour dans la réserve.
const SALUT := [&"coeur", &"bonjour", &"oui"]
const HEURT := [&"refuse", &"proteste", &"surpris"]
var dernier := &""
var reponses := 0
var apercu := false
var alarme := false
var cheval := false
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

func oublier() -> void:
	rompre()
	voisin = null
	apercu = false
	alarme = false
	cheval = false
	occupation = 0
	suivi = 0
	curiosite = 0
	delai = 0
	dernier = &""
	outil = &""
	repos = 0
	regard = 0
	oriente = 0
	allure = 1.0

func rompre() -> void:
	if partenaire:
		partenaire.lien.partenaire = null
		partenaire.lien.voisin = null
		partenaire.lien.oriente = 0
		partenaire = null
		voisin = null
		oriente = 0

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
	if is_instance_valid(voisin) and voisin.visible:
		if p.distrait():
			p.corps.regarder(voisin.tete())
		if p.geste.nom == &"aider" and voisin.geste.nom == &"charger" and voisin.geste._objet.visible:
			p.geste.but = voisin.geste._objet.global_position
	if partenaire:
		fin -= dt
		if fin <= 0 or p.appele or partenaire.appele or p.s_ecarte() or partenaire.s_ecarte() or not partenaire.visible or p.etat == PassantFoule.Etat.MARCHE:
			rompre()
		elif meneur:
			_echanger(p, dt)

func reagir(p: PassantFoule, q: Vector3, brusque: bool) -> void:
	if p.appele or p.etat == PassantFoule.Etat.RANG or (alarme if brusque else apercu):
		return
	if brusque:
		alarme = true
	apercu = true
	rompre()
	regard = 0
	voisin = null
	var choix: Array = HEURT if brusque else SALUT
	var i := randi() % choix.size()
	for k in choix.size():
		if choix[i] != dernier and choix[i] != p.geste.dernier:
			break
		i = (i + 1) % choix.size()
	dernier = choix[i]
	reponses += 1
	occupation = randf_range(0.94, 1.68)
	p.voir(q, occupation)
	p.geste.jouer(dernier, occupation * 0.82, 5 if brusque else 4, q)
	if not p.assis and (p.etat == PassantFoule.Etat.VENDEUR or p.etat == PassantFoule.Etat.PAUSE):
		p.poser(&"parler" if brusque else &"ecouter")
		delai = occupation

func preter_attention(p: PassantFoule, autre: PassantFoule, parler: bool, geste := &"", attente := 0.0) -> void:
	if p.appele or p.s_ecarte() or occupation > 0 or p.geste.importance >= 4:
		return
	voisin = autre
	regard = 0
	if not p.assis:
		p.poser(&"parler" if parler else &"ecouter")
	if autre:
		p.voir(autre.tete(), attente + 0.36)
	if geste != &"":
		geste = p.geste.style.dire(geste, p.geste.dernier, parler)
		var cible := autre.tete() if autre else Vector3.INF
		if geste == &"aider":
			cible = p.tete().lerp(cible,0.5) - Vector3.UP * 0.42
		p.geste.jouer(geste, randf_range(0.98, 1.72), 2, cible, attente)

func suivre_du_regard(q: Vector3, retard: float) -> void:
	vise = q
	regard = retard

## Une rencontre s'interrompt dès que l'un des deux est appelé ou doit s'écarter.
func rencontrer(p: PassantFoule, g: PassantFoule) -> void:
	partenaire = g
	g.lien.partenaire = p
	meneur = true
	g.lien.meneur = false
	fin = randf_range(6.7, 10.3)
	g.lien.fin = fin
	phase = 0
	prochain = 0
	sujet = g.global_position.lerp(p.global_position, 0.42) + Vector3.UP * (0.72 if g.assis else 1.04)
	_arreter(p, fin)
	_arreter(g, fin)

func _arreter(p: PassantFoule, duree: float) -> void:
	if p.etat == PassantFoule.Etat.MARCHE or p.etat == PassantFoule.Etat.PAUSE:
		p.etat = PassantFoule.Etat.PAUSE
		p.sans_but = false
		p.attente = duree + randf_range(0.1, 0.68)
		p.agent.avoidance_priority = 1.0
		p.agent.velocity = Vector3.ZERO
		p.lien.oriente = p.attente

func _echanger(p: PassantFoule, dt: float) -> void:
	prochain -= dt
	if prochain > 0:
		return
	prochain = randf_range(1.48, 2.03)
	var g := partenaire
	var marchand := g.etat == PassantFoule.Etat.VENDEUR
	var porteur := g.geste._charge == &"panier"
	match phase:
		0:
			preter_attention(p, g, true, &"coeur")
			g.lien.preter_attention(g, p, false, &"oui", 0.34)
		1:
			g.lien.preter_attention(g, p, true, &"offre" if marchand else &"montre")
			preter_attention(p, g, false)
			g.geste.but = sujet
			g.lien.suivre_du_regard(sujet, 0.46)
			suivre_du_regard(sujet, 0.74)
		2:
			if porteur:
				preter_attention(p, g, false, &"aider")
				g.lien.preter_attention(g, p, false, &"charger")
				suivre_du_regard(sujet, 0.44)
				g.lien.suivre_du_regard(sujet, 0.42)
			else:
				preter_attention(p, g, true, &"refuse" if marchand else &"rire")
				g.lien.preter_attention(g, p, false, &"proteste" if marchand else &"rire", 0.56)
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

