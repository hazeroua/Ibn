extends Node3D
const Couture := preload("res://corps/couture/personne.gd")
## Deux cavaliers à hauteur du regard. Après eux, une trouée de poussière
## sépare la tête des files dont l'empreinte tient sous le seuil de lecture.
const Etendard := preload("res://recit/etendard.gd")
const SEUIL := .06
const HAUTEUR := 2.55
const ROBES := ["773e24","b79468"]
const HABITS := [
	{"profil":"forgeron","tenue":"ceinte","variante":2},
	{"profil":"lettre","tenue":"burnous","variante":1}]
var montures: Array[CorpsCheval] = []
var selles: Array[Barq] = []
var hommes: Array[CorpsAnime] = []
var signes: Array[Etendard] = []
var places: Array[Node3D] = []
var lignes: Array[MultiMeshInstance3D] = []
var points := PackedVector3Array()
var planche: ImageTexture
var appuis := PackedVector3Array()
var tailles := PackedFloat32Array()
var octets := 0
var dernier := -1
var instant := -1.
var basse := false
var debut := true

func installer() -> void:
	basse = Reglages.qualite==0
	var livre := load("res://recit/donnees/escorte.res")
	var crins: ArrayMesh
	for i in 2:
		var place := Node3D.new()
		add_child(place)
		places.append(place)
		place.rotation.y = -PI*.5
		place.scale = Vector3.ONE*(1.025 if i==0 else .96)
		var bete := CorpsCheval.new()
		place.add_child(bete)
		montures.append(bete)
		bete.monte = true
		bete.avancer(1.92,.17+.36*i)
		var peau: MeshInstance3D = bete.os.get_node("Corps")
		peau.mesh = _niveau(peau.mesh,livre.get_meta("corps")[1 if basse or i==1 else 0])
		var criniere: MeshInstance3D = bete.os.get_node("Crins")
		if not crins: crins = _niveau(criniere.mesh,livre.get_meta("crins")[1])
		criniere.mesh = crins
		var mat: ShaderMaterial = peau.material_override
		var ton := Color(ROBES[i])
		mat.set_shader_parameter("robe",ton)
		mat.set_shader_parameter("robe_claire",ton.lightened(.14))
		mat.set_shader_parameter("robe_sombre",ton.darkened(.29))
		mat.set_shader_parameter("blanc",Color("d9c9ad") if i==0 else ton)
		var homme := Couture.passant(415+91*i,HABITS[i])
		# L'écartement des étriers est celui de la monte du héros.
		# La taille d'ensemble varie avec la monture.
		homme.echelle = 1.
		place.add_child(homme)
		# Garder la tenue choisie par la fabrique et sa maille de proximité
		# même quand le téléobjectif cadre le cavalier à dix-huit mètres.
		homme.sobre = false
		homme._manuel = false
		homme.set_meta(&"plan_rapproche",true)
		homme.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_IDLE
		hommes.append(homme)
		homme.poser(&"en_selle")
		homme.decaler()
		_asseoir(homme,bete)
		var signe := Etendard.new()
		signes.append(signe)
		signe.installer(homme,i==0)
	_preparer(livre.get_meta("planche"))

func _asseoir(homme: CorpsAnime,bete: CorpsCheval) -> void:
	# La monte attend les deux contrôleurs. Hors arbre, ils ne prennent
	# ni commandes ni pas de physique. Seul le réglage de la selle vit.
	var guide := Heros.new()
	guide.corps = homme
	var monture := Barq.new()
	monture.corps = bete
	selles.append(monture)
	var cavalier := Barq.Cavalier.new()
	cavalier.preparer(guide,monture,homme.squelette)
	cavalier.chevaucher(true)
	guide.free()

func _exit_tree() -> void:
	for selle in selles: selle.free()
	selles.clear()

func _niveau(source: ArrayMesh,indices: PackedInt32Array) -> ArrayMesh:
	# La focale varie à distance presque constante. Borner le niveau le
	# plus lourd, sans altérer la peau articulée ni la ressource commune.
	var a := source.surface_get_arrays(0)
	a[Mesh.ARRAY_INDEX] = indices
	var maille := ArrayMesh.new()
	maille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},source.surface_get_format(0))
	return maille

func _preparer(image: Image) -> void:
	if basse:
		image = image.duplicate()
		image.resize(image.get_width()/2,image.get_height()/2)
		image.generate_mipmaps()
	octets = image.get_data_size()
	planche = ImageTexture.create_from_image(image)
	var alea := RandomNumberGenerator.new()
	alea.seed = 13471
	var taille := 46 if basse else 82
	for i in (4 if basse else 8):
		var q := QuadMesh.new()
		q.size = Vector2(4,4)
		var mat := StandardMaterial3D.new()
		mat.albedo_texture = planche
		mat.vertex_color_use_as_albedo = true
		mat.vertex_color_is_srgb = true
		mat.uv1_scale = Vector3(.125,.25,1.)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		mat.alpha_scissor_threshold = .36
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
		mat.billboard_keep_scale = true
		var lot := MultiMesh.new()
		lot.transform_format = MultiMesh.TRANSFORM_3D
		lot.use_colors = true
		lot.mesh = q
		lot.instance_count = taille
		for j in taille:
			var rang := -ceilf(HAUTEUR/(2.*tan(deg_to_rad(12.))*SEUIL))-(j%8)*6.8-alea.randf_range(0.,2.8)
			var largeur := (j/8-5.)*8.6+i+alea.randf_range(-1.,1.)
			var offset := Vector3(rang+largeur,0,rang-largeur)*.7071
			points.append(offset)
			appuis.append(Vector3.ZERO)
			tailles.append(.93+.12*sin(7.*points.size()))
			var couleur := Color.from_hsv(alea.randf_range(.04,.13),alea.randf_range(.05,.23),alea.randf_range(.64,1.))
			lot.set_instance_color(j,couleur)
		var file := MultiMeshInstance3D.new()
		file.multimesh = lot
		file.material_override = mat
		file.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		file.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		add_child(file)
		lignes.append(file)

func pas(t: float,dt: float,tete: Vector3,vue: Camera3D) -> void:
	for i in places.size():
		var p := tete if i==0 else tete+Vector3(-5.1+.05*(t-12.),0,1.36)
		p.y = Monde.hauteur(p.x,p.z)
		places[i].global_position = p
		var bete := montures[i]
		var homme := hommes[i]
		bete.avancer((1.88+.05*i)/places[i].scale.x,dt)
		homme.transform = bete.assise()
		homme.animer(Vector3.FORWARD*bete.vitesse,true,dt)
		signes[i].animer(t)
		if debut: places[i].reset_physics_interpolation()
	debut = false
	var cote := vue.global_basis.z
	var angle := clampi(roundi((atan2(cote.z,cote.x)-.56)/.31),0,3)
	var phase := int(t*9.)+angle*1000
	if phase!=dernier:
		for i in lignes.size():
			var mat: StandardMaterial3D = lignes[i].material_override
			mat.uv1_offset = Vector3(((phase+3*i)%8)*.125,angle*.25,0)
		dernier = phase
	var deplacer := t-instant>.19 or dt==0
	for file in lignes:
		file.global_position = Vector3(tete.x,0,tete.z)
	if not deplacer: return
	instant = t
	var k := 0
	for file in lignes:
		var lot := file.multimesh
		for j in lot.instance_count:
			var p := points[k]
			p.y = Monde.hauteur(p.x+tete.x,p.z+tete.z)
			appuis[k] = p
			var taille := tailles[k]
			p.y += taille*1.9
			lot.set_instance_transform(j,Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*taille),p))
			k += 1
