extends EssaiBase
## Contrôle de la foule. Trois parts, à lancer séparément :
##   node outils/godot.mjs lancer res://foule/outils/essai_foule.tscn 900              souk à trois heures, prière, réactions
##   node outils/godot.mjs lancer res://foule/outils/essai_foule.tscn 900 --promenade  cinq minutes de marche : pire image, apparitions
##   ... --promenade --suite                                                           cinq autres minutes, un autre chemin

const SOUK := Vector3(30, 12.1, 72)
const COUR := Vector3(-18, 12.6, -8)

var _foule: Foule
var _pire_vue := INF
var _vues := 0
var _poses := 0
var _couts: PackedInt32Array = []
var _colles := 0


## --ouest [--qualite=0..3] : mesurer le champ après trois secondes, sans modifier la sauvegarde.
func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--qualite="):
			Reglages.qualite = clampi(arg.trim_prefix("--qualite=").to_int(), 0, 3)
	super._ready()


func jouer() -> void:
	_foule = get_tree().root.find_children("*", "Foule", true, false)[0] as Foule
	_foule.apparu.connect(_juger)
	_foule.disparu.connect(_juger)
	get_tree().physics_frame.connect(_mesurer)
	if "--ruelle" in OS.get_cmdline_user_args():
		await _ruelle()
	elif "--champ" in OS.get_cmdline_user_args():
		await _champ()
	elif "--ouest" in OS.get_cmdline_user_args() or "--panorama" in OS.get_cmdline_user_args():
		await _panorama()
	elif "--souk" in OS.get_cmdline_user_args():
		await _souk()
	elif "--priere" in OS.get_cmdline_user_args():
		await _prier()
	elif "--est" in OS.get_cmdline_user_args():
		await _marche_est()
	elif "--place" in OS.get_cmdline_user_args():
		await _place()
	elif "--promenade" in OS.get_cmdline_user_args():
		await _promener()
	else:
		await _souk()
		await _reagir()
		await _prier()
	_couts.sort()
	@warning_ignore("integer_division")
	voir("temps des scripts, %d corps" % _foule.gens.size(), _couts[_couts.size() / 2] < 3000, "milieu %d µs, 99 sur 100 sous %d µs, pire %d µs" % [_couts[_couts.size() / 2], _couts[_couts.size() * 99 / 100], _couts[-1]])
	print("  pires travaux (µs), peupler, retirer, buts, regards, trier, prière, corps : ", _foule.pires)
	voir("apparitions sous les yeux", _vues == 0, "%d sur %d, la plus proche à %.0f m" % [_vues, _poses, _pire_vue])


## Juge indépendant de `Foule.vu` : le vrai champ de la caméra, et neuf points du corps.
func _juger(qui: Node3D) -> void:
	_poses += 1
	var cam := get_viewport().get_camera_3d()
	var p := qui.global_position
	var cote := cam.global_basis.x * 0.28
	for h: float in [0.15, 0.9, 1.65]:
		for k: float in [-1.0, 0.0, 1.0]:
			var q := p + Vector3.UP * h + cote * k
			if cam.is_position_in_frustum(q) and rayon(cam.global_position, q).is_empty():
				_vues += 1
				_pire_vue = minf(_pire_vue, cam.global_position.distance_to(p))
				return


func _mesurer() -> void:
	if _foule.cout_us > 0:
		_couts.append(_foule.cout_us)


## --ruelle : mesurer entre les bords des capsules, puis traverser à pied.
func _ruelle() -> void:
	Heure.regler(9.33)
	var h := Monde.heros as Heros
	h.placer(Vector3(120, 12, 0), -PI / 2)
	await secondes(3.0)
	var a := Vector3(104, 12, 2)
	var b := Vector3(128, 12, -5)
	var axe := a.direction_to(b)
	var travers := Vector3(-axe.z, 0, axe.x)
	var passage := INF
	var maximum := 0
	var contacts := 0
	var nombre := 0
	h.placer(a.lerp(b, 0.34), -PI / 2)
	Input.action_press(&"avancer")
	for i in 480:
		viser(b)
		await pas(1)
		for j in h.get_slide_collision_count():
			if h.get_slide_collision(j).get_collider() is PassantFoule:
				contacts += 1
		if i % 6 == 0:
			var positions: Array[float] = []
			for p in _la():
				var d := p.global_position - a
				var lateral := absf(d.dot(travers))
				if d.x > 8 and d.x < 23 and lateral < 3.0:
					positions.append(d.dot(axe))
					passage = minf(passage, 2.0 * (lateral - 0.27))
			nombre = maxi(nombre, positions.size())
			positions.sort()
			var debut := 0
			for j in positions.size():
				while positions[j] - positions[debut] > 3.0:
					debut += 1
				maximum = maxi(maximum, j - debut + 1)
		if h.global_position.x > 126.0:
			break
	lacher()
	voir("ruelle habitée, personnes sur 3 m", nombre >= 4 and maximum <= 3, [nombre, maximum])
	voir("passage libre entre les passants", passage >= 1.5, passage)
	voir("traversée sans contact", h.global_position.x > 126.0 and contacts == 0, [h.global_position, contacts])


