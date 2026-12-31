extends RefCounted
## Inventaire topologique d'un niveau, partagé par toutes les poses.
## Un bouton peut tenir à un galon qui tient lui-même au vêtement.
## Le livre, les colliers et les fermoirs ont aussi leurs propres appuis.
class Ilot:
	var zone: int
	var faces := PackedInt32Array()
	var points := PackedInt32Array()
	var boite: AABB
	var ancre := Vector4i(-1,-1,-1,-1)
	var porteur := -1

	func ajouter(f: PackedInt32Array, j: int) -> void:
		faces.append(f[j])
		faces.append(f[j+1])
		faces.append(f[j+2])

	func fermer() -> void:
		var uniques := {}
		for i in faces:
			uniques[i] = true
		points = PackedInt32Array(uniques.keys())

	func placer(p: PackedVector3Array) -> void:
		var b := AABB(p[points[0]],Vector3.ZERO)
		for i in points:
			b = b.expand(p[i])
		boite = b

var _parents := PackedInt32Array()
var _appuis: Array[Ilot] = []
var _objets: Array[Ilot] = []
var _paumes := PackedInt32Array()
var _robe := PackedInt32Array()
var _dessous := PackedInt32Array()
var _mollets := PackedInt32Array()
var _pieds := PackedInt32Array()
var _ourlet := PackedInt32Array()

func _racine(i: int) -> int:
	while _parents[i]!=i:
		_parents[i] = _parents[_parents[i]]
		i = _parents[i]
	return i

func _init(a: Array, f: PackedInt32Array) -> void:
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var repos: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
	_parents.resize(pos.size())
	_parents.fill(-1)
	var brins := PackedInt32Array()
	var supports := {}
	var soudure := {}
	var mains := {}
	var jambes := {}
	var pieds := {}
	var bord := {}
	for j in range(0,f.size(),3):
		var i := f[j]
		var piece := roundi(uv[i].y)
		var genre := roundi(uv[i].x)
		var y := repos[4*i+1]
		if piece in [3,4,5,6,7,8,10] or (piece==0 and genre in [6,17]):
			brins.append(j)
			for k in range(j,j+3):
				var v := f[k]
				if _parents[v]<0:
					var cle := Vector3i((pos[v]*3000).round())
					_parents[v] = soudure.get(cle,v)
					soudure[cle] = v
				if v!=i:
					_parents[_racine(v)] = _racine(i)
			continue
		if piece==1 and y<1.13:
			for u in range(j,j+3):
				var v := f[u]
				if (repos[4*v+3]>.999 or repos[4*v+3]<-1.999) and repos[4*v+2]<.02:
					bord[v] = true
			_robe.append(i)
			_robe.append(f[j+1])
			_robe.append(f[j+2])
		if piece==9:
			if genre==5:
				_dessous.append(i)
				_dessous.append(f[j+1])
				_dessous.append(f[j+2])
			for u in range(j,j+3):
				var v := f[u]
				if repos[4*v+1]<.145:
					pieds[v] = true
				if roundi(uv[v].x)==16 and repos[4*v+1]>.37:
					jambes[v] = true
			continue
		if piece==0 and genre!=16:
			continue
		var os_porteur := os[4*i]
		if piece==0 and y<.90:
			for u in range(j,j+3):
				var v := f[u]
				var b := os[4*v]
				if (b>=12 and b<=27) or (b>=36 and b<=51):
					mains[v] = true
		var cle := piece*1000 + os_porteur
		if not supports.has(cle):
			supports[cle] = Ilot.new()
		supports[cle].ajouter(f,j)
	var fils := {}
	for j in brins:
		var id := _racine(f[j])
		if not fils.has(id):
			fils[id] = Ilot.new()
			fils[id].zone = roundi(uv[f[j]].y)
		fils[id].ajouter(f,j)
	_objets.assign(fils.values())
	_appuis.assign(supports.values())
	for ilot in _appuis+_objets:
		ilot.fermer()
	_paumes = PackedInt32Array(mains.keys())
	_mollets = PackedInt32Array(jambes.keys())
	_pieds = PackedInt32Array(pieds.keys())
	_ourlet = PackedInt32Array(bord.keys())

static func distance(q: Vector3,a: Vector3,b: Vector3,c: Vector3) -> float:
	var n := (b-a).cross(c-a)
	if n.length_squared()>1e-14 and n.dot((b-a).cross(q-a))>=0 and n.dot((c-b).cross(q-b))>=0 and n.dot((a-c).cross(q-c))>=0:
		return absf(n.normalized().dot(q-a))
	return minf(q.distance_to(Geometry3D.get_closest_point_to_segment(q,a,b)),minf(q.distance_to(Geometry3D.get_closest_point_to_segment(q,b,c)),q.distance_to(Geometry3D.get_closest_point_to_segment(q,c,a))))

