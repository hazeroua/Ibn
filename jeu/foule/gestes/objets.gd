extends RefCounted
## Petits accessoires en couleurs de sommets. Une surface par objet, commune à tous.
const BOIS := Color("844629")
const CUIVRE := Color("c27a42")
const OR := Color("e4b75f")
const LIN := Color("edcf99")
const BLEU := Color("31566a")
const LAINE := Color("a53f2c")
static var pincee: ArrayMesh
static var formes: Dictionary[StringName, ArrayMesh] = {}

static func preparer() -> void:
	if not formes.is_empty():
		return
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.62
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var grain := SurfaceTool.new()
	grain.begin(Mesh.PRIMITIVE_TRIANGLES)
	_tour(grain,Vector3.ZERO,-.015,.014,.032,.016,Color("d49136"))
	grain.generate_normals()
	grain.set_material(mat)
	pincee = grain.commit()
	for nom: StringName in [&"peser", &"tisser", &"plier", &"panier", &"livre", &"baton", &"chapelet", &"sacoche", &"enfant", &"fagot", &"balai", &"jarre", &"pain", &"tapis", &"seau", &"gobelet", &"provisions", &"legume", &"ballot", &"cabas", &"outre", &"sac", &"paquet"]:
		var s := SurfaceTool.new()
		s.begin(Mesh.PRIMITIVE_TRIANGLES)
		match nom:
			&"peser":
				# L'anneau est tenu au-dessus du fléau. Les cordons portent deux plateaux.
				_barre(s, Vector3.ZERO, Vector3(0,-0.09,0), 0.012, OR)
				_barre(s, Vector3(-0.2,-0.09,0), Vector3(0.2,-0.09,0), 0.011, CUIVRE)
				for cote: float in [-0.18, 0.18]:
					var ancre := Vector3(cote,-0.09,0)
					for i in 3:
						_barre(s, ancre, ancre + Vector3(0.078,-0.18,0).rotated(Vector3.UP, i * TAU / 3), 0.003, LIN)
					_tour(s, ancre, -0.216, -0.18, 0.042, 0.082, OR)
					_tour(s, ancre, -0.195, -0.151, 0.055, 0.013, LAINE if cote < 0 else BOIS)
			&"tisser":
				# Navette de bois, fil de chaîne et bobine.
				_barre(s, Vector3(-0.17,0,0), Vector3(0.11,0,0), 0.021, BOIS)
				_barre(s, Vector3(-0.105,0,0), Vector3(0.01,0,0), 0.031, OR)
				_barre(s, Vector3(-0.04,0,0), Vector3(-0.18,-0.06,-0.08), 0.003, LIN)
			&"plier":
				_etoffe(s)
			&"cabas":
				# L'anse tressée passe au creux de la main.
				_anse(s,.17,.19,.012,MIEL)
				for k in 9:
					var h := -.39+.023*k
					var r := .119+.006*k
					_tour(s,Vector3.ZERO,h,h+.024,r,r+.007,MIEL if k%3 else LIN)
				_tour(s,Vector3.ZERO,-.20,-.175,.179,.176,BOIS)
				for k in 7:
					var a := Vector3(.093*cos(k),-.21,.093*sin(k))
					_boule(s,a,.049,Color("98ac48") if k%2 else Color("ee964e"))
			&"paquet":
				# Toile repliée, double lien croisé.
				_barre(s,Vector3(-.119,-.057,0),Vector3(.119,-.057,0),.087,Color("d4a47b"),.61)
				_barre(s,Vector3(-.121,-.057,0),Vector3(.121,-.057,0),.013,LAINE,4.32)
				_barre(s,Vector3(0,-.116,0),Vector3(0,.002,0),.091,LAINE,.10)
				for z: float in [-.089,.089]:
					_barre(s,Vector3(0,-.115,z),Vector3(0,.002,z),.009,LAINE)
				_boule(s,Vector3.ZERO,.023,LAINE)
			&"sac":
				_profil(s,[[.064,.041,LIN],[0,.028,LIN],[-.045,.049,BOIS],[-.12,.135,MIEL],
					[-.17,.169,LIN],[-.29,.185,MIEL],[-.315,.181,BLEU],[-.4,.15,LIN],[-.44,.057,LIN]],.82)
			&"outre":
				_profil(s,[[.046,.022,LIN],[0,.028,MIEL],[-.081,.039,CUIVRE],[-.12,.048,LIN],
					[-.196,.098,CUIVRE],[-.32,.133,COGNAC],[-.37,.112,CUIVRE],[-.42,.032,COGNAC]],.66)
				for cote: float in [-1,1]:
					var anse := Vector3(cote*.114,-.142,0)
					_brin(s,Vector3(cote*.027,-.062,0),anse,.007,LIN)
					_brin(s,anse,Vector3(cote*.122,-.31,0),.007,LIN)
			&"ballot":
				_profil(s,[[.15,.036,LIN],[.12,.13,LAINE],[.076,.204,LAINE],[.06,.22,OR],
					[.018,.233,BLEU],[-.036,.233,LAINE],[-.05,.23,OR],[-.094,.208,BLEU],[-.12,.14,LIN],[-.122,.013,LIN]],1.18)
				for k in 4:
					var axe := Vector3.RIGHT.rotated(Vector3.UP,PI*k*.5)
					var ancre := Vector3(axe.x*.238,0,axe.z*.28)
					_brin(s,Vector3.UP*.15,ancre+Vector3.UP*.06,.009,LIN)
					_brin(s,ancre+Vector3.UP*.06,ancre-Vector3.UP*.052,.009,LIN)
					_brin(s,ancre-Vector3.UP*.052,Vector3.DOWN*.12,.009,LIN)
			&"balai":
				# Origine au sol, brins de palmier serrés par deux liens.
				_barre(s,Vector3.UP*.15,Vector3.UP*1.52,.014,BOIS)
				for k in 9:
					var x := .027*(k-4)
					_barre(s, Vector3(x,.015,.022*sin(k*2)),Vector3(x*.18,.28,0),.018,LIN.darkened(.04*(k%5)))
				for h: float in [.19,.23]:
					_tour(s,Vector3.ZERO,h,h+.017,.069,.056,LAINE)
			&"seau":
				# Douves claires et deux cercles martelés. Intérieur dans l'ombre.
				for i in 12:
					var a := Vector3.RIGHT.rotated(Vector3.UP,i*TAU/12)
					var b := a.rotated(Vector3.UP,TAU/12)
					var bas := Vector3.DOWN*.397
					var haut := Vector3.DOWN*.152
					_quad(s,bas+a*.113,haut+a*.146,haut+b*.146,bas+b*.113,MIEL.lightened(.08*(i%3)))
					_quad(s,haut+a*.146,haut+a*.131,haut+b*.131,haut+b*.146,LIN)
					_quad(s,haut+a*.131,bas+a*.102,bas+b*.102,haut+b*.131,COGNAC)
				_tour(s,Vector3.ZERO,-.397,-.39,.113,.113,BOIS)
				for h: float in [-.384,-.188]:
					var r := .12 if h<-.2 else .149
					_tour(s,Vector3.ZERO,h,h+.017,r,r,CUIVRE)
				_anse(s,.148,.176,.008,OR)
				_brin(s,Vector3.LEFT*.047,Vector3.RIGHT*.047,.016,MIEL)
			&"jarre":
				var argile := Color("bd6b40")
				_tour(s,Vector3.ZERO,-.31,-.124,.083,.162,argile)
				_tour(s,Vector3.ZERO,-.124,.023,.162,.062,argile)
				_tour(s,Vector3.ZERO,.023,.094,.062,.059,BLEU)
				_tour(s,Vector3.ZERO,.094,.115,.076,.073,OR)
				for cote: float in [-1,1]:
					var anse := Vector3(.17*cote,0,0)
					_barre(s,Vector3(.06*cote,.066,0),anse,.015,argile)
					_barre(s,anse,Vector3(.154*cote,-.118,0),.015,argile)
			&"legume":
				_profil(s,[[.104,.021,Color("98a645")],[.04,.038,Color("829739")],
					[-.044,.049,Color("658744")],[-.086,.029,Color("9fb451")],[-.10,.002,LIN]],1.0)
				_brin(s,Vector3.UP*.096,Vector3(.013,.127,0),.006,Color("768043"))
			&"gobelet":
				_tour(s,Vector3.ZERO,-.067,.045,.039,.058,BLEU)
				_tour(s,Vector3.ZERO,.045,.059,.058,.06,OR)
			&"tapis":
				for k in 15:
					var a := Vector3(0,0,(k-5)*.05)
					var couleur := LAINE if k in [1,3,7,8,11,13] else BLEU
					_brin(s,a,a+Vector3.BACK*.05,.088,LIN if k in [0,14] else couleur,10)
				for z: float in [0,.374]:
					_brin(s,Vector3(0,0,z-.012),Vector3(0,0,z+.012),.092,OR,10)
				for i in 4:
					var a := Vector3(0,0,-.251-.001*i)
					_brin(s,a,a-Vector3.BACK*.001,.079-.021*i,BLEU if i%2 else LIN,10)
			&"pain":
				_barre(s,Vector3(-.2,0,0),Vector3(.2,0,0),.146,BOIS,.085)
				for k in 3:
					var a := Vector3(.032*cos(3*k),.055*k,0)
					_tour(s,a,.012,.042,.112,.129,Color("be7637"))
					_tour(s,a,.042,.07,.129,.072,LIN)
			&"panier",&"provisions":
				if nom==&"provisions":
					for i in 6:
						var a := Vector3(.088*cos(i),-.12,.088*sin(i))
						_tour(s,a,-.039,.028,.052,.041,Color("879442") if i%2 else OR)
				_tour(s, Vector3.ZERO,-.31,-.14,.111,.154,LIN)
				for k in 3:
					var h := -.15 - .062*k
					_tour(s,Vector3.ZERO,h,h+.012,.154-.015*k,.156-.015*k,BOIS)
				for signe: float in [-1,1]:
					_barre(s,Vector3(.17*signe,0,0),Vector3(.144*signe,-.14,0),.011,CUIVRE)
			&"fagot":
				for k in 9:
					var a := Vector3(.081*cos(k*2.39),-.38-.061*cos(k*8),.071*sin(k*2.39))
					var b := Vector3(a.x*1.25,.39+.083*sin(k*3),a.z*1.34)
					_brin(s,a,b,.018+.003*(k%4),MIEL.darkened(.055*(k%6)))
					if k%3==0:
						_brin(s,a.lerp(b,.71),b+Vector3(.10,-.04,.018),.012,BOIS)
				for h: float in [-.18,.19]:
					_tour(s,Vector3.ZERO,h,h+.022,.121,.121,LIN)
				# Sangle sur l'épaule, le passant tient le brin avant.
				var main := Vector3(.19,.035,-.463)
				var haut := Vector3(.116,.233,-.212)
				_brin(s,Vector3.UP*.19,haut,.012,LIN)
				_brin(s,haut,main,.013,LIN)
				_brin(s,main,Vector3(.218,-.16,-.245),.013,LIN)
				_brin(s,Vector3(.218,-.16,-.245),Vector3.DOWN*.18,.012,LIN)
			&"livre":
				_barre(s,Vector3(0,-.015,0),Vector3(0,.15,0),.073,LIN,.34)
				for signe: float in [-1,1]:
					var a := Vector3(.026*signe,-.022,0)
					_barre(s,a,a+Vector3.UP*.18,.079,BLEU,.045)
					_barre(s,a+Vector3(.004*signe,.075,0),a+Vector3(.004*signe,.087,0),.077,OR,.035)
			&"baton":
				_tour(s,Vector3.ZERO,-.88,-.095,.011,.017,MIEL)
				_tour(s,Vector3.ZERO,-.095,.092,.017,.019,BOIS)
				_tour(s,Vector3.ZERO,.092,.189,.019,.016,MIEL)
				_tour(s,Vector3.ZERO,.155,.18,.019,.019,CUIVRE)
				_boule(s,Vector3.UP*.197,.026,BOIS)
			&"chapelet":
				var precedent := Vector3.ZERO
				for k in range(1,25):
					var a := TAU*k/24
					var b := Vector3(.051*sin(a),.099*(cos(a)-1),.012*sin(a*2))
					_brin(s,precedent,b,.0025,LIN,4)
					_boule(s,b,.009,OR if k%6==0 else COGNAC)
					precedent = b
				_brin(s,Vector3.DOWN*.197,Vector3.DOWN*.249,.009,LAINE)
			&"sacoche":
				_tour(s,Vector3.ZERO,-.174,-.06,.062,.091,BOIS)
				_tour(s,Vector3.ZERO,-.061,0,.091,.024,CUIVRE)
				_tour(s,Vector3.ZERO,-.028,-.016,.057,.044,OR)
			&"enfant":
				# Nourrisson emmailloté, bonnet, visage tourné vers l'épaule.
				var a := Vector3(0,.065,0)
				_tour(s,a,-.19,-.025,.064,.117,BLEU)
				_tour(s,a,-.026,.061,.117,.078,LIN)
				_tour(s,a,-.135,-.109,.091,.095,OR)
				_tour(s,a,.042,.131,.062,.074,Color("be855a"))
				_tour(s,a,.119,.162,.083,.061,LIN)
				_tour(s,a,.162,.182,.061,.009,LIN)
		s.generate_normals()
		s.set_material(mat)
		formes[nom] = s.commit()

