extends SceneTree
## Donner de l'aisance aux habits déjà cousus. Une manche n'est pas un tube :
## elle part de l'épaule, s'élargit, et son trop-plein pend du côté où le
## coude se plie. Le buste blouse sur la ceinture, la jupe s'évase, le
## seroual bouffe au-dessus de la cheville.
## node outils/godot.mjs script res://corps/couture/outils/ampleur.gd [nom…]
## Chaque habit garde la marque `ampleur` : il n'est jamais élargi deux fois.
const DOSSIER := "res://corps/couture/"
const EPAULE := Vector3(.178,1.385,.005)
const POIGNET := Vector3(.205,.861,.005)
## Les dessus qui recouvrent la manche ou le buste gardent leur coupe.
const SANS_MANCHE := ["ouvert","voile","haik"]
## Sous un manteau, seule la robe qui dépasse de l'ourlet s'évase.
const COUVERTE := ["ouvert","ferme","cavalier","rejete"]
const BUSTE := ["simple","foulard","tablier"]
var vus := {}
var port := ""
var coude_long := 0.

func _initialize() -> void:
	var noms := []
	for a in OS.get_cmdline_user_args(): noms.append(a+".res")
	if noms.is_empty():
		for f in DirAccess.get_files_at(DOSSIER):
			if f.ends_with(".res"): noms.append(f)
	for f: String in noms:
		var peau := load(DOSSIER+f) as ArrayMesh
		if not peau or peau.has_meta(&"ampleur"): continue
		vus.clear()
		_peau(peau,peau)
		for autre: ArrayMesh in peau.get_meta(&"variantes",[]): _peau(autre,peau)
		port="simple"
		for robe: ArrayMesh in peau.get_meta(&"robes",[]): _maille(robe)
		peau.set_meta(&"ampleur",1)
		print(f," ",peau.get_meta(&"port")," mailles ",vus.size()," ",error_string(ResourceSaver.save(peau,DOSSIER+f,ResourceSaver.FLAG_COMPRESS)))
	quit()

func _peau(peau: ArrayMesh,source: ArrayMesh) -> void:
	port=str(source.get_meta(&"port"))
	var niveaux: Array=peau.get_meta(&"niveaux")
	for k in range(0,niveaux.size(),2): _maille(niveaux[k])

func _maille(m: ArrayMesh) -> void:
	if vus.has(m): return
	vus[m]=true
	assert(m.get_surface_count()==1)
	var a := m.surface_get_arrays(0)
	var formes := m.surface_get_blend_shape_arrays(0)
	var format := m.surface_get_format(0)
	var mat := m.surface_get_material(0)
	var mode := m.blend_shape_mode
	var noms := []
	for i in m.get_blend_shape_count(): noms.append(m.get_blend_shape_name(i))
	var p: PackedVector3Array=a[0]
	var uv: PackedVector2Array=a[4]
	var fil: PackedVector2Array=a[5]
	var neuf := p.duplicate()
	for i in p.size(): neuf[i]=_point(p[i],uv[i],fil[i])
	if port in ["ouvert","ferme"]: _manteau(a,p,neuf,uv,fil)
	var fond := p.duplicate()
	a[0]=neuf
	_normales(a,fond)
	for f in formes:
		var q: PackedVector3Array=f[0]
		var relatif := mode==Mesh.BLEND_SHAPE_MODE_RELATIVE
		for i in q.size():
			# Assis, seuls les bras et le buste gardent le nouveau patron.
			# La lèvre de l'ourlet a sa carte en haut de page, mais suit la jupe.
			var haut := p[i].y>.8 and (uv[i].y<.16 or uv[i].y>.555)
			if haut and fil[i].x==2. and not relatif: q[i]+=neuf[i]-p[i]
			elif not haut and relatif: q[i]-=neuf[i]-p[i]
		f[0]=q
	# Au-delà du coude le tissu suit l'os de manche, plus l'avant-bras.
	if port not in SANS_MANCHE: _poids(a,p)
	m.clear_surfaces()
	m.clear_blend_shapes()
	for n in noms: m.add_blend_shape(n)
	m.blend_shape_mode=mode
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,formes,{},format&(Mesh.ARRAY_FLAG_USE_8_BONE_WEIGHTS|Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES))
	m.surface_set_material(0,mat)