static func proche(q: Vector3, f: PackedInt32Array, p: PackedVector3Array, seuil := 0.0, contact: Ilot = null, indice := -1) -> float:
	var ecart := 1.0
	for j in range(0,f.size(),3):
		var a := p[f[j]]
		var b := p[f[j+1]]
		var c := p[f[j+2]]
		var d := seuil if seuil>0 else ecart
		if minf(a.y,minf(b.y,c.y))>q.y+d or maxf(a.y,maxf(b.y,c.y))<q.y-d:
			continue
		if minf(a.x,minf(b.x,c.x))>q.x+d or maxf(a.x,maxf(b.x,c.x))<q.x-d:
			continue
		if minf(a.z,minf(b.z,c.z))>q.z+d or maxf(a.z,maxf(b.z,c.z))<q.z-d:
			continue
		ecart = minf(ecart,distance(q,a,b,c))
		if ecart<seuil:
			if contact:
				contact.ancre = Vector4i(indice,f[j],f[j+1],f[j+2])
			return ecart
	return ecart

func _lie(a: Ilot, b: Ilot, p: PackedVector3Array, ecart: float, contact: Ilot) -> bool:
	var boite := b.boite.grow(ecart)
	for i in a.points:
		if boite.has_point(p[i]) and proche(p[i],b.faces,p,ecart,contact,i)<ecart:
			return true
	return false

# Une longue arête de la boucle peut croiser un pan entre ses sommets.
func _traverse(a: Ilot, b: Ilot, p: PackedVector3Array, ecart: float) -> bool:
	for j in range(0,a.faces.size(),3):
		for k in 3:
			var u := p[a.faces[j+k]]
			var v := p[a.faces[j+(k+1)%3]]
			if u.distance_squared_to(v)<ecart*ecart:
				continue
			var boite := AABB(u,Vector3.ZERO).expand(v).grow(ecart)
			for i in range(0,b.faces.size(),3):
				var r := p[b.faces[i]]
				var s := p[b.faces[i+1]]
				var t := p[b.faces[i+2]]
				if not boite.intersects(AABB(r,Vector3.ZERO).expand(s).expand(t)):
					continue
				if Geometry3D.segment_intersects_triangle(u,v,r,s,t)!=null:
					return true
				for l in 3:
					var contact := Geometry3D.get_closest_points_between_segments(u,v,p[b.faces[i+l]],p[b.faces[i+(l+1)%3]])
					if contact[0].distance_squared_to(contact[1])<ecart*ecart:
						return true
	return false

func isoles(p: PackedVector3Array, ecart: float) -> String:
	var fixes := _appuis.duplicate()
	var reste := _objets.duplicate()
	for ilot in fixes+reste:
		ilot.placer(p)
	var debut := 0
	while fixes.size()>debut and not reste.is_empty():
		var fin := fixes.size()
		for i in range(reste.size()-1,-1,-1):
			var a: Ilot = reste[i]
			var v := a.ancre
			if v.x>=0 and a.porteur>=debut and a.porteur<fin and distance(p[v.x],p[v.y],p[v.z],p[v.w])<ecart:
				fixes.append(a)
				reste.remove_at(i)
				continue
			var boite := a.boite.grow(ecart)
			for j in range(debut,fin):
				var b: Ilot = fixes[j]
				if boite.intersects(b.boite) and (_lie(a,b,p,ecart,a) or _lie(b,a,p,ecart,a)):
					a.porteur = j if j<_appuis.size() else -1
					fixes.append(a)
					reste.remove_at(i)
					break
		debut = fin
	var loin := ""
	for a in reste:
		var touche := false
		for b in fixes:
			if a.boite.grow(ecart).intersects(b.boite) and _traverse(a,b,p,ecart):
				touche = true
				break
		if touche:
			continue

		loin += "%d(%d)/" % [a.zone,a.points.size()]
	return loin

## Profondeur sous la surface supérieure du pan, en coordonnées du squelette.
func mains(p: PackedVector3Array, cote := 0.0) -> float:
	var pire := -1.0
	for j in range(0,_robe.size(),3):
		var a := p[_robe[j]]
		var b := p[_robe[j+1]]
		var c := p[_robe[j+2]]
		if minf(a.z,minf(b.z,c.z))>0.06:
			continue
		var haut := maxf(a.y,maxf(b.y,c.y))
		var gauche := minf(a.x,minf(b.x,c.x))
		var droite := maxf(a.x,maxf(b.x,c.x))
		for i in _paumes:
			var q := p[i]
			if q.x*cote<0 or q.x<gauche or q.x>droite or haut-q.y<=pire:
				continue
			var contact: Variant = Geometry3D.ray_intersects_triangle(q+Vector3.UP*.15,Vector3.DOWN,a,b,c)
			if contact!=null and contact.y-q.y>pire:
				pire = contact.y-q.y
	return pire
