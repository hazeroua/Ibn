extends RefCounted
## Finition du patron cousu, avant l'assemblage du portrait. Même droit-fil
## sur les quatre grilles, y compris les deux lèvres de l'ourlet.
const PORTS := ["cavalier","ouvert","ferme","rejete"]
const DOS := 1
const GAUCHE := 2
const DROITE := 3
const CAPUCHE := 4

static func zone(u: Vector2) -> int:
	if u.x>=579 and u.y<612: return DOS
	if u.x>=579 and u.x<815 and u.y>=617 and u.y<847: return CAPUCHE
	if u.x>398 and u.x<572 and u.y>574 and u.y<905:
		return DROITE if u.y>740 else GAUCHE
	return 0

static func ajuster(a: Array,formes: Array,port: String,nom: String) -> void:
	if port in ["haik","voile"]:
		_replier_voile(a,formes[1])
		return
	if port not in PORTS: return
	var original: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var couleur: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var ids := PackedInt32Array()
	var zones := PackedInt32Array()
	zones.resize(uv.size())
	var ourlets := {}
	var largeur := 0
	var derniere := 0
	var derniere_zone := 0
	var manteau := nom=="marchand"
	var court := nom=="paysan_berger"
	for i in uv.size():
		var carte := uv[i]*1024.
		var z := zone(carte)
		if z!=0:
			derniere_zone=z
			derniere=i
			if i==0 or uv[i-1].y!=uv[i].y: largeur=0
			largeur+=1
		elif uv[i]==Vector2.ZERO and derniere_zone!=0:
			z=derniere_zone
			if z!=CAPUCHE:
				if i-derniere>largeur*2: continue
				ourlets[i]=derniere-largeur+1+(i-derniere-1)/2
		else:
			if manteau and carte.x>0 and carte.x<392 and carte.y>574 and carte.y<842:
				# Manches du manteau taillées dans le même bain que le dessus.
				couleur[i]=couleur[i].lerp(couleur[i]*Color(.77,.74,.72,1.),.85)
			continue
		zones[i]=z
		ids.append(i)
	var toutes := [a]
	toutes.append_array(formes)
	var base := original.duplicate()
	for i in ids:
		var q := original[i]
		var carte := uv[i]*1024.
		var z := zones[i]
		if ourlets.has(i):
			var bord: int=ourlets[i]
			q=base[bord]+(q-original[bord]).limit_length(.005)
		elif z==CAPUCHE:
			# Rabat doublé, pointe entre les omoplates.
			var bas := smoothstep(.015,.185,q.z)
			q.z-=bas*(.049+.04*smoothstep(.22,.31,q.z))
			q.z-=.024*smoothstep(1.32,1.16,q.y)
			q.z+=.012*sin(q.x*57.+q.y*3.)*bas
			q.x*=.92
		else:
			var v := (carte.y-4.5)/605.
			var u := (carte.x-580.5)/438.*2.-1.
			var signe := -1. if z==GAUCHE else 1.
			if z!=DOS:
				v=(carte.y-(575.5 if z==GAUCHE else 744.5))/(160. if z==GAUCHE else 159.)
				u=(carte.x-399.5)/170.
			var ancre := _dos(q,u if z==DOS else signe,v,port,court)
			if z==DOS:
				q=ancre
			else:
				q=_revers(q,ancre,u,v,signe,port,court)
		base[i]=q
		# Chaque point a au plus deux attaches par chaîne. L'encolure
		# conserve les clavicules. Ni main, ni tête ne tire le pan libre.
		var t := clampf((1.32-q.y)/.357,0,1)+clampf((.963-q.y)/.603,0,1)
		var droite := smoothstep(-.156,.156,q.x)
		var rang := mini(floori(t),1)
		var pas := t-rang
		var accrochage := smoothstep(1.285,1.485,q.y)
		if z==CAPUCHE: accrochage=smoothstep(1.17,1.43,q.y)
		if z in [GAUCHE,DROITE] and q.z<.035:
			accrochage=maxf(accrochage,smoothstep(1.055,1.318,q.y))
		if accrochage>0.:
			var exterieur := smoothstep(.112,.25,absf(q.x))
			var bras := exterieur*smoothstep(1.46,1.31,q.y)*.86 if z!=CAPUCHE else 0.
			var part := bras*accrochage
			os[4*i]=3
			os[4*i+1]=9 if q.x<0 else 33
			os[4*i+2]=77
			os[4*i+3]=80
			poids[4*i]=accrochage-part
			poids[4*i+1]=part
			poids[4*i+2]=(1.-accrochage)*(1.-droite)
			poids[4*i+3]=(1.-accrochage)*droite
		else:
			for j in 4:
				os[4*i+j]=77+rang+3*(j/2)+j%2
				poids[4*i+j]=(droite if j>=2 else 1.-droite)*(pas if j%2 else 1.-pas)
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	a[Mesh.ARRAY_COLOR]=couleur
	for k in toutes.size():
		var surface: Array=toutes[k]
		var p: PackedVector3Array=surface[0]
		for i in ids:
			var q := base[i]
			if k in [1,2,3]:
				# Garder la simulation des appuis et du sol. Reprendre le lé
				# allongé derrière le banc, écrasé sous les reins en tailleur.
				var pression := smoothstep(1.34,.97,original[i].y)
				if zones[i] in [GAUCHE,DROITE] and manteau:
					pression=smoothstep(1.14,.91,original[i].y)
				if port=="rejete":
					pression=smoothstep(.98,.77,original[i].y)
				if port=="cavalier" and k==1:
					q.z+=.127*smoothstep(.91,.42,q.y)
					q.y+=.112*smoothstep(.75,.35,q.y)
				else:
					q=q.lerp(p[i],pression)
			elif k==4:
				# La croupe reprend le poids derrière la selle.
				var courbe := smoothstep(1.13,.37,q.y)
				var bord := smoothstep(.07,.28,absf(q.x))
				q.z+=.514*courbe
				q.y+=courbe*(.474-.19*bord)
				q.x*=1.+.52*courbe
			p[i]=q
		surface[0]=p
		_normales(surface,a[Mesh.ARRAY_INDEX],zones,ids)
	# Le lé de dessus se retire d'une seule pièce pour la tenue de ville.
	if port=="rejete":
		# L'étole part de l'épaule gauche. Pas de second revers ni de capuche.
		_retirer(a,zones,[DROITE,CAPUCHE])
	elif manteau or court:
		_retirer(a,zones,[CAPUCHE])

