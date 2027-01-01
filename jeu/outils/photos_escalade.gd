extends Node3D
## Deux prises sur la ville chargée, sans toucher aux signets ni aux réglages.
const U := Vector3.UP
const CADRES := [.0,.135,.232,.315,.40,.49,.59,.69,.80,1.]
var h: Heros
var ville: Node3D
var cam: Camera3D
var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://outils/temoin_creux.json"))
var sans := DisplayServer.get_name()=="headless"
var jeu := OS.get_cmdline_user_args()
var mains := PackedInt32Array()
var pieds := PackedInt32Array()
var glisse := Vector2.ZERO
var s: Skeleton3D
var ecart := Vector2.ZERO
var echantillons := 0
var base := Vector3.ZERO
var face := Vector3.FORWARD
var cote := 1.
var trouve := false
var numero := 0

func _ready() -> void:
	await get_tree().process_frame
	get_tree().physics_interpolation = false
	Heure.set_process(false)
	Heure.regler(14.8)
	Reglages.qualite = 2
	get_window().scaling_3d_scale = 1.
	ville = preload("res://ville/ville.tscn").instantiate()
	add_child(ville)
	if not sans: add_child(preload("res://lumiere/lumiere.tscn").instantiate())
	h = preload("res://heros/heros.tscn").instantiate()
	add_child(h)
	h.set_physics_process(false)
	h.camera.set_process(false)
	s = h.corps.squelette
	for nom: String in ["mainG","mainD"]: mains.append(s.find_bone(nom))
	for nom: String in ["piedG","piedD"]: pieds.append(s.find_bone(nom))
	s.skeleton_updated.connect(_ecarts)
	cam = Camera3D.new()
	add_child(cam)
	cam.make_current()
	Monde.camera = cam
	await get_tree().physics_frame
	await get_tree().physics_frame
	_chercher()
	if not trouve:
		push_error("Pas de terrasse témoin")
		get_tree().quit(1)
		return
	var passe := await _prendre(false)
	passe = await _prendre(true) and passe
	if sans: _cout()
	get_tree().quit(0 if passe else 1)

func _chercher() -> void:
	var note := -1.
	for o: CollisionShape3D in ville.find_children("*","CollisionShape3D",true,false):
		if not o.shape is BoxShape3D or o.disabled: continue
		var taille: Vector3 = o.shape.size
		if taille.y<1.6 or taille.y>2.2 or maxf(taille.x,taille.z)<2.8: continue
		var t := o.global_transform
		for i in 4:
			var vers := t.basis*Vector3.FORWARD.rotated(U,i*PI/2)
			if absf(vers.y)>.01: continue
			var cote_d := vers.cross(U)
			var q := t.origin-vers*((taille.z if i%2==0 else taille.x)*.5+.45)-U*taille.y*.5
			if absf(h.secours.sol(q)-q.y)>.07 or not h.secours.libre(q): continue
			var dessus := q+U*taille.y+vers*.85
			if absf(h.secours.sol(dessus)-dessus.y)>.06 or not h.secours.libre(dessus): continue
			for signe: float in [1.,-1.]:
				var oeil := (cote_d*signe*.9-vers*.44)*4.5
				if not h.secours.libre(q+U*.35,h.secours.DUR,oeil): continue
				var valeur := taille.y+clampf((q.y-Monde.hauteur(q.x,q.z))*.09,-1.,.55)+.15*oeil.normalized().x
				numero += 1
				if valeur>note:
					note = valeur
					base = q+U*.04
					face = vers
					cote = signe
					trouve = true

func _ecarts() -> void:
	var g := h.escalade
	if not g.actif or g.phase<.27 or g.phase>.56: return
	var bord := Transform3D(Basis.looking_at(g.avant,U),g.bord)
	var t := bord.affine_inverse()*s.global_transform
	for i in 2:
		var p := (t*s.get_bone_global_pose(mains[i]))*Vector3(0,-.085,0)
		ecart[i] = maxf(ecart[i],p.distance_to(Vector3(.34*i-.17,.020,-.058)))
		var pousse := g.phase>=.36 and g.phase<.402 if i==0 else g.phase>=.444 and g.phase<.56
		if pousse:
			var haut := smoothstep(.62,1.56,g.hauteur)
			var cran := lerpf(-g.hauteur,-1.03 if i==0 else -.54,haut)
			var semelle := (t*s.get_bone_global_pose(pieds[i]))*Vector3(0,-.085,-.095)
			glisse[i] = maxf(glisse[i],semelle.distance_to(Vector3(.288*i-.144,cran,.096)))
	echantillons += 1

