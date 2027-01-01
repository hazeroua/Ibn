extends EssaiBase
## Piste isolée sans affichage. La mesure de coût alterne les deux versions.
var h: Heros
var b: Barq
var s: Skeleton3D
var sol := Vector3.UP * 100
var minimum := INF
var maximum := -INF
var index := 0
var tibia := 0
var hanche := 0
var amorti := 0.0
var bas := INF
var temoin := 0.0

func _doigts() -> void:
	if h.gestes._souffle>0.0:
		amorti = maxf(amorti,s.get_bone_pose_rotation(tibia).get_angle())
		bas = minf(bas,s.get_bone_global_pose(hanche).origin.y)
	var angle := s.get_bone_pose_rotation(index).get_angle()
	minimum = minf(minimum,angle)
	maximum = maxf(maximum,angle)

func _mesurer(nom: String) -> void:
	voir(nom+" flexion index en degrés",maximum-minimum>.01,rad_to_deg(maximum-minimum))
	minimum = INF
	maximum = -INF


func _derouler() -> void:
	get_tree().physics_interpolation = false
	Reglages.qualite = 2
	bloc(sol-Vector3.UP*.5, Vector3(300,1,300))
	h = preload("res://heros/heros.tscn").instantiate()
	b = preload("res://cheval/cheval.tscn").instantiate()
	h.position = sol + Vector3.LEFT*1.15
	b.position = sol
	add_child(b)
	add_child(h)
	s = h.corps.squelette
	await pas(20)
	for n in [h,b]:
		var total := Vector2i.ZERO
		for m: MeshInstance3D in n.find_children("*","MeshInstance3D",true,false):
			if not m.is_visible_in_tree() or not m.mesh or m.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY: continue
			for i in m.mesh.get_surface_count():
				total.x += int(m.mesh.surface_get_arrays(i)[Mesh.ARRAY_INDEX].size()/3.0)
				total.y += 1
		print(n.name," triangles et surfaces ",total)
	var octets := 0
	for nom: String in ["sillons","tissages"]:
		for image: Image in (load("res://corps/donnees/"+nom+".res") as Planches).images:
			octets += image.get_data_size()
	print("Planches du héros ",octets," octets")
	cout()
	index = s.find_bone("index2G")
	tibia = s.find_bone("tibiaG")
	hanche = s.find_bone("bassin")
	s.skeleton_updated.connect(_doigts)
	await pas(120)
	_mesurer("repos")
	for vite in [false,true]:
		Input.action_press(&"avancer")
		if vite: Input.action_press(&"courir")
		var debut := Engine.get_physics_frames()
		var origine := h.position
		await pas(1)
		voir("réponse au premier pas",h.position.distance_to(origine)>.0001,h.position.distance_to(origine))
		while h.velocity.length() < (5.39 if vite else 1.89) and Engine.get_physics_frames()-debut<100:
			await pas(1)
		var duree := Engine.get_physics_frames()-debut
		voir("temps de départ en pas",absi(duree-(48 if vite else 21))<=3,duree)
		minimum = INF
		maximum = -INF
		await pas(56)
		_mesurer("course" if vite else "marche")
		lacher()
		debut = Engine.get_physics_frames()
		while h.velocity.length()>.01 and Engine.get_physics_frames()-debut<100:
			await pas(1)
		duree = Engine.get_physics_frames()-debut
		voir("temps de freinage en pas",absi(duree-(30 if vite else 13))<=4,duree)
		await pas(40)
	minimum = INF
	maximum = -INF
	temoin = s.get_bone_global_pose(hanche).origin.y
	var haut := 0.0
	var fondu := 0.0
	Input.action_press(&"sauter")
	for i in 80:
		await pas(1)
		haut = maxf(haut,h.position.y-sol.y)
		fondu = maxf(fondu,h.camera._fondu)
	lacher()
	_mesurer("saut")
	voir("amorti du genou",amorti>.46 and bas<temoin,Vector2(rad_to_deg(amorti),temoin-bas))
	voir("sommet du saut",absf(haut-1.087)<.012 and fondu==0.0,haut)
	await appuyer(&"asseoir")
	await pas(28)
	voir("tailleur",h.etat==Heros.Etat.ASSIS and h.forme.shape.height==1.0,h.forme.position)
	var toit := bloc(h.position+Vector3.UP*1.25,Vector3(1,.1,1))
	await pas(4)
	await appuyer(&"asseoir")
	voir("plafond bas",h.etat==Heros.Etat.ASSIS,h.etat)
	toit.queue_free()
	await pas(4)
	await appuyer(&"asseoir")
	voir("debout",h.etat==Heros.Etat.A_PIED and h.forme.shape.height==1.75,h.forme.position)
	h.position = sol+Vector3.LEFT*1.15
	h.velocity = Vector3.ZERO
	h.reset_physics_interpolation()
	await pas(22)
	s.skeleton_updated.connect(contacts)
	await appuyer(&"monter")
	await pas(154)
	voir("en selle",h.monture==b and h.etat==Heros.Etat.EN_SELLE,h.position)
	Input.action_press(&"avancer")
	await pas(190)
	voir("pas maintenu",absf(b._allure-1.7)<.02,b._allure)
	lacher()
	await pas(60)
	Input.action_press(&"avancer")
	await pas(6)
	lacher()
	await pas(4)
	Input.action_press(&"avancer")
	minimum = INF
	maximum = -INF
	await pas(110)
	_mesurer("rênes")
	voir("trot demandé",absf(b._allure-4)<.02,b._allure)
	Input.action_press(&"sauter")
	haut = 0.0
	for i in 82:
		await pas(1)
		haut = maxf(haut,b.position.y-sol.y)
	voir("sommet Barq",absf(haut-1.425)<.015,haut)
	lacher()
	await pas(80)
	await appuyer(&"monter")
	await pas(154)
	voir("pied de poussée au sol",pousse<.035,pousse)
	voir("contacts paumes et semelle",ecarts.length()<.012,ecarts)
	voir("jambe au-dessus de la croupe",croupe>1.55 and genou>1.5 and genou<INF,Vector2(croupe,genou))
	voir("au sol",h.monture==null and not h.forme.disabled,h.position)
	s.skeleton_updated.disconnect(contacts)
	await appuyer(&"monter")
	await pas(14)
	await appuyer(&"monter")
	await pas(44)
	voir("abréger",not h.passage.actif and h.etat==Heros.Etat.EN_SELLE,h.passage.phase)
	await flancs()
	finir()

