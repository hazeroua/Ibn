extends RefCounted
## Finitions communes à toutes les distances avant la sauvegarde du vêtement.
const Tombe := preload("res://corps/couture/outils/tombe.gd")

static func ajuster(a: Array,formes: Array,nom: String,port: String,niveau: int) -> void:
	if nom=="heros": _cavalier(a,formes,niveau)
	preload("res://corps/couture/outils/coupons.gd").preparer(a,formes,nom,port,niveau)

# Repères de chaque lisière en mm. Les trois derniers points d'une ligne
# sont le bord devant et les deux tangentes du retour jusqu'à la couture.
const COL := [
	[0.,Vector3(88,1517,54),Vector3(0,1460,-89),Vector3(67,1467,-124),Vector3(108,1517,-28)],
	[.038,Vector3(146,1508,69),Vector3(0,1425,-104),Vector3(105,1442,-141),Vector3(153,1510,-37)],
	[5./52.,Vector3(205,1457,104),Vector3(0,1382,-121),Vector3(111,1407,-132),Vector3(250,1489,-27)],
	[.135,Vector3(225,1397,137),Vector3(127,1372,-112),Vector3(244,1363,-95),Vector3(302,1453,53)],
	[.192,Vector3(234,1334,170),Vector3(242,1344,-65),Vector3(295,1355,-48),Vector3(288,1380,127)],
	[.231,Vector3(235,1292,181),Vector3(278,1341,-20),Vector3(303,1331,35),Vector3(290,1336,134)],
	[.269,Vector3(236,1245,185),Vector3(288,1310,54),Vector3(303,1293,86),Vector3(286,1270,162)],
	[.327,Vector3(236,1179,193),Vector3(286,1215,130),Vector3(295,1206,159),Vector3(278,1192,183)],
	[.385,Vector3(240,1108,191),Vector3(286,1128,132),Vector3(282,1120,156),Vector3(284,1110,184)],
	[.55,Vector3(259,907,173),Vector3(296,926,105),Vector3(307,916,146),Vector3(294,904,164)],
	[.8,Vector3(279,614,122),Vector3(315,625,-14),Vector3(338,619,49),Vector3(311,613,116)],
	[1.,Vector3(290,369,64),Vector3(277,391,-110),Vector3(314,381,-54),Vector3(348,372,45)]
]

static func _coupe(u: float,v: float,dos: bool,signe: float) -> Vector3:
	var j := 1
	while j<COL.size()-1 and v>COL[j][0]: j+=1
	var t := inverse_lerp(COL[j-1][0],COL[j][0],v)
	var pts: Array[Vector3]=[]
	for i in range(1,5):
		pts.append(Vector3(COL[j-1][i]).lerp(COL[j][i],t)*.001)
	var q := pts[0]
	var bas := smoothstep(.28,.99,v)
	if dos:
		var cote := u*signe
		q.x*=u
		q.y+=(1.-u*u)*(.026*smoothstep(.04,.13,v)*(1.-v)+.008)
		var centre := .113+.074*smoothstep(.0,.208,v)-.087*bas
		q.z=lerpf(centre,q.z,u*u)
		var ample := .010+.021*bas
		var plis := sin(13.*cote+v*1.35)+.42*cos(23.*cote-v)
		q.z+=ample*plis*smoothstep(.01,.18,v)*(1.-pow(u,5.))
		q.z+=.039*bas*smoothstep(.102,.038,q.z)*(1.-u*u)
		q.y+=.011*bas*cos(13.*cote+.5)*(1.-u)
		q.x+=.011*bas*sin(12.*u)*(1.-u)
	else:
		q=pts[1].bezier_interpolate(pts[2],pts[3],pts[0],u)
		q.x+=sin(PI*u)*(.006+.011*bas)*cos(8.*u+3.*v)
		q.y+=.005*sin(PI*u)*sin(11.*u+3.*v)
		q.z-=.006*sin(PI*u)*sin(8.*u+v)
		q.y+=.044*smoothstep(.08,.159,v)*smoothstep(.0,.09,q.x)*(1.-smoothstep(.243,.324,v))*(1.-u)
		q.z-=.012*smoothstep(.042,.131,v)*smoothstep(.0,.09,q.x)*(1.-smoothstep(.15,.202,v))*(1.-u)
		var col := 1.-smoothstep(.0,.106,v)
		q.x*=1.-.182*col*(1.-u)
		q.z-=.007*col*(1.-u)
		q.y-=.004*col*(1.-u)
		q.y+=.006*col*sin(PI*u)
		if v<.102 and u<.001: q.x=0.
		q.y+=.009*sin(PI*u)*(1.+sin(11.*u+v*5.))*smoothstep(.0,.118,v)
		q.y-=.009*smoothstep(.092,.183,v)*smoothstep(.298,.219,v)*smoothstep(.25,.55,u)*(1.-smoothstep(.65,.98,u))
		q.y+=.004*sin(PI*u)*cos(7.*u+v*6.)*col
		# Le droit-fil appartient aux deux lés.
		q.x=lerpf(q.x,pts[0].x,smoothstep(.89,1.,u))
	q.x*=signe
	q.y+=.012*bas*q.x/.29
	return q

