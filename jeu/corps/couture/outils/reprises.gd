extends RefCounted
## Mesure et retouche en atelier, sans lecture des sommets pendant le jeu.
const Tombe := preload("res://corps/couture/outils/tombe.gd")
const PROFILS := ["porteur","porteur_marche","paysan","boulanger","heros"]

# La ceinture conserve la coupe horizontale du mannequin de toile.py.
# Le bord est à 11 mm du corps, plus 9 mm de jeu et 8 mm de relief.
# Relever l'anneau intérieur de la lanière. Son dernier fil ferme la boucle.
static func tour(a: Array,niveau: int) -> Dictionary:
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var colonnes:=7 if niveau==0 else 4
	var tours: int=[26,26,18,12][niveau]
	for i in range(0,p.size()-tours*colonnes):
		if uv[i]!=Vector2.ZERO or absf(p[i].x)>.012 or p[i].y<.94 or p[i].y>1.01 or p[i].z<.05: continue
		if p[i].distance_to(p[i+(tours-1)*colonnes])>.0001: continue
		var boucle:=PackedVector3Array()
		for j in tours: boucle.append(p[i+j*colonnes])
		return {"debut":i, "boucle":boucle, "colonnes":colonnes}
	return {}

# Intersection à l'azimut du sommet. Renvoyer le rayon et la hauteur
# de l'attache, sans supposer une section circulaire ou symétrique.
static func repere(boucle: PackedVector3Array,q: Vector3) -> Vector2:
	var axe:=Vector2(q.x,q.z).normalized()
	for i in range(1,boucle.size()):
		var a:=boucle[i-1]
		var b:=boucle[i]
		var u:=Vector2(a.x,a.z)
		var v:=Vector2(b.x,b.z)
		var h:=axe.cross(u)
		var g:=axe.cross(v)
		if h*g>0. or absf(h-g)<.000001: continue
		var t:=h/(h-g)
		var r:=axe.dot(u.lerp(v,t))
		if r>0.: return Vector2(r,lerpf(a.y,b.y,t))
	return Vector2.ZERO

static func ajuster(a: Array,formes: Array,nom: String,_port: String,niveau: int) -> void:
	if nom not in PROFILS: return
	if nom in ["porteur","porteur_marche","boulanger"]:
		# La manche au repos doit donner au poignet la même place qu'assis.
		preload("res://corps/couture/outils/repassage.gd")._poignets(a,a[4],a[10])
	var ceinture:=tour(a,niveau)
	assert(not ceinture.is_empty(),nom+" sans contour de taille")
	var uv: PackedVector2Array=a[4]
	var rep: PackedVector3Array=a[0].duplicate()
	var zones:=PackedInt32Array()
	zones.resize(uv.size())
	var ids:=PackedInt32Array()
	var large:=0
	var bord:=-1
	var poche:={}
	if nom=="heros": poche=_reperer(a,niveau)
	for i in uv.size():
		var carte:=uv[i]*1024.
		var piece:=0
		if nom=="porteur" and carte==Vector2.ZERO and rep[i].y>1.41 and absf(rep[i].x)<.12 and a[10][4*i]==3:
			piece=6
		if carte.x<0: break
		if carte.x>0. and carte.x<574. and carte.y<570.:
			piece=1
			if i==0 or uv[i-1].y!=uv[i].y: large=0
			large+=1
			if carte.y>=564.: bord=i
		elif nom=="porteur" and carte.x>580. and carte.y<790.:
			piece=2
		elif nom=="heros":
			if niveau==0 and bord>=0 and i<=bord+2*large:
				piece=3
			if i>=poche.sangle and i<poche.fin:
				piece=4
			if carte.x>0 and Tombe.zone(carte) in [1,2,3]:
				piece=5
		if piece==0: continue
		zones[i]=piece
		ids.append(i)
	if nom=="heros": _partage(a,uv,zones)
	var tissus: Array=[a]+formes
	for k in tissus.size():
		var p: PackedVector3Array=tissus[k][0]
		for i in ids:
			var q:=rep[i]
			if zones[i]==1 or zones[i]==2:
				# Le bas porté sur les cuisses appartient à la forme de pose.
				if k in [1,2,3] and q.y<1.035: continue
				if k==4 and q.y>.78 and q.y<1.27:
					p[i]=_en_selle(p[i],q,ceinture.boucle)
				elif q.y>.96 and q.y<1.33:
					var v:=_cintrer(q,ceinture.boucle,zones[i]==2,nom)
					if zones[i]==2 and q.y<1.06:
						var u:=uv[i].y*1024.
						if (u>408. and u<414.) or u>780.:
							# La dernière ligne du gilet passe sous le lacet.
							var repere_bas:=repere(ceinture.boucle,q)
							v.y=repere_bas.y+.015
							v*=Vector3(1.,0.,1.)*((repere_bas.x-.006)/Vector2(v.x,v.z).length())+Vector3.UP
					var touche:=smoothstep(1.035,1.14,q.y) if k in [1,2,3] else 1.
					p[i]+=(v-q)*touche
			elif zones[i]==6:
				# Le col rapporté doit chevaucher la clavicule, même quand
				# l'épaule tourne sous la couture rigide du tour de cou.
				var bord_col:=smoothstep(.021,.071,absf(q.x))*smoothstep(.0,.034,-q.z)
				var plat:=1.-smoothstep(1.47,1.485,q.y)
				p[i].y-=.026*plat*bord_col
				p[i].z-=.016*plat*bord_col
			elif zones[i]==5:
				if q.y>1.17: p[i]+=_arrondi(q,uv[i]*1024.)
				if k==4: p[i]=_croupe(p[i],uv[i]*1024.)
		if nom=="porteur":
			_gilet(a,p,zones)
		if nom=="heros":
			if k in [0,5]: _ourlet(p,uv,zones)
			_sac(a,p,poche,niveau,k)
		tissus[k][0]=p
		Tombe._normales(tissus[k],a[12],zones,ids)

