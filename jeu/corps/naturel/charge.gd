extends RefCounted
## Le fond rembourré repose sur les deux premières phalanges. Sa largeur
## s'adapte à la carrure. Le roulis et le lacet viennent des deux prises.
const Objets := preload("res://foule/gestes/objets.gd")
const Empreintes := preload("res://corps/naturel/empreintes.res")
static var formes: Dictionary[StringName,ArrayMesh]={}

static func _forme(cle: StringName) -> ArrayMesh:
	if formes.has(cle): return formes[cle]
	var source := Objets.formes[&"ballot"]
	if not Empreintes.has_meta(cle): return source
	var correction: Array=Empreintes.get_meta(cle)
	var indices: PackedInt32Array=correction[0]
	var points: PackedVector3Array=correction[1]
	var a := source.surface_get_arrays(0)
	var positions: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	for i in indices.size(): positions[indices[i]]=points[i]
	a[Mesh.ARRAY_VERTEX]=positions
	var forme := ArrayMesh.new()
	forme.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	forme.surface_set_material(0,source.surface_get_material(0))
	formes[cle]=forme
	return forme

static func porter(s: Skeleton3D,objet: MeshInstance3D,prise:=true) -> void:
	if objet.mesh==Objets.formes[&"ballot"]:
		objet.mesh=_forme(s.get_parent().get_meta(&"couture"))
	var g := s.get_bone_global_pose(19).origin
	var d := s.get_bone_global_pose(43).origin
	var portee := g.distance_to(d)
	var droite := (d-g)/maxf(.001,portee)
	var arriere := droite.cross(s.get_bone_global_pose(3).basis.y).normalized()
	var repere := Basis(droite,arriere.cross(droite),arriere)
	var milieu := (g+d)*.5
	var echelle := Vector3(portee*2.29,.86,.585)
	var ancre := Vector3(0,.128,.021) if prise else Vector3(0,.116,.061)
	objet.transform=Transform3D(repere.scaled_local(echelle),milieu+repere*ancre)
