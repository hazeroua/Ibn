extends RefCounted
## Comme dans la branche « par mots » du récit, on peut toujours réessayer.
const Cercle := preload("res://recit/cercle.gd")
var c: Cercle
var r: Node
var duel: Dictionary
var preuves: Dictionary
var manche := 0
var ratees := 0
var essais := 0
var ordre := 0
var attente := 0.0
var etat := ""
var convaincus := 0
var reaction := 0.0
var tour := 0
var aide := false
var question := ""
var prises := PackedVector3Array()
var oriente := PackedFloat32Array()
var rire := false
var foyer := Vector3.ZERO
const CLES := ["eau","feux","hommes"]
const AUDITOIRE := ["auditeur7","auditeur5","petit","auditeur1","auditeur4","auditeur2","auditeur3","auditeur6","petite"]

func installer(recit: Node, mots: Dictionary) -> void:
	r = recit
	c = r.matin.cercle
	duel = preload("res://recit/lieux.gd").lire("duel")
	preuves = mots
	prises.resize(AUDITOIRE.size())
	oriente.resize(AUDITOIRE.size())

func commencer() -> void:
	c.gens.bousaid.poser("tribune")
	r._poser("orateur",0)
	c.montrer_ibn(true)
	manche = int(r.traces.get("manche",0))
	ratees = int(r.traces.get("ratees",0))
	essais = 0
	convaincus = manche*3
	for i in AUDITOIRE.size():
		var a := c.gens[AUDITOIRE[i]]
		prises[i] = a.global_position
		oriente[i] = a.rotation.y
	etat = "entree"
	if manche>0:
		_defi()
	else:
		r._converser(duel.entree)

func _defi() -> void:
	if manche==duel.manches.size():
		etat = "sortie"
		r._converser(duel.sortie)
		return
	var m: Dictionary = duel.manches[manche]
	var choix := []
	ordre = (ordre+2)%CLES.size()
	for i in 3:
		var cle: String = CLES[(ordre+i)%3]
		choix.append({"texte":preuves[cle],"preuve":cle})
	etat = "defi"
	aide = false
	question = m.mensonge
	attente = 2.15 if essais else 5.0
	r._converser([{"qui":"bousaid","texte":duel.relances[(ratees-1)%3] if essais else m.mensonge,
		"geste":"rire" if essais else "montrer","choix":choix}])

func repondre() -> void:
	var choix: String = r.ecran.encre.options[r.ecran.encre.selection].preuve
	var m: Dictionary = duel.manches[manche]
	if choix==m.juste:
		etat = "juste"
		convaincus = (manche+1)*3
		r._converser(m.foule)
	else:
		etat = "rate"
		ratees += 1
		essais += 1
		r.traces.ratees = ratees
		r.sauver()
		r._converser([{"qui":"bousaid","texte":m.rate[choix],"geste":"rire"},duel.rires[(ratees-1)%3]])

func suite() -> void:
	if etat=="sortie":
		r.traces[r.etape.idee] = 1
		r.traces["duel_rire" if ratees else "duel_net"] = 1
		r.traces.bousaid = 1
		r.traces.joute_finie = 1
		r.sauver()
		r.ligne = -1
		r.matin._carton(r.donnees.mission2.titre,r.donnees.intrigues[0].texte)
		return
	if etat=="juste":
		manche += 1
		essais = 0
		r.traces.manche = manche
		r.sauver()
	_defi()

func _sujet(nom: String) -> Node3D:
	if nom=="ibn": return c.h
	if nom=="rachid": return r.rachid
	return c.gens[nom]

