extends RefCounted
## Profils de src/faune/silhouettes.js, ramenés à l'avant -Z.
## Envergure, longueur, rayon, corde, bout, flèche, queue, couleurs.
const FORMES := [
	[.43,.118,.0155,.049,.001,.038,Vector3(.051,.021,.015),
		["433932","2a2523","8e8179","514438","1a1512","342d29"]],
	[2.05,.60,.095,.34,.23,-.025,Vector3(.19,.109,0),
		["fff7e2","202027","f8ecd9","fff9ef","be4931","f9f3eb"]],
	[1.08,.345,.056,.158,.001,.08,Vector3(.111,.071,0),
		["adbac6","28282d","eeeae0","faf6ed","b4432b","edeae6"]],
	[.66,.27,.046,.13,.03,.06,Vector3(.1,.046,0),
		["8f959d","414454","a4a8ac","485668","3a3432","6a7078"]]
]
var points := PackedVector3Array()
var teintes := PackedColorArray()
var plis := PackedVector2Array()
var normales := PackedVector3Array()
var faces := PackedInt32Array()


func _point(p: Vector3, c: Color, u := 0.0, v := 0.0, n := Vector3.UP) -> void:
	points.append(p)
	teintes.append(c)
	plis.append(Vector2(u,v))
	normales.append(n)


func _pan(a: int, b: int, c: int, d: int) -> void:
	faces.append_array(PackedInt32Array([a,b,c,b,d,c]))


func faire(espece: int) -> ArrayMesh:
	var f: Array = FORMES[espece]
	var demi: float = f[0]*.5
	var l: float = f[1]
	var r: float = f[2]
	var corde: float = f[3]
	var bout: float = f[4]
	var fleche: float = f[5]
	var q: Vector3 = f[6]
	var palette: Array[Color] = []
	for s: String in f[7]:
		palette.append(Color(s).srgb_to_linear())
	var cigogne := espece==1
	var pigeon := espece==3
	var dos := palette[2] if espece in [1,2] else palette[0]
	var tete := l*.42
	var rt := r*.66
	var profils := [[-.5*l,.004,r*.12,dos],[-.36*l,0,.5*r,dos],[-.12*l,0,.95*r,dos],
		[.12*l,0,r,dos],[.28*l,0,.8*r,dos]]
	if cigogne:
		profils.append_array([[.38*l,0,.04,dos],[.45,0,.024,dos],[.644,.008,.021,dos]])
		tete = .69
		rt = .042
	elif pigeon:
		profils.append([.34*l,.008,.032,Color("346060").srgb_to_linear()])
	profils.append_array([[tete,0,rt,palette[3]],[tete+1.3*rt,0,.7*rt,palette[3]],
		[tete+1.75*rt,0,.34*rt,palette[4]],[tete+rt*(5.2 if cigogne else 2.65),-.21*rt,.001,palette[4]]])
	if espece==0:
		# Tête aplatie et bec très court. Gorge pâle, dos brun de suie.
		profils[-1][0] = tete+2.03*rt
	if espece==2:
		# Nuque resserrée, calotte arrondie au-dessus de la ligne du dos.
		profils.resize(5)
		profils[4] = [.089,.002,.042,dos]
		tete = .157
		rt = .032
		profils.append_array([[.121,.009,.029,dos],[.139,.016,.028,palette[3]],
			[tete,.019,.034,palette[3]],[.18,.018,.03,palette[3]],
			[.196,.012,.014,palette[3]],[.201,.012,.011,palette[4]],
			[.241,.007,.002,palette[4]]])
	var n := 8
	for k in profils.size():
		var a: Array = profils[k]
		var j := points.size()
		for i in n:
			var dir := Vector3(sin(TAU*i/n), cos(TAU*i/n),0)
			var col: Color = a[3]
			if k < 5 and dir.y < -.2:
				col = col.lerp(palette[2],.76)
			if espece==0 and k in [5,6] and dir.y<-.3:
				col = Color("c9b9a2").srgb_to_linear()
			if espece==2 and k<5 and dir.y>.35:
				col = col.lerp(palette[0],.85)
			var normale := dir
			if pigeon:
				var avant: Array = profils[maxi(0,k-1)]
				var apres: Array = profils[mini(profils.size()-1,k+1)]
				normale.z = (apres[2]-avant[2])/(apres[0]-avant[0])
				normale = normale.normalized()
			_point(Vector3(0,a[1],-a[0])+dir*float(a[2]),col,0,0,normale)
			if k:
				var b := j+(i+1)%n
				_pan(j+i-n,j+i,b-n,b)
	for s: float in [-1.,1.]:
		var j := points.size()
		# Cercle de l'iris et pupille au sommet de la joue.
		var oeil := Vector3(s*rt*.9,rt*.18,-tete-.46*rt)
		if espece==2:
			oeil = Vector3(s*.033,.024,-.168)
		for i in 7:
			var a := i*TAU/7.
			var dir := Vector3(0,cos(a),sin(a))
			_point(oeil+dir*rt*.19,Color(.42,.18,.04) if pigeon else Color(.025,.018,.012))
			_point(oeil+dir*rt*.11+Vector3.RIGHT*s*.001,Color(.002,.002,.003))
			var b := j+2*((i+1)%7)
			_pan(j+2*i,j+2*i+1,b,b+1)
			faces.append_array(PackedInt32Array([j+2*i+1,b+1,j+14]))
		_point(oeil+Vector3.RIGHT*s*.001,Color(.002,.002,.003))
		j = points.size()
		for i in 2:
			_point(Vector3(s*i*r*.5,.003,l*.4),palette[5])
			_point(Vector3(s*i*q.y,0,l*.4+q.x+q.z*(i*1.4-.4)),palette[5]*.8)
		if s>0. and espece in [0,2]:
			_pan(j,j+2,j+1,j+3)
		else:
			_pan(j,j+1,j+2,j+3)
		if cigogne or pigeon:
			j = points.size()
			for i in 2:
				var x := s*(.012+i*.009)
				_point(Vector3(x,0,l*.22 if cigogne else .012),palette[4])
				if cigogne:
					_point(Vector3(x*1.6,-.035,.74),palette[4])
				else:
					_point(Vector3(x,-.084,.019),Color(.32,.08,.063),0,1)
					_point(Vector3(x*1.4,-.085,-.013),Color(.32,.08,.063),0,1)
			if cigogne:
				_pan(j,j+1,j+2,j+3)
			else:
				_pan(j,j+1,j+3,j+4)
				_pan(j+1,j+2,j+4,j+5)
		if espece==0 or espece==2:
			_aile(s,demi,espece==0,palette)
			continue
		var m := 10
		for i in m+1:
			var t := float(i)/m
			var x := lerpf(r*.55,demi*(.8 if cigogne else 1.),t)
			var poignet := exp(-pow(absf(t-.42)/.2,2))
			var bord := -.2*l-.22*corde*poignet+fleche*t*t*1.3
			var largeur := lerpf(corde,bout,pow(t,1.5))
			if not cigogne:
				largeur *= 1.-.75*maxf(0,(t-.85)/.15)
			j = points.size()
			for h in 3:
				var u := .5*h
				var noir := smoothstep(.7,.9,t)
				if cigogne:
					noir = maxf(smoothstep(.55,.77,t),smoothstep(.3,.85,u))
				var c := palette[0].lerp(palette[1],maxf(noir,.7*smoothstep(.5,.85,u)))
				_point(Vector3(s*x,.35*r+.055*largeur*sin(PI*u),bord+largeur*u),c,x/demi,u)
				if i and h:
					_pan(j+h-4,j+h-3,j+h-1,j+h)
		if cigogne:
			for i in 7:
				var u := i/6.
				var a := -.32+1.05*u
				var base := Vector3(s*.77*demi,.35*r,-l*.2+fleche+bout*(.04+.8*u))
				var fin := base+Vector3(s*cos(a),.07,sin(a)*.8)*demi*(.26-.1*absf(u-.3))
				j = points.size()
				for d: float in [-1.,1.]:
					_point(base+Vector3.BACK*d*.023,palette[1],.77,u)
					_point(fin+Vector3.BACK*d*.009,palette[1],absf(fin.x)/demi,u)
				_pan(j,j+1,j+2,j+3)
	var tab := []
	tab.resize(Mesh.ARRAY_MAX)
	tab[Mesh.ARRAY_VERTEX] = points
	tab[Mesh.ARRAY_COLOR] = teintes
	tab[Mesh.ARRAY_NORMAL] = normales
	tab[Mesh.ARRAY_TEX_UV] = plis
	tab[Mesh.ARRAY_INDEX] = faces
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,tab)
	return mesh


