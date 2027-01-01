extends Node3D
const Acteur := preload("res://recit/acteur.gd")
const Prise := preload("res://recit/prise.gd")
var camera: Camera3D
var reflet: OmniLight3D
var mouvement: Tween
var h: Heros
var ibn: CorpsAnime
var amis: Dictionary
var prise: Prise
var plan := ""
var assis := false
var rayon: RayCast3D
var cote := 1
const Serment := preload("res://recit/serment.gd")
var pose_ibn: Serment
var pose_rachid: Serment

func installer(heros: Heros, acteurs: Dictionary) -> void:
	h = heros
	ibn = h.corps as CorpsAnime
	amis = acteurs
	rayon = RayCast3D.new()
	rayon.enabled = false
	rayon.hit_from_inside = true
	rayon.collision_mask = Monde.COUCHE_DECOR
	add_child(rayon)
	prise = Prise.new()
	Prise.attacher(ibn.squelette,prise)
	pose_ibn = Serment.new()
	pose_ibn.installer(ibn,false)
	pose_rachid = Serment.new()
	pose_rachid.installer(amis.rachid.corps,true)
	camera = Camera3D.new()
	camera.near = .055
	camera.far = h.camera.far
	camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(camera)
	reflet = OmniLight3D.new()
	reflet.shadow_enabled = false
	reflet.omni_range = 3.8
	reflet.light_color = Color("ffe6bc")
	reflet.hide()
	add_child(reflet)
	set_process(false)

func reflet_du_jour(force: float) -> void:
	reflet.light_energy = force
	reflet.visible = force>0. and not Heure.est_nuit()
	set_process(reflet.visible)

func _process(_delta: float) -> void:
	# La réplique peut commencer au jour et finir après le coucher.
	if not reflet.visible or Heure.est_nuit():
		reflet.hide()
		set_process(false)

func _exit_tree() -> void:
	if is_instance_valid(pose_ibn):
		pose_ibn.queue_free()
	if is_instance_valid(prise):
		prise.queue_free()

## Décaler l'épaule sans toucher au lacet du joueur ni à ses commandes.
func accompagner(ami: Acteur, dt: float) -> void:
	var vue := h.camera
	var ecart := vue.global_basis.inverse()*(ami.global_position-h.global_position)
	var devant := smoothstep(.3,2.1,-ecart.z)
	# Quand Rachid traverse l'axe, le conserver du même côté jusqu'au virage.
	if ecart.x<-.92:
		cote = -1
	elif ecart.x>.55:
		cote = 1
	var voulu := Vector3((.76 if cote>0 else -1.11)*devant,.32*devant,0)
	var vecteur := vue.global_basis*voulu
	rayon.global_position = vue.global_position
	if vecteur.length_squared()>.001:
		rayon.target_position = vecteur+vecteur.normalized()*.20
		rayon.force_raycast_update()
		if rayon.is_colliding():
			var limite := rayon.global_position.distance_to(rayon.get_collision_point())-.20
			voulu = voulu.limit_length(maxf(0,limite))
	vue.h_offset = move_toward(vue.h_offset,voulu.x,dt*.94)
	vue.v_offset = move_toward(vue.v_offset,voulu.y,dt*.48)

func tenir() -> void:
	h.velocity = Vector3.ZERO
	h.set_physics_process(false)
	h.camera.set_process(false)
	h.camera.set_process_unhandled_input(false)

func liberer() -> void:
	if mouvement:
		mouvement.kill()
	plan = ""
	cote = 1
	h.camera.h_offset = 0
	h.camera.v_offset = 0
	assis = false
	pose_ibn.active = false
	pose_rachid.active = false
	pose_rachid.poids = 0
	reflet.hide()
	prise.active = false
	ibn.poser(&"debout")
	ibn.exprimer()
	ibn.ne_plus_regarder()
	h.camera.set_process(true)
	h.camera.set_process_unhandled_input(true)
	h.camera.make_current()
	h.set_physics_process(true)
	for a: Acteur in amis.values():
		a.main.active = false
		a.corps.poser(&"debout")
		a.exprimer(&"repos")
		a.corps.ne_plus_regarder()