func _la() -> Array[PassantFoule]:
	return _foule.gens.filter(func(p: PassantFoule) -> bool: return p.etat != PassantFoule.Etat.RESERVE)


## --champ : une rotation de caméra surprend un passant en pleine pause.
func _champ() -> void:
	var h := Monde.heros as Heros
	h.placer(SOUK, 0.0)
	await pas(60)
	var champ := _foule._visibilite
	var axe := (h.camera.global_position - h.global_position) * Vector3(1, 0, 1)
	var milieu := h.global_position + axe * 0.55
	var p := PassantFoule.new()
	_foule.add_child(p)
	p.preparer(94, {"profil": &"marchand"})
	p.paraitre(milieu, PI)
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 30.0
	_foule.gens.append(p)
	_foule._ecoules.resize(_foule.gens.size())
	await pas(4)
	var masque := p.corps._drape._effacement
	voir("tramage dans l'axe", masque > 0.95 and p.corps._ombre, masque)
	var bord := champ.ecart(h.global_position + axe * 0.9 + champ.travers() * 1.2)
	voir("dégagement à 1,20 m de côté près de la caméra", bord.length() < PassantFoule.MARGE, bord)
	var devant := champ.ecart(h.global_position - axe * 0.3)
	voir("devant le héros, hors du couloir", devant == Vector3.INF, devant)
	var partiel := false
	var origine := p.position
	for i in 80:
		h.camera.lacet += 0.024
		await pas(1)
		masque = p.corps._drape._effacement
		partiel = partiel or (masque > 0.05 and masque < 0.95)
	var ecart := champ.ecart(p.global_position).length()
	voir("fondu pendant le panoramique, poste inchangé", partiel and ecart > 0.8 and masque == 0.0 and p.position==origine, [ecart, partiel, masque, p.etat])
	_foule.gens.erase(p)
	p.queue_free()


## --est : suivre les marcheurs dans les allées, sans compter les arrivées par placement.
func _marche_est() -> void:
	var etals := get_tree().get_nodes_in_group(&"petit_etal").size()
	voir("comptoirs du marché chargés", etals > 3, etals)
	Heure.regler(10.0)
	(Monde.heros as Heros).placer(Vector3(43, 12, 0), -PI / 2)
	await secondes(3.0)
	var departs := {}
	var passages := {}
	for i in 60:
		for p in _foule.gens:
			var q := Vector2(p.global_position.x, p.global_position.z)
			if p.etat != PassantFoule.Etat.MARCHE or not Rect2(44, -9, 14, 18).has_point(q):
				departs.erase(p)
			elif not departs.has(p):
				departs[p] = q
			elif q.distance_squared_to(departs[p]) >= 16.0:
				passages[p] = true
		await pas(30)
	voir("marché est, marcheurs ayant parcouru au moins 4 m", passages.size() >= 2, passages.size())


## --place : compter dès l'ouverture puis toutes les deux secondes, sans déplacer le héros.
func _place() -> void:
	var mailles := {}
	var assis := 0
	for p in _foule.gens:
		mailles[(p.corps.get_node(^"Squelette/Chair") as MeshInstance3D).mesh] = true
		if p.etat == PassantFoule.Etat.VENDEUR and p.assis and p.corps.pose == &"assis":
			assis += 1
	voir("maillages distincts", mailles.size() == _foule.gens.size(), mailles.size())
	voir("vendeurs assis sous les parasols", assis == 5, assis)
	var minimum := Foule.RESERVE
	for i in 6:
		var proches := 0
		for p in _la():
			if p.is_visible_in_tree() and p.global_position.distance_squared_to(Monde.heros.global_position) < 400.0:
				proches += 1
		minimum = mini(minimum, proches)
		await pas(120)
	voir("habitants à moins de 20 m du départ en qualité Belle", minimum >= 18, minimum)


