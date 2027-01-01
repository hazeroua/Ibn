extends Node3D
## Planches de contrôle sur carte graphique. VUES désigne le dossier de tirage.
const Couture := preload("res://corps/couture/personne.gd")
var vue := Camera3D.new()
var soleil := DirectionalLight3D.new()
var banc := Node3D.new()
var groupe: Array[CorpsAnime]=[]
var dossier := OS.get_environment("VUES")

func _ready() -> void:
	_jouer.call_deferred()

func _jouer() -> void:
	if DisplayServer.get_name()=="headless" or dossier.is_empty() or DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		push_error("Prévoir un rendu graphique et un dossier VUES")
		get_tree().quit(1)
		return
	get_tree().physics_interpolation=false
	get_window().mode=Window.MODE_WINDOWED
	get_window().size=Vector2i(1600,900)
	get_viewport().scaling_3d_scale=1
	var fond := Environment.new()
	fond.background_mode=Environment.BG_COLOR
	fond.background_color=Color("796654")
	fond.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	fond.ambient_light_color=Color("fff1dc")
	fond.ambient_light_energy=.55
	vue.environment=fond
	soleil.rotation_degrees=Vector3(-42,151,0)
	soleil.shadow_enabled=true
	add_child(soleil)
	var retour := DirectionalLight3D.new()
	retour.light_energy=.28
	retour.rotation_degrees=Vector3(-28,-59,0)
	add_child(retour)
	add_child(banc)
	var bois := ShaderMaterial.new()
	bois.shader=preload("res://corps/couture/outils/bois.gdshader")
	for i in 3:
		_planche(Vector3(0,.399,.144*(i-1)),Vector3(2.62,.058,.141),bois)
	for x: float in [-1.17,0.,1.17]:
		for z: float in [-.135,.135]:
			_planche(Vector3(x,.19,z),Vector3(.078,.39,.073),bois)
		_planche(Vector3(x,.329,0),Vector3(.086,.08,.401),bois)
	var sol := MeshInstance3D.new()
	var terre := StandardMaterial3D.new()
	terre.albedo_color=Color("ad9278")
	terre.roughness=1.
	var surface := PlaneMesh.new()
	surface.size=Vector2(70,70)
	sol.mesh=surface
	sol.material_override=terre
	add_child(sol)
	add_child(vue)
	vue.make_current()
	vue.fov=27
	vue.position=Vector3(0,1.3,-1.7)
	Couture.precharger()
	for noms: Array in [["paysan","apprenti_atelier","porteur"],["boulanger","marchand","porteur_marche"]]:
		for i in 3:
			var c := Couture.creer(noms[i])
			c._manuel=true
			c.phase=.3
			add_child(c)
			c.echelle=1
			c.scale=Vector3.ONE
			c.position.x=(i-1)*.84
			groupe.append(c)
		for geste: StringName in [&"assis_siege",&"assis",&"priere",&"debout"]:
			banc.visible=geste==&"assis_siege"
			for c in groupe:
				if geste==&"priere":
					c.prier(28.)
				else:
					c.poser(geste)
				for k in 32:
					c.animer(Vector3.ZERO,true,1./30.)
			var hauteur := .68 if geste==&"assis_siege" else .4
			if geste==&"debout":
				for j in [1,2,3]:
					await _tirer(noms[0]+"-dos"+str(j),Vector3(0,1.68,3.2),Vector3(0,1.26,0),j)
			else:
				await _tirer(noms[0]+"-"+geste,Vector3(.32,hauteur+1.14,-3.04),Vector3(0,hauteur,-.19),0)
				if geste==&"assis_siege":
					await _tirer(noms[0]+"-detail",Vector3(-.38,1.04,-1.46),Vector3(0,.64,-.25),0)
		for c in groupe:
			c.free()
		groupe.clear()
	get_tree().quit()

func _planche(lieu: Vector3,dimensions: Vector3,mat: Material) -> void:
	var mesh := BoxMesh.new()
	mesh.size=dimensions
	var piece := MeshInstance3D.new()
	piece.mesh=mesh
	piece.material_override=mat
	piece.position=lieu
	banc.add_child(piece)

func _tirer(nom: String,position_vue: Vector3,cible: Vector3,niveau: int) -> void:
	soleil.rotation_degrees=Vector3(-35,25 if niveau>0 else 155,0)
	vue.look_at_from_position(position_vue,cible)
	await get_tree().process_frame
	var regie := get_viewport().get_meta(&"couture_foule") as Couture.Regie
	regie.set_process(false)
	var rappel := Callable(regie,"_avant_dessin")
	if RenderingServer.frame_pre_draw.is_connected(rappel):
		RenderingServer.frame_pre_draw.disconnect(rappel)
	for c in groupe:
		var p := c.squelette.get_node(^"Pans") as Couture.Plis
		p.regler(niveau)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var image := get_viewport().get_texture().get_image()
	if image.save_jpg(dossier.path_join(nom+".jpg"),.96)!=OK:
		push_error("Écriture de la vue impossible")
		get_tree().quit(1)
		return
	print("VUE ",nom)
