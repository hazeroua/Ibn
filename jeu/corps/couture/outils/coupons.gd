extends RefCounted
## Attribution à l'import. Un même rectangle d'atlas peut être une jambe,
## un pan de voile ou un revers, selon le patron.
const COURTES := ["apprenti","apprenti_atelier","boulanger","forgeron","garcon","paysan","paysan_berger","porteur","porteur_marche"]
const PRINCIPAL := 1
const DESSUS := 2
const SEROUAL := 3

static func bain(u: Vector2,nom: String,port: String) -> int:
	if u.x<=0: return 0
	if nom in COURTES:
		if u.y>847 and u.x<391: return SEROUAL
		if port=="capuchon" and u.x>395 and u.x<574 and u.y>785: return SEROUAL
		if nom=="paysan_berger":
			if u.y>912: return SEROUAL
		elif u.x>580 and u.y>790: return SEROUAL
	if u.x<392 and u.y>570:
		return DESSUS if nom=="marchand" else PRINCIPAL
	if u.x<574 and u.y<570: return PRINCIPAL
	return PRINCIPAL if port=="capuchon" else DESSUS

static func preparer(a: Array,formes: Array,nom: String,port: String,niveau: int) -> void:
	var uv: PackedVector2Array=a[4]
	var teintes: PackedColorArray=a[3]
	var os: PackedInt32Array=a[10]
	var poids: PackedFloat32Array=a[11]
	var p: PackedVector3Array=a[0].duplicate()
	var col := encolure(a)
	var coutures := {}
	var doubler := {}
	var libre := 0
	var large := 0
	var precedent := 0
	var derniere := -1
	var ton := 0
	var zone := 0
	var zones := PackedInt32Array()
	zones.resize(uv.size())
	var ids := PackedInt32Array()
	var capuche := port=="capuchon"
	var court := nom in COURTES
	for i in uv.size():
		var carte := uv[i]*1024.
		if carte.x<0: break
		if carte.x>0:
			derniere=i
			if i==0 or uv[i-1].y!=uv[i].y:
				precedent=large
				large=0
			large+=1
			ton=bain(carte,nom,port)
			zone=0
			libre=0
			if ton==SEROUAL:
				zone=3
				p[i]=_jambe(p[i],carte)
			elif carte.x<574 and carte.y<570:
				zone=1
				libre=large*2 if niveau==0 else 0
				p[i]=_taille(p[i],carte,nom,court)
			elif carte.x<391:
				zone=2
				libre=large*3+4 if niveau==0 else 4
				# L'avant-dernier rang simulé descend parfois sous le poignet.
				# Le ramener sur le droit-fil avant de rabattre sa doublure.
				if niveau==0 and carte.y>820. and carte.y<835.:
					var fil: Vector3=a[0][i-precedent]
					p[i]=p[i].lerp(fil.lerp(p[i+precedent],.74),.85)
				p[i]=_manche(p[i],court,nom)
			elif port in ["tablier","cuir"]:
				zone=5
				var dose := smoothstep(1.084,.968,p[i].y)
				var lateral := smoothstep(.015,.205,absf(p[i].x))
				var profondeur := .236-.071*lateral+.009*cos(49.*p[i].x+3.*p[i].y)
				if nom=="boulanger":
					profondeur+=.061+.049*smoothstep(.42,.99,p[i].y)
				if port=="cuir": profondeur+=.018
				p[i].z=lerpf(p[i].z,-profondeur,dose*.78)
			elif capuche:
				zone=4
				libre=large*2 if niveau==0 else 0
				p[i]=_capuchon(p[i],carte)
				if carte.y>600:
					os[i*4]=3
					poids[i*4]=1.
					for j in range(1,4): poids[i*4+j]=0.
			elif port in ["ouvert","ferme","rejete"] and Tombe.zone(carte)>0:
				zone=6
				if Tombe.zone(carte)!=4:
					libre=large*2 if niveau==0 else 0
				_draper(p,os,poids,i,carte,nom)
			elif Tombe.zone(carte) in [1,2,3] or port in ["voile","haik","foulard"]:
				libre=large*2 if niveau==0 else 0
		elif i-derniere>libre:
			# Les chaussons comportent une rangée intérieure au-dessus
			# de la cheville. Elle doit rester dans la bride du pantalon.
			if court and os[4*i] in [29,53] and p[i].y>.2 and p[i].y<.31:
				var base: Vector3=p[i+[13,7,5,5][niveau]]
				var centre := signf(base.x)*.098
				p[i]=Vector3(centre+(base.x-centre)*.74,.199,.009+base.z*.41)
				zones[i]=8
				ids.append(i)
			elif nom=="heros" and os[4*i] in [29,53] and p[i].y>.2 and p[i].y<.3:
				# Le haut de la chaussure et la chausse se superposent.
				# Résorber leur saillie arrière avant le balancement du tibia.
				p[i].z-=.032*smoothstep(.018,.073,p[i].z)
				zones[i]=8
				ids.append(i)
			zone=0
			ton=0
		elif zone!=0:
			var pas := 3 if zone==2 else 2
			var k := i-derniere-1
			if k<large*pas:
				var j := derniere-large+1+k/pas
				p[i]=p[j]+(p[i]-a[0][j]).limit_length(.022)
				for b in 4:
					os[4*i+b]=os[4*j+b]
					poids[4*i+b]=poids[4*j+b]
			else:
				zone=0
		if zone in [1,2] or (ton!=0 and zone==0 and p[i].y>1.17):
			var cle: Vector3=a[0][i]
			if coutures.has(cle):
				var unite: int=coutures[cle]
				p[i]=p[unite]
				for j in 4:
					os[i*4+j]=os[unite*4+j]
					poids[i*4+j]=poids[unite*4+j]
				doubler[i]=unite
			else:
				coutures[cle]=i
		if zone!=0:
			zones[i]=zone
			ids.append(i)
		if col.has(i):
			ton=PRINCIPAL
			if nom=="heros":
				var haut := smoothstep(1.462,1.49,p[i].y)
				p[i].x*=1.-.135*haut
				p[i].z*=1.-.078*haut
				p[i].y+=haut*(.003+.006*smoothstep(-.044,.01,p[i].z))
				zone=7
				zones[i]=7
				ids.append(i)
		var c := teintes[i]
		if ton in [1,2] and c.r>c.g*1.65:
			# Les ocres du coupon conservent leurs irrégularités, atténuer
			# la dominante orange aussi sur les costumes sans surteinture.
			var pigment := Color(.70*c.r,.86*c.g+.033*c.r,.93*c.b+.044*c.r,c.a)
			c=c.lerp(pigment,smoothstep(.14,.55,c.r))
		c.a=(ton*64+roundi(c.a*63.))/255.
		teintes[i]=c
	a[3]=teintes
	a[10]=os
	a[11]=poids
	var debut: PackedVector3Array=a[0]
	a[0]=p
	Tombe._normales(a,a[12],zones,ids)
	for k in formes.size():
		var forme: Array=formes[k]
		var positions: PackedVector3Array=forme[0].duplicate()
		for i in ids:
			var q := debut[i]
			if zones[i] in [4,7,8] or k==4:
				positions[i]=p[i]
			elif zones[i]==3:
				# En assise le tibia pivote avec l'os. Garder les fronces
				# dans son repère et conserver l'appui simulé sur le banc.
				positions[i]+=(p[i]-q)*.64
			elif zones[i]==2:
				positions[i]+=(p[i]-q)*.68
			elif zones[i]==1 and q.y>1.:
				positions[i]+=(p[i]-q)*smoothstep(1.,1.16,q.y)
		for i: int in doubler:
			positions[i]=positions[doubler[i]]
		forme[0]=positions
		Tombe._normales(forme,a[12],zones,ids)

