extends Node3D
## Les emplacements des mèches sont ceux des lampes du mobilier.
var retour: OmniLight3D
var lampes: Array[OmniLight3D] = []
const LANGUES := 13
var flammes := MultiMesh.new()
var pieds := PackedVector3Array()
var foyers := PackedVector3Array()
var tailles := PackedFloat32Array()

func installer(lieux: Array) -> void:
	var foyer := MultiMeshInstance3D.new()
	flammes.transform_format = MultiMesh.TRANSFORM_3D
	flammes.mesh = _flamme()
	flammes.instance_count = LANGUES+lieux.size()-1
	foyer.multimesh = flammes
	foyer.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(foyer)
	for i in lieux.size():
		var p := Vector3(lieux[i][0],lieux[i][1],lieux[i][2])
		var taille := 1. if i else 2.45
		foyers.append(p)
		var l := _source(p+Vector3.UP*.13*taille,Color("ffc998"),5.9 if i else 6.7,1.)
		# Côté prince, le rebond un peu surélevé atteint aussi le
		# dessus des doigts. Garder la lampe opposée comme source principale.
		if i==0:
			l.light_cull_mask = 1
			retour = _source(p+Vector3(-.49,1.04,-.55),Color("ffd1a4"),3.65,1.74)
			retour.light_cull_mask = 2
		l.shadow_enabled = i==1 and Reglages.qualite>0
		l.shadow_bias = .045
		l.shadow_normal_bias = .45
		lampes.append(l)
		for j in (1 if i else LANGUES):
			var r := sqrt(float(j)/LANGUES)*.16
			pieds.append(p+Vector3(r*cos(j*2.4),-.14*r,r*sin(j*2.4)))
			tailles.append(taille*(1.-r*2.7))
	# Rebond sur la toile et jour froid qui découpe les épaules.
	_source(Vector3(-1.24,2.19,4.4),Color("ffdfbb"),2.95,1.91)
	_source(Vector3(1.09,2.06,-.66),Color("8abfee"),6.,2.85)
	_source(Vector3(-2.16,2.27,6.41),Color("ffb576"),4.3,2.55)
	_source(Vector3(-3.74,2.15,1.3),Color("a4cbee"),2.8,1.7)
	_source(Vector3(-1.63,1.86,1.28),Color("ffe1b9"),2.2,.95)
	_source(Vector3(.62,1.44,2.32),Color("ffdaae"),2.28,.6)
	var clair := _source(Vector3(0,1.22,-8.7),Color("70aaf6"),8.,8.)
	clair.light_volumetric_fog_energy = 0
	pas(0.,false)

func _source(p: Vector3,c: Color,portee: float,force: float) -> OmniLight3D:
	var l := OmniLight3D.new()
	add_child(l)
	l.position = p
	l.light_color = c
	l.light_energy = force
	l.omni_range = portee
	l.omni_attenuation = 1.58
	l.light_size = .086
	return l

func pas(t: float,calme: bool) -> void:
	for i in lampes.size():
		var phase := t+i*7.37
		var souffle := sin(phase*5.01)+.61*sin(phase*10.34)+.26*sin(phase*19.7)
		var l := lampes[i]
		var vif := .036 if calme else .074
		l.light_energy = (4.6 if i==0 else (4.15 if i==1 else 2.45))*(1.+vif*souffle)
		if i==0: retour.light_energy = l.light_energy*.38
		l.position.x = foyers[i].x+vif*.33*sin(phase*4.)
	for i in pieds.size():
		var phase := t*6.5+i*4.86
		var h := tailles[i]
		var penche := .18*sin(phase)+.1*cos(2.4*phase)
		var largeur := h*1.52 if i<LANGUES else h
		var taille := Vector3(largeur,h*(1.+.21*sin(phase*1.38)),largeur)
		var dans_le_vent := Basis(Vector3.BACK,penche).scaled(taille)
		flammes.set_instance_transform(i,Transform3D(dans_le_vent,pieds[i]))

func _flamme() -> ArrayMesh:
	var outil := SurfaceTool.new()
	outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rayon := [.004,.013,.012,.008,.003,.0001]
	var couleurs := ["6481b6","ff8b21","fff6c1","ffde69","fc7420","ba3607"]
	for i in 6:
		for j in 10:
			var a := j*TAU/10
			outil.set_color(Color(couleurs[i]))
			outil.add_vertex(Vector3(cos(a)*rayon[i]+i*i*.00027,i*.014,sin(a)*rayon[i]))
			if i:
				var k := i*10+j
				var l := i*10+(j+1)%10
				for n in [k-10,k,l,l,l-10,k-10]: outil.add_index(n)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.albedo_color = Color(1.75,1.45,1.17)
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	outil.set_material(mat)
	outil.generate_normals()
	return outil.commit()