# Rapprocher le plastron de la tunique, de la clavicule au dernier
# bouton. Les mêmes angles de coupe s'appliquent aux deux côtés.
static func _gilet(a: Array,p: PackedVector3Array,zones: PackedInt32Array) -> void:
	var triangles:=PackedVector3Array()
	var index: PackedInt32Array=a[12]
	for i in p.size():
		if zones[i]!=1 or p[i].y<1.38 or absf(p[i].x)>.12: continue
		var cou:=smoothstep(.012,.065,-p[i].z)*(1.-smoothstep(.062,.12,absf(p[i].x)))
		p[i].y+=.024*cou*smoothstep(1.38,1.44,p[i].y)
		p[i].z-=.012*cou
	for j in range(0,index.size(),3):
		if zones[index[j]]!=1: continue
		for coin in 3: triangles.append(p[index[j+coin]]*100.)
	var tunique:=TriangleMesh.new()
	tunique.create_from_faces(triangles)
	for i in p.size():
		if zones[i]!=2: continue
		var point:=p[i]
		var galbe:=smoothstep(1.356,1.435,point.y)*smoothstep(.153,.202,absf(point.x))
		p[i].y+=.019*galbe
		p[i].x+=.007*signf(point.x)*galbe
		var poids:=smoothstep(1.088,1.21,point.y)*(1.-smoothstep(1.36,1.452,point.y))
		if poids<=0.: continue
		var axe:=Vector3(point.x,0.,point.z+.015).normalized()
		var centre:=Vector3(0.,point.y,-.015)
		var coup:=tunique.intersect_segment((centre+axe*.36)*100.,centre*100.)
		if not coup: continue
		var devant:=smoothstep(.035,.14,-point.z)
		var marge:=.017+.004*sin(12.*atan2(axe.z,axe.x))+.006*(1.-devant)
		var rayon:=centre.distance_to(point)
		var corrige:=centre.distance_to(coup.position*.01)+marge
		p[i]+=axe*clampf(corrige-rayon,-.065,.017)*poids

static func _cintrer(q: Vector3,boucle: PackedVector3Array,gilet: bool,nom: String) -> Vector3:
	var appui:=repere(boucle,q)
	var r:=Vector2(q.x,q.z).length()
	if r<.01 or appui.x==0.: return q
	var t:=q.y-appui.y-.019
	var angle:=atan2(q.z,q.x)
	# Repartir du contour sous le lien plutôt que du pli déjà amplifié.
	# La tête du pli est décalée de part et d'autre du point de serrage.
	var pli:=sin(11.*angle+t*19.)*.0038+.0023*cos(18.*angle-t*28.)
	var haut:=.052+.009*sin(angle*4.)+.005*cos(7.*angle)
	var retombe:=exp(-pow((t-haut)/.036,2.))
	var rayon:=appui.x-.017+.018*retombe+pli*smoothstep(-.02,.04,t)
	if gilet:
		rayon=appui.x+.006+.002*cos(9.*angle+5.*t)
	elif nom=="porteur":
		rayon-=.006
	if nom=="boulanger":
		# La taille suit ici un ventre véritable. La poitrine est en retrait.
		rayon-=.053*smoothstep(.018,.138,t)*smoothstep(.086,.26,-q.z)
	var force:=smoothstep(-.036,-.002,t)*(1.-smoothstep(.095,.307 if gilet else .218,t))
	if gilet:
		force=maxf(force,smoothstep(.006,.035,t)*(1.-smoothstep(.103,.355,t)))
		rayon+=.028*smoothstep(.11,.29,t)*smoothstep(.02,.11,q.z)
	# La tension se résorbe sous la poitrine. Conserver les plis du patron.
	var nouveau:=lerpf(r,rayon,force)
	var v:=q*Vector3(nouveau/r,1.,nouveau/r)
	if not gilet:
		v.y+=retombe*(.006*sin(6.*angle)+.004*pli/.006)
	return v