const Tombe := preload("res://corps/couture/outils/tombe.gd")

# Le col du patron, replié sur cinq fils et fermé par la dernière rangée,
# est un anneau indépendant. Aucune UV sur le col ni sur la bandoulière.
static func encolure(a: Array) -> Dictionary:
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var col := {}
	var suivant := 0
	var premier := 0
	var haut := true
	for k in range(0,index.size(),3):
		var i := index[k]
		var j := index[k+1]
		var l := index[k+2]
		if mini(i,mini(j,l))>=suivant:
			if haut and suivant-premier>=15:
				for x in range(premier,suivant): col[x]=true
			premier=mini(i,mini(j,l))
			haut=uv[i].x==0.
		suivant=maxi(suivant,1+maxi(i,maxi(j,l)))
		if haut:
			for x in [i,j,l]:
				if p[x].y<1.396 or absf(p[x].x)>.122 or absf(p[x].z)>.14:
					haut=false
					break
	return col

static func _jambe(q: Vector3,u: Vector2) -> Vector3:
	var axe := signf(q.x)*.098
	var bas := smoothstep(.56,.145,q.y)
	var large := 1.-smoothstep(.59,.79,q.y)
	var cheville := smoothstep(.264,.147,q.y)
	var v := atan2(q.z,q.x-axe)
	var pli := sin(4.*v+q.y*24.)*.008+cos(6.*v-9.*q.y)*.006
	var ample := .744-.17*bas+.06*sin(36.*q.y+v*1.6)+pli*5.
	var r := Vector2(q.x-signf(q.x)*lerpf(.123,.101,cheville),q.z)
	r=r.lerp(r*ample,large)
	if r.length()>.001:
		# Le volume du genou se répartit sur les rangs voisins.
		var genou := smoothstep(.232,.442,q.y)*smoothstep(.735,.529,q.y)
		var rayon := lerpf(r.length(),.062+pli*.47,.65*genou)
		r=r.normalized()*lerpf(rayon,.049+.004*cos(v*3.),cheville)
	q.x=axe+r.x
	q.z=r.y+.006*bas
	q.y=lerpf(q.y,.134+.008*sin(v*3.)+(float(1018.-u.y)*.00104),cheville)
	q.y+=.014*bas*(1.-cheville)*sin(3.*v+q.y*33.)
	return q