func phrase(p: Dictionary) -> void:
	var acteur := _sujet(p.qui)
	var conteur := c.gens.bousaid
	var ibn := c.h.global_position
	var estrade := conteur.global_position
	var ecoute := ibn if acteur==conteur else estrade
	foyer = acteur.global_position+Vector3.UP*(.71 if p.qui in c.ENFANTS else 1.53)
	reaction = 0
	tour = 0
	rire = p.get("geste","")=="rire" or etat=="rate"
	for nom: String in ["ibn","bousaid","rachid"]:
		var a := _sujet(nom)
		var corps: CorpsAnime = a.corps
		var parle := a==acteur
		corps.poser(&"parler" if parle else &"ecouter")
		corps.exprimer(&"parole" if parle else &"repos")
		corps.regarder(ecoute+Vector3.UP*1.52 if parle else foyer)
		if a!=r.rachid:
			a.rotation.y = (-.69 if nom=="ibn" else .69) if etat!="defi" else (-.56 if nom=="ibn" else .24)
	if acteur==conteur:
		conteur.main.saluer("montrer" if not rire else "saluer",Vector3(-.48,.06,-1))
	if etat=="defi" and not aide:
		c.estrade(estrade.lerp(ibn,.42)+Vector3.UP*.26,38)
	elif acteur==conteur or acteur==c.h:
		var signe := -1.0 if acteur==conteur else 1.0
		c.mise.viser(foyer+Vector3(signe*1.29,.05,-2.14),foyer-Vector3.UP*.41,43,4,.79)
	else:
		var assis: bool = p.qui in c.ENFANTS
		if acteur!=r.rachid:
			acteur.corps.exprimer(&"parole")
			if not assis:
				acteur.corps.poser(&"parler")
			if p.get("geste","")=="montrer":
				acteur.main.saluer("montrer",Vector3(.28,.23,-1))
		if etat=="juste" and manche==2 and p.qui=="auditeur3":
			# Depuis le bord du tapis, voir le demi-cercle basculer.
			var tapis: Vector3 = r.lieux.points.conteur
			var milieu := c.gens.auditeur4.global_position
			c.mise.viser(tapis+Vector3(.34,1.24,-.21),milieu+Vector3(.62,1.13,-1),51,4,.93)
			return
		var approche := (ecoute-acteur.global_position).normalized()
		var camera := foyer+approche*(1.46 if assis else 1.91)+Vector3.UP*.21
		c.mise.viser(camera,foyer-Vector3.UP*(.19 if assis else .3),40,4,.74)

func pas(dt: float) -> void:
	reaction += dt
	if etat=="defi" and attente>0:
		attente -= dt
		if attente<=0:
			# L'indice est une vraie réplique. Conserver la sélection en cours.
			aide = not aide
			var p: Dictionary = r.dialogue[0]
			p.qui = "rachid" if aide else "bousaid"
			p.texte = duel.manches[manche].souffle[mini(1,essais)] if aide else question
			var encre: Node = r.ecran.encre
			encre.titre = r.donnees.personnages[p.qui].nom
			encre.texte = p.texte
			encre.composer()
			phrase(p)
			attente = 2.8 if aide else 0.0
	while tour<AUDITOIRE.size() and reaction>.08+tour*.101:
		var nom: String = AUDITOIRE[tour]
		var a := c.gens[nom]
		var suit := tour<convaincus
		tour += 1
		var cible := c.h.global_position if suit else c.gens.bousaid.global_position
		var axe := a.global_position-cible
		oriente[tour-1] = atan2(axe.x,axe.z)+(-.18 if suit else .18)
		if nom==r.dialogue[r.ligne].qui: continue
		a.corps.regarder(cible+Vector3.UP*1.47 if suit else foyer)
		if not nom in c.ENFANTS:
			a.corps.poser(&"ecouter")
			if etat=="juste" and suit and tour>convaincus-3:
				a.main.saluer("montrer",Vector3(.48,.16,-1))
		a.exprimer(&"sourire" if rire or suit else &"surprise")
	if reaction>1.8:
		r.rachid.rester(dt)
		return
	for i in tour:
		var id: String = AUDITOIRE[i]
		var voisin := c.gens[id]
		voisin.rotation.y = rotate_toward(voisin.rotation.y,oriente[i],dt*2.7)
		if i<convaincus and not id in c.ENFANTS:
			var but := prises[i]+Vector3(-.26,0,.13)
			voisin.global_position = voisin.global_position.move_toward(but,dt*.57)
	r.rachid.rester(dt)