func _souk() -> void:
	var h := Monde.heros as Heros
	var compte: Array[int] = []
	for heure: float in [10.0, 13.0, 23.0]:
		Heure.regler(heure)
		h.placer(SOUK + Vector3(0, 0, 60), 0.0)
		await secondes(8.0)
		h.placer(SOUK, 0.0)
		await secondes(14.0)
		var n := _la().filter(func(p: PassantFoule) -> bool: return a_plat(p.global_position, SOUK) < 45.0)
		var genres := [0, 0, 0, 0, 0, 0, 0]
		for p: PassantFoule in n:
			genres[p.etat] += 1
		compte.append(n.size())
		print("  souk à %d h : %d personnes à moins de 45 m (vendeurs %d, en groupe %d, en marche %d)" % [heure, n.size(), genres[1], genres[2], genres[3] + genres[4]])
		if heure == 10.0:
			_verifier_les_places()
	voir("le souk vit le jour et se vide la nuit", compte[0] >= 15 and compte[1] >= 15 and compte[2] <= 8, compte)


func _verifier_les_places() -> void:
	var seuls := 0
	var visages := 0
	var interdits := 0
	for p in _la():
		if p.etat == PassantFoule.Etat.FLANEUR and not p.place.spectateur:
			if p.place.gens.size() < 2:
				seuls += 1
			for g in p.place.gens:
				if g != p and p.to_local(g.global_position).z > 0.0:
					visages += 1
		if p.etat == PassantFoule.Etat.VENDEUR:
			for q in Foule.SANS_COMPTOIR:
				if Vector2(p.global_position.x, p.global_position.z).distance_to(q) < 1.2:
					interdits += 1
	voir("groupes tournés l'un vers l'autre", seuls == 0 and visages == 0, "%d seul(s), %d dos tourné(s)" % [seuls, visages])
	voir("échoppes sans comptoir vides", interdits == 0, interdits)
	var marche := _la().filter(func(p: PassantFoule) -> bool: return p.etat == PassantFoule.Etat.MARCHE and p.velocity.length() > 0.4)
	voir("des passants marchent vraiment", marche.size() >= 3, marche.size())


## Le héros court sur quelqu'un, puis Barq passe au galop : tout le monde doit s'être rangé.
func _reagir() -> void:
	var h := Monde.heros as Heros
	Heure.regler(10.0)
	h.placer(SOUK, 0.0)
	await secondes(10.0)
	var touches := 0
	var essais := 0
	for k in 6:
		var l := _la().filter(func(p: PassantFoule) -> bool: return not p.assis and p.etat != PassantFoule.Etat.VENDEUR and p.is_on_floor() == p.is_on_floor())
		if l.is_empty():
			break
		var p := l[hasard.randi() % l.size()] as PassantFoule
		var angle := hasard.randf() * TAU
		var de := p.global_position
		for i in 12:
			var d := Vector3(sin(angle), 0, cos(angle))
			if rayon(p.global_position + Vector3.UP, p.global_position + Vector3.UP + d * 5.0, Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS).is_empty():
				break
			angle += 0.5
		h.placer(p.global_position + Vector3(sin(angle), 0, cos(angle)) * 4.5)
		essais += 1
		var bloque := 0
		Input.action_press(&"avancer")
		Input.action_press(&"courir")
		for t in 75:
			viser(de - Vector3(sin(angle), 0, cos(angle)) * 6.0)
			await get_tree().physics_frame
			if a_plat(p.global_position, h.global_position) < 0.45:
				touches += 1
			if h.velocity.length() < 0.5 and t > 20 and a_plat(p.global_position, h.global_position) < 0.9:
				bloque += 1
		lacher()
		if bloque > 40:
			_colles += 1
	voir("courir sur quelqu’un, corps solides", touches == 0 and _colles == 0, "%d essais, %d pas dans un corps, %d fois collé" % [essais, touches, _colles])


func _prier() -> void:
	var h := Monde.heros as Heros
	Heure.regler(12.45)
	h.placer(Vector3(5, 12.1, 40), 0.0)
	await secondes(6.0)
	h.placer(COUR, PI)
	h.camera.lacet = 0.0
	# Dos à la salle : on attend l'appel dans la cour.
	await secondes(20.0)
	var pr := _foule.priere
	var t := 0.0
	while pr.temps != PriereFoule.Temps.PRIE and t < 120.0:
		await secondes(1.0)
		t += 1.0
	voir("au dhuhr, les appelés sont dans les rangs", pr.appeles > 0 and pr.arrives >= pr.appeles * 0.7, "%d arrivés sur %d appelés, %.0f s après ; %d dans la salle" % [pr.arrives, pr.appeles, t, pr.presents()])
	voir("la salle est pleine", pr.presents() >= 45, pr.presents())
	_passer_a_cote(pr)
	await secondes(23.0)
	var hauteurs: Array[float] = []
	for m in pr.meneurs:
		hauteurs.append(_tete(m))
	for p in pr.gens:
		if p.etat == PassantFoule.Etat.RANG and p.corps.pose == &"priere":
			hauteurs.append(_tete(p.corps))
	voir("tous du même geste (prosternés à 24 s)", hauteurs.size() > 3 and hauteurs.max() < 0.75, "%d têtes, de %.2f à %.2f m" % [hauteurs.size(), hauteurs.min(), hauteurs.max()])
	await secondes(95.0)
	var restes := pr.gens.filter(func(p: PassantFoule) -> bool: return p.etat == PassantFoule.Etat.RANG).size()
	voir("ils repartent", restes == 0 and pr.temps != PriereFoule.Temps.PRIE, "%d encore en rang" % restes)


