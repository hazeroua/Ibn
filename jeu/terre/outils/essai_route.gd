extends "res://terre/outils/essai_terre.gd"
## node outils/godot.mjs lancer res://terre/outils/essai_route.tscn 290
const Piste := preload("res://terre/outils/piste.gd")
var piste := Piste.new()
var lieu := piste.lieu


func _essayer() -> void:
	var ville := preload("res://ville/ville.tscn").instantiate()
	NavigationServer3D.map_set_use_async_iterations(get_world_3d().navigation_map,false)
	add_child(ville)
	for r: NavigationRegion3D in _terre.find_children("*","NavigationRegion3D",true,false):
		NavigationServer3D.region_set_use_async_iterations(r.get_rid(),false)
	await get_tree().physics_frame
	await get_tree().physics_frame
	_voir("rayon",piste.rayon >= 35, piste.rayon)
	_voir("distance",absf(piste.longueur-1306)<3,piste.longueur)
	_mesurer()
	_verifier_solides()
	var carte := get_world_3d().navigation_map
	await get_tree().physics_frame
	await get_tree().physics_frame
	for i in 100:
		var but := _a_terre(piste.centre)
		if NavigationServer3D.map_get_iteration_id(carte)>0 and NavigationServer3D.map_get_closest_point(carte,but).distance_to(but)<3:
			break
		OS.delay_msec(30)
		await get_tree().physics_frame
	print("carte ", NavigationServer3D.map_get_iteration_id(carte), " regions ",NavigationServer3D.map_get_regions(carte).size(), " point ",NavigationServer3D.map_get_closest_point(carte,_a_terre(piste.centre)))
	_navigation(carte)
	_verifier_postes()
	if not "--court" in OS.get_cmdline_user_args():
		await _aller_retour()
	print("VERDICT route ", _rates, " échec(s)")
	get_tree().quit(int(_rates>0))


func _mesurer() -> void:
	var espace := get_world_3d().direct_space_state
	var pire := 0.0
	var pente := 0.0
	var echec := 0
	var objet := ""
	var sonde := PhysicsShapeQueryParameters3D.new()
	var forme := BoxShape3D.new()
	sonde.shape = forme
	sonde.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	sonde.exclude = [_terre.get_node(^"Relief").get_rid(),get_child(1).get_node(^"Sol").get_rid()]
	var avant := _a_terre(piste.point(8))
	for k in range(0,floori(piste.longueur*2)):
		var s := k*0.5
		var p := _a_terre(piste.point(s))
		var d := piste.tangente(s)
		forme.size = Vector3(2*(piste.largeur(s)+1.2),2.95,0.54)
		sonde.transform = Transform3D(Basis(Vector3.UP,atan2(-d.x,-d.y)),p+Vector3.UP*1.52)
		var contacts := espace.intersect_shape(sonde,1)
		if not contacts.is_empty():
			if echec%4 == 0:
				var col: Node3D = contacts[0].collider
				var forme_id: int = contacts[0].shape
				var rid: RID = col.get_rid()
				var t := col.global_transform * PhysicsServer3D.body_get_shape_transform(rid,forme_id)
				var dims: Variant = PhysicsServer3D.shape_get_data(PhysicsServer3D.body_get_shape(rid,forme_id))
				print("s ",s," ",col.get_path()," ",t.origin," ",str(dims).left(80))
			if objet == "":
				objet = str(contacts[0]["collider"].get_path()," à ",s," m")
			echec += 1
		if s<8:
			continue
		pente = maxf(pente,absf(p.y-avant.y)*2)
		avant = p
		var ray := PhysicsRayQueryParameters3D.create(p+Vector3.UP,p-Vector3.UP,Monde.COUCHE_DECOR)
		var hit := espace.intersect_ray(ray)
		pire = maxf(pire,absf(hit.position.y-p.y) if hit else INF)
	_voir("écart Jolt sur l'axe",pire<0.02,pire)
	_voir("pente sur 50 cm",pente<=0.08,pente)
	_voir("gabarit 3 m, marge 1,20 m",echec==0,str(echec," contacts ",objet))
	var avant_qibla := -lieu.priere().basis.z
	var azimut := rad_to_deg(atan2(avant_qibla.x,-avant_qibla.z))
	_voir("qibla",absf(azimut-lieu.qibla)<0.01,azimut)
	var tour := lieu.priere()*lieu.tour
	tour.y += Monde.hauteur(tour.x,tour.z)
	for s: float in [781,795,960,1030,1155]:
		var depart := _a_terre(piste.point(s))+Vector3.UP*3
		var fin := depart.lerp(tour,0.994)
		var r := espace.intersect_ray(PhysicsRayQueryParameters3D.create(depart,fin,Monde.COUCHE_DECOR))
		_voir("ligne de vue à %.1f m" % depart.distance_to(tour),r.is_empty()==(s!=960), "libre" if r.is_empty() else r.position)


