extends RefCounted
## Chaque racine est interpolée sur un triangle du visage habillé.
## Les poils héritent de l'os et des quatre expressions de cette racine.
var pigment: Color
var hasard := RandomNumberGenerator.new()
var triangles := PackedInt32Array()
var patron := PackedVector2Array()
var points: PackedVector3Array
var normales: PackedVector3Array
var a: Array
var role: int
var c := PackedColorArray()
var p := PackedVector3Array()
var n := PackedVector3Array()
var os := PackedInt32Array()
var poids := PackedFloat32Array()
var uv := PackedVector2Array()
var ix := PackedInt32Array()
var expressions: Array[PackedByteArray] = [PackedByteArray(),PackedByteArray(),PackedByteArray()]
var types := PackedByteArray()
var sommets := PackedInt32Array()
var racines := PackedVector3Array()
var abc := Vector3i.ZERO
var parts := Vector3.ZERO
var racine := Vector3.ZERO
var dehors := Vector3.ZERO

func fabriquer(tableaux: Array,indice: int) -> ArrayMesh:
	a = tableaux
	role = indice
	hasard.seed = 1401+role
	points = a[Mesh.ARRAY_VERTEX]
	normales = a[Mesh.ARRAY_NORMAL]
	var q: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var mat: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	for i in points.size():
		patron.append(Vector2(q[i*4],q[i*4+1])*1000.)
	for k in range(0,indices.size(),3):
		var i := indices[k]
		if roundi(mat[i].x)!=16 or mat[i].y<.05 or q[i*4+2]>-.009: continue
		triangles.append_array(indices.slice(k,k+3))
	_joues()
	_traits()
	var b := []
	b.resize(Mesh.ARRAY_MAX)
	b[Mesh.ARRAY_VERTEX] = p
	b[Mesh.ARRAY_NORMAL] = n
	b[Mesh.ARRAY_COLOR] = c
	b[Mesh.ARRAY_TEX_UV] = uv
	b[Mesh.ARRAY_INDEX] = ix
	b[Mesh.ARRAY_BONES] = os
	b[Mesh.ARRAY_WEIGHTS] = poids
	for j in 3: b[Mesh.ARRAY_CUSTOM1+j] = expressions[j]
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,b)
	return m

func _implanter(x: float,y: float) -> bool:
	var t := Vector2(x,y)
	var z := -.013
	for k in range(0,triangles.size(),3):
		var i := triangles[k]
		var j := triangles[k+1]
		var l := triangles[k+2]
		var a0 := patron[i]
		var u := patron[j]-a0
		var v := patron[l]-a0
		var d := u.cross(v)
		if absf(d)<.0001: continue
		var b := (t-a0).cross(v)/d
		if b<0. or b>1.: continue
		var g := u.cross(t-a0)/d
		if g<0. or g+b>1.: continue
		var r := points[i]*(1.-b-g)+points[j]*b+points[l]*g
		if r.z>=z: continue
		z = r.z
		racine = r
		abc = Vector3i(i,j,l)
		parts = Vector3(1.-b-g,b,g)
		dehors = (normales[i]*parts.x+normales[j]*b+normales[l]*g).normalized()
	return z<-.013

func _r(a0: float,b: float) -> float:
	return hasard.randf_range(a0,b)

func _joues() -> void:
	var pleine := role==1
	var mince := role==2
	for couche in 3:
		var pas := 4.7 if couche==0 else (6.2 if couche==1 else 8.3)
		var x := -69.
		while x<69.:
			var u := absf(x)/69.
			var haut := 1556.+33.*smoothstep(.15,.64,u)+32.*smoothstep(.72,1.,u)
			haut -= (6. if not pleine else 0.)+(12. if mince else 0.)*sin(u*PI)
			var bas := 1532.+17.*u+22.*pow(u,5.)
			var y := haut+_r(-3.,3.)
			while y>bas:
				var rare := y>haut-4.
				var a0 := x+_r(-1.7,1.7)
				if (not mince or u<.42 or hasard.randf()<.46) and _implanter(a0,y):
					var long := (83. if pleine else (22. if mince else 25.))
					long *= lerpf(1.,.18,pow(u,1.6))*_r(.79,1.14)
					if rare: long *= .72
					if couche==2: long *= 1.15
					var t := Vector3(-a0*.0038+_r(-.22,.22),-1.,-.17+_r(-.11,.1))
					if y>1577.: t.x -= signf(a0)*.24
					var ep := (3.4+3.6*couche)*(1. if pleine else .78)
					var bande := hasard.randi_range(0,2)+2*couche
					if rare: bande = hasard.randi_range(5,7)
					_meche(t,long,_r(10.,17.),ep,bande,3 if absf(a0)>39. or y>1562. else 0)
				y -= pas*_r(.86,1.18)
			x += pas