func _tete(c: CorpsAnime) -> float:
	var s := c.squelette
	return (s.global_transform * s.get_bone_global_pose(s.find_bone("tete"))).origin.y - c.global_position.y


## Cinq minutes par les rues, sans saut : ce que le joueur subirait vraiment.
func _promener() -> void:
	var h := Monde.heros as Heros
	Heure.regler(9.5)
	if "--suite" in OS.get_cmdline_user_args():
		hasard.seed = 7
		seed(7)
		Heure.regler(15.0)
	var carte := h.get_world_3d().navigation_map
	var reperes := get_tree().get_nodes_in_group(&"flanerie").filter(func(n: Node3D) -> bool: return absf(n.global_position.x) < 160.0 and absf(n.global_position.z) < 140.0)
	h.placer(SOUK)
	await secondes(4.0)
	_poses = 0
	_vues = 0
	_pire_vue = INF
	_couts.clear()
	var fin := Engine.get_physics_frames() + 300 * 60
	var arrets: Array[String] = []
	var fige := 0
	var reel := Time.get_ticks_msec()
	var metres := 0.0
	var pire := 0
	while Engine.get_physics_frames() < fin and Time.get_ticks_msec() - reel < 75000:
		var but := (reperes[hasard.randi() % reperes.size()] as Node3D).global_position
		var c := NavigationServer3D.map_get_path(carte, h.global_position, but, true, 1)
		var i := 1
		var t := 0
		Input.action_press(&"avancer")
		if hasard.randf() < 0.5:
			Input.action_press(&"courir")
		while i < c.size() and t < 2400:
			var avant := h.global_position
			var debut := Time.get_ticks_usec()
			await get_tree().physics_frame
			pire = maxi(pire, Time.get_ticks_usec() - debut)
			metres += a_plat(avant, h.global_position)
			t += 1
			fige = fige + 1 if a_plat(avant, h.global_position) < 0.008 else 0
			if fige >= 60:
				var qui: Array[String] = []
				for k in h.get_slide_collision_count():
					var o := h.get_slide_collision(k).get_collider() as Node
					if o and absf(h.get_slide_collision(k).get_normal().y) < 0.6:
						qui.append("%s/%s" % [module(o), o.name])
						if o is PassantFoule:
							var g := o as PassantFoule
							qui.append("état %d, assis %s, fuite %.2f, retard %.2f, y %.2f" % [g.etat, g.assis, g._fuite_reste, g._retard, g.global_position.y])
				arrets.append("%s %s" % [h.global_position.snappedf(0.1), qui])
				fige = 0
				break
			while i < c.size() and a_plat(h.global_position, c[i]) < 1.0:
				i += 1
			if i < c.size():
				viser(c[i])
		lacher()
		await secondes(0.5)
	voir("personne ne coince le héros", not arrets.any(func(s: String) -> bool: return "foule/" in s), "%d arrêts : %s" % [arrets.size(), "\n     ".join(arrets.slice(0, 10))])
	voir("cinq minutes simulées",Engine.get_physics_frames() >= fin, "%.0f m, %.0f s réelles, pire pas entier %.1f ms" % [metres, (Time.get_ticks_msec() - reel) / 1000.0, pire / 1000.0])
	voir("personnes autour à la fin", _la().size() > 20, _la().size())


## Trois hauteurs permettent de voir par-dessus une caisse ou à côté d'une épaule.
func _silhouette(cam: Camera3D, buste: Vector3, masque: int, sauf: Array[RID]) -> bool:
	for decalage: Vector3 in [Vector3.UP * 0.22, cam.global_basis.x * 0.17, -cam.global_basis.x * 0.17, Vector3.DOWN * 0.55]:
		var q := buste + decalage
		if cam.is_position_in_frustum(q) and espace().intersect_ray(PhysicsRayQueryParameters3D.create(cam.global_position, q, masque, sauf)).is_empty():
			return true
	return false

