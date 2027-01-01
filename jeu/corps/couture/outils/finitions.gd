extends RefCounted
## Dernier essayage des panneaux cousus sur le mannequin. Les sommets,
## leurs UV et les plis de posture restent communs à tous les portraits.
const Tombe:=preload("res://corps/couture/outils/tombe.gd")
const Foulards:=preload("res://corps/couture/outils/foulards.gd")
const C:=preload("res://corps/couture/ordre.gd").Couche

static func appliquer(a: Array,formes: Array,port: String,niveau: int,bras: Vector3) -> void:
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var carte: PackedVector2Array=a[5]
	var zones:=PackedInt32Array()
	zones.resize(p.size())
	var ids:=PackedInt32Array()
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var pieces: Array=[a]+formes
	if port=="cavalier": _cavalier(pieces,uv,zones,ids,niveau)
	if port=="ferme":
		_manteau(pieces,uv,os,poids,zones,ids,niveau)
	if port=="gilet":
		_gilet(pieces,uv,carte,os,poids,zones,ids)
	if port in ["ferme","gilet"]:
		_manches(pieces,uv,os,poids,zones,ids,niveau,bras,port)
	if port in ["cuir","tablier"]:
		# La bavette est soulevée par la cuisse, pas projetée devant
		# le tibia. Rentrer le bas vers la retombée de la robe, en
		# laissant intacts les plis cousus du banc et du giron.
		var ampleur:=.0
		for i in uv.size():
			if carte[i].x==3. and uv[i].y>.73: ampleur=maxf(ampleur,-p[i].z)
		var long:=smoothstep(.23,.268,ampleur)
		for i in uv.size():
			if carte[i].x!=3. or p[i].y>.821: continue
			var retombe:=smoothstep(.711+.11*long,.393,p[i].y)
			var recul:=clampf(-p[i].z-.168,0.,.012+.077*long)
			p[i].z+=recul*retombe
			p[i].y+=(.044+.092*long)*retombe
			zones[i]=12
			ids.append(i)
		a[0]=p
	if port=="cuir":
		preload("res://corps/couture/outils/bretelles.gd").ajuster(a,pieces,os,poids,zones,ids)
	Foulards.col(a,pieces,os,poids,zones,ids)
	a[10]=os
	a[11]=poids
	if not ids.is_empty():
		for s: Array in pieces: Tombe._normales(s,a[12],zones,ids)

static func reprendre(p: ArrayMesh,nom: String) -> void:
	var appui:=PackedVector3Array()
	var niveaux: Array=p.get_meta("niveaux")
	for n in 4:
		var m: ArrayMesh=niveaux[n*2]
		var a:=m.surface_get_arrays(0)
		var formes:=m.surface_get_blend_shape_arrays(0)
		appliquer(a,formes,p.get_meta("port"),n,p.get_meta("bras",Vector3.ZERO))
		if n==0:
			if preload("res://corps/couture/outils/poignets.gd").coudre(a,formes)!=2:
				push_error("Poignet incomplet sur "+nom)
				return
			appui=Foulards.surface(a,[2.,4.,5.])
		if n>=2: Foulards.coiffe(a,appui,formes)
		var mat:=m.surface_get_material(0)
		m.clear_surfaces()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,formes)
		m.surface_set_material(0,mat)
		if not m.get_surface_count():
			push_error(nom)
			return
	for modele: ArrayMesh in [p]+Array(p.get_meta("variantes",[])):
		for copie: ArrayMesh in [modele,modele.get_meta("niveaux")[1]]:
			var visage:=copie.surface_get_arrays(0)
			var matiere:=copie.surface_get_material(0)
			Foulards.coiffe(visage,appui)
			copie.clear_surfaces()
			copie.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,visage,[],{},Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
			copie.surface_set_material(0,matiere)
	Tombe.decliner(p)

