extends CanvasLayer
## Un monde séparé de Tunis. Les deux montages partagent le même banc,
## les mêmes repères et le même feu. Le récit seul fait avancer l'horloge.
const RACHID := ["temoin","reconnaissance"]
const Feux := preload("res://recit/damas_feux.gd")
const Acteur := preload("res://recit/damas_acteur.gd")
const Portrait := preload("res://recit/portrait.gd")
const Lieux := preload("res://recit/lieux.gd")
var vue: SubViewport
var monde: Node3D
var camera: Camera3D
var optique := CameraAttributesPractical.new()
var feux: Feux
var roi: MeshInstance3D
var poignee: Node3D
var gens: Array[Acteur] = []
var plans: Array
var dates: Array
var phrases: Array
var noms: Dictionary
var ecran: CanvasLayer
var retour := false
var temps := 0.
var plan := -1
var prise := ""
var ligne := -1
var visible_texte := false
var origine := Vector3.ZERO
var avance := 0.
var vise := Vector3.ZERO
var hauteur := 0.
var duree := 0.
var pince := Vector3(-.165,1.061,4.89)

func installer(decor: Resource,fin: bool,texte: Array,personnes: Dictionary,lettres: CanvasLayer) -> bool:
	var configuration: Variant = Lieux.lire("damas")
	if not configuration is Dictionary or not decor: return false
	for cle: String in ["salle","plateau","roi"]:
		if not decor.has_meta(cle) or not decor.get_meta(cle) is ArrayMesh: return false
	if not configuration.has_all(["personnes","foyers","torches","chandeliers","ouverture","retour"]): return false
	if configuration.personnes.size()!=3 or configuration.foyers.size()!=3: return false
	if configuration.torches.size()!=3 or configuration.chandeliers.size()!=2: return false
	if not ResourceLoader.exists(Portrait.PORTRAITS): return false
	var portraits := load(Portrait.PORTRAITS)
	if not portraits or not portraits.has_meta("relief") or not portraits.has_meta("meches"): return false
	for fiche: Dictionary in configuration.personnes:
		if not portraits.has_meta(fiche.id): return false
	retour = fin
	phrases = texte
	noms = personnes
	ecran = lettres
	var montage: Dictionary = configuration.retour if fin else configuration.ouverture
	if not montage.has_all(["plans","paroles"]) or montage.plans.size()<2: return false
	plans = montage.plans
	dates = montage.paroles
	if dates.size()!=phrases.size(): return false
	duree = plans.back()[0]
	_eclairer()
	_meubler(decor)
	feux = Feux.new()
	monde.add_child(feux)
	feux.installer(configuration.foyers,configuration.torches,configuration.chandeliers)
	var local := Shader.new()
	for i in 3:
		var a := Acteur.new()
		monde.add_child(a)
		gens.append(a)
		a.installer(i,configuration.personnes[i],poignee if i==2 else roi,portraits)
		_isoler(a,local)
	poignee.global_transform = gens[2].global_transform*Transform3D(Basis.IDENTITY,Vector3(-.099,0,-.364))
	# Les plis et les doigts ont déjà pris leur place lors de la première coupe.
	for i in 24: _jouer(1./30.)
	gens[0].point = Vector3(-.03,1.455,5.337)
	gens[1].point = Vector3(0,.842,1.045)
	gens[2].point = Vector3(-2.342,1.487,1.732)
	ecran.effacer()
	pas(0.)
	return true

