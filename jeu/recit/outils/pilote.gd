extends RefCounted
## Le même manche que le joueur. Ni écriture de transformation ni impulsion physique.
const Lieux := preload("res://recit/lieux.gd")
var h: Heros
var lieux: Lieux
var chemin: Array[String]
var indice := 0
var duree := 0.0
var erreur := ""
var sauts := 0
var manquer := -1
var bavard := false
var elan := .18
var vitesse := true
var dernier := Vector3.ZERO
var avance := 0.0

func commencer(heros: Heros, l: Lieux, route: Array[String]) -> void:
	h = heros
	lieux = l
	chemin = route
	indice = 0
	duree = 0
	erreur = ""
	sauts = 0
	manquer = -1
	dernier = h.global_position
	avance = 0

const COMMANDES := [&"avancer",&"reculer",&"gauche",&"droite",&"courir",&"sauter"]

func relacher() -> void:
	for action in COMMANDES:
		Input.action_release(action)

func conduire(delta: float) -> bool:
	relacher()
	var p := h.global_position
	if dernier.distance_to(p) > .85 or h.secours.fondu > 0:
		erreur = "déplacement discontinu %s -> %s" % [dernier,p]
	dernier = p
	duree += delta
	avance += delta
	var nom := chemin[indice]
	var but := lieux.points[nom]
	var d := but-p
	d.y = 0
	var saut := lieux.sauts.has(nom)
	if avance > 15 or p.y < but.y-5 or not erreur.is_empty():
		erreur += " vers %s à %s vitesse %s" % [nom,p,h.velocity]
		return true
	var rayon := elan if saut else (.42 if vitesse else .29)
	if d.length() < rayon and absf(p.y-but.y)<1.1:
		if bavard:
			print(nom," ",p," v ",h.velocity)
		if saut:
			sauts += 1
			if sauts!=manquer:
				Input.action_press(&"sauter")
		indice += 1
		avance = 0
		if indice == chemin.size():
			return true
		d = lieux.points[chemin[indice]]-p
		d.y = 0
	var v := Vector3(h.velocity.x,0,h.velocity.z)
	var frein := d-v*.12
	if frein.dot(d)<0 or not h.is_on_floor() or lieux.sauts.has(chemin[indice]):
		frein = d
	var commande := frein.normalized().rotated(Vector3.UP,-h.camera.lacet)
	if vitesse:
		Input.action_press(&"courir")
	Input.action_press(&"droite" if commande.x>0 else &"gauche",absf(commande.x))
	Input.action_press(&"reculer" if commande.z>0 else &"avancer",absf(commande.z))
	return false