# Coupes mesurées depuis l'axe du corps. Bord d'attaque, bord de fuite,
# hauteur du poignet. Les deux peaux partagent les bords, le profil est
# cambré et s'amincit jusqu'à la dernière rémige.
const FAUX := [
	[.042,-.029,.018,.004],[.16,-.033,.013,.006],
	[.30,-.035,.007,.0065],[.43,-.034,.003,.006],
	[.53,-.031,.003,.005],[.62,-.026,.005,.004],
	[.71,-.018,.009,.003],[.79,-.007,.014,.002],
	[.86,.005,.022,.001],[.92,.018,.031,0],
	[.965,.029,.037,-.001],[1.,.043,.0435,-.002]]
const MOUETTE := [
	[.056,-.062,.108,.021],[.2,-.073,.092,.032],
	[.32,-.091,.066,.049],[.45,-.107,.046,.071],
	[.52,-.107,.032,.076],[.61,-.090,.023,.068],
	[.71,-.053,.026,.051],[.79,-.017,.043,.039],
	[.87,.026,.067,.027],[.93,.060,.087,.022],
	[.97,.085,.098,.020],[1.,.108,.109,.019]]


func _aile(s: float, rayon: float, vif: bool, palette: Array[Color]) -> void:
	var coupes := FAUX if vif else MOUETTE
	for i in coupes.size():
		var a: Array = coupes[i]
		var t: float = a[0]
		var j := points.size()
		for h in 4:
			var u: float = [0.,.31,1.,.37][h]
			var corde: float = a[2]-a[1]
			var y: float = a[3] + corde * [0.,.085,-.026,-.037][h]
			var z: float = a[1]+u*corde
			var sombre := smoothstep(.44 if vif else .62,.93,t)
			var c := palette[0].lerp(palette[1],sombre)
			if not vif and (h==2 or i>=10):
				c = c.lerp(palette[3],.91 if i<=6 or i==11 else .14)
			elif vif and h==2:
				c = c.lerp(palette[2],.24)
			if h==3:
				c = c.lerp(palette[2],(.42 if vif else .97)*(1.-sombre))
			var nor := Vector3(0,1.,[-.24,0.,.15,.025][h]).normalized()
			_point(Vector3(s*rayon*t,y,z),c,t,u,nor)
			if i:
				var k := j+(h+1)%4
				if s>0.:
					_pan(j+h-4,j+h,k-4,k)
				else:
					_pan(k-4,k,j+h-4,j+h)