func _verifier_solides() -> void:
	var total := 0
	var mauvais := 0
	for corps: Node3D in _terre.get_node(^"Lieux").get_children():
		if not corps is StaticBody3D or not String(corps.name).begins_with("Meules"):
			continue
		for c: CollisionShape3D in corps.get_children():
			var p := c.global_position
			var h: float = c.shape.size.y if c.shape is BoxShape3D else c.shape.height
			var y := p.y-Monde.hauteur(p.x,p.z)
			# Le mur sur un soubassement a son appui dans la pierre.
			if y-h/2>0.38 or (h>2.5 and absf(y-h/2-0.2)<0.001):
				continue
			total += 1
			if y+h/2 < 0.025 or y-h/2>0.036:
				mauvais += 1
				print("Appui à revoir ", p, " bas ",y-h/2," haut ",y+h/2)
	_voir("appuis des solides au sol",total>50 and mauvais==0,[total,mauvais])


func _navigation(carte: RID) -> void:
	var depart := _a_terre(piste.point(10))
	for couche in [1,2]:
		var cible := _a_terre(piste.centre)
		var trajet := NavigationServer3D.map_get_path(carte,depart,cible,true,couche)
		_voir("liaison couche %d"%couche, not trajet.is_empty() and trajet[-1].distance_to(cible)<1.5,[trajet.size(),trajet[-1] if trajet else Vector3.ZERO,cible])
	var milieu := _a_terre(piste.centre)
	var cour := _a_terre(piste.centre+lieu.cour)
	var acces := NavigationServer3D.map_get_path(carte,milieu,cour,true,1)
	_voir("passage sous la treille",not acces.is_empty() and acces[-1].distance_to(cour)<0.8,acces.size())
	var bons := 0
	for v: Vector2 in lieu.postes.values():
		var cible := _a_terre(piste.centre+v)
		var trajet := NavigationServer3D.map_get_path(carte,_a_terre(piste.centre),cible,true,1)
		if not trajet.is_empty() and trajet[-1].distance_to(cible)<0.75:
			bons += 1
		else:
			print("Poste inaccessible ",v, " ",trajet[-1] if trajet else Vector3.ZERO, " ", cible)
	_voir("postes", bons==lieu.postes.size(),bons)
	for v in lieu.rangs:
		var but := lieu.priere()*Vector3(v.x,0,v.y)
		but.y = Monde.hauteur(but.x,but.z)
		var chemin := NavigationServer3D.map_get_path(carte,_a_terre(piste.centre),but,true,1)
		_voir("oratoire "+str(v),not chemin.is_empty() and chemin[-1].distance_to(but)<0.8,[chemin.size(),chemin[-1] if chemin else Vector3.ZERO,but])


