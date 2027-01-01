extends RefCounted
## Remploi du budget de sommets des souliers et du raccord de cheville.
## Les formes de pose et les poids de l'avant-pied restent dans la même surface.
var p: PackedVector3Array
var normales: PackedVector3Array
var tons: PackedColorArray
var uv: PackedVector2Array
var os: PackedInt32Array
var poids: PackedFloat32Array
var faces: PackedInt32Array
var teint: Color
var pied: int
var sens: float
var centre: float
var base: int
var prochain: int

func fabriquer(source: ArrayMesh,peau: Vector3) -> ArrayMesh:
	var a:=source.surface_get_arrays(0)
	var formes:=source.surface_get_blend_shape_arrays(0)
	p=a[0]
	normales=a[1]
	tons=a[Mesh.ARRAY_COLOR]
	uv=a[Mesh.ARRAY_TEX_UV]
	os=a[Mesh.ARRAY_BONES]
	poids=a[Mesh.ARRAY_WEIGHTS]
	faces=a[Mesh.ARRAY_INDEX]
	for b in [30,54]:
		pied=b
		sens=-1. if b==30 else 1.
		var ids:=PackedInt32Array()
		var cheville:=-1
		for i in p.size():
			if os[4*i]==b: ids.append(i)
			if os[4*i]==b-1 and uv[i]==Vector2.ZERO and (cheville<0 or p[i].y<p[cheville].y): cheville=i
		if ids.is_empty():
			push_error("Pied absent "+str(source))
			return source
		base=ids[0]
		teint=Color(peau.x,peau.y,peau.z,.22) if peau.length_squared()>.001 else tons[maxi(0,cheville)]
		if cheville>=0:
			# Le bas du tibia est déjà peint sur le même habit.
			teint=tons[cheville].lerp(teint,.28)
		teint.a=.166
		var boite:=AABB(p[base],Vector3.ZERO)
		for j in ids: boite=boite.expand(p[j])
		centre=boite.get_center().x
		if ids.size()==104 and ids[-1]==base+103:
			_proche()
		else:
			_loin(ids,boite)
		for forme: Array in formes:
			var sommets: PackedVector3Array=forme[0]
			var directions: PackedVector3Array=forme[1]
			for i in ids:
				sommets[i]=p[i]
				directions[i]=normales[i]
			forme[0]=sommets
			forme[1]=directions
	a[0]=p
	a[1]=normales
	a[Mesh.ARRAY_COLOR]=tons
	a[Mesh.ARRAY_TEX_UV]=uv
	a[Mesh.ARRAY_BONES]=os
	a[Mesh.ARRAY_WEIGHTS]=poids
	a[Mesh.ARRAY_INDEX]=faces
	var nu:=ArrayMesh.new()
	nu.blend_shape_mode=source.blend_shape_mode
	for j in source.get_blend_shape_count(): nu.add_blend_shape(source.get_blend_shape_name(j))
	nu.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,formes)
	nu.surface_set_material(0,source.surface_get_material(0))
	nu.custom_aabb=source.custom_aabb
	if source.has_meta(&"fusion"): nu.set_meta(&"fusion",true)
	nu.set_meta(&"pieds_nus",source)
	return nu

func _sommet(v: Vector3,n: Vector3,valeur:=1.) -> void:
	var i:=prochain
	prochain+=1
	p[i]=v
	normales[i]=n.normalized()
	uv[i]=Vector2(-.5,0.)
	tons[i]=teint*Color(valeur,valeur,valeur,1.)
	var flexion:=smoothstep(.072,.148,-v.z)
	for k in 4:
		os[4*i+k]=pied+mini(k,1)
		poids[4*i+k]=1.-flexion if k==0 else (flexion if k==1 else 0.)

func _triangle(a: int,b: int,c: int) -> void:
	var inverse:=(p[b]-p[a]).cross(p[c]-p[a]).dot(normales[a]+normales[b]+normales[c])>0.
	faces.append(a)
	faces.append(c if inverse else b)
	faces.append(b if inverse else c)

