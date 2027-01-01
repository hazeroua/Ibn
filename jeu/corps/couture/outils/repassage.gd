extends RefCounted
## Finition à l'import uniquement. Conserver les indices, les poids, les
## tangentes du tissage et le nombre de surfaces aux quatre distances.
static func ajuster(a: Array,formes: Array,niveau: int,tunique: bool,port: String) -> void:
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	_asseoir(formes[0],a,uv,index,tunique,port)
	if tunique and port in ["tablier","cuir","gilet"]:
		for pose in 3:
			_poignets(formes[pose],uv,a[Mesh.ARRAY_BONES])
	if niveau<2:
		return
	var toutes := [a]
	toutes.append_array(formes)
	var voisins := _voisinage(index,uv)
	for surface: Array in toutes:
		_arrondir(surface,uv,voisins,niveau,port)

# Sur les carrures épaisses, le poignet pivote dans la manche au moment
# de l'appui. Donner de l'aisance à l'anneau, doublure comprise.
static func _poignets(forme: Array,uv: PackedVector2Array,os: PackedInt32Array) -> void:
	var p: PackedVector3Array=forme[Mesh.ARRAY_VERTEX]
	var ancrages := {}
	var i := 0
	while i<p.size():
		var carte := uv[i]
		if carte.x<=0 or carte.x>.383 or carte.y<.736 or carte.y>.824:
			i+=1
			continue
		var fin := i+1
		while fin<p.size() and uv[fin].y==carte.y and uv[fin].x>carte.x:
			fin+=1
		var centre := Vector3.ZERO
		for j in range(i,fin):
			centre+=p[j]
		centre/=float(fin-i)
		for j in range(i,fin):
			var rayon := p[j]-centre
			var jeu := rayon.normalized()*.014*smoothstep(.736,.802,carte.y)
			if carte.y>.815:
				ancrages[p[j]]=jeu
			p[j]+=jeu
		i=fin
	for j in range(p.size()-2):
		if uv[j]==Vector2.ZERO and os[4*j] in [10,34] and ancrages.has(p[j]):
			var jeu: Vector3=ancrages[p[j]]
			for k in 3:
				p[j+k]+=jeu
	forme[Mesh.ARRAY_VERTEX]=p