## Une capsule de piéton doit pouvoir occuper chaque poste sans mordre
## sur les paniers, murs et montants. Vérifier également l'auge côté Barq.
func _verifier_postes() -> void:
	var sonde := PhysicsShapeQueryParameters3D.new()
	var forme := CapsuleShape3D.new()
	forme.radius = 0.39
	forme.height = 1.77
	sonde.shape = forme
	sonde.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	var espace := get_world_3d().direct_space_state
	var problemes := 0
	for v: Vector2 in lieu.postes.values():
		sonde.transform.origin = _a_terre(piste.centre+v)+Vector3.UP*0.94
		if not espace.intersect_shape(sonde,1).is_empty():
			print("Contact ",v," à ",sonde.transform.origin)
			problemes += 1
	for v in lieu.rangs:
		var t := lieu.priere()*Vector3(v.x,0,v.y)
		t.y = Monde.hauteur(t.x,t.z)+1.04
		sonde.transform.origin = t
		if not espace.intersect_shape(sonde,1).is_empty():
			print("Contact ",v," à ",sonde.transform.origin)
			problemes += 1
	_voir("pénétrations aux postes et aux rangs",problemes==0,problemes)
	var bac := _a_terre(piste.centre+lieu.puits+Vector2(-1.4,-5.7))
	var chemin := NavigationServer3D.map_get_path(get_world_3d().navigation_map,_a_terre(piste.centre),bac,true,2)
	_voir("Barq à l'auge",not chemin.is_empty() and chemin[-1].distance_to(bac)<1.0,chemin.size())


func _aller_retour() -> void:
	var b := (load(BARQ) as PackedScene).instantiate() as Barq
	add_child(b)
	var cavalier := preload("res://heros/heros.tscn").instantiate() as Heros
	cavalier.process_mode = Node.PROCESS_MODE_DISABLED
	add_child(cavalier)
	b.position = _a_terre(piste.point(0)) + Vector3.UP*0.35
	b.rotation.y = PI
	cavalier.position = b.position
	b.recevoir(cavalier)
	cavalier.monture = b
	for sens: int in [1,-1]:
		var s := 0.0 if sens>0 else piste.longueur
		var limite := piste.longueur if sens>0 else 0.0
		var minimum := INF
		var ecart := 0.0
		var murs := 0
		var pas := 0
		var lent := 0
		while absf(limite-s)>0.42 and pas<7800:
			var p := Vector2(b.position.x,b.position.z)
			s = piste.axe.get_closest_offset(p)
			var u := piste.point(s+sens*8)
			if absf(limite-s)<8:
				u = piste.point(limite)+piste.tangente(limite)*sens*8
			var v := p.direction_to(u)
			b.conduire(Vector3(v.x,0,v.y),true,false)
			cavalier.position = b.selle.global_position
			await get_tree().physics_frame
			pas += 1
			if pas > 300:
				var vitesse := b.get_real_velocity().length()
				minimum = minf(minimum,vitesse)
				if vitesse<9:
					lent += 1
					if lent == 1:
						print("Ralentissement à ",s," ",vitesse)
				if b.is_on_wall():
					murs += 1
			if sens>0 or s<piste.longueur-0.1:
				ecart = maxf(ecart,p.distance_to(piste.point(s)))
			if lent>120:
				break
		_voir("galop %d"%sens,absf(limite-s)<0.5 and minimum>=9 and murs==0 and ecart<2.5,
			"%.2f s, min %.2f m/s, écart %.2f m, %d murs, fin %.1f m" % [pas/60.0,minimum,ecart,murs,s])
		if sens>0:
			b.conduire(Vector3.ZERO,false,false)
			for k in 100:
				await get_tree().physics_frame
			var cap := -piste.tangente(piste.longueur)
			var direction := Vector3(cap.x,0,cap.y)
			for k in 220:
				b.conduire(direction*0.16,false,false)
				await get_tree().physics_frame
				if -b.global_basis.z.dot(direction) > 0.998:
					break
	b.queue_free()
	cavalier.queue_free()
