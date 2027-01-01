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

const MODELES:=["porteur","forgeron","paysan","boulanger","porteur_marche"]
const PHASES:=[2.55,14.4,19.,21.266667,21.6,24.,28.4,33.]
const ANGLES:=[0,39,180]

func _jouer() -> void:
	if DisplayServer.get_name()=="headless" or dossier.is_empty():
		get_tree().quit(1)
		return
	RenderingServer.render_loop_enabled=false
	get_window().mode=Window.MODE_WINDOWED
	get_window().position=Vector2i(-14000,-14000)
	get_window().content_scale_size=Vector2i.ZERO
	get_window().size=Vector2i(1856,1024)
	get_window().position=Vector2i(-14000,-14000)
	get_viewport().scaling_3d_mode=Viewport.SCALING_3D_MODE_BILINEAR
	get_viewport().scaling_3d_scale=1.
	get_viewport().msaa_3d=Viewport.MSAA_2X
	for cle in ["am_ciel","am_terre","am_rebond","am_nuit","am_sol"]:
		RenderingServer.global_shader_parameter_set(cle,Vector3(.51,.49,.48))
	RenderingServer.global_shader_parameter_set("am_cle",Vector4(.1,.6,-.65,.72))
	get_tree().physics_interpolation=false
	var fond := Environment.new()
	fond.background_mode=Environment.BG_COLOR
	fond.background_color=Color("796654")
	fond.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	fond.ambient_light_color=Color("fff1dc")
	fond.ambient_light_energy=.55
	vue.environment=fond
	soleil.rotation_degrees=Vector3(-42,151,0)
	soleil.shadow_enabled=true
	soleil.light_energy=1.15
	soleil.directional_shadow_max_distance=9.
	add_child(soleil)
	var retour := DirectionalLight3D.new()
	retour.light_energy=.62
	retour.rotation_degrees=Vector3(-28,-59,0)
	add_child(retour)
	add_child(banc)
	var bois := ShaderMaterial.new()
	bois.shader=preload("res://corps/couture/outils/bois.gdshader")
	for i in 3:
		_planche(Vector3(0,.399,.144*(i-1)),Vector3(4.64,.058,.141),bois)
	for x: float in [-1.17,0.,1.17]:
		for z: float in [-.135,.135]:
			_planche(Vector3(x,.19,z),Vector3(.078,.39,.073),bois)
		_planche(Vector3(x,.329,0),Vector3(.086,.08,.401),bois)
	var sol := MeshInstance3D.new()
	var terre := StandardMaterial3D.new()
	terre.albedo_color=Color("746855")
	terre.roughness=1.
	var surface := PlaneMesh.new()
	surface.size=Vector2(70,70)
	sol.mesh=surface
	sol.material_override=terre
	add_child(sol)
	add_child(vue)
	vue.make_current()
	vue.projection=Camera3D.PROJECTION_ORTHOGONAL
	vue.size=2.66
	vue.position=Vector3(0,1.3,-2.)
	Couture.precharger()
	await _serie()

func _serie() -> void:
	for i in MODELES.size():
		var c:=Couture.creer(MODELES[i])
		c._manuel=true
		c.phase=0.
		Couture.Foulee.installer(c)
		add_child(c)
		preload("res://corps/naturel/relais.gd").new().installer(c)
		c.position.x=(2-i)*.89
		c.squelette.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		groupe.append(c)
		c.prier()
	banc.hide()
	await get_tree().process_frame
	var precedent:=0.
	var rapide:="--bref" in OS.get_cmdline_user_args()
	for j in PHASES.size():
		var t: float=PHASES[j]
		for c in groupe:
			var n:=maxi(1,roundi(30.*(t-precedent)))
			for k in n: c.arbre.advance((t-precedent)/n)
			c.squelette.advance(1./30.)
		precedent=t
		if rapide and j not in [3,5,6]: continue
		for a in ANGLES:
			if rapide and a==180: continue
			await _photo("priere-%d-%03d"%[j+1,a],a,[.84,.56,.84,.645,.57,.32,.54,.32][j])
	banc.show()
	for c in groupe:
		c.poser(&"assis_siege")
		for i in 45: c.animer(Vector3.ZERO,true,1./30.)
		c.squelette.advance(1./30.)
	await _photo("banc",0,.71)
	if rapide: await _photo("banc-039",39,.71)
	get_tree().quit()

func _photo(nom: String,angle: int,hauteur: float) -> void:
	for c in groupe: c.rotation_degrees.y=angle
	var cible:=Vector3(0,hauteur,-.27 if hauteur<.4 else -.094).rotated(Vector3.UP,deg_to_rad(angle))
	vue.look_at_from_position(cible+Vector3(0,.82 if hauteur>.6 else 1.15,-3.),cible)
	await get_tree().process_frame
	RenderingServer.force_draw.call_deferred()
	await RenderingServer.frame_post_draw
	var image:=get_viewport().get_texture().get_image()
	if image.save_jpg(dossier.path_join(nom+".jpg"),.96)!=OK:
		push_error("Écriture de la vue impossible")
		get_tree().quit(1)
		return
	print("VUE ",nom," ",image.get_size())

func _planche(lieu: Vector3,dimensions: Vector3,mat: Material) -> void:
	var mesh := BoxMesh.new()
	mesh.size=dimensions
	var piece := MeshInstance3D.new()
	piece.mesh=mesh
	piece.material_override=mat
	piece.position=lieu
	banc.add_child(piece)

