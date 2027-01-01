extends Node3D
## Aucun passant ni squelette dans les rangs. Huit positions du pas, cuites
## par outils/graver, et deux projections de chaque robe pour le lointain.
class File:
	var noeud: MultiMeshInstance3D
	var mat: StandardMaterial3D
	var formes: Array
	var gens: Array[Transform3D] = []
	var tons := PackedColorArray()
	var vitesse: float
	var rythme: float
	var phase: float
	var image := -1
	var type := -1
	var rapide := false
	var brouillard := false

var lots: Array[File] = []
var origine: Vector3
var nombre := 0
var triangles := 0
var appels := 0
var octets := 0
var chameaux := 0
var drapeaux := 0
var basse := false
var atlas: ImageTexture
var brume: ImageTexture
var cavalier: Array
var charge: Array
var etoffes: Array = []
var hasard := RandomNumberGenerator.new()
var tour := 0
var dernier_pas := 0.
var axe := 0
var rang: File
var premier := Vector3.ZERO




func installer(t: Dictionary) -> void:
	basse = Reglages.qualite==0
	origine = Vector3(t.tete[0],0,t.tete[1])
	hasard.seed = 1347
	var ressource := load("res://recit/donnees/cortege.res")
	cavalier = ressource.get_meta("barq")
	charge = ressource.get_meta("chameaux")
	var image: Image = ressource.get_meta("atlas")
	if basse:
		image = image.duplicate()
		image.resize(image.get_width()/2,image.get_height()/2)
		image.generate_mipmaps()
	atlas = ImageTexture.create_from_image(image)
	octets = image.get_data_size()
	_brume()
	for i in 8: etoffes.append(_banniere(i*TAU/8))
	_tete()
	_masse()
	_signes()
	_valider()

func _file(formes: Array,vitesse: float,cycle: float) -> File:
	var f := File.new()
	f.formes = formes
	f.vitesse = vitesse
	f.phase = hasard.randf_range(0,7.99)
	f.rythme = cycle
	f.mat = StandardMaterial3D.new()
	f.mat.vertex_color_use_as_albedo = true
	f.mat.vertex_color_is_srgb = true
	f.mat.roughness = .96
	f.mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	f.noeud = MultiMeshInstance3D.new()
	f.noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	f.noeud.material_override = f.mat
	lots.append(f)
	return f

func _ajouter(f: File,p: Vector3,taille: float,ton: Color,angle := 0.) -> void:
	f.gens.append(Transform3D(Basis(Vector3.UP,angle).scaled(Vector3.ONE*taille),p))
	f.tons.append(ton)

func _tete() -> void:
	# La tête se découpe sur un espace libre, avant les cinq corps.
	for i in 4:
		var bosse := i==3
		var f := _file(charge if bosse else cavalier[i%3],1.88+.037*i,7.9+.3*i)
		f.rapide = true
		if not basse: f.noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		if i==0: rang = f
		for j in (1 if basse else 2):
			var z: float = [0.,-3.1,7.6,3.54][i]
			var x: float = [2.,-1.6,-2.6,-3.3][i]
			if j:
				z += hasard.randf_range(-1.,1.)-4.9
				x -= hasard.randf_range(5.5,8.)
			var p := origine+Vector3(x,0,z)
			var ton := Color.from_hsv(hasard.randf(),.13,hasard.randf_range(.8,1.))
			_ajouter(f,p,hasard.randf_range(.92,1.08),ton,-PI*.5+hasard.randf_range(-.07,.07))
			nombre += 1
			if bosse: chameaux += 1

func _masque(type: int, vitesse: float) -> File:
	var q := QuadMesh.new()
	q.size = Vector2(4,4)
	var f := _file([q],vitesse,hasard.randf_range(7.5,10.3))
	f.type = type
	f.mat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	f.mat.billboard_keep_scale = true
	f.mat.albedo_texture = atlas
	f.mat.uv1_scale = Vector3(.125,.125,1)
	f.mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	f.mat.alpha_scissor_threshold = .34
	f.mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return f

func _masse() -> void:
	var groupes := 8 if basse else 16
	var depart := lots.size()
	for i in groupes:
		_masque(i%4,1.87+.019*i)
	var profondeur := 32 if basse else 56
	var largeur := 12 if basse else 20
	for corps in range(-2,3):
		for ligne in profondeur:
			var courbe := 9*sin(.15*ligne+corps)+.25*ligne*corps
			for i in largeur:
				if hasard.randf()<.074: continue
				var x := -11-absf(corps)*27-ligne*7.4-absf(i-largeur*.5)*.81+hasard.randf_range(-2.2,2.2)
				var z := corps*66.+courbe+(i-largeur*.5)*(4.3 if basse else 2.64)+hasard.randf_range(-.67,.67)
				var choix := hasard.randi_range(0,groupes-1)
				if choix%4==3 and ligne%7!=2: choix -= 1
				var f := lots[depart+choix]
				var taille := hasard.randf_range(.88,1.14)
				var ton := Color.from_hsv(hasard.randf_range(.04,.12),hasard.randf_range(.02,.24),hasard.randf_range(.59,1.))
				_ajouter(f,origine+Vector3(x,taille*1.9,z),taille,ton)
				nombre += 1
				if choix%4==3: chameaux += 1