static func _capuchon(q: Vector3,u: Vector2) -> Vector3:
	var r := (u.x-580.5)/219.-1.
	var h := (u.y-4.5)/605.
	var sommet := smoothstep(.36,0.,h)
	q.z-=.095*sommet*smoothstep(.04,.23,q.z)
	q.y-=.036*sommet*smoothstep(.04,.18,q.z)
	q.y-=.016*sommet*(1.-absf(r))
	q.x*=1.+.27*smoothstep(.25,.05,h)
	if h>.8:
		var angle := r*PI
		var s := absf(sin(angle))
		var v := smoothstep(.82,1.,h)
		q.y+=.026*s
		q.z+=.011*cos(angle)
		q.x+=.022*sin(angle)
		var tombe := Vector3(.213*sin(angle),1.389-.027*pow(absf(r),5.)+.063*s,.136*cos(angle)-.001)
		tombe.z+=.011*sin(19.*r)*(1.-pow(absf(r),6.))
		tombe.y+=.007*cos(18.*r)
		q=q.lerp(tombe,v)
		if h>.99 and absf(r)>.999: q.x=0.
	return q

static func _manche(q: Vector3,court: bool,nom: String) -> Vector3:
	var y := q.y
	var mi := smoothstep(1.34,1.19,y)
	var axe := signf(q.x)*.181
	var pli := sin(99.*(y+.42*q.z)+2.*cos(27.*q.x))*.006
	var resserrer := .15 if court else .055
	var dose := smoothstep(.864,.923,y)
	var compression := exp(-pow((y-1.11)*12.,2.))
	var rayon := 1.+mi*dose*(compression*(pli*14.-.055)-resserrer)
	q.x=axe+(q.x-axe)*rayon
	q.z=.01+(q.z-.01)*rayon
	q.y+=.006*compression*sin(q.x*38.+y*43.+q.z*11.)
	if court and y<1.005:
		# La manche passe autour de la saillie du poignet, à l'intérieur
		# du repli. La distance entre les deux poignets dépend de la carrure.
		var poignet := .211
		if nom.begins_with("apprenti") or nom=="garcon": poignet=.183
		if nom.begins_with("paysan"): poignet=.198
		var pivot := Vector2(signf(q.x)*poignet,.005)
		var r := Vector2(q.x,q.z)-pivot
		var dose_poignet := smoothstep(1.005,.939,y)
		var largeur := maxf(.045,r.length())
		var bord := pivot+r.normalized()*lerpf(r.length(),largeur,dose_poignet)
		q.x=bord.x
		q.z=bord.y
	return q

static func _taille(q: Vector3,u: Vector2,nom: String,court: bool) -> Vector3:
	var y := q.y
	var haut := smoothstep(1.015,1.11,y)*(1.-smoothstep(1.23,1.39,y))
	var pli := .009*sin(115.*y+q.x*32.+cos(q.x*51.))+.004*cos(71.*y-q.x*19.)
	var force := .10 if court else .028
	q.x*=1.-haut*force
	q.z*=1.-haut*force
	q.z+=haut*pli*smoothstep(-.032,.032,q.z)*2.-haut*pli
	if court:
		var bas := smoothstep(.96,.61,y)
		q.x*=1.-(.105 if nom.begins_with("apprenti") else .065)*bas
		q.z*=1.-.122*bas
		q.z+=.009*bas*sin(56.*q.x+y*3.)
		q.y+=.016*bas
	elif nom=="heros" and y<.57:
		# Résorber le faux pan formé par les deux coins latéraux du bas.
		var a := (u.x-(4.5 if u.x<290 else 292.5))/279.*PI
		var sens := -1. if u.x<290 else 1.
		var bord := Vector3(-.25*cos(a),.188+.008*sin(6.*a),sens*.157*sin(a))
		bord.z+=sin(a)*.021*sin(11.*a+q.y*3.)
		q+=(bord-q)*smoothstep(.57,.19,y)*.69*Vector3(1.,.04,1.)
		if sens>0:
			q.z-=.040*smoothstep(.52,.338,y)*(.79+.21*smoothstep(.18,.31,y))*sin(a)
			# Les brides des chevilles ne doivent pas ressortir au creux
			# des godets lorsque les deux talons sont parallèles.
			q.z=lerpf(q.z,maxf(q.z,.149),smoothstep(.338,.264,y)*smoothstep(.151,.073,absf(q.x)))
	# Marge dans le creux des plis au passage des mollets.
	if u.x>290 and nom in ["heros","marchand","paysan_berger"]:
		var marge := .014 if nom=="heros" else .026
		var h := .68 if court else .52
		q.z-=marge*smoothstep(.04,.137,q.z)*smoothstep(h+.21,h,y)*smoothstep(h-.25,h-.08,y)
	return q

