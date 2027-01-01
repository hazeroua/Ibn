extends RefCounted
## Commandes de marche et de monte du joueur, sans autre accès au cheval.
var h: Heros
var b: Barq
var points := PackedVector3Array()
var indice := 0
var duree := 0.0
var limite := 110.0
var lent := 0.0
var attente := 0.0
var dernier := Vector3.ZERO
var erreur := ""
var detail := false

func commencer(heros: Heros, route: Array) -> void:
	h = heros
	b = Monde.barq as Barq
	dernier = b.global_position
	for q: Array in route:
		points.append(Vector3(q[0],0,q[1]))
	detail = "--detail" in OS.get_cmdline_user_args()

func relacher() -> void:
	for action in [&"avancer",&"reculer",&"droite",&"gauche",&"courir",&"monter"]:
		Input.action_release(action)

func conduire(dt: float) -> bool:
	var p := b.global_position
	if p.distance_to(dernier)>.6 or h.secours.fondu>0 or h.monture!=b:
		erreur = "discontinuité ou descente"
		return true
	dernier = p
	p.y = 0
	duree += dt
	if b.velocity.length()<3: lent += dt
	attente = attente+dt if b.velocity.length()<.22 else 0
	if attente>3 or duree>limite:
		erreur = "arrêt à %s vers %d" % [p,indice]
		return true
	var d := points[indice]-p
	if d.length()<(1.0 if indice==points.size()-1 else 2.45):
		if detail: print(indice," ",p," ",snappedf(duree,.1)," s dont lent ",snappedf(lent,.1))
		indice += 1
		if indice>=points.size(): return true
		d = points[indice]-p
	var v := d.normalized().rotated(Vector3.UP,-h.camera.lacet)
	relacher()
	Input.action_press(&"droite" if v.x>0 else &"gauche",absf(v.x))
	Input.action_press(&"reculer" if v.z>0 else &"avancer",absf(v.z))
	Input.action_press(&"courir")
	return false
