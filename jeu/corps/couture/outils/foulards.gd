extends RefCounted
## Le col reprend le bord réel du corsage. La partie libre de la coiffe
## est posée à l'import sur le dos et suit le thorax au salut.
const Coupons:=preload("res://corps/couture/outils/coupons.gd")
const Tombe:=preload("res://corps/couture/outils/tombe.gd")

# Conserver l'épaisseur des rubans, même si deux sommets se projettent
# sur le même triangle. Toutes les cotes sont celles du patron en mètres.
static func surface(a: Array,couches: Array) -> PackedVector3Array:
	var tri:=PackedVector3Array()
	var index: PackedInt32Array=a[12]
	var p: PackedVector3Array=a[0]
	var carte: PackedVector2Array=a[5]
	var uv: PackedVector2Array=a[4]
	for j in range(0,index.size(),3):
		var i:=index[j]
		if uv[i].x<=0. or carte[i].x not in couches or p[i].y<1.035: continue
		if carte[i].x==2. and uv[i].y*1024.>570.: continue
		for k in 3: tri.append(p[index[j+k]]*100.)
	return tri

static func relief(tri: PackedVector3Array,q: Vector3,dos: bool,defaut: float) -> float:
	var a:=q*100.
	a.z=38. if dos else -38.
	var b:=Vector3(a.x,a.y,0.)
	var z:=0.
	for i in range(0,tri.size(),3):
		var v: Variant=Geometry3D.segment_intersects_triangle(a,b,tri[i],tri[i+1],tri[i+2])
		if v!=null and absf(v.z)>absf(z): z=v.z
	return z*.01 if z!=0. else defaut

static func col(a: Array,pieces: Array,os: PackedInt32Array,poids: PackedFloat32Array,zones: PackedInt32Array,ids: PackedInt32Array) -> void:
	var uv: PackedVector2Array=a[4]
	var p: PackedVector3Array=a[0].duplicate()
	var collets:=Coupons.encolure(a)
	if collets.size()!=125: return
	var debut: int=collets.keys().min()
	var devant:=PackedInt32Array()
	var dos:=PackedInt32Array()
	for i in p.size():
		var carte:=uv[i]*1024.
		if carte.y<3. or carte.y>6.: continue
		if carte.x<289.: devant.append(i)
		elif carte.x<577.: dos.append(i)
	if devant.size() not in [15,19] or dos.size()!=devant.size(): return
	# 6 segments par demi-col, deux points par intervalle, 5 fils dans
	# l'épaisseur. La lèvre inférieure entre juste sous la couture.
	for i: int in collets:
		var j: int=(i-debut)/5
		var fil: int=(i-debut)%5
		var ligne:=devant if j<=12 else dos
		var x:=j if j<=12 else 24-j
		var centre:=ligne.size()/2
		var rayon:=3 if ligne.size()==19 else 2
		var colonne:=centre-rayon+float(rayon*x)/6.
		var gauche:=ligne[floori(colonne)]
		var droite:=ligne[ceili(colonne)]
		var fraction:=colonne-floorf(colonne)
		var couture:=p[gauche].lerp(p[droite],fraction)
		var radial:=Vector3(couture.x,0.,couture.z).normalized()
		var cote:=smoothstep(.043,.097,absf(couture.x))
		var haut:=Vector3(radial.x*.069,1.485+.012*cote,radial.z*.069)
		haut.z+=.009*smoothstep(-.06,.065,haut.z)
		var point:=couture-.003*radial+Vector3.DOWN*.006
		if fil==1: point=couture+.005*radial+Vector3.UP*.002
		if fil==2: point=haut+.004*radial
		if fil==3: point=haut
		if fil==4: point=haut-.004*radial+Vector3.DOWN*.011
		for s: Array in pieces:
			var bord: Vector3=s[0][gauche].lerp(s[0][droite],fraction)
			s[0][i]=point+(bord-couture)*(1. if fil<2 else .2)
		for k in 4:
			os[4*i+k]=os[4*gauche+k]
			poids[4*i+k]=poids[4*gauche+k]
		ids.append(i)
		zones[i]=7
	# Le petit parement vertical doit arriver au contact de l'encolure.
	var premier:=debut+125
	if premier+36>p.size(): return
	for i in range(premier,premier+36):
		if uv[i]!=Vector2.ZERO or absf(p[i].x)>.024 or p[i].y<1.145 or p[i].z>-.048: return
	var tri:=surface(a,[2.])
	for i in range(premier,premier+36):
		var q:=p[i]
		var d:=.005 if absf(q.x)<.009 else .001
		var dose:=smoothstep(1.397,1.446,q.y)
		q.y+=dose*(p[devant[devant.size()/2]].y-1.446+.005)
		q.z=relief(tri,q,false,p[devant[devant.size()/2]].z)-d
		for s: Array in pieces: s[0][i]=q
		ids.append(i)
		zones[i]=8

