extends SceneTree
## Après le modelage du sol, sans refaire les tirages ni changer les chemins.
## node outils/godot.mjs script res://terre/outils/enraciner.gd
const DOSSIER := "res://terre/donnees/"


func _init() -> void:
	var semis := load(DOSSIER+"semis.res") as DonneesSemis
	var relief := load(DOSSIER+"relief.res") as DonneesRelief
	var nombre := ajuster(semis, relief)
	var erreur := OK
	if nombre:
		erreur = ResourceSaver.save(semis,DOSSIER+"semis.res",ResourceSaver.FLAG_COMPRESS)
	print(nombre," semis descendus, ",error_string(erreur))
	quit(0 if erreur == OK else 1)


## Tester les vrais sommets. Le centre de la boîte d'un arbre est souvent
## sous une branche latérale et non sous la souche, surtout en pente.
static func sommets(m: Mesh) -> PackedVector3Array:
	var points := PackedVector3Array()
	for i in m.get_surface_count():
		points.append_array(m.surface_get_arrays(i)[Mesh.ARRAY_VERTEX])
	var bas := 0
	for i in points.size():
		if points[i].y < points[bas].y:
			bas = i
	var premier := points[0]
	points[0] = points[bas]
	points[bas] = premier
	return points


static func ecart(t: Transform3D, points: PackedVector3Array, sol: DonneesRelief) -> float:
	var distance := INF
	for v in points:
		var p := t*v
		distance = minf(distance, p.y-sol.hauteur(p.x,p.z))
		if distance <= 0.03:
			break
	return distance


static func ajuster(semis: DonneesSemis, sol: DonneesRelief) -> int:
	var flore := load(DOSSIER+"flore.res") as DonneesFlore
	var corrections := {}
	for nom in semis.places:
		if not flore.formes.has(nom):
			continue # Les fleurs générées dans le jeu sont testées dans contacts.gd.
		var points := sommets(flore.formes[nom][0])
		var v: PackedFloat32Array = semis.places[nom]
		var nombre := 0
		for i in range(0,v.size(),12):
			var b := Basis(Vector3(v[i], v[i+4], v[i+8]), Vector3(v[i+1], v[i+5], v[i+9]), Vector3(v[i+2], v[i+6], v[i+10]))
			var o := Vector3(v[i+3],v[i+7],v[i+11])
			var d := ecart(Transform3D(b,o), points, sol)
			if d > .03:
				v[i+7] -= d+.012
				corrections[o] = v[i+7]
				nombre += 1
		if nombre:
			semis.places[nom] = v
			print(nom," ",nombre)
	for i in semis.troncs.size():
		var t := semis.troncs[i]
		var o := Vector3(t.x,t.y,t.z)
		if corrections.has(o):
			t.y = corrections[o]
			semis.troncs[i] = t
	return corrections.size()