func viser(de: Vector3, vers: Vector3, angle: float, duree: float, force: float) -> void:
	if mouvement:
		mouvement.kill()
	camera.fov = angle
	camera.global_position = de
	camera.look_at(vers)
	camera.make_current()
	reflet.global_position = vers.lerp(de,.58)+Vector3.UP*.38
	reflet_du_jour(force)
	mouvement = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	mouvement.tween_property(camera,"global_position",de.lerp(vers,.057),duree)

func regard(qui: String, geste: String, numero: int, sortie: Vector3) -> void:
	var r := amis.rachid as Acteur
	var m := amis.hamdan as Acteur
	var etal := m.visible and m.global_position.distance_to(h.global_position)<8
	var partenaire := m.global_position+Vector3.UP*m.hauteur if etal else h.global_position+Vector3.UP*(.88 if assis else 1.56)
	var cible := r.global_position+Vector3.UP*(.86 if assis else r.hauteur)
	var parle := qui=="rachid"
	var heros := h.global_position+Vector3.UP*1.55
	var alerte := sortie.is_finite()
	if not assis:
		r.regard(heros if alerte else partenaire,1.0)
		if etal:
			m.regard(heros if alerte else cible,1.0)
		var d := cible-h.global_position
		h.rotation.y = atan2(-d.x,-d.z)
	else:
		r.corps.regarder(partenaire)
		pose_ibn.active = true
		pose_rachid.active = true
		pose_rachid.tendre = numero>=7 and numero<=10
		pose_ibn.cible = h.to_global(Vector3(-.297,.302,-.29))
		pose_rachid.cible = pose_ibn.cible
		if numero>=11:
			r.corps.regarder(r.global_position+Vector3.UP+Vector3.LEFT*12)
			cible = h.global_position+Vector3.UP+Vector3.LEFT*12
	ibn.regarder(partenaire if qui=="hamdan" else cible)
	for id: String in ["ibn","rachid","hamdan"]:
		var c: CorpsAnime = ibn if id=="ibn" else amis[id].corps
		if id=="hamdan" and not etal:
			continue
		c.poser(&"assis" if assis else (&"parler" if id==qui else &"ecouter"))
		var humeur := (&"sourire" if geste=="rire" or assis and numero in [0,4,8,9] else &"parole") if id==qui else &"repos"
		if id=="ibn":
			c.exprimer(humeur)
		else:
			amis[id].exprimer(humeur)
	if geste in ["montrer","saluer"] and amis.has(qui):
		var acteur: Acteur = amis[qui]
		var point := partenaire if parle else cible
		if alerte:
			point = sortie+Vector3.UP*1.45 if parle else heros
		acteur.main.saluer(geste,acteur.to_local(point)-Vector3.UP*1.35)
	if assis:
		_serment(r,numero)
	elif etal:
		if parle:
			viser(cible+Vector3(-1.82,.07,-.97),cible-Vector3.UP*.44,48,4.0,.62)
		else:
			viser(partenaire+Vector3(1.97,.13,.61),partenaire-Vector3.UP*.44,49,5.0,1.18)
	else:
		var axe := (partenaire-cible).normalized()
		var devers := axe.cross(Vector3.UP)
		if parle:
			viser(cible+axe*1.95+devers*.87+Vector3.UP*.065,cible+devers*.08-Vector3.UP*.56,52,6.0,.37)
		else:
			viser(partenaire-axe*1.98+devers*.87,partenaire-Vector3.UP*.45,47,4.0,.35)

func _serment(r: Acteur, numero: int) -> void:
	var centre := h.global_position.lerp(r.global_position,.5)+Vector3.UP*.78
	var cadre := "ciel" if numero>=11 else ("serment" if numero>=5 else "deux")
	if plan == cadre:
		return
	plan = cadre
	match cadre:
		"deux": viser(centre+Vector3(-2.72,.025,-.55),centre-Vector3.UP*.128,36,13.0,.49)
		"serment": viser(centre+Vector3(-2.34,-.012,.23),centre-Vector3.UP*.118,37,16.0,.47)
		"ciel": viser(centre+Vector3(3.12,.66,-.49),centre+Vector3(-3,.26,.23),43,10.0,0)

func prendre(fruit: Vector3) -> void:
	tenir()
	prise.ecart = INF
	prise.fruit = fruit
	prise.bras.oublier()
	prise.temps = 0
	prise.active = true
	ibn.regarder(fruit)
	viser(fruit+Vector3(.88,.49,-1.03),fruit+Vector3(.25,.06,0),34,1.05,.69)