static func _barre(s: SurfaceTool, a: Vector3, b: Vector3, r: float, teinte: Color, epaisseur := 1.0) -> void:
	var axe := (b - a).normalized()
	var x := axe.cross(Vector3.BACK if absf(axe.z)<.98 else Vector3.UP).normalized() * r * epaisseur
	var y := axe.cross(x).normalized() * r
	s.set_color(teinte.srgb_to_linear())
	# Un rectangle garde ses quatre coins, même quand la largeur
	# vaut dix fois son épaisseur (planche du pain, tranche du livre).
	var coins := [x+y,x-y,-x-y,-x+y]
	for i in 4:
		var u: Vector3 = coins[i]
		var v: Vector3 = coins[(i+1)%4]
		for point: Vector3 in [a + u, b + u, a + v, a + v, b + u, b + v, a, a + v, a + u, b, b + u, b + v]:
			s.add_vertex(point)


static func _tour(s: SurfaceTool, origine: Vector3, bas: float, haut: float, r: float, rayon: float, teinte: Color) -> void:
	s.set_color(teinte.srgb_to_linear())
	var a := origine + Vector3.UP * bas
	var b := origine + Vector3.UP * haut
	for i in 10:
		var u := Vector3.RIGHT.rotated(Vector3.UP, TAU * i / 10)
		var v := Vector3.RIGHT.rotated(Vector3.UP, TAU * (i+1) / 10)
		for point: Vector3 in [a + u*r, b + u*rayon, a + v*r, a + v*r, b + u*rayon, b + v*rayon, a, a + u*r, a + v*r]:
			s.add_vertex(point)

