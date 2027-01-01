extends SkeletonModifier3D
## Le livre ouvert de la scène d'origine. Deux prises sur la même reliure,
## sans retard entre les mains, le buste et le mouvement de la selle.
const Bras := preload("res://foule/gestes/bras.gd")
var bras: Array[Bras] = []
var torse: int
var volume := MeshInstance3D.new()
var ecart := INF
const RIVE := .107
var lecture := 1.

func installer(c: CorpsAnime, pages: Array) -> void:
	var s := c.squelette
	var outil := SurfaceTool.new()
	outil.begin(Mesh.PRIMITIVE_TRIANGLES)
	for p: Dictionary in pages:
		var planche := BoxMesh.new()
		planche.size = Vector3(p.taille[0],p.taille[1],p.taille[2])
		var centre := Vector3(p.centre[0],p.centre[1],p.centre[2])
		var pli := Basis(Vector3.BACK,p.angle)
		var a := planche.surface_get_arrays(0)
		outil.set_color(Color(p.couleur))
		for i: int in a[Mesh.ARRAY_INDEX]:
			outil.set_normal(pli*a[Mesh.ARRAY_NORMAL][i])
			outil.add_vertex(pli*(centre+a[Mesh.ARRAY_VERTEX][i]))
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.roughness = .81
	outil.set_material(mat)
	outil.index()
	volume.mesh = outil.commit()
	s.add_child(volume)
	for cote: int in [-1,1]:
		var main := Bras.new()
		main.reperer(s,cote)
		main.equiper(&"livre")
		bras.append(main)
	torse = s.get_bone_parent(bras.front().epaule)
	preload("res://recit/prise.gd").attacher(s,self)

func _process_modification_with_delta(_dt: float) -> void:
	var s := get_skeleton()
	var dos := s.get_bone_global_pose(torse)
	var livre := Transform3D(Basis(Vector3.RIGHT,.49+.13*lecture),Vector3(0,-.004+.045*lecture,-.35))
	volume.transform = dos*livre
	ecart = 0.
	for main in bras:
		var bord := livre*Vector3(main.cote*RIVE,.021,.015)
		main.porter(&"livre",bord-main.ancre(&"livre"))
		ecart = maxf(ecart,main.attache().origin.distance_to(dos*bord))