static func _dos(q: Vector3,u: float,v: float,port: String,court: bool) -> Vector3:
	var long := port=="cavalier"
	var etole := port=="rejete"
	var jeu := smoothstep(.01,.21,v)
	q.y+=.007*smoothstep(.07,.0,v)
	var ample := smoothstep(.04,.77,v)
	var bas := .368 if long else (.63 if court else (.47 if port=="ferme" else .505))
	var x := u*(.235+.056*ample)+.019*sin(PI*u)+.009*ample*sin(8.*u)
	# Les creux suivent le droit-fil du lé. Conserver les irrégularités
	# de la simulation sans conserver son renflement transversal.
	var pli := .019*sin(15.*u+v*.78)+.009*sin(25.*u-1.6*v)+.006*sin(9.*u)
	var z := .185+.023*sin(PI*v)+pli-.068*pow(absf(u),3.)
	if not long:
		# Donner l'aisance au pli de taille et la reprendre à l'ourlet.
		z+=.091*sin(PI*v)*smoothstep(.12,.48,v)
		z-=smoothstep(.71,.99,v)*(.011+maxf(0.,pli*.44))
	var y := lerpf(1.454,bas,v)-.032*absf(u)*(1.-v)+(.016*u+.009*sin(u*8.))*ample
	if not long:
		z-=.079*ample
	if long:
		z-=.068*ample
		z+=.028*pow(absf(u),3.)*ample
	if etole:
		z-=.018*ample
		x=lerpf(-.155,-.075,v)+u*(.104+.019*v)
		y+=.108*(u+.3)*v+.132*v
		z+=.021
		var dessus := _jete((1.-u)*.5,v,true)
		return dessus.lerp(Vector3(x,y,z),smoothstep(.15,.43,v))
	if court: z-=.007*ample
	return q.lerp(Vector3(x,y,z),jeu)