const MIEL := Color("e2ad69")
const COGNAC := Color("b76738")

static func _quad(s: SurfaceTool,a: Vector3,b: Vector3,c: Vector3,d: Vector3,couleur: Color) -> void:
	s.set_color(couleur.srgb_to_linear())
	for sommet: Vector3 in [a,b,c,a,c,d]:
		s.add_vertex(sommet)

static func _brin(s: SurfaceTool,a: Vector3,b: Vector3,r: float,couleur: Color,n := 6) -> void:
	var axe := a.direction_to(b)
	var x := axe.cross(Vector3.UP if absf(axe.y)<.9 else Vector3.RIGHT).normalized()*r
	s.set_color(couleur.srgb_to_linear())
	for i in n:
		var y := x.rotated(axe,TAU/n)
		for p: Vector3 in [a+x,b+x,b+y,a+x,b+y,a+y,a,a+x,a+y,b,b+y,b+x]:
			s.add_vertex(p)
		x = y

static func _anse(s: SurfaceTool,r: float,h: float,fil: float,c: Color) -> void:
	var a := Vector3(-r,-h,0)
	for i in range(1,13):
		var b := Vector3(-r*cos(i*PI/12),h*(sin(i*PI/12)-1),0)
		_brin(s,a,b,fil,c)
		a = b