# Points de passage relevés sur la toile d'épaule, en millimètres.
# Les deux bords coïncident au sommet et sous le bras. Entre les deux,
# ils forment les deux lèvres distinctes d'une véritable emmanchure.
const EMP := [
	[0., Vector3(87,1516,7),Vector3(119,1514,-4),Vector3(175,1502,1),Vector3(204,1459,6), Vector3(0,1498,112),Vector3(97,1506,85),Vector3(161,1498,8),Vector3(204,1459,6)],
	[.038,Vector3(72,1476,-58),Vector3(104,1477,-72),Vector3(171,1451,-69),Vector3(191,1418,-61), Vector3(0,1469,136),Vector3(98,1473,122),Vector3(166,1456,72),Vector3(192,1416,74)],
	[.096,Vector3(37,1411,-122),Vector3(95,1414,-128),Vector3(144,1397,-106),Vector3(164,1368,-83), Vector3(0,1416,149),Vector3(81,1415,147),Vector3(149,1393,116),Vector3(171,1369,98)],
	[.135,Vector3(16,1357,-143),Vector3(77,1353,-149),Vector3(133,1342,-118),Vector3(144,1327,-80), Vector3(0,1355,146),Vector3(78,1357,149),Vector3(131,1342,122),Vector3(146,1328,98)],
	[.192,Vector3(12,1295,-151),Vector3(85,1294,-158),Vector3(153,1280,-127),Vector3(170,1265,-43), Vector3(0,1291,148),Vector3(73,1294,150),Vector3(157,1278,129),Vector3(171,1265,57)],
	[.231,Vector3(10,1246,-160),Vector3(90,1246,-160),Vector3(163,1232,-114),Vector3(169,1214,-21), Vector3(0,1244,150),Vector3(95,1245,151),Vector3(155,1231,116),Vector3(169,1214,37)],
	[.269,Vector3(12,1186,-161),Vector3(120,1184,-166),Vector3(163,1178,-103),Vector3(164,1178,8), Vector3(0,1187,154),Vector3(94,1187,155),Vector3(166,1179,120),Vector3(164,1178,8)],
	[.385,Vector3(16,1065,-172),Vector3(131,1065,-185),Vector3(175,1062,-106),Vector3(176,1061,8), Vector3(0,1064,172),Vector3(112,1066,173),Vector3(176,1062,130),Vector3(176,1061,8)],
	[.50,Vector3(23,945,-186),Vector3(137,945,-191),Vector3(186,945,-128),Vector3(189,945,8), Vector3(0,945,190),Vector3(113,945,190),Vector3(190,945,151),Vector3(189,945,8)],
	[.76,Vector3(39,697,-196),Vector3(152,690,-198),Vector3(210,690,-144),Vector3(218,690,14), Vector3(0,692,173),Vector3(115,691,172),Vector3(217,690,160),Vector3(218,690,14)],
	[1.,Vector3(79,459,-218),Vector3(204,455,-201),Vector3(244,467,-125),Vector3(248,464,11), Vector3(0,472,143),Vector3(132,468,144),Vector3(239,466,123),Vector3(248,464,11)]
]

static func _passage(u: float,v: float,dos: bool,signe: float) -> Vector3:
	var j:=1
	while j<EMP.size()-1 and EMP[j][0]<v: j+=1
	var t:=inverse_lerp(EMP[j-1][0],EMP[j][0],v)
	var k:=5 if dos else 1
	var pts:=PackedVector3Array()
	for i in range(k,k+4): pts.append(Vector3(EMP[j-1][i]).lerp(EMP[j][i],t)*.001)
	var q:=pts[0].bezier_interpolate(pts[1],pts[2],pts[3],u)
	# Le droit-fil s'ouvre en bas. Le pli s'éteint aux deux coutures.
	var pli:=sin(PI*u)*smoothstep(.097,.57,v)
	var ondulation:=sin(13.*u+.65*v+.47*signe)+.38*sin(23.*u-v)
	q.z+=pli*(.011+.012*v)*ondulation
	q.x+=pli*.012*sin(9.*u+v*1.6)
	if dos: q.z-=.037*smoothstep(.72,1.,v)*(1.-smoothstep(.72,1.,u))
	q.y+=pli*v*(.013*cos(12.*u+.38*signe)+.009*signe)
	q.x*=signe
	if dos and v<.038:
		var cote:=smoothstep(.0,.038,v)
		var sommet:=Vector3(.087,1.516,.007).bezier_interpolate(Vector3(.119,1.514,-.004),Vector3(.175,1.502,.001),Vector3(.204,1.459,.006),maxf(0.,(u-.30)/.70))
		sommet.x*=signe
		if u<.30: sommet=Vector3(signe*.087*u/.30,1.498+.018*u/.30,.112-.105*pow(u/.30,3.))
		q=q.lerp(sommet,1.-cote)
	return q

