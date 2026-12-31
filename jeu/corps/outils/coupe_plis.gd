extends RefCounted
## Réintroduire les sommets nécessaires aux plis dans les grandes faces
## des niveaux lointains. Le même choix sert à toutes les flexions.
const Attaches := preload("res://corps/outils/attaches_plis.gd")
const Indices := preload("res://corps/indices_plis.gd")
var vertices := PackedInt32Array()
var base: PackedVector3Array
var zones: PackedVector2Array
var repos: PackedFloat32Array

func _init(a: Array, total: int) -> void:
	base = a[Mesh.ARRAY_VERTEX]
	zones = a[Mesh.ARRAY_TEX_UV]
	repos = a[Mesh.ARRAY_CUSTOM0]
	var presents := {}
	for i in a[Mesh.ARRAY_INDEX]:
		if roundi(zones[i].y)==1 and repos[4*i+1]<.98 and repos[4*i+1]>.40 and repos[4*i+2]<.015:
			presents[i] = true
	vertices = PackedInt32Array(presents.keys())
	for i in range(total,base.size()):
		vertices.append(i)

func _pan(f: PackedInt32Array) -> PackedInt32Array:
	var g := PackedInt32Array()
	for j in range(0,f.size(),3):
		if roundi(zones[f[j]].y)==1 and repos[4*f[j]+1]<1.13:
			g.append(f[j])
			g.append(f[j+1])
			g.append(f[j+2])
	return g

func _face(f: PackedInt32Array, v: int) -> int:
	var meilleur := .095
	var face := -1
	for j in range(0,f.size(),3):
		var i := f[j]
		if roundi(zones[i].y)!=1 or repos[4*i+1]>1.13:
			continue
		var d := Attaches.distance(base[v],base[i],base[f[j+1]],base[f[j+2]])
		if d<meilleur:
			meilleur = d
			face = j
	return face

func reprendre(f: PackedInt32Array, poses: Array[PackedVector3Array], appuis: Array[PackedVector3Array], seuil: float) -> PackedInt32Array:
	var limite := floori(f.size()/3.0*.02/2)
	var operations := PackedInt32Array()
	var pan := _pan(f)
	var reste: Array[Vector2i] = []
	for k in poses.size()-1:
		for i in appuis[k].size():
			if Attaches.proche(appuis[k][i],pan,poses[k],seuil)>seuil:
				reste.append(Vector2i(k,i))
	for tour in limite:
		if reste.is_empty():
			break
		var pire := seuil
		var k := -1
		var q: Vector3
		for e in reste:
			var cible := appuis[e.x][e.y]
			var d := Attaches.proche(cible,pan,poses[e.x])
			if d>pire:
				pire = d
				k = e.x
				q = cible
		if k<0:
			break
		var choix := -1
		var ecart := pire
		for i in vertices:
			var d := q.distance_to(poses[k][i])
			if d<ecart and not f.has(i):
				choix = i
				ecart = d
		if choix<0:
			break
		var j := _face(f,choix)
		if j<0:
			break
		Indices.ajouter(f,j,choix)
		operations.append(j)
		operations.append(choix)
		pan = _pan(f)
	return operations
