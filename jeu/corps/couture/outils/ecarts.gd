extends RefCounted
## Distance minimale des sommets extérieurs aux triangles de la robe au repos.
const Ordre := preload("res://corps/couture/ordre.gd")
const C := Ordre.Couche

static func mesurer(nom: String,peau: ArrayMesh) -> void:
	var port: String=peau.get_meta("port")
	var a: Array=peau.get_meta("niveaux")[0].surface_get_arrays(0)
	var carte:=Ordre.lire(a,nom,port,0)
	var p: PackedVector3Array=a[0]
	var faces: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var robe:=PackedVector3Array()
	for i in range(0,faces.size(),3):
		var j:=faces[i]
		if carte[j].x!=C.TUNIQUE or carte[j].y==0 or p[j].y<.72: continue
		robe.append(p[j])
		robe.append(p[faces[i+1]])
		robe.append(p[faces[i+2]])
	for couche: int in [C.CEINTURE,C.CAPE]:
		if couche==C.CAPE and port not in ["ouvert","ferme"]: continue
		var distances:=PackedFloat32Array()
		for i in p.size():
			if carte[i].x!=couche: continue
			var q:=p[i]
			if couche==C.CEINTURE:
				if os[4*i]!=1 or absf(poids[4*i]-.56)>.004 or q.y<.939 or q.y>1.047: continue
			elif q.y<1.04 or q.y>1.49 or absf(q.x)>.19: continue
			var d:=INF
			for j in range(0,robe.size(),3):
				var u:=robe[j]
				if u.distance_squared_to(q)>.16: continue
				var v:=robe[j+1]
				var w:=robe[j+2]
				var n:=(v-u).cross(w-u).normalized()
				var h:=n.dot(q-u)
				if h*h>=d: continue
				if n.length_squared()>.9 and (v-u).cross(q-u).dot(n)>=0 and (w-v).cross(q-v).dot(n)>=0 and (u-w).cross(q-w).dot(n)>=0:
					d=h*h
				else:
					d=minf(d,q.distance_squared_to(Geometry3D.get_closest_point_to_segment(q,u,v)))
					d=minf(d,q.distance_squared_to(Geometry3D.get_closest_point_to_segment(q,v,w)))
					d=minf(d,q.distance_squared_to(Geometry3D.get_closest_point_to_segment(q,w,u)))
			distances.append(100*sqrt(d))
		if distances.size():
			distances.sort()
			print(nom," ",port," ",Ordre.NOMS[couche]," n=",distances.size()," médiane/max cm %.2f %.2f"%[distances[distances.size()>>1],distances[-1]])