static func _copier(os: PackedInt32Array,poids: PackedFloat32Array,i: int,source: int) -> void:
	for k in 4:
		os[4*i+k]=os[4*source+k]
		poids[4*i+k]=poids[4*source+k]

static func _manteau(pieces: Array,uv: PackedVector2Array,os: PackedInt32Array,poids: PackedFloat32Array,zones: PackedInt32Array,ids: PackedInt32Array,niveau: int) -> void:
	var largeur:=0
	var dernier:=-1
	var base: PackedVector3Array=pieces[0][0].duplicate()
	for i in uv.size():
		var carte:=uv[i]*1024.
		var zone:=Tombe.zone(carte)
		if zone in [Tombe.DOS,Tombe.GAUCHE,Tombe.DROITE]:
			dernier=i
			if i==0 or uv[i-1].y!=uv[i].y: largeur=0
			largeur+=1
			var dos:=zone==Tombe.DOS
			var d:=(carte.x-580.5)/219.-1.
			var signe:=-1. if zone==Tombe.GAUCHE or (dos and d<0.) else 1.
			var u:=absf(d) if dos else (carte.x-399.5)/170.
			var v:=(carte.y-4.5)/605. if dos else (carte.y-(575.5 if signe<0 else 744.5))/(160. if signe<0 else 159.)
			v=roundf(v*52.)/52.
			var q:=_passage(u,v,dos,signe)
			if not dos: q.x-=signe*.009*smoothstep(.22,.04,v)*smoothstep(.0,.09,v)*(1.-u)
			if not dos: q.z-=.022*exp(-pow((v-.353)/.093,2.))*(1.-u)
			var epaule:=smoothstep(.078,.209,absf(q.x))*smoothstep(.172,.015,v)
			var poitrine:=smoothstep(.516,.205,v)
			var chute:=smoothstep(.705,1.,v)
			var flanc:=smoothstep(-.124,.124,q.x)
			var liaison:=smoothstep(.325,.694,v)
			if v<=.325:
				os[4*i]=3
				os[4*i+1]=8 if signe<0. else 32
				os[4*i+2]=9 if signe<0. else 33
				os[4*i+3]=1
				poids[4*i]=poitrine*(1.-epaule*.82)
				poids[4*i+1]=poitrine*epaule*.54
				poids[4*i+2]=poitrine*epaule*.28
				poids[4*i+3]=1.-poitrine
			else:
				for j in 4:
					os[4*i+j]=78+3*(j/2)+j%2
					poids[4*i+j]=(flanc if j>=2 else 1.-flanc)*(chute if j%2 else 1.-chute)
				if v<.70:
					os[4*i]=3
					os[4*i+1]=1
					os[4*i+2]=78
					os[4*i+3]=81
					poids[4*i]=poitrine
					poids[4*i+1]=(1.-poitrine)*(1.-liaison)*.945
					poids[4*i]+=(1.-poitrine)*(1.-liaison)*.055
					poids[4*i+2]=(1.-poitrine)*liaison*(1.-flanc)
					poids[4*i+3]=(1.-poitrine)*liaison*flanc
			for k in pieces.size():
				var s: Array=pieces[k]
				var pli:=smoothstep(.071,.189,v) if k==3 else (smoothstep(.23,.48,v) if k>0 else 0.)
				s[0][i]=q.lerp(s[0][i],pli)
		elif zone==Tombe.CAPUCHE or (carte==Vector2.ZERO and dernier>=0 and i>dernier+2*largeur and base[i].y>1.10):
			# Rabat cousu à la nuque. Rentrer les deux bords jusqu'au
			# contact du lé de dos en suivant la pente des omoplates.
			var q:=base[i]
			if zone==Tombe.CAPUCHE:
				var u:=(carte.x-580.5)/116.-1.
				var v:=(carte.y-618.5)/226.
				var creux:=1.-u*u
				var dose:=smoothstep(.0,.32,v)
				q.x=(.108+.012*dose-.101*v*v)*u-.011*v
				q.y=1.477-.292*v-.068*creux+.032*creux*v
				q.z=.044+.078*dose+(.136-.083*dose)*creux+.023*creux*dose
				q.z-=.026*smoothstep(.62,1.,v)+.007*sin(u*8.+v*4.)
			else:
				var couleur: Color=pieces[0][3][i]
				var ton: Color=pieces[0][3][dernier]
				pieces[0][3][i]=Color(ton.r*.58,ton.g*.58,ton.b*.58,(128.+roundf(couleur.a*255.))/255.)
				q.x*=.76
				q.z=lerpf(.088,.138,smoothstep(1.47,1.30,q.y))-.022*pow(q.x/.104,2.)
				q.y-=.03*smoothstep(1.42,1.496,q.y)
			os[4*i]=3
			for j in 4: poids[4*i+j]=1. if j==0 else 0.
			for s: Array in pieces: s[0][i]=q
		elif niveau==0 and dernier>=0 and i<=dernier+2*largeur and carte==Vector2.ZERO:
			var bord:=dernier-largeur+1+(i-dernier-1)/2
			_copier(os,poids,i,bord)
			for s: Array in pieces:
				s[0][i]=s[0][bord]+(base[i]-base[bord]).limit_length(.004)
		else: continue
		ids.append(i)
		zones[i]=1

