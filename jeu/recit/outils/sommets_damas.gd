extends SubViewport
## Pour les prises en rendu réel seulement. Même surface de poils, même
## squelette, mêmes paramètres. Chaque sommet produit un pixel témoin.
## Seule la projection change, après le déplacement habituel des sommets.
const TAILLE := Vector2i(128,64)
var cible: MeshInstance3D
var nombre := 0

func installer(m: RefCounted) -> bool:
	size = TAILLE
	world_3d = World3D.new()
	# Un pixel par sommet, même si le jeu reconstruit sa vue en FSR.
	scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	scaling_3d_scale = 1.
	screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
	use_taa = false
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	render_target_update_mode = SubViewport.UPDATE_ALWAYS
	var vue := Camera3D.new()
	add_child(vue)
	vue.environment = Environment.new()
	vue.environment.background_mode = Environment.BG_COLOR
	vue.environment.background_color = Color.BLACK
	vue.make_current()
	var chair: MeshInstance3D = m.acteur.chair
	var positions: PackedVector3Array = m.positions_poils
	nombre = positions.size()
	if nombre==0 or nombre>TAILLE.x*TAILLE.y: return false
	var image := Image.create_empty(TAILLE.x,TAILLE.y,false,Image.FORMAT_RGBAF)
	for i in nombre:
		var v := positions[i]
		image.set_pixel(i%TAILLE.x,i/TAILLE.x,Color(v.x,v.y,v.z,1.))
	var original: ShaderMaterial = m.acteur.portrait.barbe
	var mesure := ShaderMaterial.new()
	mesure.shader = Shader.new()
	mesure.shader.code = original.shader.code.replace("shader_type spatial;","shader_type spatial;\n#define MESURE_POILS")
	var valide := false
	for parametre in mesure.shader.get_shader_uniform_list():
		if parametre.name==&"attendu_damas": valide = true
	if not valide: return false
	mesure.set_shader_parameter(&"attendu_damas",ImageTexture.create_from_image(image))
	var a: Array = m.costume.surface_get_arrays(2)
	a[Mesh.ARRAY_INDEX] = null
	var maille := ArrayMesh.new()
	maille.add_surface_from_arrays(Mesh.PRIMITIVE_POINTS,a)
	maille.surface_set_material(0,mesure)
	maille.custom_aabb = AABB(Vector3(-16,-16,-16),Vector3.ONE*32.)
	cible = MeshInstance3D.new()
	cible.mesh = maille
	cible.skin = chair.skin
	cible.skeleton = m.acteur.corps.squelette.get_path()
	cible.transform = chair.global_transform
	cible.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(cible)
	for cle in [&"mimique",&"paupiere",&"arriere"]:
		cible.set_instance_shader_parameter(cle,chair.get_instance_shader_parameter(cle))
	return true

func verifier() -> bool:
	var image := get_texture().get_image()
	if not image or image.is_empty(): return false
	var conformes := 0
	var ecarts := 0
	for y in image.get_height():
		for x in image.get_width():
			var couleur := image.get_pixel(x,y)
			if couleur.g>.5: conformes += 1
			if couleur.r>.5: ecarts += 1
	print("Mèches GPU ",conformes,"/",nombre," sommets, ",ecarts," écarts")
	return conformes==nombre and ecarts==0