static func _douce(a: float,b: float,x: float) -> float:
	return smoothstep(a,b,x)

func _point(p: Vector3,uv: Vector2,fil: Vector2) -> Vector3:
	if fil.x==2. and uv.x>=0. and uv.x<.56:
		if uv.y>.555 and uv.y<.83: return p if port in SANS_MANCHE else _manche(p)
		if absf(fil.y)>=1. and fil.y!=0.: return _jupe(p)
		if uv.y<.215 and port in BUSTE: return _buste(p)
	elif fil.x==1. and uv.y>.77: return _jambe(p)
	return p

func _manche(p: Vector3) -> Vector3:
	var signe := signf(p.x)
	var h := EPAULE*Vector3(signe,1.,1.)
	var axe := POIGNET*Vector3(signe,1.,1.)-h
	var s := clampf((p-h).dot(axe)/axe.length_squared(),0.,1.04)
	var r := p-h-axe*s
	var rayon := r.length()
	if rayon<.001: return p
	var n := r/rayon
	var ample := .031*_douce(.08,.45,s)+.026*_douce(.40,.97,s)
	# L'aisselle compte sa place. Le bas de manche est un cercle : le poids
	# (couture/manches.gd) lui donne sa forme en jeu.
	var dedans := maxf(0.,-n.x*signe)*(1.-_douce(.45,.62,s))
	ample*=1.-.72*dedans
	# Trois grands plis obliques, calmes à l'épaule.
	var tour := atan2(n.z,n.x*signe)
	ample+=.0065*sin(3.*tour+7.*s)*_douce(.16,.4,s)*(1.-dedans)
	return p+n*ample

func _buste(p: Vector3) -> Vector3:
	var n := Vector3(p.x,0.,p.z*1.35)
	if n.length()<.02: return p
	n=n.normalized()
	# La laine tirée dans la ceinture retombe par-dessus.
	var blouse := _douce(.985,1.06,p.y)*(1.-_douce(1.10,1.34,p.y))
	var tour := atan2(n.z,n.x)
	var q := p+n*blouse*(.011+.009*sin(5.*tour+1.3)+.005*sin(11.*tour))
	q.y-=.016*_douce(1.0,1.05,p.y)*(1.-_douce(1.06,1.2,p.y))
	return q

func _jupe(p: Vector3) -> Vector3:
	var n := Vector3(p.x,0.,p.z*1.2)
	if n.length()<.02: return p
	n=n.normalized()
	var bas := _douce(.90,.20,p.y)
	var haut := _douce(.90,.62,p.y)
	if port in COUVERTE:
		bas=_douce(.44,.16,p.y)
		haut=bas
		# Au-dessus de l'ourlet, la robe rentre : elle ne perce plus le manteau.
		p-=n*(.046 if port=="ferme" else .012)*_douce(.93,.80,p.y)*_douce(.30,.46,p.y)*maxf(0.,-n.z)
	var tour := atan2(n.z,n.x)
	var plis := sin(9.*tour+.8*sin(2.*tour))
	# Les mains passent entre 70 et 90 cm : l'évasement vient dessous.
	return p+n*(.012*haut+.036*bas+.013*plis*haut)

func _jambe(p: Vector3) -> Vector3:
	var signe := signf(p.x)
	var n := Vector3(p.x-signe*.095,0.,p.z)
	if n.length()<.01: return p
	n=n.normalized()
	if n.x*signe<0.: n.x*=.45
	var bouffe := _douce(.15,.27,p.y)*(1.-.55*_douce(.5,.75,p.y))
	var q := p+n*.027*bouffe
	q.y-=.012*_douce(.2,.3,p.y)*(1.-_douce(.3,.45,p.y))
	return q