static func _manches(pieces: Array,uv: PackedVector2Array,os: PackedInt32Array,poids: PackedFloat32Array,zones: PackedInt32Array,ids: PackedInt32Array,niveau: int,bras: Vector3,port: String) -> void:
	# Le droit-fil du coupon fournit les sections du bras, y compris
	# les deux copies de la couture sous la manche.
	var base: PackedVector3Array=pieces[0][0].duplicate()
	var largeur:=0
	var dernier:=-1
	var coude:=.176+bras.y
	var main:=.176+bras.z
	for i in uv.size():
		var carte:=uv[i]*1024.
		var q:=base[i]
		if carte.x>0. and carte.x<392. and carte.y>574. and carte.y<842.:
			dernier=i
			if i==0 or uv[i-1].y!=uv[i].y: largeur=0
			largeur+=1
			var signe:=signf(q.x)
			var u:=(carte.x-(4.5 if carte.x<196. else 201.5))/188.
			var a:=u*TAU
			var v:=(carte.y-575.5)/264.
			if v<.01: continue
			var h:=lerpf(1.355,1.109,minf(1.,v*2.))
			if v>.5: h=lerpf(1.109,.877,(v-.5)*2.)
			var poids_coude:=1.-smoothstep(.012,.099,absf(h-1.11))
			var phi:=a+.067*sin(14.*v+.5*signe)
			var pli:=sin(124.*(h-1.10)+1.62*cos(a)+signe*.41)
			var hauteur:=h+.009*cos(a)*poids_coude+.004*cos(2.*a+v*3.)
			var t:=smoothstep(.52,.99,v)
			var x:=lerpf(coude,main,t)
			var couloir:=(.031 if port=="ferme" else .014)*smoothstep(.18,.37,v)*(1.-smoothstep(.51,.96,v))
			x+=couloir
			var r:=.065-.010*smoothstep(.17,.43,v)-.012*t
			r+=poids_coude*(.0055*pli+.0021*sin(3.*a+19.*v))
			r+=.004*sin(3.*a+6.*v)*(1.-t)+.004*exp(-pow((v-.82)*13.,2.))
			var cible:=Vector3(signe*(x+cos(phi)*r),hauteur,.005-sin(phi)*r*1.03)
			var force:=smoothstep(.0,.278,v)
			for s: Array in pieces:
				var actuel: Vector3=s[0][i]
				s[0][i]=actuel.lerp(cible,force)
		elif niveau==0 and dernier>=0 and i<=dernier+3*largeur and carte==Vector2.ZERO:
			var j:=i-dernier-1
			var bord:=dernier-largeur+1+j/3
			_copier(os,poids,i,bord)
			for s: Array in pieces:
				var point: Vector3=s[0][bord]
				var axe:=Vector3(signf(point.x)*main,point.y,.005)
				if j%3==1: point=point.lerp(axe,.103)+Vector3.DOWN*.003
				if j%3==2: point=point.lerp(axe,.34)+Vector3.UP*.021
				s[0][i]=point
		else: continue
		ids.append(i)
		zones[i]=2