func _banniere(phase: float) -> ArrayMesh:
	# La hampe et les deux pans partagent une surface et le même vent.
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for cote in 5:
		var u := Vector3(.052,0,0).rotated(Vector3.UP,cote*TAU/5.)
		var v := u.rotated(Vector3.UP,TAU/5.)
		_bande(s,u,v,u+Vector3.UP*6,v+Vector3.UP*6,Color("765333"))
	for l in 3:
		for i in 10:
			var a := _pli(i,phase)
			var b := _pli(i+1,phase)
			var haut := Vector3.UP*(5.93-l*.59)
			var bas := haut-Vector3.UP*.59
			var ton := Color.WHITE if l!=1 else Color("d7ac59")
			_bande(s,a+bas,b+bas,a+haut,b+haut,ton)
	s.generate_normals()
	s.index()
	return s.commit()

func _pli(i: int,phase: float) -> Vector3:
	var d := i/10.
	return Vector3(-3.2*d,d*(.25*sin(i*.88-phase)-.32),d*.69*sin(i*1.2-phase)+d*1.4)

func _bande(s: SurfaceTool,a: Vector3,b: Vector3,c: Vector3,d: Vector3,ton: Color) -> void:
	s.set_color(ton)
	for p in [a,b,c,c,b,d]: s.add_vertex(p)

func _brume() -> void:
	var im := Image.create_empty(128,128,false,Image.FORMAT_RGBA8)
	var vent := FastNoiseLite.new()
	vent.frequency = .054
	for y in 128:
		for x in 128:
			var d := Vector2(x-64,y-64).length()/64.
			var n := vent.get_noise_2d(x,y)
			im.set_pixel(x,y,Color(1,1,1,(1-smoothstep(.04,1.,d))*(.64+.35*n)))
	im.generate_mipmaps()
	octets += im.get_data_size()
	brume = ImageTexture.create_from_image(im)

func _nuage(largeur: float,haut: float,allure: float) -> File:
	var v := QuadMesh.new()
	v.size = Vector2(largeur,haut)
	var f := _file([v],allure,0)
	f.brouillard = true
	f.mat.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	f.mat.billboard_keep_scale = true
	f.mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	f.mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	f.mat.albedo_texture = brume
	return f

func _signes() -> void:
	var palette := ["c63a21","356458","efe0ad","92261c","344860"]
	for k in 3:
		# Une hampe reste attachée à la main de son porteur, même en
		# accéléré. Les trois vitesses suivent les files porteuses.
		var porteurs := lots[0 if k==0 else 4+k]
		var f := _file(etoffes,porteurs.vitesse,11+k)
		f.rapide = true
		var total := 1 if k==0 else (13 if basse else 24)
		for j in total:
			var tr := porteurs.gens[j*porteurs.gens.size()/total]
			var taille := tr.basis.get_scale().y
			var p := tr.origin+Vector3(.28,0,.27)*taille
			p.y = 0
			var couleur := Color(palette[0 if k==0 else hasard.randi()%5])
			_ajouter(f,p,taille,couleur)
			drapeaux += 1
	for niveau in 3:
		var f := _nuage([27,83,166][niveau],[6,22,57][niveau],1.74-.52*niveau)
		for j in (38 if basse else 86):
			var x := -hasard.randf_range(9.,160.)-niveau*hasard.randf_range(84,205)
			var z := hasard.randf_range(-150,150)
			var y := [1.,5.,12.][niveau] as float
			var teinte := Color("e6ad68").lerp(Color("f0cf92"),hasard.randf())
			teinte.a = [.36,.49,.79][niveau]
			_ajouter(f,origine+Vector3(x,y,z),hasard.randf_range(.78,1.59),teinte)

func _valider() -> void:
	for f in lots:
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.use_colors = true
		m.mesh = f.formes[0]
		m.instance_count = f.gens.size()
		for i in f.gens.size(): m.set_instance_color(i,f.tons[i])
		f.noeud.multimesh = m
		f.noeud.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		add_child(f.noeud)
		var a := m.mesh.surface_get_arrays(0)
		triangles += a[Mesh.ARRAY_INDEX].size()/3*m.instance_count
		appels += 1
		_appuis(f,0)

func _appuis(f: File,temps: float) -> void:
	var dx := f.vitesse*temps
	var serie := f.noeud.multimesh
	for j in f.gens.size():
		var tr := f.gens[j]
		tr.origin.y += Monde.hauteur(tr.origin.x+dx,tr.origin.z)
		serie.set_instance_transform(j,tr)

func pas(temps: float,vue: int) -> void:
	tour += 1
	for i in lots.size():
		var f := lots[i]
		if not f.noeud.visible: continue
		var phase := int(f.phase+temps*f.rythme)%8
		if f.rapide or temps-dernier_pas>.25 or (tour+i)%13==0: _appuis(f,temps)
		f.noeud.position.x = temps*f.vitesse
		if f.brouillard: continue
		if phase!=f.image or vue!=axe:
			if f.type<0: f.noeud.multimesh.mesh = f.formes[phase]
			else: f.mat.uv1_offset = Vector3(phase*.125,(f.type+4*vue)*.125,0)
			f.image = phase
	dernier_pas = temps
	axe = vue
	premier = origine+Vector3(temps*rang.vitesse+2,0,0)
	premier.y = Monde.hauteur(premier.x,premier.z)