## Poser le manteau sur la robe. Il touche l'épaule et la poitrine, puis
## tombe d'aplomb du point le plus large : jamais un tonneau autour du corps.
const TOURS := 24
const PAS := .04
func _manteau(a: Array,p: PackedVector3Array,neuf: PackedVector3Array,uv: PackedVector2Array,fil: PackedVector2Array) -> void:
	var rangs := 40
	var robe := PackedFloat32Array()
	robe.resize(rangs*TOURS)
	for i in p.size():
		# La ceinture et son noeud comptent : le manteau passe par-dessus.
		if fil[i].x!=6. and (fil[i].x!=2. or uv[i].x>=.56 or uv[i].x<0. or uv[i].y>.555): continue
		var q := neuf[i]
		var k := clampi(int(q.y/PAS),0,rangs-1)*TOURS+posmod(roundi(atan2(q.z,q.x)/TAU*TOURS),TOURS)
		robe[k]=maxf(robe[k],Vector2(q.x,q.z).length())
	# Boucher les trous du relevé avec les voisins, puis laisser pendre.
	for passe in 2:
		var avant := robe.duplicate()
		for r in rangs:
			for t in TOURS:
				if avant[r*TOURS+t]>0.: continue
				for v: int in [r*TOURS+posmod(t+1,TOURS),r*TOURS+posmod(t-1,TOURS),mini(r+1,rangs-1)*TOURS+t,maxi(r-1,0)*TOURS+t]:
					robe[r*TOURS+t]=maxf(robe[r*TOURS+t],avant[v])
	for r in range(mini(33,rangs-2),-1,-1):
		for t in TOURS: robe[r*TOURS+t]=maxf(robe[r*TOURS+t],robe[(r+1)*TOURS+t]*.985)
	var touches := 0
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var w: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var corps: PackedInt32Array=[]
	# Une tunique suit les cuisses : au-dessus d'elle, la cape pend seule.
	var longue := 0.
	for i in p.size():
		if fil[i].x==2. and uv[i].x<.56 and uv[i].x>=0. and uv[i].y<.555:
			corps.append(i)
			longue=maxf(longue,_douce(.40,.34,p[i].y))
	for i in p.size():
		if fil[i].x==2. or fil[i].x==1. or fil[i].x==6.: continue
		# Les lèvres de l'ourlet n'ont pas de carte. Elles suivent leur lé.
		if fil[i].x==0. and (p[i].y<.38 or p[i].y>.8): continue
		if uv[i].y>.556 and uv[i].x<.383: continue
		var q := p[i]
		if q.y>1.47: continue
		# Mêmes attaches que la robe dessous : quand le buste tourne, les deux
		# étoffes tournent ensemble et aucune ne perce l'autre.
		# Devant, jusqu'en bas ; derrière, le manteau garde son propre balancement.
		var accord := maxf(_douce(1.0,1.1,q.y),longue*_douce(.05,-.04,q.z))
		if accord>0. and not corps.is_empty():
			var proche := corps[0]
			var d := INF
			for j in corps:
				var e := neuf[j].distance_squared_to(neuf[i])
				if e<d:
					d=e
					proche=j
			_accorder(os,w,i,proche,accord)
		var rayon := Vector2(q.x,q.z).length()
		var angle := atan2(q.z,q.x)/TAU*TOURS
		var t0 := floori(angle)
		var h := clampf(q.y/PAS-.5,0.,rangs-2.)
		var r0 := int(h)
		var bas := lerpf(robe[r0*TOURS+posmod(t0,TOURS)],robe[r0*TOURS+posmod(t0+1,TOURS)],angle-t0)
		var haut := lerpf(robe[(r0+1)*TOURS+posmod(t0,TOURS)],robe[(r0+1)*TOURS+posmod(t0+1,TOURS)],angle-t0)
		var libre := lerpf(bas,haut,h-r0)+.014+.012*_douce(1.1,.9,q.y)+.008*_douce(1.0,1.15,q.y)+.030*_douce(1.06,.72,q.y)*maxf(0.,-q.z/maxf(.01,rayon))+.007*sin(7.*angle*TAU/TOURS)*_douce(1.2,.9,q.y)
		if rayon<=libre: continue
		var serre := lerpf(rayon,libre,_douce(1.47,1.40,q.y))/rayon
		neuf[i]=Vector3(q.x*serre,q.y,q.z*serre)
		touches+=1
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=w
	print("  manteau posé, sommets rentrés ",touches)

