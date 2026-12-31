extends RefCounted
## Mesurer la maille triangulée indépendamment de la formule qui l'habille.
var marge := 0.0
var creux := 0.0
var pente := 0.0
var cassure := 0.0
var ruban := 0.0
var brisure := 0.0

func _haut(x: float, z: float, f: PackedInt32Array, p: PackedVector3Array) -> float:
	var haut := 0.0
	var origine := Vector3(x,.48,z)
	for j in range(0,f.size(),3):
		var a := p[f[j]]
		var b := p[f[j+1]]
		var c := p[f[j+2]]
		if x<minf(a.x,minf(b.x,c.x)) or x>maxf(a.x,maxf(b.x,c.x)):
			continue
		if z<minf(a.z,minf(b.z,c.z)) or z>maxf(a.z,maxf(b.z,c.z)):
			continue
		var point: Variant = Geometry3D.ray_intersects_triangle(origine,Vector3.DOWN,a,b,c)
		if point!=null:
			haut = maxf(haut,point.y)
	return haut

func _ecart(q: Vector3, a: Vector3, b: Vector3, rayon: float) -> float:
	return q.distance_to(Geometry3D.get_closest_point_to_segment(q,a,b))-rayon

func mesurer(modele, p: PackedVector3Array, pose) -> void:
	var robe: PackedInt32Array = modele._robe
	var g: Vector3 = pose.g
	var d: Vector3 = pose.d
	var z := (g.z+d.z)*.5+.063
	var jg := _haut(.81*g.x,z,robe,p)
	var jd := _haut(.81*d.x,z,robe,p)
	var milieu := _haut(0.0,z,robe,p)
	creux = minf(jg,jd)-milieu if milieu>0 else -1.0
	for i in robe:
		var q := p[i]
		if q.z>pose.b.z or q.y>pose.b.y+.24:
			continue
		var cuisse := minf(_ecart(q,pose.h[0],g,.084),_ecart(q,pose.h[1],d,.084))
		var tibia := minf(_ecart(q,g,pose.pg,.069),_ecart(q,d,pose.pd,.069))
		marge = maxf(marge,minf(cuisse,tibia))

	# Coupe longitudinale sur les deux genoux. L'angle de la corde
	# et sa variation entre intervalles repèrent un dessus cassé.
	for genou: Vector3 in [g,d]:
		var precedent := 0.0
		var angle := 0.0
		for i in 5:
			var hauteur := _haut(.81*genou.x,genou.z+.141-.040*i,robe,p)
			if i>0:
				var a := atan((hauteur-precedent)/.040)
				pente = maxf(pente,absf(a))
				if i>1:
					cassure = maxf(cassure,absf(a-angle))
				angle = a
			precedent = hauteur

	# Portée du pan libre et longueur de ses coutures sur chaque îlot.
	# La ceinture peut être remplacée par un simple cordon.
	for piece in modele._objets:
		if piece.zone!=4:
			continue
		for i in piece.points:
			var q: Vector3 = p[i]-pose.b
			ruban = maxf(ruban,Vector2(q.x,q.z).length())
		var f: PackedInt32Array = piece.faces
		for j in range(0,f.size(),3):
			for k in 3:
				var u := p[f[j+k]]
				var v := p[f[j+(k+1)%3]]
				if minf(u.y,v.y)<pose.b.y+.075 and maxf(u.z,v.z)<pose.b.z-.165:
					# Le tour de ceinture reste horizontal. Mesurer
					# le déroulement du brin vers le bas et l'avant.
					brisure = maxf(brisure,Vector2(u.y-v.y,u.z-v.z).length())

func ligne() -> String:
	return ",%.2f,%.2f,%.2f,%.2f,%.2f,%.2f" % [marge*1000,creux*1000,rad_to_deg(pente),rad_to_deg(cassure),ruban*1000,brisure*1000]

func refus(niveau: int) -> bool:
	var pres := niveau<3
	if marge>.19 or ruban>.285 or brisure>.17:
		return true
	if creux < (.055 if pres else .015):
		return true
	return pente>deg_to_rad(52.0) or cassure>deg_to_rad(48.0)
