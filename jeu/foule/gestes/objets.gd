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
	for nom: StringName in [&"peser", &"tisser", &"plier", &"panier", &"livre", &"baton", &"chapelet", &"sacoche", &"enfant", &"fagot"]:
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
				for i in 8:
					var a := Vector3(i * 0.05 - 0.2, -0.04 * sin(PI * i / 8), 0)
					var b := Vector3((i+1) * 0.05 - 0.2, -0.04 * sin(PI * (i+1) / 8), 0)
					_barre(s, a, b, 0.09, OR if i == 1 or i == 6 else BLEU, 0.24)
			&"panier":
				_tour(s, Vector3.ZERO,-.31,-.14,.111,.154,LIN)
				for k in 3:
					var h := -.15 - .062*k
					_tour(s,Vector3.ZERO,h,h+.012,.154-.015*k,.156-.015*k,BOIS)
				for signe: float in [-1,1]:
					_barre(s,Vector3(.17*signe,0,0),Vector3(.144*signe,-.14,0),.011,CUIVRE)
			&"fagot":
				for k in 13:
					var a := Vector3(-0.3 - 0.06*cos(k*8), -0.07 + 0.04*sin(k*7), 0.035*cos(k*5))
					var b := Vector3(-a.x, a.y + 0.05*cos(k*4), a.z + 0.027*sin(k*5))
					_barre(s, a, b, 0.013 + 0.002*(k%4), BOIS.lightened(0.06*(k%5)))
				for x: float in [-0.16, 0.16]:
					_barre(s, Vector3(x,-0.085,0.008), Vector3(x+0.014,-0.084,0.008), 0.078, LIN, 0.44)
			&"livre":
				_barre(s,Vector3(0,-.015,0),Vector3(0,.15,0),.073,LIN,.34)
				for signe: float in [-1,1]:
					var a := Vector3(.026*signe,-.022,0)
					_barre(s,a,a+Vector3.UP*.18,.079,BLEU,.045)
					_barre(s,a+Vector3(.004*signe,.075,0),a+Vector3(.004*signe,.087,0),.077,OR,.035)
			&"baton":
				_barre(s,Vector3(0,-.81,0),Vector3(0,.32,0),.014,BOIS)
				_tour(s,Vector3.ZERO,.27,.325,.023,.021,CUIVRE)
			&"chapelet":
				for k in 24:
					var a := TAU*k/24
					var b := Vector3(.051*sin(a),.099*(cos(a)-1),0)
					_barre(s,b,b+Vector3.UP*.014,.008,OR if k%6==0 else BOIS)
				_barre(s,Vector3.DOWN*.2,Vector3.DOWN*.25,.011,LAINE)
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
	var x := axe.cross(Vector3.BACK).normalized() * r * epaisseur
	var y := axe.cross(x).normalized() * r
	s.set_color(teinte.srgb_to_linear())
	for i in 4:
		var u := x + y
		var v := x - y
		for point: Vector3 in [a + u, b + u, a + v, a + v, b + u, b + v, a, a + v, a + u, b, b + u, b + v]:
			s.add_vertex(point)
		var aux := x
		x = -y * epaisseur
		y = aux / epaisseur

static func _tour(s: SurfaceTool, origine: Vector3, bas: float, haut: float, r: float, rayon: float, teinte: Color) -> void:
	s.set_color(teinte.srgb_to_linear())
	var a := origine + Vector3.UP * bas
	var b := origine + Vector3.UP * haut
	for i in 10:
		var u := Vector3.RIGHT.rotated(Vector3.UP, TAU * i / 10)
		var v := Vector3.RIGHT.rotated(Vector3.UP, TAU * (i+1) / 10)
		for point: Vector3 in [a + u*r, b + u*rayon, a + v*r, a + v*r, b + u*rayon, b + v*rayon, a, a + u*r, a + v*r]:
			s.add_vertex(point)