func _accorder(os: PackedInt32Array,w: PackedFloat32Array,i: int,j: int,part: float) -> void:
	var somme := {}
	for k in 4:
		somme[os[4*i+k]]=somme.get(os[4*i+k],0.)+w[4*i+k]*(1.-part)
		somme[os[4*j+k]]=somme.get(os[4*j+k],0.)+w[4*j+k]*part
	var rang := somme.keys()
	rang.sort_custom(func(x,y): return somme[x]>somme[y])
	var total := 0.
	for k in mini(4,rang.size()): total+=somme[rang[k]]
	for k in 4:
		os[4*i+k]=rang[k] if k<rang.size() else 0
		w[4*i+k]=somme[rang[k]]/total if k<rang.size() else 0.

func _poids(a: Array,p: PackedVector3Array) -> void:
	var uv: PackedVector2Array=a[4]
	var fil: PackedVector2Array=a[5]
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var w: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var n := os.size()/p.size()
	for i in p.size():
		if fil[i].x!=2. or uv[i].x<0. or uv[i].x>=.56 or uv[i].y<.68 or uv[i].y>.83: continue
		var part := _douce(1.11,1.0,p[i].y)
		if part<=0.: continue
		var petit := n*i
		for j in n:
			w[n*i+j]*=1.-part
			if w[n*i+j]<w[petit]: petit=n*i+j
		os[petit]=84 if p[i].x<0. else 86
		w[petit]=part
		var somme := 0.
		for j in n: somme+=w[n*i+j]
		for j in n: w[n*i+j]/=somme
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=w

## Normales de la nouvelle forme. Les bords doublés gardent leurs deux faces.
func _normales(a: Array,fond: PackedVector3Array) -> void:
	var p: PackedVector3Array=a[0]
	var avant: PackedVector3Array=a[1]
	var t: PackedFloat32Array=a[2]
	var k: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var sommes := {}
	var anciennes := {}
	for source in 2:
		var q := p if source==0 else fond
		var table: Dictionary=sommes if source==0 else anciennes
		for i in range(0,k.size(),3):
			var n := (q[k[i+2]]-q[k[i]]).cross(q[k[i+1]]-q[k[i]])
			for j in 3:
				var v := k[i+j]
				var cle := [Vector3i((fond[v]*20000.).round()),int(avant[v].dot(n)>0.)]
				table[cle]=table.get(cle,Vector3.ZERO)+n
	for v in p.size():
		if p[v]==fond[v] : continue
		var cle := [Vector3i((fond[v]*20000.).round()),1]
		if not sommes.has(cle) or not anciennes.has(cle): continue
		var n0: Vector3=anciennes[cle].normalized()
		var n1: Vector3=sommes[cle].normalized()
		if n0.length_squared()<.5 or n1.length_squared()<.5: continue
		# Ne transporter que la rotation : les finesses déjà peintes restent.
		var q := Quaternion(n0,n1)
		avant[v]=(q*avant[v]).normalized()
		var d := q*Vector3(t[v*4],t[v*4+1],t[v*4+2])
		t[v*4]=d.x; t[v*4+1]=d.y; t[v*4+2]=d.z
	a[1]=avant
	a[2]=t
