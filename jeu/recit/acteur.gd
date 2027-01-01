extends CharacterBody3D
const Couture := preload("res://corps/couture/personne.gd")
const Main := preload("res://recit/prise.gd")
var main: Main
const Reseau := preload("res://recit/navigation.gd")
# Variantes habillées de la foule, avec les mêmes carrures, coiffes et distances.
const PROFILS := {
	"gamin":{"profil":"apprenti","tenue":"ceinte","variante":2},
	"marchand":{"profil":"marchand","tenue":"ceinte","variante":0},
	"garde":{"profil":"forgeron","tenue":"ceinte","variante":2}
}
const Teinture := preload("res://corps/couture/teinture.gd")
var teinture: Teinture
var corps: CorpsAnime
var agent: NavigationAgent3D
var reseau: Reseau
var file: Array[CharacterBody3D] = []
var route: Array[String]
var indice := 0
var cible := Vector3.ZERO
var lien: NavigationLink3D
var gravite: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var lent := 0.0
var voisins: Array[PassantFoule] = []
var tour := 0
var termine := true
var bond := false
var sonde := KinematicCollision3D.new()
var hauteur := 0.0
var attente := 0.0
var etal := false

func installer(id: String, fiche: Dictionary, reseau_local: Reseau, options: Dictionary = {}) -> void:
	name = id
	reseau = reseau_local
	# Les coureurs d'une même scène ne se heurtent pas physiquement.
	# Partager la file pour conserver la place des épaules dans les virages.
	if not reseau.has_meta(&"file_acteurs"):
		reseau.set_meta(&"file_acteurs",file)
	else:
		file=reseau.get_meta(&"file_acteurs")
	file.append(self)
	tree_exiting.connect(_quitter_file,CONNECT_ONE_SHOT)
	corps = Couture.passant(fiche.get("apparence",{}).get("graine",id.hash()),PROFILS[fiche.tenue] if options.is_empty() else options)
	add_child(corps)
	if id=="rachid":
		teinture = Teinture.new()
		teinture.installer(corps,true)
	main = Main.new()
	Main.attacher(corps.squelette,main)
	hauteur = 1.58*corps.echelle
	collision_layer = 0
	collision_mask = Monde.COUCHE_DECOR
	floor_max_angle = deg_to_rad(50.0)
	floor_snap_length = .36
	floor_constant_speed = true
	var forme := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.height = 1.69
	capsule.radius = .27
	forme.position.y = capsule.height*.5
	forme.shape = capsule
	add_child(forme)
	agent = NavigationAgent3D.new()
	agent.radius = .3
	agent.path_desired_distance = .32
	agent.target_desired_distance = .22
	agent.path_max_distance = 1.8
	agent.navigation_layers = 1
	add_child(agent)
	var obstacle := NavigationObstacle3D.new()
	obstacle.radius = .43
	obstacle.height = 1.7
	add_child(obstacle)
	var voisinage := Area3D.new()
	voisinage.collision_layer = Monde.COUCHE_ZONES
	voisinage.collision_mask = Monde.COUCHE_PASSANTS
	var cercle := CollisionShape3D.new()
	var zone := CylinderShape3D.new()
	zone.height = 1.65
	zone.radius = 3.2
	cercle.position.y = .82
	cercle.shape = zone
	voisinage.add_child(cercle)
	voisinage.body_entered.connect(_approche)
	voisinage.body_exited.connect(_sortie)
	add_child(voisinage)
	if not options.is_empty():
		# Le passage reste libre quand le cercle se disperse.
		visibility_changed.connect(_presence.bind(obstacle,voisinage))

func _quitter_file() -> void:
	file.erase(self)

func _presence(obstacle: NavigationObstacle3D,voisinage: Area3D) -> void:
	obstacle.avoidance_enabled = visible
	voisinage.monitoring = visible
	if not visible:
		voisins.clear()

func _approche(n: Node3D) -> void:
	if n is PassantFoule:
		voisins.append(n)

func _sortie(n: Node3D) -> void:
	if n is PassantFoule:
		voisins.erase(n)

func _place() -> void:
	tour += 1
	if tour%6 or not visible:
		return
	corps.voisin = corps.distance < (9.0 if Reglages.qualite==0 else 13.0)
	for p in voisins:
		if not is_instance_valid(p) or p.protege():
			continue
		var distance := global_position.distance_squared_to(p.global_position)
		if etal and distance < .95 and p.etat == PassantFoule.Etat.VENDEUR:
			p.ranger()
		elif distance < 10:
			p.contourner(global_position,velocity,.98,1.3,1.18,true)

