extends RefCounted
## [P] Porte-torche de campagne. Pied évasé lesté, fût à huit pans,
## bassin à suif et cage de fer autour du faisceau de fibres goudronnées.
const FER := Color("53463b")
const BRONZE := Color("a66e36")
const FILET := Color("d6a461")
const SUIE := Color("31211b")
var outil := SurfaceTool.new()
var nombre := 0

func fabriquer() -> ArrayMesh:
	outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Rayons et hauteurs en centimètres depuis le pied jusqu'à la mèche.
	_tour([17,0, 17,1.3, 15,2, 14,4, 8,6, 4,12, 4,14],12,FER)
	_tour([15.3,1.6, 15.3,2.4, 14,3],12,BRONZE)
	_tour([4,12, 5,13, 5,14, 2,17, 1.65,89, 3.8,92],8,BRONZE)
	for h: int in [17,26,78,88]:
		_tour([1.7,h-1, 2.8,h, 2.8,h+1, 1.7,h+2],8,FILET)
	_tour([2,91, 4.8,94, 5,96, 3,99, 3,103, 9,105, 12,108, 13,108.5],12,FER)
	_tour([12.5,108, 13.5,108.6, 13.3,109.6, 11,109, 3,106],12,BRONZE)
	_tour([3.5,105, 4.6,117, 5,123, 4,127, 0,128],10,SUIE)
	for h: int in [111,116,121]:
		_tour([5,h, 5.6,h+.3, 5.6,h+1.6, 5,h+2],10,FER)
	for k in 6:
		# Six dents rivetées, recourbées vers le dehors en tête.
		var a := TAU*k/6.
		var debut := nombre
		for q: Vector2 in [Vector2(3.1,106),Vector2(6.6,111),Vector2(5.5,122),Vector2(6.5,125)]:
			for s: float in [-.11,.11]:
				outil.set_color(FER)
				outil.add_vertex(Vector3(cos(a+s)*q.x,q.y,sin(a+s)*q.x)*.01)
				nombre += 1
		for j in 3: _face(debut+j*2,debut+j*2+1,debut+j*2+2,debut+j*2+3)
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.metallic = .54
	mat.roughness = .44
	outil.set_material(mat)
	outil.generate_normals()
	return outil.commit()

func _tour(profil: Array,n: int,c: Color) -> void:
	var debut := nombre
	for j in range(0,profil.size(),2):
		for k in n:
			var a := TAU*k/n
			outil.set_color(c.darkened(.07*(k%3)))
			outil.add_vertex(Vector3(profil[j]*cos(a),profil[j+1],profil[j]*sin(a))*.01)
			nombre += 1
			if not j: continue
			var base := debut+(j/2-1)*n
			var p := base+k
			var q := base+(k+1)%n
			_face(p,q,p+n,q+n)

func _face(a: int,b: int,c: int,d: int) -> void:
	for i: int in [a,b,c,c,b,d]: outil.add_index(i)
