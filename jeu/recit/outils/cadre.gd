extends RefCounted
const Acteur := preload("res://recit/acteur.gd")
## Mesure la silhouette cadrée et la vue jusqu’aux yeux dans le monde réel.
## Les acteurs du récit n’ont pas de couche physique entre eux.
static func _oeil(a: Node3D) -> Vector3:
	var s: Skeleton3D = a.corps.squelette
	return s.to_global(s.get_bone_global_pose(s.find_bone("oeilG")).origin)

static func _cache(a: Node3D, origine: Vector3, point: Vector3) -> bool:
	if not a.is_visible_in_tree() or origine.distance_squared_to(a.global_position)>100: return false
	var tete := _oeil(a)
	if tete.distance_to(Geometry3D.get_closest_point_to_segment(tete,origine,point))<.142: return true
	var haut := tete-Vector3.UP*.18
	var bas := a.global_position+Vector3.UP*.39
	var couple := Geometry3D.get_closest_points_between_segments(origine,point,haut,bas)
	return couple[0].distance_to(couple[1])<.207

static func visible(r: Node, detail := false) -> bool:
	if not r or r.ligne<0: return true
	var nom: String = r.dialogue[r.ligne].qui
	var sujet: Node3D = r.h if nom=="ibn" else r.acteurs.get(nom)
	if nom=="passant" and r.id=="m2_tambours": sujet = r.matin.cercle.gens.auditeur1
	if not sujet and r.deux: sujet = r.matin.cercle.gens.get(nom)
	if not sujet or not sujet.is_visible_in_tree(): return false
	var chair: MeshInstance3D = sujet.corps.squelette.get_node(^"Chair")
	if not chair.is_visible_in_tree() or chair.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY or chair.transparency>.1: return false
	var vue: Camera3D = r.get_viewport().get_camera_3d()
	var de := vue.get_camera_transform().origin
	var oeil := _oeil(sujet)
	var sommet := oeil+Vector3.UP*.13
	var pied := sujet.global_position
	var hauteur := vue.get_viewport().get_visible_rect().size.y
	var fraction := (clampf(vue.unproject_position(pied).y,0,hauteur)-clampf(vue.unproject_position(sommet).y,0,hauteur))/hauteur
	var libre := vue.is_position_in_frustum(oeil)
	var masque := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_PASSANTS | Monde.COUCHE_BETES
	var q := PhysicsRayQueryParameters3D.create(de,oeil,masque)
	# La capsule « Coiffe » appartient au cavalier. Le visage est à
	# l'intérieur de cette forme, au-dessus du dos de Barq.
	if sujet==r.h and r.h.monture: q.exclude = [r.h.monture.get_rid()]
	q.hit_from_inside = true
	var espace := vue.get_world_3d().direct_space_state
	var obstacle := ""
	for point: Vector3 in [oeil,oeil-Vector3.UP*.23]:
		q.to = point
		var choc := espace.intersect_ray(q)
		if not choc.is_empty(): obstacle = str(choc.collider.name)
		if sujet!=r.h and _cache(r.h,de,point): obstacle = "ibn"
		for a in r.get_children():
			if a!=sujet and a is Acteur and _cache(a,de,point):
				obstacle = a.name
	var bon := libre and obstacle.is_empty() and fraction>=1.0/3
	if not bon or detail:
		print("Cadre ",r.id," ",nom," ",snappedf(100*fraction,.1)," % · yeux cadrés ",libre," · obstacle ",obstacle)
		if not bon: print("Position de l'œil ",oeil-sujet.global_position," depuis ",de-sujet.global_position)
	return bon
