extends SkeletonModifier3D
## La hampe suit la prise de la main. Le bord cousu ne se déplace pas
## avec le bord libre. La courbure se propage du bois vers la pointe.
const Prise := preload("res://recit/prise.gd")
const N := 36
var bras := preload("res://foule/gestes/bras.gd").new()
var hampe := MeshInstance3D.new()
var toile: MeshInstance3D
var plis: Array[ArrayMesh] = []
var pas := -1
var ecart := INF
var etoffe: bool
var pivot := Node3D.new()

func installer(c: CorpsAnime, porte: bool) -> void:
	etoffe = porte
	var s := c.squelette
	bras.reperer(s,1)
	bras.equiper(&"baton")
	s.add_child(pivot)
	pivot.top_level = true
	pivot.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	pivot.add_child(hampe)
	var bois := CylinderMesh.new()
	bois.radial_segments = 8
	bois.rings = 0
	bois.bottom_radius = .018 if porte else .014
	bois.top_radius = .013 if porte else .009
	bois.height = 3.04 if porte else 2.58
	hampe.position.y = bois.height*.5-.82
	hampe.mesh = bois
	var brun := StandardMaterial3D.new()
	brun.albedo_color = Color("7a5137")
	hampe.material_override = brun
	var pointe := MeshInstance3D.new()
	var fer := SphereMesh.new()
	fer.radius = .036 if porte else .026
	fer.height = .11 if porte else .22
	fer.radial_segments = 8
	fer.rings = 5
	pointe.mesh = fer
	pointe.position.y = bois.height-.82+fer.height*.43
	var ornement := StandardMaterial3D.new()
	ornement.albedo_color = Color("ebbe6b" if porte else "c3c0ae")
	ornement.metallic = .54
	ornement.roughness = .33
	pointe.material_override = ornement
	pivot.add_child(pointe)
	if porte:
		toile = MeshInstance3D.new()
		pivot.add_child(toile)
		toile.position.y = bois.height-.91
		var soie := StandardMaterial3D.new()
		soie.cull_mode = BaseMaterial3D.CULL_DISABLED
		soie.vertex_color_use_as_albedo = true
		soie.vertex_color_is_srgb = true
		soie.roughness = .77
		soie.emission_enabled = true
		soie.emission = Color("641605")
		soie.emission_energy_multiplier = .34
		toile.material_override = soie
		for i in N: plis.append(_drap(i*TAU/N))
		animer(0.)
	Prise.attacher(s,self)

func animer(t: float) -> void:
	var prochain := int(t*27.)%N
	if etoffe and prochain!=pas:
		pas = prochain
		toile.mesh = plis[pas]

func _process_modification_with_delta(_dt: float) -> void:
	var s := get_skeleton()
	bras.porter(&"baton",Vector3(-.043,.076,-.182))
	var tenue := s.get_global_transform_interpolated()*bras.attache().origin
	# Le talon reste à l'extérieur de la botte, la pointe devant le visage.
	var inclinaison := Basis(Vector3.RIGHT,-.21)*Basis(Vector3.BACK,-.25 if etoffe else -.44)
	pivot.global_transform = Transform3D(inclinaison,tenue)
	var axe: Vector3 = hampe.global_basis.y*hampe.mesh.height*.5
	var centre := hampe.global_position
	ecart = tenue.distance_to(Geometry3D.get_closest_point_to_segment(tenue,centre-axe,centre+axe))

func _drap(temps: float) -> ArrayMesh:
	const COLS := 30
	const RANGS := 10
	var outil := SurfaceTool.new()
	outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	for j in RANGS+1:
		var v := float(j)/RANGS
		for i in COLS+1:
			var u := float(i)/COLS
			var phase := u*8.6-temps+v*.76
			var onde := sin(phase)+.29*sin(phase*2.7+v+temps*.7)
			var queue := smoothstep(.7,1.,u)
			var x := u*(-1.98+.078*cos(phase))+.23*queue*sin(PI*v)
			var y := -v*(1.09-.12*u)+u*(.128*sin(phase-.9)-.21)+.045*queue*cos(phase*2.+v*4.)
			var z := u*(.24+.084*sin(v*PI))+(.065+.128*u)*onde*smoothstep(0,.27,u)
			var bord := j==0 or j==RANGS or i==COLS
			var fil := Color("eca84f") if bord else Color("be321a")
			outil.set_color(fil.darkened(.083*(1.-cos(phase))))
			outil.add_vertex(Vector3(x,y,z))
	for j in RANGS:
		for i in COLS:
			var k := j*(COLS+1)+i
			for n in [k,k+COLS+1,k+1,k+1,k+COLS+1,k+COLS+2]:
				outil.add_index(n)
	outil.generate_normals()
	return outil.commit()
