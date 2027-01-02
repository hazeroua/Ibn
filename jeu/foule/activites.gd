extends RefCounted
## Chaque adresse porte ses outils, son horaire et sa partition. Le seul
## état transitoire est l'occupation du poste, oubliée dès le départ.
const B := preload("res://foule/donnees/boucles.gd")
const Etat := PassantFoule.Etat
const OUTILS := B.OUTILS
const MANUELS := [&"balayer",&"marteler"]
const SEUILS := [&"porter",&"trier",&"balai",&"pain"]
const CAMPAGNE := {&"puits":&"eau",&"meules":&"porter",&"four":&"pain",&"banc":&"repos",
	&"orge":&"trier",&"huile":&"trier",&"veille_four":&"pain",&"veille_cour":&"porter",
	&"repos":&"repos",&"ombre":&"repos",&"veille_maison":&"porter",&"ruelle":&"porter",
	&"conversation":&"trier"}

class Poste:
	var boucle: StringName
	var lignes: Array
	var objet: StringName
	var seconde := 0.0
	var ligne := -1
	var fini := false
	var cap := 0.0
	var texte := ""
	var cadence := 1.0

var foule: Foule
var postes: Dictionary[PlaceFoule,Array] = {}

func disposer(f: Foule) -> void:
	foule = f
	for pl in f.places:
		_inscrire(pl,pl.metier)
	for pl in f._quartiers.foyers:
		_inscrire(pl,&"")
	for lieu in f.hameaux.lieux:
		for poste in lieu.postes:
			if poste.chemin.is_empty():
				_inscrire(poste.place,CAMPAGNE.get(poste.options[&"nom"],&"trier"),true)

func _inscrire(pl: PlaceFoule, type: StringName, village := false) -> void:
	var liste: Array[Poste] = []
	var cle := hash(pl.centre)
	var principal := type
	if pl.role!=&"":
		principal=pl.role
	elif pl.vendeur:
		principal = OUTILS.get(type,Corps.GESTES.get(type,&"trier"))
		if principal==&"petrir" or (pl.assis[0] and principal in MANUELS):
			principal = &"pain" if type==&"pain" else &"trier"
	elif type==&"":
		if pl.spectateur and not pl.au_sol:
			principal = &"porter"
			# Les places de client sont déjà orientées vers l'étal.
			var vers := Vector3.FORWARD.rotated(Vector3.UP,pl.caps[0])
			for etal in foule.places:
				var d := etal.centre-pl.postes[0]
				if etal.vendeur and d.length_squared()<5.76 and d.normalized().dot(vers)>.88:
					if etal.metier==&"tissus" or etal.metier==&"tapis":
						principal = &"drap"
					break
		else:
			principal = SEUILS[cle%SEUILS.size()]
	if not pl.vendeur:
		pl.spectateur = true
	for i in pl.postes.size():
		var a := Poste.new()
		a.cap = pl.caps[i]
		var role := principal
		if pl.assis[i]:
			if not pl.vendeur:
				role = &"repos"
		elif i>0:
			role = &"porter" if role!=&"porter" else &"pain"
		a.boucle = role
		a.objet = B.ACCESSOIRES.get(role,role)
		if role==&"porter":
			a.objet = &"seau" if village else B.MARCHANDISES[(cle+i)%B.MARCHANDISES.size()]
		liste.append(a)
	postes[pl] = liste

func disponible(pl: PlaceFoule) -> bool:
	if pl.depot:
		# Hors de vue et loin, quelqu'un a ramassé l'objet abandonné.
		if pl.depot.visible and Monde.heros.global_position.distance_squared_to(pl.centre)>900. and not foule.protege(pl.depot.global_position):
			pl.depot.visible=false
		if pl.depot.visible: return false
		for g in foule.gens:
			if g.lien.solo.actif() and g.place and g.place.role==pl.role and g.poste.distance_squared_to(pl.centre)<100.:
				return false
	if not postes.has(pl):
		return true
	var a: Poste = postes[pl][0]
	if pl.vendeur:
		return Heure.heure>=7 and Heure.heure<19.6
	if pl.metier==&"marteler":
		return B.ouvert(Heure.heure,B.FORGE)
	if pl.metier==&"balai":
		return B.ouvert(Heure.heure,B.BALAI)
	if a.boucle==&"drap":
		return Heure.heure>=7 and Heure.heure<19.2
	return B.ouvert(Heure.heure,B.JOUR)

func occuper(p: PassantFoule, pl: PlaceFoule, i: int, arrive := false) -> void:
	if not postes.has(pl):
		return
	var a: Poste = postes[pl][i]
	var role := a.boucle
	if pl.role!=&"":
		if not arrive and (a.objet!=&"seau" or _disponible(p,a.objet)) and p.lien.solo.commencer(p,pl,a.objet):
			p.lien.tache=a
		else:
			if not arrive: p.geste.equiper(&"",&"libre")
			p.sans_but=true
		return
	if p.profil==&"apprenti" and not pl.vendeur and not p.assis and pl in foule._quartiers.foyers and i==0 and B.ouvert(Heure.heure,B.BALAI):
		role = &"balai"
	if role==&"balai" and (p.enfant or not B.ouvert(Heure.heure,B.BALAI)):
		role = &"porter"
	if role==&"eau" and not p.local and not B.ouvert(Heure.heure,B.EAU):
		role = &"trier"
	if p.enfant and role==&"porter":
		role = &"trier"
	var objet: StringName = a.objet if role==a.boucle else B.ACCESSOIRES[role]
	if role==&"porter":
		objet = choisir(p,objet)
		# Un portage ordinaire rejoint la circulation, sans dépose mimée.
		p.geste.equiper(&"",objet)
		p.geste.amorcer()
		a.fini=true
		p.lien.tache=a
		p.sans_but=not p.local
		return
	elif marchandise(objet) and not _disponible(p,objet):
		role = &"trier"
		objet = B.ACCESSOIRES[role]
	a.lignes = B.PAS[role]
	a.ligne = -1
	a.fini = false
	a.cadence = randf_range(.91,1.08)
	# Un arrivant commence au début. Hors champ on surprend la scène en cours.
	a.seconde = 0 if arrive else randf_range(0.0, float(a.lignes[-1][0])*.94)
	if Heure.heure>=19.2 and not p.local and not p.assis:
		a.seconde = float(a.lignes[-1][0])-randf_range(.2,2.4)
	if role==&"marteler":
		p.corps.travail = role
	p.lien.tache = a
	if role==&"marteler":
		p.geste.equiper(&"cuivres")
	else:
		p.geste.equiper(&"",objet)
	if role==&"balai":
		p.cap = a.cap+PI if pl.postes.size()>1 else a.cap
	if not arrive:
		p.rotation.y = p.cap
	avancer(p,0)
	if not arrive:
		p.geste.amorcer()