func _isoler(a: Acteur,local: Shader) -> void:
	# Le matériau commun lit les volumes de jour de Tunis même dans un
	# autre World3D. Ne spécialiser que son éclairage, sur une copie locale.
	var source := a.etoffe as ShaderMaterial
	if local.code.is_empty():
		var code := source.shader.code
		code = code.replace("AM_LUMIERE(NORMAL, ROUGHNESS)","IRRADIANCE = vec4(0.,0.,0.,1.); RADIANCE = vec4(0.,0.,0.,1.);")
		code = code.replace("AM_TEINT(genre == 16.0)","")
		code = code.replace("AM_REBOND","")
		# La cornée peut maintenant refléter les mèches ponctuelles.
		code = code.replace("LIGHT_IS_DIRECTIONAL && matiere_directe.z>0.0","matiere_directe.z>0.0")
		code = code.replace("0.19*matiere_directe.z","0.32*matiere_directe.z")
		local.code = code
	var mat := source.duplicate() as ShaderMaterial
	mat.shader = local
	a.etoffe = mat
	a.costume.surface_set_material(0,mat)

func _eclairer() -> void:
	vue = SubViewport.new()
	monde = Node3D.new()
	camera = Camera3D.new()
	var cadre := SubViewportContainer.new()
	cadre.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cadre.stretch = true
	add_child(cadre)
	cadre.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	vue.own_world_3d = true
	vue.handle_input_locally = false
	vue.gui_disable_input = true
	vue.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vue.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	vue.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
	vue.positional_shadow_atlas_size = 1024 if Reglages.qualite==0 else 2048
	vue.set_positional_shadow_atlas_quadrant_subdiv(0,Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_4)
	cadre.add_child(vue)
	vue.add_child(monde)
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("07080d")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.06
	env.adjustment_enabled = true
	env.adjustment_contrast = .95
	env.adjustment_saturation = .89
	env.glow_enabled = false
	camera.environment = env
	camera.attributes = optique
	camera.near = .034
	camera.far = 35.
	monde.add_child(preload("res://recit/nuit.gd").new())
	monde.add_child(camera)
	camera.make_current()

func _meubler(decor: Resource) -> void:
	roi = MeshInstance3D.new()
	poignee = Node3D.new()
	for cle: String in ["salle","plateau","roi"]:
		var m := roi if cle=="roi" else MeshInstance3D.new()
		m.mesh = decor.get_meta(cle)
		m.name = cle
		if cle=="salle": _tentures(m)
		else: m.layers = Feux.COUCHE_JEU
		if cle=="plateau": m.position = Vector3(0,.05,.13)
		monde.add_child(m)
	var sol := MeshInstance3D.new()
	var peau := PlaneMesh.new()
	peau.size = Vector2(26.,26.)
	var fond := StandardMaterial3D.new()
	fond.albedo_color = Color("231912")
	peau.material = fond
	sol.mesh = peau
	sol.position.z = 2.6
	monde.add_child(sol)
	monde.add_child(poignee)
	# Le fourreau fermé repose sur le tapis. La garde et le pommeau
	# entourent les deux mains de Rachid.
	_tour(.019,.032,0.,.892,"372220")
	_tour(.014,.014,.887,1.133,"59372a")
	_tour(.04,.04,.873,.909,"b58948")
	_tour(.023,.037,1.128,1.16,"d0a158")
	_tour(.028,.018,1.16,1.175,"927546")
	for i in 7: _tour(.0145,.0145,.91+i*.034,.915+i*.034,"926732")

func _tentures(salle: MeshInstance3D) -> void:
	# Réemployer les images du décor sans modifier le mobilier partagé.
	for j in salle.mesh.get_surface_count():
		var origine_tissu := salle.mesh.surface_get_material(j) as StandardMaterial3D
		if not origine_tissu or not origine_tissu.albedo_texture: continue
		var nom := origine_tissu.albedo_texture.resource_path.get_file()
		if nom not in ["satin_couleur.webp","laine_couleur.webp"]: continue
		var tissu := ShaderMaterial.new()
		tissu.shader = preload("res://recit/damas_tenture.gdshader")
		tissu.set_shader_parameter(&"fibres_damas",origine_tissu.albedo_texture)
		tissu.set_shader_parameter(&"soie_damas",1. if nom.begins_with("satin") else 0.)
		salle.set_surface_override_material(j,tissu)