# Répartir progressivement la courbure du buste sur les deux devants.
# Une coupure franche au premier guide pliait le devant en accordéon.
static func _draper(p: PackedVector3Array,os: PackedInt32Array,poids: PackedFloat32Array,i: int,carte: Vector2,nom: String) -> void:
	var q := p[i]
	var zone := Tombe.zone(carte)
	if zone==Tombe.CAPUCHE:
		q.z+=.028*smoothstep(.057,.14,q.z)
		p[i]=q
		return
	var lettre := nom=="lettre"
	var devant := zone in [Tombe.DROITE,Tombe.GAUCHE]
	if nom=="ancien" and q.y>1.315:
		# Le lé de dos et le devant se rejoignent sur la même pente.
		# Conserver la clavicule de part et d'autre du raccord.
		var cote := smoothstep(.137,.25,absf(q.x))
		var dose := smoothstep(1.315,1.42,q.y)*cote
		q.y-=.019*dose
		q.x*=1.-.032*dose
		p[i]=q
		if q.y>1.352 and cote>.05:
			os[4*i]=3
			os[4*i+1]=9 if q.x<0 else 33
			poids[4*i]=1.-.31*dose
			poids[4*i+1]=.31*dose
			poids[4*i+2]=0.
			poids[4*i+3]=0.
			return
	if devant and nom=="ancien":
		var u := clampf((carte.x-399.5)/170.,0.,1.)
		q.x*=1.-.235*sin(PI*u)*smoothstep(1.44,1.255,q.y)*smoothstep(.796,1.088,q.y)
		q.z-=.026*sin(PI*u)*smoothstep(1.44,1.3,q.y)
		q.z-=.032*sin(PI*u)*smoothstep(1.50,1.40,q.y)*smoothstep(1.27,1.35,q.y)
	if lettre:
		var v := (carte.y-575.5)/160. if devant else (carte.y-4.5)/605.
		var u := (carte.x-399.5)/170. if devant else 1.-(carte.x-580.5)/438.
		if devant:
			# Passer par la clavicule, la poitrine et la ceinture. La bande
			# conserve du jeu à la taille et porte ses plis jusqu'au bout.
			var taille := smoothstep(.36,.79,v)
			q.x=-.072-.158*u+(.052+.016*u)*smoothstep(0.,.93,v)
			q.y=1.545-.055*u-.633*v+.012*sin(6.*u)*v
			q.z=.006+.009*sin(9.*u)
			q.z-=smoothstep(0.,.27,v)*(.192-.060*u*u+.050*taille+.009*cos(13.*u+v))
		else:
			q.y+=(.007+.004*u)*(1.-smoothstep(0.,.32,v))
			q.z-=.006+.042*smoothstep(.35,.69,v)-.063*smoothstep(.72,.93,v)
			q.z+=.084*smoothstep(.32,.68,v)*smoothstep(.68,1.,1.-u)
			q.z-=.042*smoothstep(.864,1.,v)*smoothstep(.678,.886,1.-u)
		p[i]=q
		if devant or v<.04:
			var poitrine := smoothstep(1.014,1.245,q.y)
			var reins := smoothstep(.94,1.14,q.y)
			os[4*i]=3
			os[4*i+1]=2
			os[4*i+2]=1
			poids[4*i]=poitrine
			poids[4*i+1]=.47*reins*(1.-poitrine)
			poids[4*i+2]=(1.-poitrine)*(1.-.47*reins)
			poids[4*i+3]=0.
			return
	p[i]=q
	if q.y<.71 or q.y>1.47 or nom=="paysan_berger": return
	var part := smoothstep(.974,1.44,q.y)
	if devant and q.z<.052:
		var dose := smoothstep(.056,-.005,q.z)
		var t := dose*smoothstep(.74,.923,q.y)
		var hauteur := clampf((1.32-q.y)/.357,0.,1.)
		os[4*i]=3
		os[4*i+1]=1
		var point := 77 if q.x<0 else 80
		os[4*i+2]=point
		os[4*i+3]=point+1
		poids[4*i]=part*t
		poids[4*i+1]=(1.-part)*t
		poids[4*i+2]=(1.-hauteur)*(1.-t)
		poids[4*i+3]=hauteur*(1.-t)