static func _asseoir(forme: Array,a: Array,uv: PackedVector2Array,index: PackedInt32Array,tunique: bool,port: String) -> void:
	var points: PackedVector3Array=forme[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array=forme[Mesh.ARRAY_NORMAL]
	var initial := points.duplicate()
	# Les guides suivent exactement le bassin dans la forme Banc.
	# Travailler dans le repère du siège et ramener le pli dans le patron.
	var siege := Transform3D(Basis(Vector3.RIGHT,.06),Vector3(0,-.403273,.002435))
	var inverse := siege.affine_inverse()
	var bord := {}
	var tablier := port in ["cuir","tablier"]
	var repos: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	for i in points.size():
		var carte := uv[i]
		var k := os[4*i]
		# La ceinture vient se loger dans le creux, sans passer sous
		# la paume droite. Garder le départ du nœud fixé à la taille.
		if carte==Vector2.ZERO and k in [1,69,71] and absf(repos[i].x)<.15 and repos[i].z<-.09 and repos[i].y>.70:
			var glisse := smoothstep(.16,.29,-(siege*points[i]).z)
			points[i].x*=1.-.66*glisse
			points[i].y-=(.024 if tunique else .015)*glisse
		if not tunique:
			continue
		# L'épaisseur du seroual cède sous la pression des deux paumes.
		if k in [28,29,52,53] and carte.x>0:
			var ferme := smoothstep(.426,.539,repos[i].y)*smoothstep(.0,.062,-repos[i].z)
			points[i].z+=.033*ferme
			continue
		var devant := carte.x>0 and carte.x<.28 and carte.y<.555
		var bavette := tablier and carte.x>.56 and carte.y<.75
		if not (devant or bavette):
			continue
		var q := siege*points[i]
		var x := absf(q.x)
		if bavette:
			# Le tablier se pose en dernier sur les deux épaisseurs.
			# Garder l'attache du plastron et les plis en travers du cuir.
			var depart := .246 if port=="cuir" else .004
			var t := clampf((carte.y-depart)/(.744-depart),0,1)
			var largeur := (carte.x-.781)/.214
			var pli := sin(13.*largeur+4.*t)
			var centre := 1.-smoothstep(.0,.115,x)
			var bout := smoothstep(.59,1.04,t)
			var haut := .602-.043*centre-.033*pow(absf(largeur),4)+.004*pli-.023*smoothstep(.15,.55,t)
			var bas := (.463 if port=="cuir" else .406)-.043*centre
			var cible := Vector3(lerpf(q.x,largeur*.231,.76),lerpf(haut,bas+.015*pli,bout),-.187-.31*sin(t*1.56)-.004*pli)
			cible.z+=.031*largeur*largeur
			cible.z+=bout*(.041*centre+.023*sin(9.*largeur+.52))
			cible.y+=bout*.014*sin(7.*largeur)
			q=q.lerp(cible,smoothstep(-.074,.095,carte.y-depart))
			points[i]=inverse*q
			continue
		var poids := smoothstep(.16,.27,-q.z)*(1.-smoothstep(.228,.265,x))
		if poids<=0 or q.y<.34 or q.y>.72:
			continue
		# Deux appuis sur le seroual. La partie qui dépasse le bout
		# de la cuisse et le milieu sans appui peuvent descendre.
		var fin := smoothstep(.357,.551,carte.y)
		var centre := 1.-smoothstep(.0,.105,x)
		var cote := smoothstep(.176,.255,x)
		var retombee := smoothstep(.335,.456,-q.z)
		var creux := centre*(.036+.081*fin)
		var appui := .581+.006*cos(43*x+9*q.z)-.048*retombee-.052*cote-creux
		# Conserver l'irrégularité des plis simulés, mais amortir les
		# pointes de la dernière rangée qui faisaient remonter le bord.
		q.y=lerpf(q.y,minf(q.y+.018,appui),poids*.87)
		# La rangée de bord s'enroule sur le côté au lieu de finir en pointe.
		var ourlet := poids*fin*fin
		q.z=lerpf(q.z,-.397+.051*cote-.019*centre+.009*sin(q.x*35.),ourlet*.85)
		q.y-=.036*cote*ourlet
		q.y+=ourlet*(.015*centre-.007*sin(q.x*24.))
		# La traction sous les doigts prolonge deux plis vers la lisière.
		var vague := sin(69.*q.x+5.*q.z+.65)
		q.z+=.018*fin*vague*poids
		q.y-=.009*poids*fin*cos(57.*q.x+3.*q.z)
		q.y+=.006*poids*fin*sin(39.*q.x)
		if tablier:
			q.z+=poids*.026
			q.y-=poids*.020
		points[i]=inverse*q
	if tunique:
		# Détendre la lisière sans déplacer la couture latérale. La bande
		# d'ourlet et son retour doivent suivre la même ligne continue.
		for passe in 2:
			var tour := points.duplicate()
			for i in range(1,points.size()-1):
				var v := uv[i]
				if v.x<=0 or v.x>.28 or v.y<.485 or v.y>.555:
					continue
				if uv[i-1].y==v.y and uv[i+1].y==v.y:
					var centre := .5*(tour[i-1]+tour[i+1])
					points[i]=tour[i].lerp(centre,.61*smoothstep(.485,.548,v.y))
				if v.y>.55:
					bord[initial[i]]=points[i]-initial[i]
	# L'ourlet comporte deux lèvres superposées à UV nuls.
	for i in points.size():
		if uv[i]!=Vector2.ZERO:
			continue
		if bord.has(initial[i]):
			points[i]=initial[i]+bord[initial[i]]
		elif i>0 and bord.has(initial[i-1]) and initial[i].distance_to(initial[i-1])<.006:
			points[i]=initial[i]+bord[initial[i-1]]
	var somme := PackedVector3Array()
	somme.resize(points.size())
	for k in range(0,index.size(),3):
		var i := index[k]
		var n := (points[index[k+2]]-points[i]).cross(points[index[k+1]]-points[i])
		for j in 3:
			var id := index[k+j]
			somme[id]+=n if n.dot(normales[id])>0 else -n
	for i in points.size():
		if points[i]!=initial[i] and somme[i].length_squared()>1e-14:
			normales[i]=normales[i].lerp(somme[i].normalized(),.82).normalized()
	forme[Mesh.ARRAY_VERTEX]=points
	forme[Mesh.ARRAY_NORMAL]=normales

static func _voisinage(index: PackedInt32Array,uv: PackedVector2Array) -> Array[PackedInt32Array]:
	# Suivre chaîne et trame. Les diagonales du quadrillage ne doivent
	# pas donner une direction privilégiée au lissage du dos.
	var voisins: Array[PackedInt32Array]=[]
	voisins.resize(uv.size())
	for i in range(0,index.size(),3):
		for j in 3:
			var a := index[i+j]
			var b := index[i+(j+1)%3]
			if uv[a].x<=0 or (uv[a].x!=uv[b].x and uv[a].y!=uv[b].y):
				continue
			if b not in voisins[a]:
				voisins[a].append(b)
				voisins[b].append(a)
	return voisins

static func _arrondir(surface: Array,uv: PackedVector2Array,voisins: Array[PackedInt32Array],niveau: int,port: String) -> void:
	var p: PackedVector3Array=surface[Mesh.ARRAY_VERTEX]
	var n: PackedVector3Array=surface[Mesh.ARRAY_NORMAL]
	var entree := p.duplicate()
	var source := n.duplicate()
	for i in p.size():
		var v := uv[i]
		if v.x<=0 or voisins[i].is_empty():
			continue
		var sommet := entree[i]
		var lisse := source[i]*1.3
		var moyenne := Vector3.ZERO
		var poids := 0.
		for j in voisins[i]:
			var ecart := entree[j]-sommet
			var w := 1./maxf(.025,ecart.length())
			moyenne+=ecart*w
			poids+=w
			lisse+=source[j]*smoothstep(-.35,.45,source[j].dot(source[i]))
		n[i]=lisse.normalized()
		# Rentrer les pointes isolées sans rétrécir le volume. Ne
		# déplacer aucun sommet de couture indépendamment de son double.
		if port=="gilet" and v.x>.56 and v.y<.77:
			# Écarter les deux épaisseurs même au haut de l'emmanchure.
			var pression := smoothstep(1.09,1.30,sommet.y)*(1.-smoothstep(1.37,1.44,sommet.y))
			p[i].z+=(.023 if niveau==2 else .034)*pression*(1 if v.y<.406 else -1)
			p[i].y+=.012*smoothstep(1.32,1.40,sommet.y)
		if voisins[i].size()<4:
			continue
		var haut := smoothstep(1.05,1.31,sommet.y)
		var delta := moyenne/poids
		var normal := n[i]*delta.dot(n[i])
		var correction := delta*.58-normal*.33
		p[i]+=correction.limit_length(.014)*haut

	# Lisser ensemble les doubles des emmanchures, des épaules et du col.
	# La topologie reste ouverte aux poignets et aux bords libres.
	var couture := {}
	for i in p.size():
		if entree[i].y>1.17 and uv[i].x>0:
			var cle := Vector3i((entree[i]*10000).round())
			if not couture.has(cle):
				couture[cle]=[]
			couture[cle].append(i)
	for ids: Array in couture.values():
		var i: int=ids[0]
		var point := entree[i]
		var arrondi := Vector3.ZERO
		var rayon := 0.
		var centre := Vector3.ZERO
		var unite := Vector3.ZERO
		for j: int in ids:
			centre+=p[j]
			unite+=n[j]
			for voisin in voisins[j]:
				var direction := entree[voisin]-point
				var w := 1./maxf(.022,direction.length())
				arrondi+=direction*w
				rayon+=w
		if rayon<=0.:
			continue
		centre/=float(ids.size())
		var bord := smoothstep(1.23,1.40,point.y)*smoothstep(.044,.144,absf(point.x))
		if ids.size()>1 or voisins[i].size()<4:
			centre+=(arrondi/rayon).limit_length(.033)*bord*.46
		# Le haut de la chemise reste sous le gilet à toutes les distances.
		if port=="gilet" and uv[i].x<.56:
			var sous := smoothstep(1.18,1.31,point.y)*(1.-smoothstep(.149,.242,absf(point.x)))
			centre.y-=.018*sous
			centre.z*=1.-.155*sous
		if niveau==3:
			# Au dernier niveau il ne reste que deux rangées sur le dos
			# du gilet. La corde qui les relie passait sous l'omoplate.
			if port=="gilet" and uv[i].x>.56 and point.y>1.405:
				centre.z+=.052*smoothstep(-.02,.010,point.z)
				centre.y-=.009
			elif uv[i].x<.56 and point.z>0 and point.y>1.23:
				# L'épaule perd sa rangée intermédiaire. Répartir sa
				# courbure entre le bord du col et la rangée suivante.
				var encolure := (1.-smoothstep(.06,.148,absf(point.x)))*smoothstep(1.38,1.43,point.y)
				centre.z+=.029*encolure
				centre.y+=.018*encolure
				var dessus := smoothstep(.124,.202,absf(point.x))*(1.-smoothstep(1.31,1.39,point.y))
				centre.x+=signf(point.x)*.012*dessus
				centre.y+=.012*dessus
		if point.z>.035 and point.y>1.25:
			# Les normales copiées des petits plis ne décrivent plus le
			# bombé du dos quand un pli entier tient dans une seule face.
			var dos := Vector3(point.x*2.7,maxf(0,(point.y-1.317)*7.),1.).normalized()
			if unite.dot(dos)>0.:
				unite=unite.normalized().lerp(dos,.48*smoothstep(.035,.122,point.z))
		for j: int in ids:
			p[j]=centre
			if unite.length_squared()>.01:
				n[j]=n[j].lerp(unite.normalized(),.81).normalized()
	surface[Mesh.ARRAY_VERTEX]=p
	surface[Mesh.ARRAY_NORMAL]=n
