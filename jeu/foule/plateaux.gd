extends RefCounted
## Une boîte de collision peut aussi envelopper des marches ou un panier.
## Refaire la mesure sur les triangles visibles, seulement pour les plateaux
## déjà admissibles en physique. L'index ne survit pas à la préparation.
class Lot:
	var boite: AABB
	var maille: Mesh
	var inverse: Transform3D
	var faces: TriangleMesh

var _lots: Array[Lot] = []

func relever(racine: Node, village := false) -> void:
	if not racine:
		return
	for n in racine.get_children():
		if not n is MeshInstance3D or not n.mesh or n.visibility_range_begin > 0.0:
			continue
		if not village and not n.name.begins_with("pres_"):
			continue
		var b: AABB = n.global_transform * n.mesh.get_aabb()
		if village and b.size.length() > 150.0:
			continue
		var lot := Lot.new()
		lot.boite = b
		lot.maille = n.mesh
		lot.inverse = n.global_transform.affine_inverse()
		_lots.append(lot)

func _hauteur(lot: Lot, q: Vector3) -> float:
	var a := lot.inverse * (q + Vector3.UP*0.095)
	var b := lot.inverse * (q - Vector3.UP*0.095)
	var contact := lot.faces.intersect_segment(a,b)
	if contact.is_empty():
		return -INF
	return q.y + 0.095 - a.distance_to(contact.position)

func confirme(centre: Vector3, avant: Vector3, droite: Vector3) -> bool:
	# Les essais de déplacement ne chargent que les collisions.
	if _lots.is_empty():
		return true
	for lot in _lots:
		if not lot.boite.grow(0.10).has_point(centre):
			continue
		if not lot.faces:
			lot.faces = TriangleMesh.new()
			lot.faces.create_from_faces(lot.maille.get_faces())
		var h := _hauteur(lot,centre)
		if not is_finite(h):
			continue
		var plat := true
		for x: float in [-0.19,0.19]:
			for z: float in [-0.12,0.12]:
				var y := _hauteur(lot,centre+droite*x+avant*z)
				if absf(y-h) > 0.045:
					plat = false
		if plat:
			return true
	return false