# Les portraits ont des décimations différentes. Isoler les coupons
# connexes de coiffe plutôt que de reconnaître des numéros de sommets.
static func coiffe(a: Array,appui: PackedVector3Array,formes: Array=[]) -> void:
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var index: PackedInt32Array=a[12]
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var pieces: Array=[a]+formes
	var voisin:={}
	var fusion:=not formes.is_empty()
	for i in range(0,index.size(),3):
		var cle:=uv[index[i]]
		if cle!=(Vector2(-1,0) if fusion else Vector2(5,7)): continue
		for k in 3:
			var j:=index[i+k]
			if not voisin.has(j): voisin[j]=[]
			voisin[j].append(index[i+(k+1)%3])
	var zones:=PackedInt32Array()
	var ids:=PackedInt32Array()
	zones.resize(p.size())
	while not voisin.is_empty():
		var debut: int=voisin.keys().back()
		var attente: Array[int]=[debut]
		var ilot:=PackedInt32Array()
		var boite:=AABB(p[debut],Vector3.ZERO)
		while not attente.is_empty():
			var i: int=attente.pop_back()
			if not voisin.has(i): continue
			for j: int in voisin[i]: attente.append(j)
			voisin.erase(i)
			ilot.append(i)
			boite=boite.expand(p[i])
		if boite.position.y>1.547 or boite.position.y<1.26: continue
		var pan:=boite.position.z>.056 and boite.end.y>1.55 and boite.end.z>.104
		var tour:=boite.end.y<1.54 and boite.end.z>.105 and boite.position.z<-.048
		var joues:=boite.position.y<1.45 and boite.end.y>1.63 and boite.end.z<.083
		if fusion and not pan: continue
		if not (pan or tour or joues): continue
		for i in ilot:
			var q:=p[i]
			if q.y>1.609: continue
			if pan:
				# Un nœud haut se termine au moins sur le premier pli
				# du dos. Un long pan se pose avant le creux des reins.
				var bas:=boite.position.y
				var but:=clampf(bas,1.388,1.421)
				q.y+=(but-bas)*smoothstep(1.575,bas,q.y)
			var contact:=smoothstep(1.589,1.49,q.y)
			var tete:=smoothstep(1.51,1.609,q.y)
			if pan:
				var court:=boite.end.y<1.62
				var descente:=smoothstep(1.569,1.466,q.y)
				q.x+=.014*descente*sin((q.y-1.33)*12.)
				var hauteur:=relief(appui,q,true,.106)
				var appret:=.008+.003*sin(67.*q.x+21.*q.y)
				var etoffe:=hauteur+appret
				if court:
					var crete:=relief(appui,Vector3(q.x,1.469,q.z),true,hauteur)
					etoffe=maxf(etoffe,crete+.010)+.005*smoothstep(1.399,1.468,q.y)
					if q.y>1.492: etoffe=lerpf(.104,etoffe,smoothstep(1.568,1.49,q.y))
				elif q.y>1.476: etoffe=lerpf(.094,etoffe,descente)
				else: etoffe-=.003*smoothstep(1.45,1.315,q.y)
				q.z=lerpf(q.z,etoffe,smoothstep(1.583,1.492,q.y))
			elif tour:
				q.x*=.8
				q.z=clampf(q.z*.79,-.087,.111)
				q.y=1.463+(q.y-1.452)*.545
			else:
				q.x*=1.-.12*contact
				q.y+=.014*contact
			for s: Array in pieces: s[0][i]=q
			os[4*i]=3
			os[4*i+1]=4
			os[4*i+2]=5
			poids[4*i]=contact
			poids[4*i+1]=maxf(0.,1.-contact-tete)
			poids[4*i+2]=minf(1.-contact,tete)
			poids[4*i+3]=0.
			zones[i]=1
			ids.append(i)
	if not ids.is_empty() and a[2]!=null:
		for s: Array in pieces: Tombe._normales(s,index,zones,ids)
	a[10]=os
	a[11]=poids