# Le gilet a deux devants, et une seule pente d'épaule commune au dos.
# Les trois premiers fils de chaque devant descendent dans l'encolure.
static func _gilet(pieces: Array,uv: PackedVector2Array,carte: PackedVector2Array,os: PackedInt32Array,poids: PackedFloat32Array,zones: PackedInt32Array,ids: PackedInt32Array) -> void:
	var p: PackedVector3Array=pieces[0][0].duplicate()
	for i in uv.size():
		if carte[i].x==2. and p[i].y>1.376 and uv[i].x>0.:
			var x:=absf(p[i].x)
			var sommet:=1.474-.035*pow(maxf(0.,x-.098)/.127,2.)
			var retrait:=maxf(0.,p[i].y-sommet)*smoothstep(.062,.102,x)*smoothstep(.258,.219,x)
			retrait+=.008*smoothstep(1.402,1.475,p[i].y)*smoothstep(.072,.12,x)*smoothstep(.235,.20,x)
			# Prolonger la pente au-delà de la bretelle. Les deux copies
			# de la tête de manche reçoivent la même courbure.
			var haut:=1.457-.055*pow(maxf(0.,x-.165)/.112,2.)
			haut-=.019*pow(minf(1.,absf(p[i].z)/.063),2.)
			var raccord:=smoothstep(.162,.221,x)*smoothstep(1.385,1.429,p[i].y)
			retrait=lerpf(retrait,p[i].y-haut,raccord)
			for s: Array in pieces: s[0][i].y-=retrait
			ids.append(i)
			zones[i]=4
		if carte[i].x!=C.GILET: continue
		var m:=uv[i]*1024.
		var q:=p[i]
		var signe:=signf(q.x)
		var dos:=m.y<415.
		var v:=(m.y-4.5)/406. if dos else (m.y-419.5)/365.
		if v>.53: continue
		var u:=absf((m.x-580.5)/219.-1.) if dos else (m.x-(802.5 if m.x>800. else 580.5))/(216. if m.x>800. else 213.)
		var t:=clampf((u-(.444444 if dos else .353))/(.555556 if dos else .647),0.,1.)
		# La grille des devants est plus serrée que celle du dos.
		# Conserver les mêmes longueurs d'arc sur les deux lèvres.
		if not dos and v<.003 and u>.34:
			t=roundf(t*5.)/5.
		var a:=Vector3(.103,1.498,-.009)
		var b:=Vector3(.15,1.491,-.01)
		var d:=Vector3(.189,1.487,-.003)
		var bord:=Vector3(.212,1.459,.006)
		var cible:=a.bezier_interpolate(b,d,bord,t)
		if u<(.443 if dos else .352):
			if dos:
				cible=Vector3(0.,1.489,.098).bezier_interpolate(Vector3(.047,1.49,.093),Vector3(.09,1.49,.081),a,2.25*u)
			else:
				cible=Vector3(.073,1.388,-.123).bezier_interpolate(Vector3(.09,1.407,-.118),Vector3(.104,1.491,-.066),a,u/.353)
		var premier:=Vector3(.093,1.472,-.068).lerp(Vector3(.20,1.437,-.063),t)
		var second:=Vector3(.083,1.408,-.113).lerp(Vector3(.185,1.388,-.081),t)
		if dos:
			premier=Vector3(.103,1.472,.074).lerp(Vector3(.201,1.425,.077),t)
			second=Vector3(.096,1.444,.111).lerp(Vector3(.182,1.39,.109),t)
		var cible1:=premier.lerp(second,clampf((v-.058)/.118,0.,1.))
		if v>.003:
			var pli:=q*Vector3(signe,1,1)
			pli.y+=.013
			pli.z+=.011 if dos else -.009
			var cote:=smoothstep(.20,.39,u)
			var fond:=cible1.lerp(pli,1.-cote)
			fond.x=lerpf(fond.x,.159,smoothstep(.15,.43,v)*smoothstep(.62,1.,u))
			cible=pli.lerp(fond,1.-smoothstep(.174,.42,v))
		cible.y+=(.005-.006*smoothstep(.128,.207,cible.x))*smoothstep(.18,.005,v)
		if not dos and v>.003 and v<.4:
			var bas:=smoothstep(.058,.176,v)
			var bordure:=Vector3(.058,1.353,-.144).lerp(Vector3(.092,1.441,-.10),clampf(u/.353,0.,1.))
			var dessous:=Vector3(.044,1.314,-.148).lerp(Vector3(.084,1.387,-.121),clampf(u/.353,0.,1.))
			cible=cible.lerp(bordure.lerp(dessous,bas),1.-smoothstep(.11,.38,u))
		if dos and v>.003:
			cible.y=minf(cible.y,1.487)
		if v<.003 and u>=(.443 if dos else .352): cible.z=0.
		if dos and v>.003 and v<.18:
			cible.z-=.026*smoothstep(.52,.12,u)
			cible.y-=.009*smoothstep(.38,.23,u)
		if v>.4 and u>.92:
			cible.z=.069 if dos else -.062
			cible.x=.159
		cible.x*=signe
		var bras:=smoothstep(.032,.211,absf(cible.x))*smoothstep(.45,.095,v)
		if v<.4:
			os[4*i]=3
			os[4*i+1]=8 if signe<0. else 32
			os[4*i+2]=9 if signe<0. else 33
			poids[4*i]=1.-.86*bras
			poids[4*i+1]=.41*bras
			poids[4*i+2]=.45*bras
			poids[4*i+3]=0.
		for s: Array in pieces:
			s[0][i]=cible if v<.18 else s[0][i]+cible-q
		ids.append(i)
		zones[i]=3