func _prendre(photo: bool) -> bool:
	ecart = Vector2.ZERO
	glisse = Vector2.ZERO
	echantillons = 0
	var origine := base
	var sens := face
	if photo:
		var p: Array = lieu.fond
		origine = Vector3(p[0],p[1]+.06,p[2])
		sens = Vector3.FORWARD.rotated(U,lieu.angle)
	var cap := atan2(-sens.x,-sens.z)
	h.escalade.effacer()
	h.secours.effacer(origine)
	h.global_transform = Transform3D(Basis(U,cap),origine)
	h.camera.lacet = cap
	h.velocity = Vector3.ZERO
	h.corps.reinitialiser()
	h.gestes.effacer()
	h.reset_physics_interpolation()
	h.set_physics_process(true)
	var centre := origine+U*1.91+sens*.32
	cam.fov = 52.
	cam.look_at_from_position(centre+(sens.cross(U)*cote*.91-sens*.43)*4.56+U*.59,centre)
	if photo:
		centre = origine+U*1.59+Vector3(.22,0,-.12)
		cam.fov = 45.
		cam.look_at_from_position(centre+Vector3(.46,3.29,-1.67),centre)
	for i in 22: await get_tree().physics_frame
	print("Départ ",h.position," sens ",sens," caméra ",cam.position," murs ",numero)
	var planche := Image.create_empty(5*524,2*620,false,Image.FORMAT_RGB8)
	var cadre := 0
	var engage := false
	Input.action_press("avancer")
	for i in 135:
		await get_tree().physics_frame
		var g := h.escalade
		if g.actif and not engage:
			Input.action_release("avancer")
			engage = true
			print("Bord ",g.bord," hauteur ",g.hauteur," durée ",g.duree)
		if g.phase<CADRES[cadre]: continue
		if cadre==9:
			for j in 10: await get_tree().physics_frame
		if not sans:
			await RenderingServer.frame_post_draw
			var image := get_viewport().get_texture().get_image()
			if image==null or image.is_empty(): return false
			image.convert(Image.FORMAT_RGB8)
			if image.get_size()!=Vector2i(900,620): image.resize(900,620,Image.INTERPOLATE_LANCZOS)
			planche.blit_rect(image,Rect2i(188,0,524,620),Vector2i(524*(cadre%5),620*int(cadre>=5)))
			if photo and cadre==7: image.save_jpg("res://outils/preuves/sortie.jpg",.97)
		cadre += 1
		if cadre==10: break
	Input.action_release("avancer")
	h.set_physics_process(false)
	print("Arrivée ",h.position," cadres ",cadre," contacts ",echantillons," erreur de prise ",ecart," pointe ",glisse)
	if not sans and cadre==10:
		if planche.save_jpg("res://outils/preuves/"+("creux.jpg" if photo else "escalade.jpg"),.97)!=OK: return false
	return cadre==10 and h.is_on_floor() and h.position.y>origine.y+1.23 and echantillons>6 and ecart.length()<.025 and glisse.length()<.025

func _cout() -> void:
	s.skeleton_updated.disconnect(_ecarts)
	var g := h.escalade
	var c := h.corps as CorpsAnime
	c._manuel = true
	s.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var avec := PackedFloat64Array()
	var sans_pose := PackedFloat64Array()
	for lot in 68:
		var on := lot%4==0 or lot%4==3
		g._pose.active = on
		g._pose.ourlet.active = on
		g._pose.influence = 1.
		g.actif = on
		var avant := Time.get_ticks_usec()
		for i in 120:
			g.phase = float(i)/120.
			c.animer(Vector3.ZERO,true,1./60)
		var us := (Time.get_ticks_usec()-avant)/120.
		if lot>=6:
			if on: avec.append(us)
			else: sans_pose.append(us)
	sans_pose.sort()
	avec.sort()
	print("Médiane animation en µs sans puis avec escalade ",sans_pose[15]," ",avec[15])
	g.effacer()