func _proche() -> void:
	var anciennes:=faces
	faces=PackedInt32Array()
	for i in range(0,anciennes.size(),3):
		var garder:=false
		for j in 3:
			var v:=anciennes[i+j]-base
			if v<0 or v>=104: garder=true
		if garder:
			for j in 3: faces.append(anciennes[i+j])
	prochain=base
	var axe:=Vector3.ZERO
	for i in 12: axe+=p[base+i]/12.
	centre=axe.x
	# Le tour du tibia conserve ses indices pour se raccorder sans couture.
	var tour:=signf(p[base+3].x-p[base+9].x)
	for i in 13:
		var t:=TAU*i/12.
		var dir:=Vector3(tour*sin(t),0,cos(t))
		var v:=Vector3(centre,.083+.004*absf(dir.x),0.)+dir*Vector3(.034,0,.039)
		_sommet(v,dir+Vector3.DOWN*.06)
	# Coupes transversales du calcanéum aux métatarses.
	var debut:=prochain
	for r in 7:
		var z:float=[.06,.044,.006,-.043,-.092,-.132,-.162][r]
		var largeur:float=[.024,.035,.038,.038,.046,.052,.049][r]
		var haut:float=[.048,.06,.069,.068,.052,.041,.032][r]
		var creux:float=[.0,.0,.004,.016,.009,.001,.001][r]
		for k in 7:
			var t:=TAU*k/7.
			var x:=sin(t)
			var bas:=creux*(1.-sens*x)*.68
			var h:=lerpf(bas,haut,pow(maxf(0.,(cos(t)+.9)/1.9),1.08))
			var v:=Vector3(centre+x*largeur+sens*.003*r/6.,h+.001,z)
			var n:=Vector3(x,cos(t),.79 if r==0 else (-.35 if r==6 else 0.))
			if r<=3 and k in [1,6]: n.y=.46
			_sommet(v,n,.8+.2*smoothstep(.002,.026,h))
		# Calculer le sens des faces seulement une fois le tour complet.
		# Le sommet suivant portait encore la position de l'ancien soulier.
		for k in 7:
			if r>0 and (r>3 or k not in [0,6]):
				var a:=debut+r*7+k
				var b:=debut+r*7+(k+1)%7
				_triangle(a,b,a-7)
				_triangle(b,b-7,a-7)
	for r: int in [0,6]:
		var j:=debut+r*7
		for i in range(1,6): _triangle(j,j+i,j+i+1)
	# Bord de l'ouverture du cou-de-pied, en partant du talon.
	var bord: Array[int]=[0,1,8,15,22,21,27,20,13,6,0]
	if tour<0: bord.reverse()
	var suivant:=0
	for i in 12:
		var j:=debut+bord[suivant]
		_triangle(base+i,base+i+1,j)
		if roundi((i+1)*10./12.)>suivant:
			suivant+=1
			_triangle(base+i+1,debut+bord[suivant],j)
	# Chaque orteil a son relief, son bout et une attache sous le cou-de-pied.
	for i in 5:
		var x:float=[-.033,-.011,.008,.025,.040][i]
		var rayon:float=[.0127,.0105,.0094,.0084,.0076][i]
		var longueur:float=[.203,.201,.195,.186,.176][i]
		var origine:=Vector3(centre+sens*x,.003+rayon,-longueur+.009)
		var j:=prochain
		_sommet(Vector3(origine.x,.018,-.122),Vector3.BACK)
		for k in 6:
			var t:=TAU*k/6.
			var n:=Vector3(sin(t),cos(t),0.)
			_sommet(origine+n*rayon,n,1.04)
		_sommet(origine+Vector3.FORWARD*.009,Vector3.FORWARD,1.02)
		for k in 6:
			_triangle(j,j+1+k,j+1+(k+1)%6)
			_triangle(j+7,j+1+k,j+1+(k+1)%6)
	assert(prochain==base+102)

func _loin(ids: PackedInt32Array,boite: AABB) -> void:
	# La silhouette éloignée garde la voûte, le talon et le biseau des orteils.
	for i in ids:
		prochain=i
		var v:=p[i]
		var t:=inverse_lerp(boite.end.z,boite.position.z,v.z)
		var x:=v.x-centre
		var interne:=smoothstep(-.032,.032,-sens*x)
		var bout:=smoothstep(.58,1.,t)
		v.x=centre+x*lerpf(.72,.93,bout)
		v.y*=1.-.49*bout
		v.y+=(1.-smoothstep(.0,.049,v.y))*interne*.021*exp(-48.*pow(t-.43,2.))
		v.z=lerpf(.063,-.2,t)+bout*.016*(1.-interne)
		_sommet(v,normales[i],.8+.2*smoothstep(.0,.03,v.y))