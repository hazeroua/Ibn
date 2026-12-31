extends RefCounted
## Les paniers, sacs et jarres sont souvent dessinés sans collision.
## Index temporaire du niveau proche. Les grandes scènes ne sont pas
## des obstacles pleins, on interroge leurs triangles à la demande.
const CASE := 3.0
class Objet:
	var boite: AABB
	var maille: Mesh
	var inverse: Transform3D
	var faces: TriangleMesh

var _cases := {}

func _case(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x/CASE), floori(p.z/CASE))

func relever(f: Foule) -> void:
	for chemin in [^"Ville/Series", ^"Ville/Decors", ^"Ville/Marche", ^"Ville/Etals"]:
		var racine := f.get_parent().get_node_or_null(chemin)
		if not racine:
			continue
		for n: GeometryInstance3D in racine.find_children("*", "GeometryInstance3D", true, false):
			if n.visibility_range_begin > 0 or n.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
				continue
			if n is MultiMeshInstance3D:
				var m: MultiMesh = n.multimesh
				if not m.mesh or m.mesh.surface_get_material(0) == Ambiance.matiere(&"menu"):
					continue
				var t := n.global_transform
				for i in m.instance_count:
					_ajouter(m.mesh, t * m.get_instance_transform(i))
			elif n is MeshInstance3D:
				_ajouter(n.mesh, n.global_transform)

## Le mobilier des villages est rangé par lieu dans les mailles de marché.
func relever_lieu(f: Foule, centre: Vector2, portee: float) -> void:
	var lieux := f.get_parent().get_node_or_null(^"Terre/Lieux")
	if not lieux:
		return
	for n in lieux.get_children():
		if not n is MeshInstance3D or not n.mesh is ArrayMesh:
			continue
		var m := n.mesh as ArrayMesh
		if m.get_surface_count() == 0 or m.surface_get_name(0) != "marche":
			continue
		var b: AABB = n.global_transform * m.get_aabb()
		var milieu := b.get_center()
		if centre.distance_to(Vector2(milieu.x,milieu.z)) <= portee + b.size.length()*0.5:
			_ajouter(m,n.global_transform,true)

func _ajouter(m: Mesh, t: Transform3D, ailleurs := false) -> void:
	var b := t * m.get_aabb()
	if b.size.y < 0.095 or (not ailleurs and (b.position.y > Monde.SOL_TUNIS + 2.0 or b.end.y < Monde.SOL_TUNIS + 0.10)):
		return
	var o := Objet.new()
	o.boite = b
	if maxf(b.size.x, b.size.z) > 0.85:
		o.maille = m
		o.inverse = t.affine_inverse()
	var a := _case(b.position - Vector3.ONE*0.32)
	var z := _case(b.end + Vector3.ONE*0.32)
	for i in range(a.x, z.x+1):
		for j in range(a.y, z.y+1):
			var cle := Vector2i(i,j)
			if not _cases.has(cle):
				_cases[cle] = []
			_cases[cle].append(o)

func touche(p: Vector3, hauteur := 1.84) -> bool:
	var cle := _case(p)
	if not _cases.has(cle):
		return false
	for o: Objet in _cases[cle]:
		var b := o.boite
		if b.end.y < p.y+0.10 or b.position.y > p.y+hauteur:
			continue
		var x := clampf(p.x,b.position.x,b.end.x)-p.x
		var z := clampf(p.z,b.position.z,b.end.z)-p.z
		if x*x+z*z > 0.29*0.29:
			continue
		if not o.maille:
			return true
		if not o.faces:
			o.faces = o.maille.generate_triangle_mesh()
		for i in 13:
			var q := p if i == 0 else p + Vector3.RIGHT.rotated(Vector3.UP, i*TAU/12)*0.255
			var a := o.inverse * (q + Vector3.UP*hauteur)
			var fin := o.inverse * (q + Vector3.UP*0.10)
			if not o.faces.intersect_segment(a, fin).is_empty():
				return true
	return false