func _tour(bas: float,haut: float,a: float,b: float,ton: String) -> void:
	var piece := CylinderMesh.new()
	piece.top_radius = haut
	piece.bottom_radius = bas
	piece.height = b-a
	piece.radial_segments = 20
	piece.rings = 0
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(ton)
	mat.metallic = .46
	mat.roughness = .42
	piece.material = mat
	var m := MeshInstance3D.new()
	m.mesh = piece
	m.position.y = (a+b)*.5
	poignee.add_child(m)

func pas(dt: float) -> bool:
	temps += dt
	if temps>=duree-.0001: return true
	if temps>=plans[plan+1][0]:
		while temps>=plans[plan+1][0]: plan += 1
		prise = plans[plan][1]
		_couper()
	if ligne+1<dates.size() and temps>=dates[ligne+1][0]:
		while ligne+1<dates.size() and temps>=dates[ligne+1][0]: ligne += 1
		var texte: Dictionary = phrases[ligne]
		var nom: String = noms[texte.qui].nom if texte.qui!="" else ""
		ecran.dire(nom,texte.texte)
		visible_texte = true
	if visible_texte and temps>=dates[ligne][0]+dates[ligne][1]:
		visible_texte = false
		ecran.dire("","")
	_jouer(dt)
	_filer()
	feux.pas(temps)
	return false

func _jouer(dt: float) -> void:
	var t := temps
	var tam := gens[0]
	var ibn := gens[1]
	var ami := gens[2]
	var bas := ibn.point+Vector3(-.9,-.32,2.6)
	# Rachid baisse les yeux vers le tapis au-delà du fourreau.
	# Trop près de ses pieds, les arcades finissent par cacher ses yeux.
	var sol := ami.position+Vector3(3.42,.16,-2.02)
	var vers := ibn.point+Vector3(-1.75,.48,1.75)
	var a := pince
	var b := bas
	var c := sol
	var sourire := false
	var halte := 0.
	if retour:
		if t>=3.4: a = ami.point if t>=5.4 and t<6.8 else ibn.point
		ibn.geste.froid = smoothstep(7.8,8.2,t)-smoothstep(8.9,9.3,t)
		ibn.geste.fatigue = .6*(1.-smoothstep(9.8,10.8,t))
		if t>=10.2 and t<12.4: b = tam.point
		if t>=17 and t<27.4: b = vers
		sourire = t>=14.6
		if t>=21.8 and t<23.6: c = ibn.point
		ami.geste.fatigue = smoothstep(23.6,24.5,t)
	else:
		var u := t-9.65
		if (u>=2.8 and u<5.2) or (u>=6.6 and u<13.9): a = ibn.point
		halte = smoothstep(8.,8.35,u)-smoothstep(13.9,14.4,u)
		tam.geste.inclinaison = .153*(smoothstep(8.2,9.18,u)-smoothstep(12.6,13.7,u))
		ibn.geste.froid = 1.-smoothstep(2.4,3.,t)+.8*smoothstep(42.85,43.6,t)+smoothstep(23.95,24.55,t)-smoothstep(25.9,26.25,t)
		ibn.geste.fatigue = .9*(1.-smoothstep(2.4,3.8,t))+.48*(smoothstep(39.,40.,t)-smoothstep(40.9,41.6,t))
		ibn.geste.fatigue += .6*(smoothstep(23.95,24.55,t)-smoothstep(26.65,27.18,t))
		if (t>=2.4 and t<23.95) or (t>=26.88 and t<28.48): b = tam.point
		if (t>=32.97 and t<33.57) or (t>=35.31 and t<36.3): c = ibn.point
		ami.geste.fatigue = .53*smoothstep(33.57,34.27,t)
		if (t>=37.32 and t<39.17) or t>=41.4: b = vers
		sourire = t>=38.22
	roi.position = pince+Vector3.RIGHT*.016*sin(t*1.25)*(1.-halte)
	roi.rotation.y = .79*sin(t*1.76)*(1.-halte)
	var voix := ""
	if visible_texte:
		var borne: float = dates[ligne][1]-1.7
		if not retour and ligne==5: borne = 1.48
		if not retour and ligne==6: borne = 1.896
		if not retour and ligne==7: borne = 2.
		if retour and ligne==1: borne = .25
		if t-dates[ligne][0]<borne: voix = phrases[ligne].qui
	tam.vivre(t,dt,a,voix=="tamerlan",&"repos")
	ibn.vivre(t,dt,b,voix=="vieil_ibn",&"sourire" if sourire else &"repos")
	ami.vivre(t,dt,c,voix=="vieux_rachid",&"repos")

