extends RefCounted
## Mesurer la ceinture sur chaque forme cousue. Le pan tenu par le lien
## reçoit ses poids. Le surplus de toile blousse au-dessus de son bord.
const C:=preload("res://corps/couture/ordre.gd").Couche
const Tombe:=preload("res://corps/couture/outils/tombe.gd")

static func serrer(a: Array,formes: Array,carte: PackedVector2Array,aisance: float=0.) -> void:
	var p: PackedVector3Array=a[0].duplicate()
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var zone:=PackedInt32Array()
	zone.resize(p.size())
	var lien:=PackedInt32Array()
	var bord:=PackedInt32Array()
	for i in p.size():
		if carte[i].x==C.CEINTURE and os[4*i]==1 and absf(poids[i*4]-.56)<.004 and p[i].y>.939 and p[i].y<1.047:
			lien.append(i)
		elif carte[i].x==C.TUNIQUE and carte[i].y!=0 and p[i].y>.916 and p[i].y<1.069:
			bord.append(i)
			zone[i]=1
	if lien.size()<12: return
	# Arrêter la mesure au retour de la boucle dans le dos. Les brins et
	# le nœud sont des garnitures et non le rayon de la ceinture.
	for j in range(10,lien.size()):
		if p[lien[j]].distance_to(p[lien[0]])<.0005:
			lien.resize(j)
			break
	var passage:={}
	for i in bord:
		var azimut:=Vector2(p[i].x,p[i].z).normalized()
		var angle:=-1.
		var voisin:=-1
		for j in lien:
			var reste:=azimut.dot(Vector2(p[j].x,p[j].z).normalized())
			if reste<=angle: continue
			angle=reste
			voisin=j
		if voisin<0 or angle<.873: continue
		var rayon:=Vector2(p[voisin].x,p[voisin].z).length()
		var voisins:=PackedInt32Array()
		for j in lien:
			var direction:=Vector2(p[j].x,p[j].z)
			if absf(direction.length()-rayon)<.024 and direction.normalized().dot(azimut)>angle-.005:
				voisins.append(j)
		passage[i]=voisins
		if absf(p[i].y-.986)<.056:
			for k in 4:
				os[4*i+k]=os[4*voisin+k]
				poids[4*i+k]=poids[4*voisin+k]
	for s: Array in [a]+formes:
		var surface: PackedVector3Array=s[0]
		for i: int in passage:
			var v:=surface[i]
			var haut:=-INF
			var bas:=INF
			var rayon:=0.
			for j: int in passage[i]:
				var q:=surface[j]
				haut=maxf(haut,q.y)
				bas=minf(bas,q.y)
				rayon=maxf(rayon,Vector2(q.x,q.z).length())
			var longueur:=Vector2(v.x,v.z).length()
			var dose:=maxf(smoothstep(bas-.053,bas-.012,v.y)*smoothstep(haut+.060,haut+.017,v.y),smoothstep(.915,.936,p[i].y)*smoothstep(1.065,1.043,p[i].y))
			var marge:=.026+.017*smoothstep(.018,.062,v.z)
			# Sous une corde étroite, prévoir la surépaisseur du retour
			# de la tunique ample quand le buste se penche.
			marge+=aisance*smoothstep(-.042,-.104,v.z)
			if v.z>.0 and absf(v.x)<.087: marge-=.008
			var resserrer:=lerpf(1.,minf(1.,(rayon-marge)/maxf(longueur,.001)),dose)
			v.x*=resserrer
			v.z*=resserrer
			surface[i]=v
		s[0]=surface
		Tombe._normales(s,a[12],zone,bord)
	a[10]=os
	a[11]=poids
