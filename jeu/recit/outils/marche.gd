extends RefCounted
## Avancer au clavier dans le repère de la caméra.
const Pilote := preload("res://recit/outils/pilote.gd")
var h: Heros
var points := PackedVector3Array()
var indice := 0
var duree := 0.0
var vite := false
var erreur := ""
var arrivee := false

func commencer(heros: Heros, route: Array, rapide: bool) -> void:
	h = heros
	vite = rapide
	for q: Array in route:
		points.append(Vector3(q[0],0,q[1]))

func relacher() -> void:
	for a in Pilote.COMMANDES:
		Input.action_release(a)

func conduire(dt: float) -> bool:
	relacher()
	var p := h.global_position
	p.y = 0
	duree += dt
	var d := points[indice]-p
	if duree>16 or h.secours.fondu>0:
		erreur = "arrêt vers %s" % points[indice]
		return true
	if d.length()<(.55 if vite else .34):
		indice += 1
		duree = 0
		if indice==points.size():
			arrivee = true
			return true
		d = points[indice]-p
	var v := d.normalized().rotated(Vector3.UP,-h.camera.lacet)
	if vite: Input.action_press(&"courir")
	Input.action_press(&"droite" if v.x>0 else &"gauche",absf(v.x))
	Input.action_press(&"reculer" if v.z>0 else &"avancer",absf(v.z))
	return false