# Le même pli traverse l'épaule de part en part.
static func _jete(u: float,v: float,dos: bool) -> Vector3:
	var x := -.069-.161*u
	var y := 1.538-.059*u-.63*v
	var z := .012+.013*sin(9.*u)
	var amplitude := smoothstep(.0,.244,v)
	var largeur := .176 if dos else .205
	z+=(1. if dos else -1.)*amplitude*(largeur+.014*sin(13.*u+.6*v)-.017*u)
	x+=amplitude*(.023-.018*u+.014*v)
	y+=.03*sin(5.*u)*v
	return Vector3(x,y,z)

static func _revers(q: Vector3,dos: Vector3,u: float,v: float,signe: float,port: String,court: bool) -> Vector3:
	var etole := port=="rejete"
	var ferme := port=="ferme"
	var manteau := port=="ouvert" and not court
	if etole: return _jete(u,v,false)
	var avant := 1.-u
	var bord := dos
	var pli := sin(13.*u+.7*v)*.014
	if ferme or manteau:
		# Emmanchure du manteau, deux devants libres. Le burnous ferme
		# plus haut et ses deux pans se séparent au-dessous de la poitrine.
		var ouverture := .041+.071*smoothstep(.16,.88,v)
		if ferme: ouverture=-.007+.018*smoothstep(.23,.48,v)+.039*smoothstep(.54,.89,v)
		var a := u*2.35
		bord.x=signe*(ouverture*avant+.242*sin(a))
		bord.z=-.207*cos(a)+pli-.027+.007*sin(u*29.+v*.83)
		bord.y+=.017*sin(8.*u)*v
		bord=bord.lerp(dos,smoothstep(.73,1.,u))
		if manteau:
			# Le dessous du bras passe à l'extérieur du plastron.
			var bras := smoothstep(.64,.22,v)
			bord.x-=signe*.093*bras*sin(PI*u)
			bord.z-=.018*bras*smoothstep(.76,.19,u)
	else:
		# Le bras sort devant le lé. Les bords filent en biais sous l'aisselle
		# puis s'arrêtent aux flancs, sans revenir entourer les poignets.
		bord.x+=signe*(.021*sin(PI*u)-.062*avant)
		bord.z+=(-.22+.148*smoothstep(.2,.52,v))*avant+pli*avant
		bord.y+=.023*avant
	if port=="cavalier" or court:
		return _gorge(q,bord,dos,u,v,signe)
	var t := smoothstep(.063,.185,v)
	var retour := q.lerp(bord,t)
	retour.z-=.012*sin(PI*u)*smoothstep(.021,.116,v)*(1.-t)
	if u>.999: retour=dos
	if v<.07 and u<.999: retour.y+=.007*smoothstep(.07,.0,v)
	return retour

# La ligne libre ne revient jamais sous le bras. Elle contourne le
# deltoïde au-dessus de l'emmanchure et laisse paraître toute la manche.
static func _gorge(q: Vector3,bord: Vector3,dos: Vector3,u: float,v: float,signe: float) -> Vector3:
	if u>.999: return dos
	if v<.009: return q+Vector3.UP*.007
	var face := Vector3(-.005,1.414,-.153)
	var epaule := Vector3(.261,1.345,-.076)
	var arriere := Vector3(.262,1.29,.135)
	var fil := smoothstep(.081,.261,v)
	var sortie := smoothstep(.242,.356,v)
	var bordure := face.lerp(epaule,fil).lerp(arriere,sortie)
	bordure.y-=.026*sin(PI*fil)
	bordure.z-=.058*sin(PI*fil)
	bordure.x+=.018*sin(PI*sortie)
	var milieu := Vector3(.24,1.431,-.118).lerp(Vector3(.286,1.361,.087),fil)
	milieu=milieu.lerp(Vector3(.254,1.205,.162),sortie)
	var exterieur := dos*Vector3(signe,1,1)
	var point := bordure.bezier_interpolate(milieu,Vector3(.274,milieu.y-.013,exterieur.z-.038),exterieur,u)
	point.x*=signe
	point.y+=.009*sin(PI*u)*sin(11.*u+v*2.)
	point.z-=.011*cos(14.*u+v)*sin(PI*u)
	point=q.lerp(point,smoothstep(.013,.099,v))
	point.y+=.008*smoothstep(.088,.012,v)
	point.z-=.014*smoothstep(.01,.048,v)*smoothstep(.155,.071,v)*(1.-u)
	point.x+=.005*signe*sin(PI*u)
	return point.lerp(bord,smoothstep(.33,.56,v))