func poser(nom: String) -> void:
	var l := reseau.lieux
	global_position = l.points[nom]+Vector3.UP*.025
	if l.ancres.has(nom):
		rotation.y = l.cap(nom)
	reset_physics_interpolation()
	main.active = false
	exprimer(&"repos")
	corps.reinitialiser()
	termine = true
	velocity = Vector3.ZERO
	bond = false
	attente = 0
	etal = nom == "hamdan"
	corps.poser(&"debout")
	corps.ne_plus_regarder()
	corps.exprimer()

func partir(liste: Array[String], i := 0) -> void:
	route = liste
	indice = i
	termine = false
	etal = false
	corps.poser(&"debout")
	corps.ne_plus_regarder()
	_viser()

func _viser() -> void:
	var l := reseau.lieux
	termine = indice >= route.size()
	if termine:
		return
	var nom := route[indice]
	lien = reseau.liens.get(route[indice-1]) if indice > 0 else null
	var rue: bool = nom in l.ville.rue or nom in l.ville.entree or nom.begins_with("mur_")
	var carte := get_world_3d().navigation_map if rue else reseau.carte
	if agent.get_navigation_map()!=carte:
		agent.set_navigation_map(carte)
	cible = l.points[nom] if not lien else lien.end_position
	agent.target_position = cible
	lent = 0.0

func regard(point: Vector3, dt: float) -> void:
	var v := point-global_position
	rotation.y = rotate_toward(rotation.y,atan2(-v.x,-v.z),dt*5.8)
	corps.regarder(point)

func exprimer(humeur: StringName) -> void:
	corps.exprimer(humeur)

func rester(dt: float) -> void:
	_place()
	corps.animer(Vector3.ZERO,true,dt)

func avancer(vitesse: float, dt: float) -> void:
	if termine or attente>0:
		attente -= dt
		rester(dt)
		return
	var l := reseau.lieux
	var p := global_position
	var d := cible-p
	var dy := d.y
	d.y = 0
	var saut := l.sauts.has(route[indice])
	var impulsion := false
	if d.length() < (.15 if saut else .28) and absf(dy)<1.12:
		impulsion = saut
		indice += 1
		_viser()
		if termine:
			velocity = Vector3.ZERO
			rester(dt)
			return
		d = cible-p
		d.y = 0
		if impulsion:
			bond = true
	if not impulsion and is_on_floor():
		bond = false
	var cap := d
	var carte := agent.get_navigation_map()
	if NavigationServer3D.map_get_iteration_id(carte)>0:
		var prochain := agent.get_next_path_position()-p
		prochain.y = 0
		if not lien and d.length()>1.1 and prochain.length()>.24 and prochain.dot(d)>0 and lent<.5:
			cap = prochain
	if bond:
		vitesse = Heros.COURSE
	elif lien or saut and d.length()<1.4:
		vitesse = maxf(vitesse,3.8)
	var direction := cap.normalized()
	if not bond and not lien and not saut and vitesse>0:
		for autre in file:
			if autre==self or not autre.visible or autre.get(&"route")!=route:
				continue
			var ecart := autre.global_position-p
			if absf(ecart.y)>.68 or ecart.length_squared()>2.25:
				continue
			var avance := ecart.dot(direction)
			if avance>.04 and (ecart-direction*avance).length_squared()<.53:
				vitesse*=smoothstep(.88,1.42,avance)
	var plan := direction*vitesse
	var chute := Heros.SAUT if impulsion else (0.0 if is_on_floor() else velocity.y-gravite*dt)
	velocity = Vector3(plan.x,chute,plan.z)
	corps.anticiper(direction if vitesse>0 else Vector3.ZERO,dt)
	if vitesse>0:
		rotation.y = rotate_toward(rotation.y,atan2(-direction.x,-direction.z),dt*8.5)
	# Le premier nez de marche et les lattes peuvent dépasser la tolérance de Jolt.
	var avant := global_transform
	var au_sol := is_on_floor()
	move_and_slide()
	if au_sol and is_on_wall() and chute<=0 and vitesse>0:
		var haut := Vector3.UP*.38
		var marche := avant.translated(haut)
		var pas := plan*dt
		if not test_move(avant,haut) and not test_move(marche,pas) and test_move(marche.translated(pas),-haut,sonde):
			var appui := marche.origin+pas+sonde.get_travel()
			if sonde.get_normal().y>.61 and appui.y>p.y+.001:
				global_position = appui
				velocity = plan
	if vitesse>0 and p.distance_squared_to(global_position)<.00001:
		lent += dt
	elif p.distance_squared_to(global_position)>.0005:
		lent = 0
	_place()
	corps.animer(global_basis.inverse()*get_real_velocity(),is_on_floor(),dt)
