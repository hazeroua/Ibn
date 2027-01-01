extends RefCounted
## Attribution finale des guides après couture des tenues superposées.
const Ordre:=preload("res://corps/couture/ordre.gd")
const Giron:=preload("res://corps/couture/giron.gd")
const Coupe:=Ordre.Couche
const Tombe:=preload("res://corps/couture/outils/tombe.gd")

static func appliquer(a: Array,formes: Array,nom: String,port: String,niveau: int) -> void:
	var cartes:=Ordre.lire(a,nom,port,niveau)
	_reperer(a,cartes)
	a[5]=cartes
	preload("res://corps/couture/outils/taille.gd").serrer(a,formes,cartes,.005 if nom=="apprenti_atelier" else 0.)
	_dessus(a,formes,cartes,port,niveau)
	if nom not in Ordre.Coupons.COURTES: return
	preload("res://corps/couture/outils/ajustage.gd").reprendre(a,formes,cartes,port)
	var base: PackedVector3Array=a[0].duplicate()
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var pieces:=PackedInt32Array()
	var ids:=PackedInt32Array()
	pieces.resize(base.size())
	var liens:=PackedVector3Array()
	liens.resize(base.size())
	for i in base.size():
		var q:=base[i]
		var code:=int(cartes[i].x)
		var panneau:=code==Coupe.TABLIER or (code==Coupe.TUNIQUE and cartes[i].y!=0)
		if panneau and q.y<.936:
			# Les fils du centre cèdent aux deux cuisses. Les fils extérieurs
			# suivent le genou du même côté. La couture du flanc reste commune.
			var bas:=smoothstep(.943,.795,q.y)
			var droite:=smoothstep(-.097,.097,q.x)
			var part:=Vector3(1.-bas,bas*(1.-droite),bas*droite)
			liens[i]=part
			os[4*i]=1
			os[4*i+1]=69
			os[4*i+2]=71
			os[4*i+3]=0
			for j in 3: poids[4*i+j]=part[j]
			poids[4*i+3]=0.
		elif code!=Coupe.PANTALON:
			continue
		pieces[i]=code
		ids.append(i)
	a[10]=os
	a[11]=poids
	var surfaces: Array=[a]+formes
	for k in surfaces.size():
		var points: PackedVector3Array=surfaces[k][0]
		var gauche:=Giron.repere_pose(k-1,0) if k else Transform3D.IDENTITY
		var droite:=Giron.repere_pose(k-1,1) if k else Transform3D.IDENTITY
		for i in ids:
			var q:=base[i]
			var v:=points[i]
			var code:=pieces[i]
			if code==Coupe.PANTALON:
				# Le haut du seroual se comprime sous le pan. Garder les
				# fronces du genou sur la partie visible de chaque jambe.
				var dose:=smoothstep(.46,.656,q.y)
				var pivot:=Vector3(signf(q.x)*.09,v.y,0.)
				v=v.lerp(pivot,.36*dose)
				var pli:=smoothstep(.398,.496,q.y)*smoothstep(.639,.57,q.y)
				v=v.lerp(pivot,.118*pli)
				if k==3:
					v=v.lerp(pivot,(.25+.69*smoothstep(.54,.739,q.y))*smoothstep(.37,.45,q.y))
				if k==2:
					v=v.lerp(pivot,.186*smoothstep(.37,.45,q.y))
			elif k>0:
				if k==2 and niveau==3 and port in ["cuir","tablier"]:
					# Les grands triangles du dernier niveau tendent le giron
					# du côté de la jambe croisée. Garder le creux sous la paume.
					v.y-=.023*smoothstep(-.095,-.214,v.x)*smoothstep(.96,.75,q.y)
				if k==3 or k==2:
					# Les côtés d'un pli très fermé enveloppent la rotule.
					var dose:=smoothstep(.122,.169,absf(q.x))*smoothstep(.73,.585,q.y)
					v.x+=signf(q.x)*dose*(.028 if k==3 else .011)
				# Inverser le mélange des trois os, pas les trois inverses.
				var part:=liens[i]
				var axe:=Basis.IDENTITY
				for j in 3: axe[j]=axe[j]*part.x+gauche.basis[j]*part.y+droite.basis[j]*part.z
				v=axe.inverse()*(v-gauche.origin*part.y-droite.origin*part.z)
			else:
				var avant:=smoothstep(.01,.115,-q.z)
				var centre:=1.-smoothstep(.0,.099,absf(q.x))
				var bas:=smoothstep(.941,.642,q.y)
				v.z+=centre*bas*avant*.032
				if code==Coupe.TUNIQUE and cartes[i].y<0.:
					v.z-=.026*smoothstep(.09,.166,v.z)*smoothstep(.936,.76,q.y)
				if code==Coupe.TABLIER:
					v.z=minf(v.z,-.215+.05*smoothstep(.112,.25,absf(q.x)))
			if nom=="apprenti" and code==Coupe.TUNIQUE and k==0:
				v.y-=(.034 if cartes[i].y>0 else .058)*smoothstep(.8,.68,q.y)
			points[i]=v
		surfaces[k][0]=points
		Tombe._normales(surfaces[k],a[12],pieces,ids)
	a[5]=cartes
	if port in ["cuir","tablier"]:
		preload("res://corps/couture/outils/doublure.gd").coudre(a,formes,niveau,port=="cuir")