static func _retirer(a: Array,zones: PackedInt32Array,coupes: Array) -> void:
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var suite := PackedInt32Array()
	for i in range(0,index.size(),3):
		if zones[index[i]] not in coupes:
			for k in 3: suite.append(index[i+k])
	a[Mesh.ARRAY_INDEX]=suite

static func _normales(surface: Array,index: PackedInt32Array,zones: PackedInt32Array,ids: PackedInt32Array) -> void:
	var p: PackedVector3Array=surface[0]
	var n: PackedVector3Array=surface[1]
	var tan: PackedFloat32Array=surface[2]
	var somme := PackedVector3Array()
	somme.resize(p.size())
	for i in range(0,index.size(),3):
		var a := index[i]
		if zones[a]==0: continue
		var b := index[i+1]
		var c := index[i+2]
		var face := (p[c]-p[a]).cross(p[b]-p[a]).normalized()
		for j in [a,b,c]: somme[j]+=face
	for i in ids:
		if somme[i].length_squared()<.001: continue
		var normale := somme[i].normalized()
		var fil := Vector3(tan[4*i],tan[4*i+1],tan[4*i+2]).slide(normale).normalized()
		if fil.length_squared()<.5: continue
		n[i]=normale
		for j in 3: tan[4*i+j]=fil[j]
	surface[1]=n
	surface[2]=tan

## Deux profils n'ont qu'un patron. Leur jebba est entière sous le dessus.
## Enregistrer sa propre liste de triangles à l'import, pour que la réserve
## ne lise ni ne recalcule les maillages à l'apparition d'un personnage.
static func decliner(portrait: ArrayMesh) -> void:
	if portrait.get_meta("port") not in ["ferme","rejete"]: return
	var robes: Array[ArrayMesh]=[]
	for i in 4:
		var habit: ArrayMesh=portrait.get_meta("niveaux")[2*i]
		var a := habit.surface_get_arrays(0)
		var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
		var coupe := PackedInt32Array()
		coupe.resize(uv.size())
		var dessus := false
		for j in uv.size():
			if uv[j].x<0.: dessus=false
			elif zone(uv[j]*1024.)!=0: dessus=true
			if dessus: coupe[j]=1
		_retirer(a,coupe,[1])
		var simple := ArrayMesh.new()
		for j in habit.get_blend_shape_count():
			simple.add_blend_shape(habit.get_blend_shape_name(j))
		simple.blend_shape_mode=habit.blend_shape_mode
		simple.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,habit.surface_get_blend_shape_arrays(0))
		simple.surface_set_material(0,habit.surface_get_material(0))
		simple.custom_aabb=habit.custom_aabb
		if i>=2: simple.set_meta("fusion",true)
		robes.append(simple)
	portrait.set_meta("robes",robes)

static func _replier_voile(a: Array,sol: Array) -> void:
	# La forme en tailleur se déplie sur le sol derrière le bassin.
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var p: PackedVector3Array=sol[Mesh.ARRAY_VERTEX]
	var bord := false
	for i in uv.size():
		if uv[i].x!=0:
			bord=zone(uv[i]*1024.)==DOS
		if not bord: continue
		var point := p[i]
		var exc := maxf(.904-point.y,0.)
		point.y+=exc+.012*smoothstep(.98,.889,point.y)*sin(point.x*29.)
		point.z+=exc*.72
		point.x+=.28*point.x*exc
		p[i]=point
	sol[0]=p