func _couper() -> void:
	gens[2].visible = prise in RACHID
	poignee.visible = gens[2].visible
	var tam := gens[0].point
	var ibn := gens[1].point
	var ami := gens[2].point
	match prise:
		"seuil": _plan(Vector3(-2.04,1.58,-2.23),Vector3(.06,1.23,4.24),34.,.12)
		"duo": _plan(Vector3(5.19,1.43,4.17),Vector3(0,1.12,3.35),37.,.08)
		"roi": _plan(pince+Vector3(.972,.83,-.25),pince+Vector3(.205,.002,.142),32.,.035)
		"prince": _plan(tam+Vector3(-.43,-.069,-1.76),tam+Vector3(0,.012,0),16.2 if retour else 14.7,.05 if retour else .06)
		"silence","figues","reponse","adieu":
			var pas_vers := .08
			if prise=="silence": pas_vers = .04
			if prise=="adieu": pas_vers = .03
			if prise=="figues": pas_vers = .12
			_plan(ibn+Vector3(.33,-.014,1.31),ibn+Vector3(-.024,-.045 if prise=="figues" else -.081,0),21.9 if prise=="figues" else 25.,pas_vers)
		"temoin","reconnaissance":
			_plan(ami+Vector3(1.37,-.144,-1.25),ami+Vector3(0,-.058,0),18.8 if prise=="temoin" else 24.,.05)

func _plan(de: Vector3,cible: Vector3,angle: float,d: float) -> void:
	origine = de
	vise = cible
	avance = d
	hauteur = angle
	optique.dof_blur_far_enabled = Reglages.qualite>0 and prise!="seuil"
	optique.dof_blur_near_enabled = optique.dof_blur_far_enabled
	optique.dof_blur_amount = .086 if prise=="duo" else .145
	optique.dof_blur_far_transition = 1.35
	optique.dof_blur_near_transition = .58

func _filer() -> void:
	var debut: float = plans[plan][0]
	var duree_plan: float = plans[plan+1][0]-debut
	var u := (temps-debut)/duree_plan
	var but := vise
	var angle := hauteur
	if prise=="reconnaissance":
		var main := poignee.to_global(Vector3.UP*1.022)
		var premier := smoothstep(.27,.42,u)
		var dernier := smoothstep(.52,.66,u)
		but = main.lerp(gens[2].position+Vector3.UP*1.15,premier).lerp(vise,dernier)
		angle = 11.5+premier*2.5+dernier*10.
	# Conserver aussi les deux profils sur un écran plus étroit que le 16/9.
	var largeur := maxf(1.,vue.size.y*16./(9.*maxi(1,vue.size.x)))
	camera.fov = rad_to_deg(2.*atan(tan(deg_to_rad(angle)*.5)*largeur))
	var mouvement: float = Tween.interpolate_value(0.,avance,temps-debut,duree_plan,Tween.TRANS_LINEAR,Tween.EASE_IN_OUT)
	camera.position = origine+origine.direction_to(but)*mouvement
	camera.look_at(but)
	var foyer := camera.position.distance_to(but)
	optique.dof_blur_far_distance = foyer+.27
	optique.dof_blur_near_distance = maxf(.08,foyer-.32)