static func _en_selle(p: Vector3,q: Vector3,boucle: PackedVector3Array) -> Vector3:
	var appui:=repere(boucle,p)
	var r:=Vector2(p.x,p.z).length()
	if appui.x==0. or r<.02: return p
	# La boucle remonte avec le bas du ventre en selle. Sous la bande,
	# les deux lés se rencontrent une épaisseur de cuir plus à l'intérieur.
	var devant:=smoothstep(.016,.095,-p.z)
	var hauteur:=appui.y+.019+.018*devant
	var t:=p.y-hauteur
	var rayon:=appui.x+.017*devant-.017
	var azimut:=atan2(p.x,p.z)
	var pli:=.003*cos(9.*azimut-6.*t)
	rayon+=(.018+pli)*smoothstep(.018,.062,t)
	var influence:=smoothstep(.865,.956,q.y)*(1.-smoothstep(.073,.227,t))
	var cible:=lerpf(r,rayon,influence)
	var v:=p*Vector3(cible/r,1.,cible/r)
	# La nappe arrière repart à plat au-dessus de l'arçon.
	var appui_selle:=smoothstep(.027,.154,p.z)*smoothstep(.78,.89,q.y)*(1.-smoothstep(.905,.976,q.y))
	v.y+=.018*appui_selle
	return v

# Répartir progressivement la traction des deux jambes de part et d'autre
# du milieu du lé. Conserver la part de chaque hauteur de guide. Le repli
# intérieur porte les mêmes poids que le bord auquel il est cousu.
static func _partage(a: Array,uv: PackedVector2Array,zones: PackedInt32Array) -> void:
	var p: PackedVector3Array=a[0]
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var source:=-1
	var revers:=-1
	for i in uv.size():
		if zones[i]==3:
			if revers<0: revers=i
			var fil:=source+(i-revers)/2
			for j in 4:
				os[4*i+j]=os[4*fil+j]
				poids[4*i+j]=poids[4*fil+j]
			continue
		if zones[i]!=1 or uv[i].y*1024.<564.:
			source=-1
			revers=-1
			continue
		if source<0: source=i
		if absf(p[i].x)>.184: continue
		var guide:=69 if uv[i].x*1024.<290. else 73
		var court:=0.
		var libre:=true
		for j in range(4*i,4*i+4):
			if os[j]<guide or os[j]>guide+3: libre=false
			if os[j]%2: court+=poids[j]
		if not libre: continue
		var droite:=smoothstep(-.184,.184,p[i].x)
		for j in range(4*i,4*i+4):
			poids[j]=(droite if os[j]>=guide+2 else 1.-droite)*(court if os[j]%2 else 1.-court)
	a[10]=os
	a[11]=poids

# La lèvre intérieure reprend exactement le mouvement du bord recousu.
static func _ourlet(p: PackedVector3Array,uv: PackedVector2Array,zones: PackedInt32Array) -> void:
	var debut:=-1
	var source:=p.duplicate()
	for i in p.size():
		if zones[i]!=1 or uv[i].y*1024.<564.:
			if debut>=0:
				var largeur:=i-debut
				for j in range(debut,i):
					var delta:=Vector3.ZERO
					for pas in range(-2,3):
						var dose:=.375 if pas==0 else .25 if absi(pas)==1 else .0625
						delta+=(source[clampi(j+pas,debut,i-1)]-source[j])*dose
					var k:=i+2*(j-debut)
					var a:=float(j-debut)/(largeur-1)
					if j!=debut and j!=i-1: p[j]+=delta*Vector3(.34,1.,.51)
					p[j].y=lerpf(p[j].y,.19+.005*sin(4*PI*a),.57)
					if k+1<p.size() and zones[k]==3:
						p[k]=p[j]
						p[k+1]=p[j]+(source[k+1]-source[j]).limit_length(.004)
				debut=-1
		elif debut<0: debut=i

