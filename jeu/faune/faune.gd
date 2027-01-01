extends Node3D
## Les coordonnées du lieu sont relatives aux entrées de Monde.LIEUX.
const Plumes := preload("res://faune/plumes.gd")
const VOL := preload("res://faune/vol.gdshader")
const NOMBRES := [18,3,9,8]
const PORTEES := [205.,545.,425.,132.]
const TOUR := 26.
const Flamants := preload("res://faune/flamants.gd")
var flamants: Flamants
var lieu: Dictionary
var vols: Array[MultiMeshInstance3D] = []
var tissus: Array[ShaderMaterial] = []
var temps := 0.
var depart := -1.
var retour := 0.
var centre: Vector3
var ciel: Node
var pluie: Node3D
var insectes: MultiMeshInstance3D
var _ancien: GeometryInstance3D
var _couches := 0


func _ready() -> void:
	lieu = JSON.parse_string(FileAccess.get_file_as_string(get_meta(&"lieu")))
	Monde.pret.connect(_installer,CONNECT_ONE_SHOT)
	set_process(false)


func point(p: Array) -> Vector3:
	return centre+Vector3(p[0],0,p[1])


func _installer() -> void:
	var ville := Monde.LIEUX[StringName(lieu.centre)]
	centre = Vector3(ville.x,Monde.SOL_TUNIS,ville.y)
	ciel = get_node_or_null(^"../Lumiere")
	if ciel:
		pluie = preload("res://lumiere/pluie/pluie.gd").new()
		pluie.name = "Pluie"
		add_child(pluie)
		pluie.installer(ciel,lieu.pluie)
		_ancien = ciel.get(&"_vols")
		if _ancien:
			# Le ciel garde la main sur visible à chaque changement d'heure.
			_couches = _ancien.layers
			_ancien.layers = 0
	var terre := get_node_or_null(^"../Terre")
	if terre and terre.get(&"relief"):
		insectes = preload("res://faune/insectes.gd").new()
		insectes.name = "Insectes"
		insectes.relief = terre.get(&"relief")
		add_child(insectes)
	var lac := Monde.LIEUX[StringName(lieu.eau)]
	var eau := get_node_or_null(^"../Terre/Mer") as Node3D
	var rive := Vector2(lac.x,lac.y)
	var axe := rive.direction_to(Vector2(centre.x,centre.z))
	var niveau := eau.global_position.y if eau else 0.
	if eau:
		flamants = Flamants.new()
		flamants.name = "Flamants"
		add_child(flamants)
		flamants.installer(lac,axe,niveau)
		var fond := rive
		for i in 96:
			var p := rive+axe*(lac.z*i/60.)
			if Monde.hauteur(p.x,p.y)>niveau:
				break
			fond = p
		rive = fond-axe*24.
	_lot(0,point(lieu.chasse),86.)
	_lot(1,centre,78.)
	_lot(2,Vector3(rive.x,niveau,rive.y),54.)
	_lot(3,point(lieu.parvis),67.)
	tissus[3].set_shader_parameter(&"echappee",Vector2(lieu.cap_envol[0],lieu.cap_envol[1]).normalized())
	Reglages.change.connect(_regler)
	_regler()
	set_process(true)


func _exit_tree() -> void:
	if is_instance_valid(_ancien):
		_ancien.layers = _couches


