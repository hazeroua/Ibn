extends RefCounted
## Une fois par coupe à la préparation de la réserve. Conserver les
## formes assises, les tangentes du métier et toutes les cartes existantes.
const Plis := preload("res://corps/couture/pans.gd")
static var cache: Dictionary[ArrayMesh,ArrayMesh]={}

static var portraits: Dictionary[ArrayMesh,ArrayMesh]={}
static var rue: Dictionary[ArrayMesh,ArrayMesh]={}

static func preparer(s: Skeleton3D,jeu:=false) -> void:
	var plis := s.get_node(^"Pans") as Plis
	var tissu := plis.niveaux[1]
	var mailles := rue if jeu else cache
	if not mailles.has(tissu):
		mailles[tissu]=_coudre(tissu,jeu)
	plis.niveaux[1]=mailles[tissu]
	if jeu:
		# La régie et la vue rapprochée doivent pointer sur la même
		# ressource, y compris au retour d'un niveau soudé.
		var visage := plis.niveaux[0]
		if not portraits.has(visage):
			var copie := visage.duplicate(false) as ArrayMesh
			var niveaux: Array=visage.get_meta(&"niveaux").duplicate()
			niveaux[0]=mailles[tissu]
			copie.set_meta(&"niveaux",niveaux)
			portraits[visage]=copie
		plis.niveaux[0]=portraits[visage]
		plis.sujet._source_proche=portraits[visage]
		if plis.niveau==0: plis.sujet._drape.maille.mesh=portraits[visage]
	if plis.niveau==0: plis.habit.mesh=mailles[tissu]

static func _coudre(tissu: ArrayMesh,jeu: bool) -> ArrayMesh:
	var a := tissu.surface_get_arrays(0)
	var formes := tissu.surface_get_blend_shape_arrays(0)
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	# Le pivot auxiliaire suit la moitié de la rotation transférée.
	# La manche ne s'écrase plus entre deux os presque perpendiculaires.
	var emmanchure := {}
	for i in p.size():
		var j := 4*i
		var b := os[j]
		if b not in [9,10,33,34] or (uv[i]!=Vector2.ZERO and (uv[i].x>.382 or uv[i].y<.556)): continue
		var cote := int(b>30)
		var auxiliaire := 65+2*cote
		var dose := 0.
		if p[i].y>1.25:
			dose=.48*smoothstep(1.25,1.365,p[i].y)
		elif p[i].y>.99:
			dose=.68*(1.-smoothstep(.005,.108,absf(p[i].y-1.109)))
			auxiliaire+=1
		else:
			dose=.82*(1.-smoothstep(.865,.99,p[i].y))
			auxiliaire=11+24*cote
		if poids[j+3]>.0001 or dose<=0.: continue
		for k in 3: poids[j+k]*=1.-dose
		os[j+3]=auxiliaire
		poids[j+3]=dose
		if p[i].y>1.25: emmanchure[Vector3i((p[i]*10000.).round())]=j
	# Le torse et la manche partagent le même point de couture, avec
	# deux UV différents. Ne jamais séparer ces deux copies au lever du bras.
	for i in p.size():
		if p[i].y<=1.25: continue
		var j: int=emmanchure.get(Vector3i((p[i]*10000.).round()),-1)
		if j<0 or j==i*4: continue
		for k in 4:
			os[i*4+k]=os[j+k]
			poids[i*4+k]=poids[j+k]
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	_ourler(a,formes)
	# Poids de soulèvement du pan pour chaque genou. Le pantalon
	# et le buste n'en reçoivent aucun, même en profonde flexion.
	var tons: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var pans := PackedVector2Array()
	pans.resize(p.size())
	var banc: PackedVector3Array=formes[0][0]
	for i in p.size():
		var v := p[i]
		var bain := roundi(tons[i].a*255.)/64
		if bain not in [1,2] or os[4*i] in [9,10,33,34]: continue
		var avant := 1.-smoothstep(-.046,.058,v.z)
		var bas := 1.-smoothstep(.69,1.011,v.y)
		# Le pied du clip assis se pose plus loin que celui du patron.
		# Donner du jeu au bas de la robe devant le tibia.
		banc[i].z-=.061*avant*(1.-smoothstep(.41,.537,v.y))
		pans[i]=avant*bas*Vector2(smoothstep(-.125,.066,-v.x),smoothstep(-.125,.066,v.x))
	formes[0][0]=banc
	if not jeu: a[Mesh.ARRAY_TEX_UV2]=pans
	for pied in [30,54]:
		_chausser(a,formes,pied)
	var resultat := ArrayMesh.new()
	resultat.blend_shape_mode=tissu.blend_shape_mode
	for i in tissu.get_blend_shape_count():
		resultat.add_blend_shape(tissu.get_blend_shape_name(i))
	resultat.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,formes)
	resultat.surface_set_material(0,tissu.surface_get_material(0))
	resultat.custom_aabb=tissu.custom_aabb
	for cle in tissu.get_meta_list():
		resultat.set_meta(cle,tissu.get_meta(cle))
	return resultat