# Traverses de la besace déjà présentes à chaque distance. Les nombres
# correspondent aux pas de décimation de cuisson.py.
static func _reperer(a: Array,niveau: int) -> Dictionary:
	var uv: PackedVector2Array=a[4]
	var fin:=0
	while fin<uv.size() and Tombe.zone(uv[fin]*1024.)!=1: fin+=1
	fin-=int([36,14,10,0][niveau])
	var attache:=fin-(6 if niveau==0 else 4)
	var lignes: int=[9,5,4,3][niveau]
	var rabat:=attache-lignes*(11 if niveau==0 else 6)
	var sac:=rabat-lignes*(13 if niveau==0 else 7)
	var sangle:=sac-int([60,60,42,27][niveau])
	return {"sangle":sangle,"sac":sac,"rabat":rabat,"attache":attache,"fin":fin,"lignes":lignes}

# En selle le revers passe sous le coude. Le bord suit la cuisse
# jusqu'au troussequin, puis le reste du lé se déploie sur la croupe.
static func _croupe(p: Vector3,u: Vector2) -> Vector3:
	var z:=Tombe.zone(u)
	if z==Tombe.DOS: return p
	var v:=(u.y-(575.5 if z==Tombe.GAUCHE else 744.5))/(160. if z==Tombe.GAUCHE else 159.)
	var rabat:=smoothstep(.324,.482,v)*(1.-smoothstep(.652,.92,v))
	var bord:=1.-smoothstep(.06,1.,(u.x-399.5)/170.)
	p.z-=.173*bord*rabat
	p.x+=signf(p.x)*bord*(.063*smoothstep(.22,.38,v)*(1.-smoothstep(.41,.6,v))-.022*rabat)
	p.y-=.030*rabat*bord
	return p

static func _arrondi(q: Vector3,uv: Vector2) -> Vector3:
	var dos:=Tombe.zone(uv)==1
	var gauche:=Tombe.zone(uv)==2
	var v:=(uv.y-4.5)/605. if dos else (uv.y-(575.5 if gauche else 744.5))/(160. if gauche else 159.)
	v=roundf(v*52.)/52.
	var passage:=smoothstep(.096,.196,v)*(1.-smoothstep(.196,.327,v))
	var au_dos:=smoothstep(.015,.14,q.z)
	# Arrondir la couture puis laisser filer le lé vers le coude.
	var relache:=smoothstep(.162,.233,v)*(1.-smoothstep(.226,.329,v))
	var bord:=Vector3.ZERO
	if not dos:
		var u:=(uv.x-399.5)/170.
		var courbe:=sin(PI*clampf(u,0.,1.))*exp(-pow((v-.124)/.052,2.))
		bord=Vector3(signf(q.x)*.006,.010,-.014)*courbe
	return bord+(Vector3(0.,-.026,-.036)*passage+Vector3(0.,-.011,.016)*relache)*au_dos

static func _cuir(p: Vector3,selle: bool) -> Vector3:
	var q:=Vector3(.906*p.x+.063*p.y+.423*p.z,p.y-.064*p.x+.016*p.z,.423*p.x+.011*p.y-.906*p.z)
	if selle: return Vector3(.367,.722,-.104)+q.rotated(Vector3.UP,-.97)
	return Vector3(.191,.843,-.157)+q

