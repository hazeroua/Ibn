extends RefCounted
## La fabrication de Tunis conserve les boîtes de chaque marche dans Murs.
## Indexer une fois par vue leurs arêtes supérieures, sans changer les rampes.
const CASE := 2.0
class Marche:
	var centre: Vector3
	var axes: Basis
	var demi: Vector3
var cases: Dictionary[Vector2i,Array] = {}
var decalage := Vector3.ZERO

func preparer(vue: Viewport) -> void:
	var trouves := vue.find_children("Murs","StaticBody3D",true,false)
	if trouves.is_empty():
		return
	var murs := trouves[0] as StaticBody3D
	for n in murs.get_children():
		var forme := n as CollisionShape3D
		if not forme or not forme.shape is BoxShape3D:
			continue
		var taille := (forme.shape as BoxShape3D).size
		if minf(taille.x,taille.z) > 0.85 or maxf(taille.x,taille.z) < 0.65 or taille.y < 0.04:
			continue
		var m := Marche.new()
		m.demi = taille * 0.5
		m.centre = forme.global_position + Vector3.UP*m.demi.y
		m.axes = forme.global_basis
		var rayon := m.demi.length() if taille.y < 1 else Vector2(m.demi.x,m.demi.z).length()
		for x in range(floori((m.centre.x-rayon)/CASE),1+floori((m.centre.x+rayon)/CASE)):
			for z in range(floori((m.centre.z-rayon)/CASE),1+floori((m.centre.z+rayon)/CASE)):
				var cle := Vector2i(x,z)
				if not cases.has(cle):
					cases[cle] = []
				cases[cle].append(m)

func dessus(p: Vector3) -> float:
	decalage = Vector3.ZERO
	var cle := Vector2i(floori(p.x/CASE),floori(p.z/CASE))
	if not cases.has(cle):
		return -INF
	var haut := -INF
	for m: Marche in cases[cle]:
		var q := (p-m.centre)*m.axes
		if absf(q.x)>m.demi.x or absf(q.z)>m.demi.z or q.y < -0.07 or q.y > 0.36:
			continue
		if m.centre.y <= haut:
			continue
		haut = m.centre.y
		var limite := (m.demi-Vector3(0.115,0,0.115)).maxf(0)
		decalage = m.axes*((q.clamp(-limite,limite)-q)*Vector3(1,0,1))
	return haut
