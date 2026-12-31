extends StaticBody3D
## Une toile de lin sur deux poteaux. Une seule surface en couleurs de sommets,
## sans texture ni simulation. Le toit projette une vraie ombre sur l'assise.
const BOIS := Color("745037")
const LIN := Color("b49766")
const HAUT := 2.46

func installer(largeur: float, fond: float) -> void:
	collision_layer = Monde.COUCHE_DECOR
	collision_mask = 0
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var bord := largeur * 0.5
	var arriere := fond * 0.46
	for cote: float in [-1, 1]:
		var pied := Vector3((bord-0.09)*cote, HAUT*0.5, arriere)
		var taille := Vector3(0.095, HAUT, 0.11)
		_boite(s, pied, taille, BOIS.darkened(0.05*cote))
		_collision(pied, taille)
	for z: float in [-0.46, 0.46]:
		_boite(s, Vector3(0,HAUT-0.06,fond*z), Vector3(largeur,0.07,0.063), BOIS)
	for cote: float in [-1, 1]:
		_boite(s, Vector3((bord-0.09)*cote,HAUT-0.072,0), Vector3(0.077,0.065,fond), BOIS)
	for i in 12:
		var x := lerpf(-bord,bord,i/12.0)
		var x2 := lerpf(-bord,bord,(i+1)/12.0)
		for j in 3:
			var z := lerpf(-fond*0.5,fond*0.5,j/3.0)
			var z2 := lerpf(-fond*0.5,fond*0.5,(j+1)/3.0)
			_face(s, _toile(x,z,fond), _toile(x2,z,fond), _toile(x2,z2,fond), _toile(x,z2,fond), LIN.lightened(0.028*sin(i*5)))
		var a := _toile(x,-fond*0.5,fond)
		var b := _toile(x2,-fond*0.5,fond)
		_face(s,a,b,b-Vector3.UP*(0.1+0.03*cos(i)),a-Vector3.UP*(0.1+0.03*cos(i-1)),LIN.darkened(0.07))
	_collision(Vector3(0,HAUT-0.03,0), Vector3(largeur,0.08,fond))
	s.generate_normals()
	var materiau := StandardMaterial3D.new()
	materiau.vertex_color_use_as_albedo = true
	materiau.cull_mode = BaseMaterial3D.CULL_DISABLED
	materiau.roughness = 0.94
	s.set_material(materiau)
	var toile := MeshInstance3D.new()
	toile.mesh = s.commit()
	toile.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
	toile.visibility_range_end = 84
	toile.visibility_range_end_margin = 6
	toile.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	add_child(toile)

func _toile(x: float,z: float,fond: float) -> Vector3:
	return Vector3(x,HAUT-0.083*cos(PI*z/fond)+0.014*cos(x*9),z)

func _face(s: SurfaceTool,a: Vector3,b: Vector3,c: Vector3,d: Vector3,ton: Color) -> void:
	s.set_color(ton.srgb_to_linear())
	for p: Vector3 in [a,b,c,a,c,d]:
		s.add_vertex(p)

func _boite(s: SurfaceTool,p: Vector3,dimensions: Vector3,ton: Color) -> void:
	for axe in 3:
		var a := Vector3.ZERO
		var b := Vector3.ZERO
		var c := Vector3.ZERO
		a[axe] = dimensions[axe]*0.5
		b[(axe+1)%3] = dimensions[(axe+1)%3]*0.5
		c[(axe+2)%3] = dimensions[(axe+2)%3]*0.5
		for signe: float in [-1,1]:
			var centre := p+a*signe
			_face(s,centre-b-c,centre+b-c,centre+b+c,centre-b+c,ton)

func _collision(p: Vector3,taille: Vector3) -> void:
	var c := CollisionShape3D.new()
	var forme := BoxShape3D.new()
	forme.size = taille
	c.shape = forme
	c.position = p
	add_child(c)