func _lot(id: int, p: Vector3, rayon: float) -> void:
	var lot := MultiMeshInstance3D.new()
	lot.name = ["Martinets","Cigognes","Mouettes","Pigeons"][id]
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.use_colors = id==3
	mm.mesh = Plumes.new().faire(id)
	mm.instance_count = NOMBRES[id]
	var hasard := RandomNumberGenerator.new()
	hasard.seed = 77+id
	var premier := 0.
	for i in NOMBRES[id]:
		var place := Vector3.ZERO
		if id == 3:
			# Le pigment est déjà aux sommets. Multiplicateur neutre, aussi
			# lorsque les paramètres de vol sont passés dans INSTANCE_CUSTOM.
			mm.set_instance_color(i,Color.WHITE)
			place = Vector3((i%3-1)*.84+hasard.randf_range(-.24,.24),0,(floorf(i/3.)-1)*.76+hasard.randf_range(-.24,.24))
			place.y = Monde.sol_sous(p+place,.35,1.)-p.y+.008
		mm.set_instance_transform(i,Transform3D(Basis.IDENTITY,place))
		var param := Color(hasard.randf(),fposmod(i*.618034,1.),hasard.randf())
		if id==0 and i<3:
			# Les trois premiers se croisent près du même insecte puis se séparent.
			if i==0:
				premier = param.r
			else:
				var signe := 1. if i==1 else -1.
				param.r = clampf(premier+.055*signe,0.,1.)
				param.g = fposmod(.0065*signe,1.)
		mm.set_instance_custom_data(i,param)
	var mat := ShaderMaterial.new()
	mat.shader = VOL
	mat.set_shader_parameter(&"espece",id)
	lot.multimesh = mm
	lot.material_override = mat
	lot.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	lot.custom_aabb = AABB(Vector3(-rayon,-1,-rayon),Vector3(rayon*2,56.,rayon*2))
	lot.position = p
	add_child(lot)
	vols.append(lot)
	tissus.append(mat)


func _regler() -> void:
	if flamants:
		flamants.regler()
	for i in vols.size():
		var n: int = NOMBRES[i]
		if Reglages.qualite==0:
			n = [7,1,4,4][i]
		elif Reglages.qualite==1:
			n = ceili(n*.75)
		vols[i].multimesh.visible_instance_count = n


func _proche(bete: Node3D, rayon: float) -> bool:
	if not bete:
		return false
	var d := bete.global_position-vols[3].position
	return absf(d.y)<4. and d.x*d.x+d.z*d.z<rayon*rayon


func _process(delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if not camera:
		return
	temps += delta
	if depart<0:
		if not Heure.est_nuit() and (_proche(Monde.heros,5.5) or _proche(Monde.barq,7.)):
			depart = temps
			retour = temps+TOUR
	elif temps>retour-5. and temps<=retour-4. and (_proche(Monde.heros,12.) or _proche(Monde.barq,14.)):
		retour += TOUR
	elif temps>retour+.65:
		depart = -1.
	if insectes:
		insectes.suivre(camera.global_position,pluie.intensite if pluie else 0.,delta)
	_actualiser(camera.global_position)


func _actualiser(oeil: Vector3) -> void:
	var h := Heure.heure
	var jour := smoothstep(5.6,6.,h)*(1.-smoothstep(18.7,19.3,h))
	if flamants and flamants.multimesh:
		flamants.visible = jour>0. and oeil.distance_squared_to(flamants.position)<42025.
		if flamants.visible:
			var plumage := flamants.material_override as ShaderMaterial
			plumage.set_shader_parameter(&"heure_lac",temps)
			plumage.set_shader_parameter(&"presence_lac",jour)
	var chasse := smoothstep(6.1,6.6,h)*(1.-smoothstep(9.,10.4,h))+smoothstep(16.,17.,h)*(1.-smoothstep(18.7,19.2,h))
	for i in vols.size():
		var portee: float = PORTEES[i]*(.72 if Reglages.qualite==0 else 1.)
		var vue := (chasse if i==0 else jour)*(1.-smoothstep(.77*portee,portee,vols[i].position.distance_to(oeil)))
		vols[i].visible = vue>.001
		if vols[i].visible:
			tissus[i].set_shader_parameter(&"temps_vol",temps)
			tissus[i].set_shader_parameter(&"presence_vol",vue)
			if i==3:
				tissus[i].set_shader_parameter(&"depuis_depart",temps-depart if depart>=0 else 0.)
				tissus[i].set_shader_parameter(&"avant_retour",retour-temps if depart>=0 else TOUR)
