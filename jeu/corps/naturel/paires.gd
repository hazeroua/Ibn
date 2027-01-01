extends RefCounted
## Une forme basse, un seul matériau et une seule série par seuil.
var patron: ArrayMesh
var atelier:=SurfaceTool.new()

func _triangle(a: Vector3,b: Vector3,c: Vector3,ton: Color) -> void:
	atelier.set_color(ton)
	for p in [a,b,c]: atelier.add_vertex(p)

func _cuir() -> ArrayMesh:
	atelier.begin(Mesh.PRIMITIVE_TRIANGLES)
	var bord:=PackedVector3Array()
	var dessus:=PackedVector3Array()
	for i in 12:
		var t:=TAU*i/12.
		var p:=Vector3(.052*sin(t)*(1.+.15*cos(t)),0,.141*cos(t))
		bord.append(p)
		dessus.append(p+Vector3.UP*(.019+.009*smoothstep(-.046,.075,p.z)))
	for i in 12:
		var j:=(i+1)%12
		var sombre:=Color(.56,.47,.38)
		_triangle(bord[i],dessus[i],bord[j],sombre)
		_triangle(bord[j],dessus[i],dessus[j],sombre)
		_triangle(dessus[i],dessus[j],Vector3.UP*.021,Color(.78,.54,.34))
	# Une ouverture sous la lèvre du cuir, une arête claire sur le cou-de-pied.
	var gauche:=Vector3(-.036,.063,-.012)
	var droite:=Vector3(.036,.063,-.012)
	var crete:=Vector3(0,.075,-.02)
	for s: float in [-1,1]:
		var cote:=gauche if s<0 else droite
		var talon:=dessus[posmod(int(s)*3,12)]
		var coude:=dessus[posmod(int(s)*2,12)]
		var bout:=dessus[posmod(int(s),12)]
		var milieu:=Vector3(.026*s,.056,.076)
		_triangle(talon,coude,cote,Color(.78,.68,.59))
		_triangle(cote,coude,milieu,Color.WHITE)
		_triangle(milieu,coude,bout,Color(.88,.81,.76))
		_triangle(milieu,bout,dessus[0],Color.WHITE)
		_triangle(cote,milieu,crete,Color.WHITE)
		_triangle(crete,milieu,dessus[0],Color.WHITE)
		var filet:=Vector3(.001*s,.001,.012)
		_triangle(cote,crete,crete+filet,Color(1.54,1.48,1.33))
		_triangle(crete+filet,cote+filet,cote,Color(1.54,1.48,1.33))
	atelier.generate_normals()
	atelier.index()
	var resultat:=atelier.commit()
	var mat:=StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo=true
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	mat.roughness=.81
	resultat.surface_set_material(0,mat)
	return resultat

func poser(parent: Node,porte: Transform3D,village: bool) -> MultiMeshInstance3D:
	if not patron: patron=_cuir()
	var lot:=MultiMesh.new()
	lot.transform_format=MultiMesh.TRANSFORM_3D
	lot.use_colors=true
	lot.mesh=patron
	lot.instance_count=30
	var n:=MultiMeshInstance3D.new()
	n.multimesh=lot
	parent.add_child(n)
	n.global_transform=porte
	n.visibility_range_end=16.
	n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in 15:
		var sens:float=1. if i%2 else -1.
		var x:=1.52+.283*floori(i*.5) if village else 1.74+.289*((i/2)%4)+3.79*(i/8)
		var couleur:=Color(["925335","693c25","a56339","bf854c","754531"][i%5]).srgb_to_linear()
		for j in 2:
			var local:=Vector3(sens*x+(j-.5)*.127,.0,(-.45 if village else -1.02)+.022*sin(i*7.+j))
			var sol:=Monde.sol_sous(porte*local+Vector3.UP*.35,.25,1.3)
			if is_finite(sol) and absf(sol-porte.origin.y)<.48: local.y=sol-porte.origin.y
			if not village: local.y=maxf(.004,local.y)
			local.y+=.008
			var repere:=Transform3D(Basis(Vector3.UP,.081*sin(i*8.+j*4.)).scaled(Vector3.ONE*(.93+.055*cos(i))),local)
			lot.set_instance_transform(2*i+j,repere)
			lot.set_instance_color(2*i+j,couleur)
	return n