static func _boule(s: SurfaceTool,o: Vector3,r: float,c: Color) -> void:
	for i in 6:
		var a := Vector3.RIGHT.rotated(Vector3.UP,i*TAU/6)*r
		var b := a.rotated(Vector3.UP,TAU/6)
		var d := Vector3.UP*r
		_quad(s,o+a,o+d,o+b,o-d,c)

static func _profil(s: SurfaceTool,points: Array,largeur: float) -> void:
	for k in range(1,points.size()):
		var a: Array = points[k-1]
		var b: Array = points[k]
		for i in 12:
			var u := Vector3.RIGHT.rotated(Vector3.UP,i*TAU/12)
			var v := u.rotated(Vector3.UP,TAU/12)
			u.z *= largeur
			v.z *= largeur
			_quad(s,u*b[1]+Vector3.UP*b[0],u*a[1]+Vector3.UP*a[0],v*a[1]+Vector3.UP*a[0],v*b[1]+Vector3.UP*b[0],a[2])
	_tour(s,Vector3.ZERO,points[0][0],points[0][0]+.004,points[0][1],.001,points[0][2])
	_tour(s,Vector3.ZERO,points[-1][0]-.003,points[-1][0],points[-1][1],points[-1][1],points[-1][2])

static func _pli(i: int,j: int) -> Vector3:
	var t := i/16.0
	var u := j/8.0
	var creux := sin(PI*t)
	return Vector3(.38*(t-.5),-.071*creux+.014*creux*sin(5*PI*u+t*4)-.036*pow(absf(2*u-1),5),.26*(u-.5))

static func _etoffe(s: SurfaceTool) -> void:
	for i in 16:
		for j in 8:
			var c := LIN if j==0 or j==7 else (OR if i in [1,14] else BLEU)
			_quad(s,_pli(i,j),_pli(i+1,j),_pli(i+1,j+1),_pli(i,j+1),c)
		for j: int in [0,8]:
			var a := _pli(i,j)
			var b := _pli(i+1,j)
			_quad(s,a,b,b+Vector3.DOWN*.013,a+Vector3.DOWN*.013,LAINE)
