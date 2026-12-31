extends RefCounted
## Une surface par niveau. Rouge = bois, palme, palme sèche ou vue lointaine.
## Vert = prise au vent, bleu = ouverture au ciel, alpha = nuance par palme.
var points := PackedVector3Array()
var normales := PackedVector3Array()
var uv := PackedVector2Array()
var tons := PackedColorArray()
var faces := PackedInt32Array()
var hasard := RandomNumberGenerator.new()
var variante: int
var hauteur: float


func _sommet(p: Vector3,n: Vector3,coord: Vector2,c: Color) -> void:
	points.append(p)
	normales.append(n.normalized())
	uv.append(coord)
	tons.append(c)


func _bande(pas: int) -> void:
	var j := points.size()-1
	faces.append_array([j-pas-1,j-pas,j,j-pas-1,j,j-1])


func _axe(t: float) -> Vector3:
	var x := 0.29*t*t if variante==0 else -0.85*t*t
	return Vector3(x+0.12*sin(PI*t),hauteur*t,0.14*sin(4*t))


func _stipe(pres: bool) -> void:
	var niveaux := [-0.025,0.026,0.15,0.32,0.54,0.73,0.89,0.96,1.02] if pres else [-0.025,0.52,0.91,1.02]
	for j in niveaux.size():
		var t: float = niveaux[j]
		var r := 0.197+0.065*(1-smoothstep(-0.02,0.09,t))+0.136*smoothstep(0.86,1,t)
		for i in 11:
			var a := TAU*(i%10)/10.0+0.085*sin(j*4.3)
			var n := Vector3(cos(a),0,sin(a))
			var rayon := r+0.011*cos(5*a+j)+0.009*sin(3*a-j*2)
			var p := _axe(t)+n*rayon+Vector3.UP*0.036*cos(3*a+j)
			_sommet(p,n,Vector2(i*0.1,p.y*0.94),Color(0,0,1.0-0.64*smoothstep(0.81,1,t),0.5))
			if i and j:
				_bande(11)


func _palme(i: int,pres: bool) -> void:
	var t := i/39.0
	var a := i*2.399963+variante*1.25+hasard.randf_range(-0.13,0.13)
	var d := Vector3(cos(a),0,sin(a))
	var cote := d.cross(Vector3.UP)
	var jeune := i<10
	var seche := i>=36
	var depart := lerpf(1.48,0.94,i/9.0) if jeune else lerpf(1.14,0.04,(i-10)/25.0)
	var fin := lerpf(0.87,-0.36,i/9.0) if jeune else lerpf(-0.66,-1.87,(i-10)/25.0)
	if seche:
		depart = -0.67+0.12*sin(i)
		fin = -2.01
	depart += hasard.randf_range(-0.16,0.16)
	fin += hasard.randf_range(-0.26,0.26)
	var long := hasard.randf_range(3.21,3.54) if jeune or seche else hasard.randf_range(3.41,3.72)
	var largeur := hasard.randf_range(0.425,0.45)
	var roulis := hasard.randf_range(-0.83,0.83)
	var biais := hasard.randf_range(-0.38,0.38)
	var ton := hasard.randf()
	var base := _axe(1)+d*0.13+Vector3.UP*(0.16-0.44*t)
	var nombre := 5 if pres else 4
	# La nervure part d'un seul sommet, enfoui dans la bourre.
	var racine := points.size()
	for j in nombre+1:
		var u := float(j)/nombre
		var angle := lerpf(depart,fin,u)
		var rayon := long/(depart-fin)
		var p := base+rayon*((sin(depart)-sin(angle))*d+(cos(angle)-cos(depart))*Vector3.UP)
		p += cote*biais*u*u
		var axe := d*cos(angle)+Vector3.UP*sin(angle)
		var bord := cote.rotated(axe,roulis*(0.3+u))
		var pli := bord.cross(axe)
		var n := (p-_axe(1)+Vector3.UP*0.38).normalized()
		for k in 3:
			if j==0 and k!=1:
				continue
			if j>0 and not pres and k==1:
				continue
			var ecart := float(k-1)
			var v := p+bord*ecart*largeur+pli*(0.12-0.04*u)*absf(ecart)
			var c := Color((2.0 if seche else 1.0)/255,0.48*u*u,0.22+0.78*u,ton)
			_sommet(v,n+bord*ecart*0.22+pli*0.16,Vector2(0.5+ecart*0.5,u),c)
			if k and j==1:
				faces.append_array([racine,points.size()-1,points.size()-2])
			elif k and j>1:
				_bande(3 if pres else 2)


func _bourre() -> void:
	for i in 6:
		var a := i*TAU/6
		var d := Vector3(cos(a),0,sin(a))
		for j in 2:
			for k in 2:
				var p := _axe(1)+d*(0.22+0.27*j)+d.cross(Vector3.UP)*(k-0.5)*0.58
				p.y -= j*(0.74+0.19*sin(i*7))
				_sommet(p,d,Vector2(k,0.19+0.78*j),Color(2.0/255,0,0.26,0.2))
				if j and k:
					_bande(2)


func _regimes() -> void:
	for i in 2:
		var a := 0.9+i*2.7+variante
		var d := Vector3(cos(a),0,sin(a))
		for sens in 2:
			var bord := d.cross(Vector3.UP).rotated(Vector3.UP,sens*1.41)
			for j in 2:
				for k in 2:
					var p := _axe(1)+d*(0.25+j*0.41)+bord*(k-0.5)*0.43
					p.y -= 0.22+j*(1.12+0.12*i)
					_sommet(p,d+Vector3.DOWN*0.3,Vector2(k,j),Color(4.0/255,0.084*j,0.57,0.72))
					if j and k:
						_bande(2)


func fabriquer(type: int,niveau: int) -> ArrayMesh:
	variante = type
	hauteur = 9.35 if type==0 else 8.55
	hasard.seed = 539+type*201
	if niveau==2:
		# La carte pivote autour du pied. Une vue tous les 45 degrés.
		for j in 2:
			for i in 2:
				_sommet(Vector3((i-0.5)*9,13.8-14.4*j,0),Vector3.BACK,Vector2(i,j),Color(3.0/255,0,1,type))
		_bande(2)
	else:
		_stipe(niveau==0)
		for i in 40:
			_palme(i,niveau==0)
		_regimes()
		if niveau==0:
			_bourre()
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = points
	a[Mesh.ARRAY_NORMAL] = normales
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_COLOR] = tons
	a[Mesh.ARRAY_INDEX] = faces
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	return m
