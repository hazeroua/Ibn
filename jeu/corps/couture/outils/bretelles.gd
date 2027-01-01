extends RefCounted
## Rabattre les sangles et la bavette sur le corsage déjà cousu. La
## projection radiale passe en douceur du devant au sommet puis au dos.
## Conserver le triangle d'appui dans les plis et pour les quatre poids.
static func ajuster(a: Array,pieces: Array,os: PackedInt32Array,poids: PackedFloat32Array,zones: PackedInt32Array,ids: PackedInt32Array) -> void:
	var p: PackedVector3Array=a[0].duplicate()
	var uv: PackedVector2Array=a[4]
	var carte: PackedVector2Array=a[5]
	var index: PackedInt32Array=a[12]
	var corsage:=PackedInt32Array()
	for i in range(0,index.size(),3):
		var j:=index[i]
		if carte[j].x!=2. or uv[j].x<=0. or uv[j].y>.556 or p[j].y<.901: continue
		for k in 3: corsage.append(index[i+k])
	# Trouver les rubans qui vont de la poitrine à la taille, sans
	# confondre les accessoires bruns avec la lanière.
	var sangles:={}
	var debut:=-1
	var boite:=AABB()
	for i in p.size()+1:
		if i<p.size() and uv[i]==Vector2.ZERO and p[i].y>.967 and absf(p[i].x)>.059 and absf(p[i].x)<.17:
			if debut<0:
				debut=i
				boite=AABB(p[i],Vector3.ZERO)
			else: boite=boite.expand(p[i])
			continue
		if debut>=0 and boite.size.y>.45 and boite.size.z>.21:
			for j in range(debut,i): sangles[j]=(j-debut)%3
		debut=-1
	for i in p.size():
		var q:=p[i]
		var ruban:=sangles.has(i)
		if not ruban and not (carte[i].x==3. and q.y>1.113): continue
		var dose:=1.
		var marge:=.013
		if ruban:
			var avant:=smoothstep(-.044,-.15,q.z)
			q.x*=.88
			q.x+=signf(q.x)*.007*smoothstep(1.40,1.497,q.y)
			q.y-=.016*avant*smoothstep(1.40,1.315,q.y)
			marge=.002+.005*smoothstep(1.363,1.477,q.y)+.009*avant*smoothstep(1.403,1.335,q.y)
			# Le fil du milieu porte l'épaisseur. Rentrer les deux
			# lisières dans la laine dans le creux du dos.
			if sangles[i]!=1:
				marge-=.004*smoothstep(.068,.123,q.z)*smoothstep(1.49,1.36,q.y)
			dose=smoothstep(.980,1.034,q.y)
		else:
			dose=smoothstep(1.106,1.198,q.y)
			q.x*=.92
			marge+=.005*smoothstep(1.32,1.22,q.y)
		if dose<.001: continue
		var centre:=Vector3(q.x,minf(q.y,1.37),.009)
		var axe:=(q-centre).normalized()
		var depart:=(centre+axe*.34)*100.
		var fin:=centre*100.
		var best:=-1
		var dist:=INF
		var contact:=Vector3.ZERO
		for j in range(0,corsage.size(),3):
			var t: Variant=Geometry3D.segment_intersects_triangle(depart,fin,p[corsage[j]]*100.,p[corsage[j+1]]*100.,p[corsage[j+2]]*100.)
			if t==null: continue
			var d:=depart.distance_squared_to(t)
			if d<dist:
				dist=d
				contact=t*.01
				best=j
		if best<0: continue
		var x:=corsage[best]
		var y:=corsage[best+1]
		var z:=corsage[best+2]
		var abc:=Geometry3D.get_triangle_barycentric_coords(contact,p[x],p[y],p[z])
		if absf(abc.x+abc.y+abc.z-1.)>.01: continue
		for s: Array in pieces:
			var points: PackedVector3Array=s[0]
			var but:=points[x]*abc.x+points[y]*abc.y+points[z]*abc.z+axe*marge
			s[0][i]=points[i].lerp(but,dose)
		var total:={}
		var sources:=[x,y,z,i]
		for k in 4:
			var force: float=abc[k]*dose if k<3 else 1.-dose
			for r in 4:
				var pos: int=sources[k]*4+r
				var cle:=os[pos]
				total[cle]=total.get(cle,0.)+force*poids[pos]
		var ordre:=total.keys()
		ordre.sort_custom(func(b,c): return total[b]>total[c])
		var somme:=0.
		for k in 4:
			os[4*i+k]=ordre[k] if k<ordre.size() else 0
			poids[4*i+k]=total[ordre[k]] if k<ordre.size() else 0.
			somme+=poids[4*i+k]
		for k in 4: poids[4*i+k]/=somme
		ids.append(i)
		zones[i]=9