# Un point de flanc possède deux adresses dans l'atlas. La capsule doit
# déplacer les deux copies ensemble. La partie rentrée dans le lien reste
# guidée par la taille, même au moment où le torse rencontre le giron.
static func _reperer(a: Array,cartes: PackedVector2Array) -> void:
	var p: PackedVector3Array=a[0]
	var cote:={}
	for i in p.size():
		if cartes[i].x!=Coupe.TUNIQUE or cartes[i].y==0.: continue
		var point:=Vector3i((p[i]*10000.).round())
		if cartes[i].y>0:
			cote[point]=i
			if p[i].y>.947: cartes[i].y=.25
		elif p[i].y>.912:
			cartes[i].y=-.25
		elif cote.has(point):
			var id: int=cote[point]
			if cartes[id].y>=1.:
				cartes[i].y=-2.
				cartes[id].y=2.

# Un plastron, contrairement à un pan, est porté par le thorax.
# Reprendre la prise de la chemise voisine sur le haut du tablier.
static func _dessus(a: Array,formes: Array,cartes: PackedVector2Array,port: String,niveau: int) -> void:
	var p: PackedVector3Array=a[0].duplicate()
	var instances: Array=[a]+formes
	var zones:=PackedInt32Array()
	zones.resize(p.size())
	var ids:=PackedInt32Array()
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	for i in p.size():
		var q:=p[i]
		var code:=int(cartes[i].x)
		var deplacement:=Vector3.ZERO
		# La flexion du buste ferme le pli entre taille et poitrine.
		# Retirer l'épaisseur de la chemise sous le gilet ou le voile.
		if port in ["gilet","haik","voile","rejete"] and formes.size()>2 and q.z<-.042:
			var dose:=smoothstep(-.042,-.104,q.z)*smoothstep(1.002,1.049,q.y)*smoothstep(1.41,1.27,q.y)
			if code==Coupe.TUNIQUE and cartes[i].y>0:
				formes[2][0][i].z+=.119*dose
			elif code==Coupe.GILET or code==Coupe.CAPE:
				formes[2][0][i].z-=.075*dose
			if dose>0.:
				ids.append(i)
				zones[i]=1
		if code==Coupe.CEINTURE and port=="cavalier" and q.x>.049 and q.z<-.069 and not (os[4*i]==1 and absf(poids[i*4]-.56)<.004):
			# Faire pivoter la sacoche avec le bas de sa bandoulière.
			# Le poignet doit pouvoir balancer le long de la hanche.
			var angle:=.32*smoothstep(1.133,.944,q.y)
			var pivot:=Vector3(.0,q.y,0.)
			deplacement=pivot+Basis(Vector3.UP,angle)*(q-pivot)-q
		elif code==Coupe.TABLIER and q.y>.961:
			cartes[i].y=.25
			if port=="cuir" and niveau<2:
				deplacement.z=-.011*smoothstep(1.327,1.171,q.y)
				var haut:=smoothstep(1.015,1.395,q.y)
				os[4*i]=1
				os[4*i+1]=2
				os[4*i+2]=3
				poids[4*i]=.56*(1.-haut)
				poids[4*i+1]=.44*(1.-haut)
				poids[4*i+2]=haut
				poids[4*i+3]=0.
		elif code==Coupe.TUNIQUE and cartes[i].y>0 and q.y>1.015 and port in ["cuir","ouvert","ferme","rejete"]:
			deplacement.z=.019*smoothstep(1.355,1.144,q.y)*smoothstep(.179,.128,absf(q.x))
		elif port=="haik" and code==Coupe.TUNIQUE and cartes[i].y>0:
			deplacement.z=.026*smoothstep(1.0,1.10,q.y)*smoothstep(1.47,1.32,q.y)*smoothstep(.187,.112,absf(q.x))
		elif code==Coupe.CAPE and port=="haik" and q.z<-.098 and q.y>1.003 and q.y<=1.228:
			deplacement.z=-.022*smoothstep(1.004,1.09,q.y)
		elif code==Coupe.CAPE and port=="haik" and q.z<-.058 and q.y>1.228 and q.y<1.50:
			var part:=smoothstep(.225,.151,absf(q.x))*smoothstep(-.058,-.104,q.z)
			deplacement.z-=part*.015
			if os[4*i] in [9,33]:
				poids[4*i]*=1.-part
				var reste:=1.-poids[4*i]
				os[4*i+1]=3
				poids[4*i+1]=reste
				poids[4*i+2]=0.
				poids[4*i+3]=0.
		elif code==Coupe.CAPE and port in ["ouvert","ferme","rejete"] and q.z<-.078 and q.y>1.0 and q.y<1.28:
			var bas:=smoothstep(1.28,1.102,q.y)*smoothstep(.96,1.02,q.y)
			for s: Array in formes:
				var v: Vector3=s[0][i]
				v.z=lerpf(v.z,minf(v.z,(-.293 if port=="ferme" else -.24)+.12*smoothstep(.103,.302,absf(v.x))),bas)
				s[0][i]=v
		else: continue
		if not zones[i]: ids.append(i)
		zones[i]=1
		for s: Array in instances:
			s[0][i]+=deplacement
	for s: Array in instances: Tombe._normales(s,a[12],zones,ids)
	a[10]=os
	a[11]=poids
	a[5]=cartes