func _traits() -> void:
	for s: float in [-1.,1.]:
		# Sous la lèvre, les premiers poils repartent vers l'avant
		# pour passer la bosse du menton. D'autres relient les commissures.
		for i in (27 if role!=2 else 14):
			var x := _r(0.,19.)
			var y := 1556.+_r(-2.,4.)-2.*smoothstep(5.,12.,x)
			if _implanter(x*s,y):
				_meche(Vector3(s*_r(-.1,.38),-1.,-.52),_r(15.,25.),_r(6.,10.),_r(3.,7.),hasard.randi_range(2,6),0)
		for i in (20 if role!=2 else 12):
			var x := _r(23.,31.)
			if _implanter(x*s,_r(1569.,1580.)):
				_meche(Vector3(s*.14,-1.,-.09),_r(14.,25.),_r(7.,11.),5.,hasard.randi_range(1,5),3)
		for i in 32:
			var t := (i%16+.33)/16.
			var x: float = s*(4.7+18.6*t)
			if _implanter(x,1586.-6.*t*t+_r(-1.7,1.7)):
				var l := (7.7+10.5*t*t)*_r(.82,1.16)
				_meche(Vector3(s*(.52+.26*t),-1.,.04),l,_r(5.2,7.4)+2.*t,1.9+i/16*1.7,hasard.randi_range(1,5),1)
		for i in 38:
			var t := (i%19)/19.
			var x: float = s*(13.9+38.5*t)
			var y := 1657.+5.*sin(PI*t)-2.*t
			if role==0: y += 4.*(t-.55)
			if _implanter(x,y+_r(-1.7,1.7)):
				var direction := dehors.cross(Vector3.UP).normalized()*s
				direction.y = .48-.99*t
				_meche(direction,_r(7.,11.),(8.7-3.*t)*_r(.75,1.17),1.2+i/19,hasard.randi_range(2,6),2)

func _meche(vers: Vector3,longueur: float,largeur: float,volume: float,bande: int,type: int) -> void:
	types.append(type)
	racines.append(parts)
	for i in 3: sommets.append(abc[i])
	var t := vers.normalized()
	var cote := dehors.cross(t).normalized().rotated(t,_r(-.58,.58))
	var courbe := _r(-.105,.105)
	var gris := pigment
	if type==2: gris = gris.darkened(.23)
	if type==1: gris = gris.darkened(.14)
	var ton := gris.srgb_to_linear()*_r(.51,1.29)
	var attaches: PackedInt32Array = a[Mesh.ARRAY_BONES]
	var influences: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
	# Même combinaison d'os que le point de peau, sur toute la mèche.
	var liens := {}
	for j in 3:
		for i in range(4*abc[j],4*abc[j]+4):
			if influences[i]==0.: continue
			var cle := attaches[i]
			liens[cle] = liens.get(cle,0.)+parts[j]*influences[i]
	var attaches_tri := liens.keys()
	attaches_tri.sort_custom(func(i,j): return liens[i]>liens[j])
	var total := 0.
	for i in mini(4,attaches_tri.size()): total += liens[attaches_tri[i]]
	var gestes := PackedByteArray()
	for canal in 3:
		var morph: PackedByteArray = a[Mesh.ARRAY_CUSTOM1+canal]
		for j in 4:
			var valeur := 0.
			for k in 3: valeur += parts[k]*morph[4*abc[k]+j]
			gestes.append(roundi(valeur))
	# Cinq sections. Contrôler aussi les bords, même les pointes
	# transparentes. Réserver la marge de taille du corps dans la tente.
	var plafond := [37.,18.5,9.3,27.8][type] as float
	if type==0 and role==1: plafond = 87.
	if type==0 and role==2: plafond = 28.
	var coin := type==3 and absf(racine.x)<.034 and racine.y>1.564
	if coin:
		volume *= .37
		t.x += .23*signf(racine.x)
	var debut := p.size()
	var avant := racine
	var arc := 0.
	for j in 5:
		var u := j*.25
		var relief := volume*(1.-pow(1.-u,4.))-.15+1.1*sin(PI*u)
		var chemin := racine+.001*(longueur*(u*t+cote*courbe*(sin(u*PI)+.17*sin(u*PI*3.)))+dehors*relief)
		if type!=2 and not coin:
			chemin += Vector3(0.,-.08*u*u,-.095*sin(PI*u*.81))*longueur*.001
		arc += chemin.distance_to(avant)
		avant = chemin
		var rayon := .0005*largeur*(.72+.28*sin(PI*u))*(1.-.91*smoothstep(.35,1.,u))
		for s: float in [-1.,1.]:
			p.append(chemin+cote*(rayon*s))
			n.append((dehors+.16*cote*s-t*.12).normalized())
			uv.append(Vector2((bande+.5+.486*s)/8.,u))
			c.append(Color(ton*(.39+.61*smoothstep(0.,.72,u)),1.))
			for k in 4:
				os.append(attaches_tri[k] if k<attaches_tri.size() else 0)
				poids.append(liens[attaches_tri[k]]/total if k<attaches_tri.size() else 0.)
			for canal in 3:
				for k in 4: expressions[canal].append(gestes[4*canal+k])
		if j>0:
			var fin := p.size()-1
			for i in [3,2,1,1,2,0]: ix.append(fin-i)
	var rapport := minf(1.,.001*plafond/arc)
	for i in range(debut,p.size()): p[i] = racine.lerp(p[i],rapport)