# Sur le cavalier les rangs de la robe et le rembord ont exactement le
# même décalage. Garder les formes du giron et le dégagement de l'étrier.
static func _cavalier(pieces: Array,uv: PackedVector2Array,zones: PackedInt32Array,ids: PackedInt32Array,niveau: int) -> void:
	var p: PackedVector3Array=pieces[0][0].duplicate()
	var largeur:=0
	var dernier:=-1
	var selle: Array=pieces[4]
	var assise: PackedVector3Array=selle[0].duplicate()
	for i in uv.size():
		var carte:=uv[i]*1024.
		var repere:=-1
		if carte.x>0. and carte.x<574. and carte.y<570.:
			if i==0 or uv[i-1].y!=uv[i].y: largeur=0
			largeur+=1
			if carte.y>=564.: dernier=i
			repere=i
		elif niveau==0 and dernier>=0 and i<=dernier+2*largeur and carte==Vector2.ZERO:
			repere=dernier-largeur+1+(i-dernier-1)/2
		if repere>=0:
			var q:=p[repere]
			if q.y>.614: continue
			var azimut:=atan2(q.x*.68,-q.z)
			var chute:=smoothstep(.607,.18,q.y)*smoothstep(.018,.119,absf(q.z))
			var dos:=uv[repere].x>.28
			var u:=(uv[repere].x*1024.-(292.5 if dos else 4.5))/279.
			var drape:=.022*cos(TAU*2.*u+.14)
			if dos: drape=.014*cos(TAU*2.*u+.14)+.008*cos(TAU*u+.14)
			var pli:=sin(6.*azimut+.31+1.9*q.y)+.39*sin(11.*azimut-1.6*q.y)
			var delta:=Vector3(q.x,0.,q.z).normalized()*chute*(.012+.018*pli)
			delta.y=smoothstep(.607,.18,q.y)*(drape-.008)
			pieces[0][0][i]+=delta
			if pieces.size()>5: pieces[5][0][i]+=delta
			zones[i]=10
			ids.append(i)
			continue
		var z:=Tombe.zone(carte)
		if z not in [Tombe.GAUCHE,Tombe.DROITE]: continue
		var v:=(carte.y-(575.5 if z==Tombe.GAUCHE else 744.5))/(160. if z==Tombe.GAUCHE else 159.)
		var u:=(carte.x-399.5)/170.
		if v<.21 or v>.81: continue
		# La lisière descend derrière le bras puis s'étale sur la croupe.
		# Raccorder deux arcs à tangente commune, sans pincer la taille.
		var q:=assise[i]
		var t:=clampf((v-.218)/.30,0.,1.)
		var lisiere:=bezier_interpolate(-.046,.173,.099,.085,t)
		if v>.518: lisiere=bezier_interpolate(.085,.071,.185,.294,(v-.518)/.292)
		var retombe:=smoothstep(.215,.32,v)*smoothstep(.81,.698,v)
		var dose:=retombe*(1.-smoothstep(.0,1.,u))
		q.z=lerpf(q.z,lisiere+.149*u,dose)
		q.x-=signf(q.x)*dose*(.024+.024*sin(t*PI))
		q.y+=.008*dose*sin((v-.23)*13.)
		selle[0][i]=q
		zones[i]=11
		ids.append(i)