func flancs() -> void:
	var mur := bloc(b.position+Vector3.LEFT*1.1+Vector3.UP,Vector3(.32,2,4.0))
	await pas(4)
	await appuyer(&"monter")
	await pas(150)
	voir("descente à droite si mur à gauche",h.monture==null and b.to_local(h.position).x>1,b.to_local(h.position))
	mur.queue_free()
	await pas(4)
	var ancien := h.position
	var bond := 0.0
	var rayon := INF
	Input.action_press(&"monter")
	var duree := 0
	for i in 155:
		await pas(1)
		if i==2: Input.action_release(&"monter")
		if not h.passage.actif and i>2: break
		duree += 1
		bond = maxf(bond,h.position.distance_to(ancien))
		ancien = h.position
		var p := b.to_local(h.position)
		if h.passage.phase<.05:
			rayon = minf(rayon,Vector2(p.x,maxf(0,absf(p.z)-.74)).length())
	voir("contour par la gauche",h.passage.cote<0 and h.etat==Heros.Etat.EN_SELLE and rayon>.51,rayon)
	voir("montée sans saut en 1,8 à 2,5 s",bond<.145 and duree>=108 and duree<=150,Vector2(bond,duree/60.))

func cout() -> void:
	var c := h.corps as CorpsAnime
	c._manuel = true
	s.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var avec := PackedFloat64Array()
	var sans := PackedFloat64Array()
	for lot in 68:
		var actif := lot%4==0 or lot%4==3
		h.gestes.active = actif
		h.gestes.escalier.active = actif
		var avant := Time.get_ticks_usec()
		for i in 120:
			c.animer(Vector3.FORWARD*1.9,true,1./60)
		var us := (Time.get_ticks_usec()-avant)/120.
		if lot>=6:
			if actif: avec.append(us)
			else: sans.append(us)
	sans.sort()
	avec.sort()
	print("Animation du héros médiane µs sans puis avec ",sans[15]," ",avec[15])
	c._manuel = false
	s.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_PHYSICS

var ecarts := Vector3.ZERO
var croupe := 0.0
var detail := "--detail" in OS.get_cmdline_user_args()
var genou := INF
var pousse := 0.0
func contacts() -> void:
	if not h.passage.actif or h.passage.phase<=.15:
		return
	var t := h.passage.phase
	var m := (b.corps.get_global_transform_interpolated()*b.corps.dos()).affine_inverse()*s.get_global_transform_interpolated()
	var gauche := m*(s.get_bone_global_pose(s.find_bone("mainG"))*Vector3(0,-.085,0))
	var droite := m*(s.get_bone_global_pose(s.find_bone("mainD"))*Vector3(0,-.085,0))
	var pied := m*(s.get_bone_global_pose(s.find_bone("piedG"))*Vector3(0,-.085,-.095))
	var libre := m*(s.get_bone_global_pose(s.find_bone("piedD"))*Vector3(0,-.085,-.095))
	if t<.335:
		var plante := (s.global_transform*s.get_bone_global_pose(s.find_bone("piedD")))*Vector3(0,-.085,-.095)
		pousse = maxf(pousse,absf(plante.y-sol.y))
	if t<.78:
		ecarts.x = maxf(ecarts.x,gauche.distance_to(Vector3(-.09,1.625,-.292)))
	if t<.56:
		ecarts.y = maxf(ecarts.y,droite.distance_to(Vector3(-.16,1.50,.157)))
	if t>.335:
		ecarts.z = maxf(ecarts.z,pied.distance_to(Vector3(-.32,.815,-.09)))
	var rotule := (m*s.get_bone_global_pose(s.find_bone("tibiaD"))).origin
	if absf(rotule.x)<.15 and t<.84:
		genou = minf(genou,rotule.y)
	if absf(libre.x)<.06:
		croupe = maxf(croupe,libre.y)
	if detail and Engine.get_physics_frames()%6==0 and h.passage.monte:
		print(snappedf(t,.01)," ",gauche," ",droite," ",pied," ",libre)