## Un mur peut occuper tout le champ à 120,0. Distinguer une façade d'une voie vide.
func _sol_visible(origine: Vector3, cam: Camera3D, masque: int) -> bool:
	for r: float in [2.4, 3.8, 5.3]:
		for i in 24:
			var a := i * TAU / 24
			var q := _foule._au_sol(origine + Vector3(cos(a), 0, sin(a)) * r)
			if q.is_finite() and absf(q.y - origine.y) < 0.5 and _foule._tient(q) and _silhouette(cam, q + Vector3.UP * 1.35, masque, []):
				return true
	return false

func _panorama() -> void:
	var h := Monde.heros as Heros
	var masque := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS | Monde.COUCHE_HEROS | Monde.COUCHE_BETES | Monde.COUCHE_PASSANTS
	for origine: Vector3 in [Vector3(60,12,0), Vector3(24,12,-6), Vector3(30,12,60), Vector3(120,12,0)]:
		Heure.regler(17.0 if origine.x == 24 else 10.0)
		h.placer(origine, PI / 2)
		await secondes(3.0)
		var champs: Array[int] = []
		var proches: Array[int] = []
		var murs: Array[int] = []
		var assez := true
		for secteur in 8:
			h.camera.lacet = PI / 2 + secteur * TAU / 8
			await pas(4)
			var n := 0
			var pres := 0
			for p in _la():
				var d := a_plat(p.global_position, h.global_position)
				if d > 25 or not p.corps.get_node(^"Squelette/Chair").is_visible_in_tree():
					continue
				var buste := p.tete() - Vector3.UP * 0.22
				var couches := masque & ~Monde.COUCHE_HEROS if h.camera.corps_en_retrait else masque
				if _silhouette(h.camera, buste, couches, [p.get_rid()]):
					n += 1
					if d >= 2 and d <= 6:
						pres += 1
			champs.append(n)
			proches.append(pres)
			if pres == 0 or n < 2:
				var couches := masque & ~(Monde.COUCHE_PASSANTS | (Monde.COUCHE_HEROS if h.camera.corps_en_retrait else 0))
				if _sol_visible(origine, h.camera, couches):
					assez = false
				else:
					murs.append(secteur)
		if origine.x == 60:
			voir("entrée ouest, densité du marché", champs[0] >= roundi(9 * float(Reglages.niveau()["foule"])), champs[0])
		voir("panorama %s (champ / 2–6 m / directions murées)" % origine, assez and murs.size() < 8, [champs, proches, murs])
	var triangles := 0
	var surfaces := 0
	for p in _foule.gens:
		for m: MeshInstance3D in p.corps.squelette.find_children("*", "MeshInstance3D", true, false):
			if m.visible and m.mesh:
				var mesh := m.mesh as ArrayMesh
				for i in mesh.get_surface_count():
					var indices := mesh.surface_get_array_index_len(i)
					@warning_ignore("integer_division")
					triangles += (indices if indices > 0 else mesh.surface_get_array_len(i)) / 3
					surfaces += 1
	print("Réserve complète, LOD0 hors ombres : ", triangles, " triangles, ", surfaces, " surfaces. Qualité ", Reglages.qualite)

## Quatre marches à vitesse constante vers le centre du premier îlot.
## Sans détour on traverserait le rang, avec un mur on s'arrêterait.
func _passer_a_cote(pr: PriereFoule) -> void:
	pr._contours()
	if pr._ilots.is_empty():
		voir("rangs à contourner",false,0)
		return
	var r := pr._ilots[0]
	for autre in pr._ilots:
		if autre.get_area()>r.get_area():
			r = autre
	var sorties := 0
	var arrets := 0
	var traversees := 0
	var monde := pr._cadre.affine_inverse()
	for avance: Vector2 in [Vector2.RIGHT,Vector2.LEFT,Vector2.DOWN,Vector2.UP]:
		var rayon := absf(r.size.dot(avance))*.5
		var point := r.get_center()-avance*(rayon+2)
		for j in 1500:
			var p := monde*Vector3(point.x,0,point.y)
			var direction := monde.basis*Vector3(avance.x,0,avance.y)
			var v := pr._cadre.basis*pr.freiner(p,direction*2.35,6)
			if v.length()<.05:
				arrets+=1
				break
			point+=Vector2(v.x,v.z)/60
			if r.has_point(point):
				traversees+=1
				break
			if (point-r.get_center()).dot(avance)>rayon+.25:
				sorties+=1
				break
	voir("quatre approches des rangs, sorties / arrêts / traversées",sorties==4,[sorties,arrets,traversees])
