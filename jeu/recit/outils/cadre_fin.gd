extends RefCounted
## Mesurer un regard depuis le vrai plan, avant même la prise de vue.
const Film := preload("res://recit/arrivee.gd")

static func _degager(vue: Camera3D,p: Vector3, detail := true) -> bool:
	if not vue.is_position_in_frustum(p): return false
	var masque := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_PASSANTS | Monde.COUCHE_BETES
	var q := PhysicsRayQueryParameters3D.create(vue.global_position,p,masque)
	q.hit_from_inside = true
	var choc := vue.get_world_3d().direct_space_state.intersect_ray(q)
	if not choc.is_empty():
		if detail: print("Obstacle ",choc.collider.name," à ",choc.position)
		return false
	return true

static func tester(film: Film) -> bool:
	var vue := film.camera
	match film.plan:
		0:
			for a: Node3D in [film.h,film.ami]:
				if not _degager(vue,a.global_position+Vector3.UP*1.52):
					print("Hors champ ",a.name," ",a.global_position," depuis ",vue.global_position," ",vue.get_viewport().get_visible_rect().size)
					return false
			return true
		1,2:
			if not film.escorte or film.escorte.hommes.size()>12: return false
			var chef := film.escorte.places[0].global_position
			var face := chef+Vector3.UP*2.15
			var echelle := (vue.unproject_position(chef).y-vue.unproject_position(face).y)/vue.get_viewport().get_visible_rect().size.y
			var taille := maximum(film)
			print("Avant-garde ",film.plan," · chef ",echelle," · silhouettes ",taille)
			for homme in film.escorte.hommes:
				var chair := homme.squelette.get_node("Chair") as MeshInstance3D
				if not chair.is_visible_in_tree() or homme.pose!=&"en_selle": return false
			return echelle>.19 and _degager(vue,face) and _degager(vue,chef+Vector3.UP) and taille<=film.Escorte.SEUIL
		3:
			var presents := 0
			var visibles := 0
			for f in film.troupe.lots:
				if f.brouillard or f.formes==film.troupe.etoffes: continue
				for i in f.gens.size():
					# Le serveur sans rendu ne conserve pas le tampon du MultiMesh.
					var p := f.noeud.to_global(f.gens[i].origin)
					p.y += Monde.hauteur(p.x,p.z)
					if f.type<0: p.y += 1.91
					if not vue.is_position_in_frustum(p): continue
					presents += 1
					if presents%19==1 and _degager(vue,p,false): visibles += 1
			var chef := film.troupe.premier+Vector3.UP*2.
			var libre := _degager(vue,chef)
			print("Plan ",film.plan," · ",presents," en champ, ",visibles," sondes libres sur ",ceili(presents/19.)," · tête ",libre)
			return presents>850 and visibles*19>presents*.6
		7:
			var v := film.voyageur
			var g := v.oreilles.gauche
			var d := v.oreilles.droite
			var ecart := absf(vue.unproject_position(g).x-vue.unproject_position(d).x)/vue.get_viewport().get_visible_rect().size.y
			print("Écart des oreilles ",ecart)
			if ecart<.032 or not _degager(vue,g) or not _degager(vue,d): return false
			return _degager(vue,v.vieux.global_position+Vector3.UP*1.54) and _degager(vue,v.global_position+Vector3.UP*.1)
	return false

## Part de l'image occupée des sabots à la coiffe, hors lance et étendard.
## Même mesure sur les formes du panorama et les silhouettes du second rang.
static func maximum(film: Film) -> float:
	var vue := film.camera
	var hauteur := vue.get_viewport().get_visible_rect().size.y
	var pic := 0.
	if film.escorte:
		var file := film.escorte
		for i in file.appuis.size():
			var pied := file.lignes[0].global_position+file.appuis[i]
			if vue.is_position_in_frustum(pied+Vector3.UP):
				var haut := pied+Vector3.UP*(file.HAUTEUR*file.tailles[i])
				pic = maxf(pic,vue.unproject_position(pied).y-vue.unproject_position(haut).y)
	elif not film.voyageur:
		for f in film.troupe.lots:
			if not f.noeud.visible or f.brouillard or f.formes==film.troupe.etoffes: continue
			var chameau := f.type==3 or f.formes==film.troupe.charge
			for i in f.gens.size():
				var p := f.noeud.to_global(f.gens[i].origin)
				p.y = Monde.hauteur(p.x,p.z)
				if not vue.is_position_in_frustum(p+Vector3.UP): continue
				var taille := f.gens[i].basis.get_scale().y
				var haut := p+Vector3.UP*taille*(3.25 if chameau else 2.55)
				pic = maxf(pic,vue.unproject_position(p).y-vue.unproject_position(haut).y)
	return pic/hauteur
