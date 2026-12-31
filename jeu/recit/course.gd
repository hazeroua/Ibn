extends RefCounted
## Chaque point sûr a de quoi reprendre son élan. Une chute ne reprend jamais sur une planche.
const Acteur := preload("res://recit/acteur.gd")
const Lieux := preload("res://recit/lieux.gd")
signal parole(qui: String, texte: String)
signal echec(fait: String)
signal arrivee
signal elan(mode: int)
var indication := 0
var h: Heros
var l: Lieux
var guide: Acteur
var chasseurs: Array[Acteur] = []
var piste: Array[String] = []
var etape: Dictionary
var passage := 0
var sur := 0
var temps := 0.0
var calme := 0.0
var prises := 0
var chutes := 0
var abandon := false
var encourage := 0
var delai := 0.0
var parti := false
var dernier := 0
var derniere_distance := INF
var reculs: Array[String] = []


func preparer(heros: Heros, lieux: Lieux, e: Dictionary, acteurs: Dictionary) -> void:
	h = heros
	l = lieux
	etape = e
	guide = acteurs[e.guide]
	for id: String in e.poursuivants:
		chasseurs.append(acteurs[id])
	piste.assign(l.course)
	dernier = piste.size()-1
	reculs.assign(l.ville.chasse)


func commencer(reprise := 0, depuis_etal := false) -> void:
	if reprise==0:
		encourage = 0
	passage = reprise
	sur = reprise
	temps = 0
	calme = 3.2+minf(4,prises)
	delai = 3.5
	abandon = passage>=dernier-4
	parti = passage>0
	derniere_distance = INF
	if depuis_etal:
		guide.poser(l.ville.sortie)
		var approche: Array[String] = [l.ville.sortie,"impasse"]
		approche.append_array(piste)
		guide.partir(approche,1)
	else:
		guide.poser(piste[passage])
		guide.partir(piste,passage+1)
	for i in chasseurs.size():
		var a := chasseurs[i]
		var recul := passage-1-i
		if recul<0:
			a.poser(reculs[i])
			var rue: Array[String] = ["impasse"]
			rue.append_array(piste)
			a.partir(rue)
		else:
			while recul>0 and not piste[recul] in l.ville.replis:
				recul -= 1
			a.poser(piste[recul])
			a.partir(piste,recul+1)
		a.attente = 1.05+i*.88
	indication = 0
	elan.emit(0)

func _rattrape() -> void:
	prises += 1
	_revenir("capture",etape.piques.attrape,prises)

func tomber() -> void:
	chutes += 1
	_revenir("chute",etape.piques.tombe,chutes)

func _revenir(fait: String, textes: Array, numero: int) -> void:
	var i := sur
	# Ne pas réapparaître juste au bord, sans élan.
	while i>0 and l.sauts.has(piste[i]):
		i -= 1
	var p := l.points[piste[i]]
	h.placer(p,l.cap(piste[i]) if l.ancres.has(piste[i]) else 0.0)
	var direction := p-l.points[piste[mini(i+1,dernier)]]
	h.camera.rejoindre(atan2(direction.x,direction.z))
	commencer(i)
	echec.emit(fait)
	parole.emit(etape.guide,textes[(numero-1)%textes.size()])

func _progression(p: Vector3) -> void:
	# La réception peut précéder le repère ou le dépasser de quelques pas.
	for i in range(mini(dernier,passage+4),passage,-1):
		var q := l.points[piste[i]]
		if absf(q.y-p.y)<1.55 and Vector2(q.x-p.x,q.z-p.z).length_squared()<3.35:
			passage = i
			temps = 0.0
			derniere_distance = INF
			break
	if h.is_on_floor() and passage>sur and piste[passage] in l.ville.replis:
		if absf(l.points[piste[passage]].y-p.y)<.48:
			sur = passage

func avancer(dt: float) -> void:
	var p := h.global_position
	temps += dt
	delai -= dt
	calme -= dt
	_progression(p)
	if passage>=dernier:
		arrivee.emit()
		return
	if not parti:
		parti = passage>0 or temps>7 or p.distance_to(l.points[piste[0]])<5
	var eloignement := guide.global_position.distance_to(p)
	var vitesse := 5.85 if eloignement<7 else (4.6 if eloignement<10 else 0.0)
	if not parti and guide.cible==l.points[piste[1]]:
		vitesse = 0
	if passage>=guide.indice and guide.route.size()==piste.size():
		vitesse = 6.1
	guide.avancer(vitesse,dt)
	if guide.lent>1.8 or guide.global_position.y<l.points[piste[sur]].y-2.4:
		guide.poser(piste[sur])
		guide.partir(piste,sur+1)
	if vitesse==0 and not guide.bond:
		guide.regard(p+Vector3.UP*1.5,dt)
	elif delai<1.6:
		guide.corps.ne_plus_regarder()
	if passage>=dernier-4 and not abandon:
		abandon = true
		parole.emit(etape.abandon.qui,etape.abandon.texte)
	for a in chasseurs:
		if parti and not abandon:
			var allure := 4.12*maxf(.57,1.0-prises*.12)
			a.avancer(allure,dt)
			if calme<=0 and p.distance_squared_to(a.global_position)<1.28:
				_rattrape()
				return
		else:
			a.rester(dt)
	# L'entrée dans le cercle du jalon précède le vrai bord de deux pas.
	var appel := 0
	for i in range(passage,mini(dernier,passage+2)):
		if not l.sauts.has(piste[i]) or not h.is_on_floor():
			continue
		var distance2 := p.distance_squared_to(l.points[piste[i]])
		if distance2<4.85:
			appel = 2 if Input.is_action_pressed(&"courir") else 3
		elif distance2<30 and not Input.is_action_pressed(&"courir"):
			appel = 1
	if appel!=indication:
		indication = appel
		elan.emit(appel)
	var distance := p.distance_to(l.points[piste[passage+1]])
	if distance<derniere_distance-.25:
		temps = 0
		derniere_distance = distance
	var sol := minf(l.points[piste[passage]].y,l.points[piste[passage+1]].y)
	if p.y<sol-2.1 or distance>24 or temps>45:
		tomber()
		return
	if parti and not abandon and delai<=0 and encourage<etape.encouragements.size():
		parole.emit(etape.guide,etape.encouragements[encourage])
		encourage += 1
		delai = 5.0