static func _sac(a: Array,p: PackedVector3Array,s: Dictionary,niveau: int,k: int) -> void:
	var couleurs: PackedColorArray=a[3]
	var n: int=s.lignes
	# Reprendre la bandoulière sur le devant recintré dans chaque pose.
	var avant:=PackedVector3Array()
	var index: PackedInt32Array=a[12]
	for j in range(0,index.size(),3):
		var uv: Vector2=a[4][index[j]]*1024.
		if uv.x<1. or uv.x>289. or uv.y>570.: continue
		for coin in 3: avant.append(p[index[j+coin]]*100.)
	var robe:=TriangleMesh.new()
	robe.create_from_faces(avant)
	var m:=13 if niveau==0 else 7
	var brun:=Color("774329").srgb_to_linear()
	var face:=Color("925735").srgb_to_linear()
	var bas:=Color("46291c").srgb_to_linear()
	for i in range(s.sangle,s.fin):
		var q:=Vector3.ZERO
		var couleur:=brun
		if i<s.sac:
			var entre:=i-int(s.sangle)
			var v:=float(entre/3)/((int(s.sac)-int(s.sangle))/3-1)
			var u:=float(entre%3)-1.
			# Passer sous le rabat, la sangle ne doit pas traverser le fermoir.
			var vers:=_cuir(Vector3(.017*u,.086,.005),k==4)
			var depart:=Vector3(p[i].x,p[i].y,-.48)
			var touche:=robe.intersect_segment(depart*100.,(depart+Vector3.BACK*.48)*100.)
			if touche:
				var poids:=smoothstep(.97,1.10,p[i].y)*(1.-smoothstep(1.235,1.34,p[i].y))
				var z: float=touche.position.z*.01-.013-.002*(1.-absf(u))
				# La sangle tendue enjambe les creux entre deux plis.
				z=minf(z,-.152+.003*u)
				p[i].z=lerpf(p[i].z,z,poids)
			if k==4 and v>=.471:
				# Sur le cheval, la courroie descend entre les poignets,
				# passe sous la main des rênes, puis repose sur la cuisse.
				var t:=clampf((v-.471)/.529,0.,1.)
				var fil:=Vector3(0.,1.211,-.17).bezier_interpolate(
						Vector3(.05,.885,-.190),Vector3(.227,.905,-.298),vers,t)
				var cote:=Vector3(.017,.002,-.002).lerp(Vector3(.002,.016,-.003),smoothstep(.16,.625,t))
				p[i]=fil+cote*u*(1.-smoothstep(.75,1.,t))
				# Le fil inférieur contourne le volume extérieur de la cuisse.
				p[i].z-=.023*smoothstep(.48,.73,t)*(1.-smoothstep(.86,1.,t))
			else:
				var force:=smoothstep(.87,1.,v)
				p[i]=p[i].lerp(vers,force)
			continue
		elif i<s.rabat:
			var j:=i-int(s.sac)
			var t:=TAU*float(j%m)/(m-1)
			var v:=float(j/m)/(n-1)
			var h:=2.*v-1.
			var x:=signf(cos(t))*pow(absf(cos(t)),.69)
			var z:=signf(sin(t))*pow(absf(sin(t)),.69)
			var epais:=.043-.009*pow(h,4.)
			q=Vector3((.097-.015*pow(h,4.))*x,.096*h+.008*x*x,.002+epais*z)
			# Fermer les deux fonds par le retour du cuir, non par une lame.
			if j/m in [0,n-1]:
				q.z=.002
				q.y+=.008*x*x*(1.-v)-.019*x*x*v
			couleur=brun.lerp(bas,.2*absf(h)+.46*pow(absf(x),7.))
			if absf(x)>.98: couleur=face*.77
		elif i<s.attache:
			var j:=i-int(s.rabat)
			var largeur:=11 if niveau==0 else 6
			var u:=2.*float(j%largeur)/(largeur-1)-1.
			var r:=j/largeur
			var ligne:=r if niveau==0 else roundi(7.*r/(n-1))
			var y: float=[.082,.098,.101,.091,.062,.032,.002,-.016,-.016][ligne]
			var z: float=[.002,.009,.029,.045,.051,.054,.054,.052,.045][ligne]
			var x: float=[.072,.078,.081,.086,.090,.091,.090,.081,.081][ligne]
			var coin:=1.-smoothstep(-.015,.073,y)
			var rive:=pow(u,6.)
			q=Vector3(x*u,y+.023*u*u*coin-.006*rive,z-(.023*rive+.003*u*u)*smoothstep(.009,.051,z))
			couleur=face.lerp(brun,.21*u*u+.18*coin)
			if absf(u)>.99 or ligne==8: couleur=bas*.77
			elif ligne==7 or absf(u)>.79: couleur=face*1.13
		else:
			var largeur:=3 if niveau==0 else 2
			var j:=i-int(s.attache)
			var u:=2.*float(j%largeur)/(largeur-1)-1.
			var v:=float(j/largeur)
			q=Vector3(.013*u,.021-.068*v,.059-.010*v+.003*(1.-u*u))
			couleur=Color("ba8648").srgb_to_linear() if absf(u)<.01 else bas
		p[i]=_cuir(q,k==4)
		if k==0:
			# Le dessus neuf reçoit la lumière. Seuls les rentrés du cuir
			# restent à l'ombre, les deux bits de bain restent inchangés.
			var code:=roundi(couleurs[i].a*255.)&192
			var jour:=.53+.35*smoothstep(-.055,.052,q.z)
			if i<s.rabat and q.y>-.025: jour*=.7
			couleur.a=(code+roundi(jour*63.))/255.
			couleurs[i]=couleur
	if k==0: a[3]=couleurs