# Ramener la dernière rangée de la doublure à l'intérieur du poignet.
# Sans cette fermeture, on voit le mur par le creux du coude.
static func _ourler(a: Array,formes: Array) -> void:
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var p: PackedVector3Array=a[0]
	var couleurs: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var toutes := [a]
	toutes.append_array(formes)
	for i in range(1,p.size()-8):
		if os[4*i] not in [10,34] or p[i].y>.96: continue
		if uv[i]!=Vector2.ZERO or uv[i-1].x<=0.: continue
		if p[i].distance_to(p[i-1])>.001: continue
		var fin := i+3
		while fin+2<p.size() and fin<i+96 and p[i].distance_to(p[fin])>.001:
			fin+=3
		if fin+2>=p.size() or fin-i<18 or p[i].distance_to(p[fin])>.001: continue
		for k in range(i+2,fin+3,3):
			var ton := couleurs[k]
			couleurs[k]=Color(ton.r*.21,ton.g*.21,ton.b*.21,.19)
		for forme: Array in toutes:
			var points: PackedVector3Array=forme[0]
			var milieu := Vector3.ZERO
			for k in range(i,fin,3): milieu+=points[k]
			milieu/=float((fin-i)/3)
			for k in range(i+2,fin+3,3):
				points[k]=points[k].lerp(milieu,.78)+Vector3.UP*.012
			forme[0]=points
	a[Mesh.ARRAY_COLOR]=couleurs

const TOURS := [12,16,24,24] # plus de points en bas, au bord du cuir
static func _chausser(a: Array,formes: Array,pied: int) -> void:
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var debut := -1
	var nombre := 0
	for i in os.size()/4:
		if os[4*i]==pied:
			if debut<0: debut=i
			if i!=debut+nombre: return
			nombre+=1
	# Le patron de premier plan comporte 8 anneaux de 12 et une couture.
	if nombre!=104: return
	var fin := debut+nombre
	var indices: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var suite := PackedInt32Array()
	for i in range(0,indices.size(),3):
		var garder := false
		for k in 3:
			if indices[i+k]<debut or indices[i+k]>=fin: garder=true
		if garder:
			for k in 3: suite.append(indices[i+k])
	# Réaffecter le centre de la semelle au contour, à budget constant.
	var premier := debut+13
	var centre := premier+80
	var teintes: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var cartes: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var cuir := teintes[debut+26]
	# Les deux patrons tournent dans le même sens autour du pied.
	var b := debut
	var avant := 12
	for r in 4:
		var tour: int=TOURS[r]
		var couleur: Color=cuir*[1.1,1.19,1.02,.58][r]
		couleur.a=cuir.a
		for k in tour+1:
			cartes[premier+k]=Vector2(-1.-float(k)/tour,2.+r)
			teintes[premier+k]=couleur
		_relier(suite,b,avant,premier,tour)
		b=premier
		avant=tour
		premier+=tour+1
	for k in avant:
		_face(suite,b+k+1,centre,b+k)
	cartes[centre]=Vector2(-1.5,6.)
	teintes[centre]=teintes[b]
	a[Mesh.ARRAY_COLOR]=teintes
	a[Mesh.ARRAY_TEX_UV]=cartes
	_profil(a,debut)
	for forme in formes: _profil(forme,debut)
	# Le haut de la chaussure est partagé avec le tibia. Après ce
	# raccord, le bout suit les orteils quand le talon se soulève.
	var points: PackedVector3Array=a[0]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	for i in range(debut+13,centre+1):
		var pli := smoothstep(.075,.143,-points[i].z)
		os[4*i+1]=pied+1
		poids[4*i]=1.-pli
		poids[4*i+1]=pli
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	a[Mesh.ARRAY_INDEX]=suite

static func _relier(l: PackedInt32Array,haut: int,n: int,bas: int,m: int) -> void:
	var i := 0
	var j := 0
	while i<n or j<m:
		if (i+1)*m<=(j+1)*n:
			_face(l,haut+i+1,bas+j,haut+i)
			i+=1
		else:
			_face(l,haut+i,bas+j+1,bas+j)
			j+=1

static func _face(l: PackedInt32Array,i: int,j: int,k: int) -> void:
	l.append(i)
	l.append(j)
	l.append(k)

static func _profil(a: Array,b: int) -> void:
	var p: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array=a[Mesh.ARRAY_NORMAL]
	var source := p.slice(b,b+104)
	var cote := signf(source[3].x-source[9].x)
	var indice := b+13
	for r in 4:
		var d: int=[13,39,65,78][r]
		var tour: int=TOURS[r]
		for k in tour+1:
			var angle := TAU*k/tour
			angle-=.124*sin(2.*angle)
			var u := fposmod(angle*12./TAU,12.)
			var j := floori(u)
			var q := source[d+j].cubic_interpolate(source[d+(j+1)%12],source[d+(j+11)%12],source[d+(j+2)%12],u-j)
			if r==0:
				# Bombé du cou-de-pied entre les deux profils de la forme.
				var m := 26
				var dessus := source[m+j].cubic_interpolate(source[m+(j+1)%12],source[m+(j+11)%12],source[m+(j+2)%12],u-j)
				q=q.lerp(dessus,.63)
			else:
				var avant := smoothstep(.075,.223,-q.z)
				var talon := 1.-smoothstep(-.074,.042,q.z)
				# Continuité de la trépointe autour du nez.
				q.y=[0.,.037,.018,.001][r]+.002*talon+.012*avant*avant
			p[indice]=q
			var haut: float=[1.05,.51,.035,-.26][r]
			normales[indice]=-Vector3(cote*sin(angle),haut,cos(angle)*.49).normalized()
			indice+=1
	var centre := b+93
	p[centre]=(source[78]+source[84])*.5
	p[centre].y=.001
	normales[centre]=Vector3.UP
	a[Mesh.ARRAY_VERTEX]=p
	a[Mesh.ARRAY_NORMAL]=normales