func avancer(p: PassantFoule, dt: float) -> void:
	var a: Poste = p.lien.tache
	if p.corps._etat in MANUELS and not p.geste.importance and not p.protege():
		p.poser(&"ecouter")
	if p.lien.solo.actif() or a.fini or p.protege() or p.s_ecarte() or p.corps.equilibre._impact>0 or p.lien.partenaire or p.geste.importance>=4:
		return
	a.seconde += dt*a.cadence
	if a.ligne>=0 and a.seconde < a.lignes[a.ligne+1][0]:
		return
	while a.ligne+1<a.lignes.size() and a.seconde>=a.lignes[a.ligne+1][0]:
		a.ligne+=1
	if a.ligne==a.lignes.size()-1:
		if p.etat!=Etat.VENDEUR and (p.local or a.boucle!=&"marteler"):
			a.fini = true
			p.sans_but = not p.local
			return
		a.seconde = 0
		a.ligne = 0
		a.cadence = randf_range(.91,1.08)
		if a.boucle==&"peser":
			a.lignes = B.PAS[&"mesurer"] if a.lignes==B.PAS[&"peser"] else B.PAS[&"peser"]
	var ligne: Array = a.lignes[a.ligne]
	var geste: StringName = ligne[1]
	var duree: float = ligne[2]/a.cadence
	var passe: float = (a.seconde-ligne[0])/a.cadence
	a.texte = ""
	if B.REPLIQUES.has(a.boucle):
		a.texte = B.REPLIQUES[a.boucle].get(ligne[0],"")
	if not p.assis:
		p.poser(&"ecouter")
	if p.geste.importance>0 or passe>duree:
		return
	var hauteur := .63 if p.assis else 1.04
	if geste==&"puiser" or geste==&"balayer":
		hauteur = .35
	if geste==&"souffler":
		hauteur += .48
	var cible := p.position-p.global_basis.z*.69+Vector3.UP*hauteur
	if p.assis and p.place.gens.size()>1 and (geste==&"souffler" or geste==&"examiner"):
		var voisin := p.place.gens[1] if p.place.gens[0]==p else p.place.gens[0]
		cible = voisin.tete()
	if p.geste.jouer(geste,duree,3,cible):
		if passe>.2:
			p.geste.temps = passe
		if geste in MANUELS:
			p.poser(geste)
	elif p.etat==Etat.VENDEUR and geste!=&"ranger" and p.geste._charge!=&"marteler":
		p.geste.jouer(&"ranger",minf(3.2,duree-passe),3,cible)
	elif p.distrait():
		p.voir(cible,minf(1.7,duree))

# L'attribution a lieu à la sortie de réserve. Un exemplaire par forme
# dans la réserve active, même si les porteurs se rapprochent par la suite.
static func marchandise(objet: StringName) -> bool:
	return objet==&"panier" or objet in B.MARCHANDISES

func _disponible(p: PassantFoule, objet: StringName) -> bool:
	var n := 1
	var charges := 0
	for g in foule.gens:
		if p==g or not g.visible or g.protege():
			continue
		n+=1
		if not g.geste._accessoire:
			continue
		if g.geste._charge==objet:
			return false
		if marchandise(g.geste._charge):
			charges+=1
	# Garder une marge pour les départs simultanés hors champ. Une charge
	# reste dans les mains même quand la rue se vide devant le joueur.
	return (charges+1)*4<=n-2

func choisir(p: PassantFoule, premier: StringName) -> StringName:
	if p.enfant:
		return &"paquet" if _disponible(p,&"paquet") else &"libre"
	if _disponible(p,premier):
		return premier
	var depart := maxi(0,B.MARCHANDISES.find(premier))
	for i in range(1,B.MARCHANDISES.size()):
		var nom: StringName = B.MARCHANDISES[(depart+i)%B.MARCHANDISES.size()]
		if _disponible(p,nom):
			return nom
	return &"libre"

func charger(p: PassantFoule, hasard: RandomNumberGenerator) -> void:
	var charge := &"libre"
	var chance := .29 if Heure.heure<11.8 else (.12 if Heure.heure>=19 else .18)
	if p.profil==&"porteur" or hasard.randf()<chance:
		charge = choisir(p,B.MARCHANDISES[hasard.randi()%B.MARCHANDISES.size()])
	elif p.profil==&"ancien" and hasard.randf()<.38 and _disponible(p,&"baton"):
		charge = &"baton"
	p.geste.equiper(&"",charge)
	p.geste.amorcer()
