extends RefCounted
## Petites pièces fixées au vêtement, dans le patron et dans ses plis.
const Ordre:=preload("res://corps/couture/ordre.gd")
const C:=Ordre.Couche

static func reprendre(a: Array,formes: Array,carte: PackedVector2Array,port: String) -> void:
	var p: PackedVector3Array=a[0].duplicate()
	var uv: PackedVector2Array=a[4]
	var col:=Ordre.Coupons.encolure(a)
	var premier: int=col.keys().min() if not col.is_empty() else 0
	var epaules:=PackedInt32Array()
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var pieces:=PackedInt32Array()
	var ids:=PackedInt32Array()
	pieces.resize(p.size())
	var delta:=PackedVector3Array()
	delta.resize(p.size())
	var emmanchure:={}
	for i in p.size():
		if carte[i].x==C.TUNIQUE and carte[i].y!=0. and p[i].y>1.24:
			epaules.append(i)
			emmanchure[Vector3i((p[i]*10000.).round())]=true
	for i in p.size():
		var q:=p[i]
		var signe:=signf(q.x)
		if col.has(i):
			# Les lèvres du col recouvrent le bord du corsage. Une même
			# pondération par cercle évite les pointes lors du salut.
			var fil:=(i-premier)%5
			var cote:=smoothstep(.043,.106,absf(q.x))
			var cible:=q
			if fil<=1:
				cible.x=q.x*1.022
				cible.z=signf(q.z)*lerpf(.112,.097,smoothstep(.0,.08,q.z))*(1.-cote)+q.z*cote
				cible.y=1.437+.014*cote+fil*.007+.008*smoothstep(.0,.066,q.z)
			else:
				cible.x*=.93
				cible.y=1.486-.013*cote-(.009 if fil==4 else .0)
			delta[i]=cible-q
		elif carte[i].x==C.TUNIQUE and carte[i].y==0. and absf(q.x)>.12 and q.y>1.0:
			# Centrer sur le bras au repos, préserver l'emmanchure et le poignet.
			if emmanchure.has(Vector3i((q*10000.).round())): continue
			var axe:=lerpf(.205,.192,smoothstep(1.11,1.39,q.y))
			var ecart:=Vector3(q.x-signe*axe,0.,q.z-.008)
			var dose:=smoothstep(1.,1.074,q.y)*smoothstep(1.392,1.298,q.y)
			delta[i]=-ecart*dose*(.205+.044*sin((q.y-1.10)*135.))
		elif port=="cuir" and uv[i].x==0. and carte[i].x==C.PEAU and absf(q.x)>.063 and q.y>1.235 and os[4*i]==3 and poids[4*i]>.5:
			var voisin:=_voisin(p,epaules,q)
			if voisin<0: continue
			# La bretelle passe au-dessus du bras, y compris si le coude
			# est relevé. Reprendre le mouvement de la couture sous-jacente.
			var dos:=smoothstep(.064,.139,q.z)
			var but:=q
			but.z-=dos*lerpf(.015,.034,smoothstep(1.38,1.411,q.y))
			but.y-=smoothstep(1.43,1.502,q.y)*.012
			if q.y>1.396:
				_copier(os,poids,i,voisin)
				# Le dessus de l'épaule est en arrière de la clavicule.
				var sommet:=1.50+.041*smoothstep(-.044,.077,q.z)
				sommet-=.05*smoothstep(.096,.164,q.z)
				but.z+=.012*smoothstep(.084,.123,q.z)
				but.y=lerpf(but.y,sommet,smoothstep(1.418,1.50,q.y))
			delta[i]=but-q
		elif carte[i].x==C.CEINTURE and q.z<-.155 and q.y<.992 and (os[i*4+2] in [69,71] or os[i*4] in [69,71]):
			# Écourter les deux brins sur la taille. Même nœud et même
			# transport que la sangle, même quand les guides pivotent.
			var distance:=maxf(.0,.981-q.y)
			os[4*i]=1
			os[4*i+1]=2
			poids[4*i]=.56
			poids[4*i+1]=.44
			poids[4*i+2]=0.
			poids[4*i+3]=0.
			delta[i]=Vector3(0.,distance*.57,.009*smoothstep(.03,.13,distance))
			for s: Array in formes:
				var v: Vector3=s[0][i]
				var racine:=Vector3(-.059,.985,-.194)
				var bout:=q-racine
				var part:=smoothstep(.0,.125,distance)
				v.x=q.x
				v.z=maxf(v.z,q.z-.024-.032*part)
				v.y=lerpf(v.y,1.015+bout.y*.58,part)
				s[0][i]=v
		else: continue
		ids.append(i)
		pieces[i]=1
	a[10]=os
	a[11]=poids
	for s: Array in [a]+formes:
		var points: PackedVector3Array=s[0]
		for i in ids: points[i]+=delta[i]
		s[0]=points
		preload("res://corps/couture/outils/tombe.gd")._normales(s,a[12],pieces,ids)

static func _voisin(p: PackedVector3Array,choix: PackedInt32Array,q: Vector3) -> int:
	var id:=-1
	var d:=INF
	for i in choix:
		var ecart:=p[i].distance_squared_to(q)
		if ecart<d:
			d=ecart
			id=i
	return id

static func _copier(os: PackedInt32Array,p: PackedFloat32Array,i: int,j: int) -> void:
	for k in 4:
		os[4*i+k]=os[4*j+k]
		p[4*i+k]=p[4*j+k]

# Le pan de la coiffe qui s'enroule autour du cou appartient au portrait.
# Sous la mâchoire, passer progressivement de la tête aux clavicules.
static func coiffe(a: Array) -> void:
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	for i in p.size():
		if uv[i].y!=7. or uv[i].x!=5. or p[i].y>=1.587: continue
		var dose:=smoothstep(1.587,1.489,p[i].y)
		var q:=p[i]
		q.z+=.024*dose*smoothstep(-.032,-.098,q.z)
		# Les deux queues de la calotte restent du même côté du col.
		if q.z>.085 and q.y<1.547:
			q.z+=.051*smoothstep(1.547,1.445,q.y)
		q.y-=.022*dose*smoothstep(.04,-.045,q.z)
		p[i]=q
		os[4*i]=3
		os[4*i+1]=4
		os[4*i+2]=5
		poids[4*i]=.85*dose
		poids[4*i+1]=.15*dose
		poids[4*i+2]=1.-dose
		poids[4*i+3]=0.
	a[0]=p
	a[10]=os
	a[11]=poids