static func _cavalier(a: Array,formes: Array,niveau: int) -> void:
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var zones := PackedInt32Array()
	zones.resize(uv.size())
	var ids := PackedInt32Array()
	var base: PackedVector3Array=a[0].duplicate()
	var large := 0
	var couleurs: PackedColorArray=a[3]
	var dernier := -1
	for i in uv.size():
		var carte := uv[i]*1024.
		var zone := Tombe.zone(carte)
		if zone==Tombe.CAPUCHE:
			var r := (carte.x-580.5)/116.-1.
			var h := (carte.y-618.5)/226.
			var e := 1.-r*r
			var haut := smoothstep(0.,.29,h)
			var largeur := .101+.047*haut-.108*h*h
			var retombe := .254*h+.038*e
			base[i]=Vector3(r*largeur-.016*h,1.51-retombe,.089+.105*haut+.042*e+.006*cos(7.*r+2.*h)-.009*r*r-.026*h*h)
			var adhesion := smoothstep(.032,.19,retombe)
			var droite := smoothstep(-.116,.116,base[i].x)
			os[4*i]=3
			os[4*i+1]=77
			os[4*i+2]=80
			poids[4*i]=1.-adhesion
			poids[4*i+1]=adhesion*(1.-droite)
			poids[4*i+2]=adhesion*droite
			poids[4*i+3]=0.
			zones[i]=zone
			ids.append(i)
			continue
		if zone==0:
			if dernier<0 or carte.x!=0. or i-dernier>2*large: continue
			var bord := dernier-large+1+(i-dernier-1)/2
			base[i]=base[bord]+Vector3(0,.003,0)*((i-dernier-1)%2)
			for k in 4:
				os[4*i+k]=os[4*bord+k]
				poids[4*i+k]=poids[4*bord+k]
			zones[i]=zones[bord]
			ids.append(i)
			continue
		if dernier<0 and niveau<3:
			# La patte du patron devient une agrafe de bronze. Conserver
			# les rangées échantillonnées par cuisson.py aux trois distances.
			var lignes: int=[12,7,5][niveau]
			var fils := 3 if niveau==0 else 2
			for j in lignes*fils:
				var k := i-lignes*fils+j
				var pas := float(j/fils)/(lignes-1)
				var ligne := float(j%fils)/(fils-1)*2.-1.
				var fin := absf(2.*pas-1.)
				var rosace := exp(-pow(6.*(fin-.79),2.))
				var rayon := .0045+.011*rosace
				var relief := .004*(1.-absf(ligne))+.003*rosace
				base[k]=Vector3(.077*(pas-.5),1.409+rayon*ligne+.011*fin,-.118-.003*fin+.24*ligne*rayon-relief+.004*smoothstep(.86,1.,fin))
				var cuivre := Color("75412a").lerp(Color("d9a85d"),.37*rosace+.54*(1.-absf(ligne)))
				couleurs[k]=cuivre.srgb_to_linear()
				os[4*k]=3
				poids[4*k]=1.
				for b in range(1,4): poids[4*k+b]=0.
				zones[k]=5
				ids.append(k)
		dernier=i
		if uv[i-1].y!=uv[i].y: large=0
		large+=1
		ids.append(i)
		zones[i]=zone
		var dos := zone==Tombe.DOS
		var gauche := zone==Tombe.GAUCHE
		var u := (carte.x-580.5)/219.-1. if dos else (carte.x-399.5)/170.
		var signe := -1. if (dos and u<0.) or gauche else 1.
		var v := (carte.y-4.5)/605. if dos else (carte.y-(575.5 if gauche else 744.5))/(160. if gauche else 159.)
		v=roundf(v*52.)/52.
		var q := _coupe(absf(u),v,dos,signe)
		# Les cordes simplifiées sautent la rangée du deltoïde.
		if not dos and v>.12 and v<.26:
			q.y+=(.052 if niveau>0 else .030)*(1.-u)*smoothstep(.065,.19,absf(q.x))
			q.x+=signe*.015*sin(PI*u)
			q.y-=(.004 if niveau>0 else .025)*smoothstep(.19,.235,v)*(1.-u)*smoothstep(.18,.27,absf(q.x))
			q.x+=signe*.003*smoothstep(.14,.226,v)*sin(PI*u)
			q.x-=signe*.005*smoothstep(.18,.24,v)*(1.-smoothstep(.0,.32,u))
		base[i]=q
		var t := clampf((1.28-q.y)/.317,0,1)+clampf((.963-q.y)/.603,0,1)
		var part := smoothstep(.075,.183,v)
		if not dos: part*=maxf(smoothstep(-.1,.1,q.z),smoothstep(.157,.246,absf(q.x))*.72)
		var droite := smoothstep(-.121,.121,q.x)
		if t<=0.:
			# Le bord glisse sur le deltoïde avant de repartir vers le dos.
			var bras := 0. if dos else (.40 if niveau>0 else .60)*smoothstep(.096,.186,v)*(1.-smoothstep(.231,.303,v))*(1.-smoothstep(.03,.52,u))
			os[4*i]=3
			os[4*i+1]=77
			os[4*i+2]=80
			os[4*i+3]=9 if gauche else 33
			poids[4*i]=(1.-part)*(1.-bras)
			poids[4*i+1]=part*(1.-droite)*(1.-bras)
			poids[4*i+2]=part*droite*(1.-bras)
			poids[4*i+3]=bras
		else:
			var rang := mini(floori(t),1)
			var pas := t-rang
			for j in 4:
				os[4*i+j]=77+rang+3*(j/2)+j%2
				poids[4*i+j]=(droite if j>=2 else 1.-droite)*(pas if j%2 else 1.-pas)
	a[3]=couleurs
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	var toutes := [a]+formes
	for k in toutes.size():
		var surface: Array=toutes[k]
		var p: PackedVector3Array=surface[0]
		for i in ids:
			var q := base[i]
			if k in [2,3]:
				q=q.lerp(p[i],smoothstep(1.31,.98,q.y))
			if k==1:
				q.z+=.127*smoothstep(.91,.42,q.y)
				q.y+=.112*smoothstep(.75,.35,q.y)
			if k==4:
				var courbe := smoothstep(1.13,.37,q.y)
				var bord := smoothstep(.07,.28,absf(q.x))
				q.z+=.514*courbe
				q.y+=courbe*(.474-.19*bord)
				q.x*=1.+.52*courbe
			p[i]=q
		surface[0]=p
		Tombe._normales(surface,a[Mesh.ARRAY_INDEX],zones,ids)

## Compression douce des ombres déjà inscrites dans le portrait.
## Conserver la chromaticité de chaque peau ainsi que tous les pivots.
static func portrait(a: Array) -> void:
	var couleurs: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var patron: PackedFloat32Array=a[Mesh.ARRAY_CUSTOM0]
	var somme := 0.
	var n := 0
	for i in couleurs.size():
		if roundi(uv[i].x)==16 and a[0][i].y>1.515:
			somme+=couleurs[i].get_luminance()
			n+=1
	var fond := 1.-smoothstep(.028,.15,somme/maxi(n,1))
	for i in couleurs.size():
		var genre := roundi(uv[i].x)
		var c := couleurs[i]
		var gain := 1.
		if genre==16:
			gain+=1.04*fond+.127*(1.-smoothstep(.012,.139,c.get_luminance()))
		elif genre==19 and uv[i].y>.05:
			gain+=.32
			patron[4*i+2]*=1.57
		else:
			continue
		couleurs[i]=Color(c.r*gain,c.g*gain,c.b*gain,c.a)
	a[Mesh.ARRAY_COLOR]=couleurs
	a[Mesh.ARRAY_CUSTOM0]=patron
