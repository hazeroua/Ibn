extends Node
## Six tirages indépendants des réglages et de la résolution du joueur.
## En mode sans affichage, le moteur factice ne fournit aucun tampon de couleur.
const EPREUVE := preload("res://corps/outils/epreuve.gd")
const HEROS := preload("res://corps/corps_heros.tscn")
const PERSONNES := [
	[&"heros", &"", 0, &"debout", &"repos", 0.26],
	[&"ancien", &"burnous", 0, &"ecouter", &"sourire", -0.39],
	[&"porteuse", &"foulard", 0, &"ecouter", &"sourire", 0.31],
	[&"forgeron", &"tablier", 1, &"parler", &"parole", -0.29],
	[&"tisseuse", &"haik", 1, &"debout", &"repos", 0.0],
	[&"forgeron", &"tablier", 2, &"marteler", &"effort", 0.0],
	[&"paysan", &"burnous", 3, &"ecouter", &"repos", -0.31],
	[&"mere", &"haik", 2, &"debout", &"repos", 0.14],
	[&"porteur", &"tablier", 1, &"debout", &"repos", 0.49],
]
const GROUPE := [0,2,1,3,4,6,7,8]
const HEURE := 9.0
var jour := Jour.new()
var dossier := OS.get_environment("VUES")
var debut := Time.get_ticks_msec()
@onready var ecran := SubViewport.new()
@onready var objectif := Camera3D.new()
@onready var soleil := DirectionalLight3D.new()
@onready var studio := Node3D.new()
@onready var fond := MeshInstance3D.new()
var mat := StandardMaterial3D.new()
var modele: Array[CorpsAnime] = []
var logiciel := DisplayServer.get_name() == "headless" and RenderingServer.get_rendering_device() == null


func _ready() -> void:
	if dossier.is_empty():
		dossier = ProjectSettings.globalize_path("res://corps/outils/sortie")
	if DirAccess.make_dir_recursive_absolute(dossier) != OK:
		push_error("Dossier VUES inaccessible")
		get_tree().quit(1)
		return
	_prendre.call_deferred()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() - debut > 87000:
		push_error("Délai dépassé pour les portraits")
		get_tree().quit(1)


func _installer() -> void:
	ecran.size = Vector2i(960, 1200)
	ecran.own_world_3d = true
	ecran.render_target_update_mode = SubViewport.UPDATE_DISABLED
	ecran.msaa_3d = Viewport.MSAA_4X
	add_child(ecran)
	ecran.add_child(studio)
	studio.position.y = 34.0
	studio.add_child(objectif)
	objectif.projection = Camera3D.PROJECTION_ORTHOGONAL
	objectif.rotation.y = PI
	objectif.current = true
	jour.calculer(HEURE)
	var ambiance := Environment.new()
	ambiance.background_mode = Environment.BG_COLOR
	ambiance.background_color = Color("6c503e")
	ambiance.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	ambiance.ambient_light_color = jour.ciel.lerp(jour.sol,0.4).linear_to_srgb()
	ambiance.ambient_light_energy = jour.hemi / PI
	ambiance.tonemap_mode = Environment.TONE_MAPPER_REINHARDT
	ambiance.tonemap_white = Lumiere.BLANC
	ambiance.tonemap_exposure = 1.17
	objectif.environment = ambiance
	studio.add_child(soleil)
	soleil.shadow_enabled = true
	soleil.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	soleil.directional_shadow_max_distance = 5.0
	soleil.shadow_bias = 0.012
	soleil.shadow_normal_bias = 0.3
	soleil.shadow_blur = 1.8
	fond.mesh = BoxMesh.new()
	fond.material_override = mat
	fond.scale = Vector3(8, 6, 0.1)
	fond.position = Vector3(0, 1, 1.5)
	studio.add_child(fond)
	var sol := MeshInstance3D.new()
	sol.mesh = BoxMesh.new()
	sol.scale = Vector3(10, 0.1, 10)
	sol.position.y = -0.052
	sol.material_override = mat
	studio.add_child(sol)
	RenderingServer.global_shader_parameter_set(&"am_brume", Vector4(0,0,0,1))
	RenderingServer.global_shader_parameter_set(&"am_vent", Vector4(0,0,0.12,0))


func _eclairer(ombre: bool) -> void:
	var direction := Vector3(0.81,0.63,-0.9).normalized()
	soleil.basis = Basis.looking_at(-direction)
	soleil.light_color = jour.astre.linear_to_srgb() if not ombre else jour.ciel.linear_to_srgb()
	soleil.light_energy = jour.force/PI if not ombre else jour.hemi*0.67
	soleil.shadow_blur = 1.45 if not ombre else 4.0
	mat.albedo_color = Color("ad8867") if not ombre else Color("4c5452")
	RenderingServer.global_shader_parameter_set(&"am_soleil", direction)
	RenderingServer.global_shader_parameter_set(&"am_ciel", _rvb(jour.ciel*jour.hemi))
	RenderingServer.global_shader_parameter_set(&"am_terre", _rvb(jour.sol*jour.hemi))
	RenderingServer.global_shader_parameter_set(&"am_sol", _rvb(jour.astre*Color(1.0,0.84,0.62)*jour.force*direction.y*0.17))
	RenderingServer.global_shader_parameter_set(&"am_plein", _rvb(jour.ciel*jour.hemi*0.42))
	RenderingServer.global_shader_parameter_set(&"am_cle", Vector4(0.64,0.48,-0.59,0.78))


static func _rvb(c: Color) -> Vector3:
	return Vector3(c.r,c.g,c.b)


func _poser(i: int, groupe := false) -> void:
	var f: Array = PERSONNES[i]
	var c := HEROS.instantiate() as CorpsAnime if i == 0 else Corps.passant(114 + i,
		{"profil": f[0], "tenue": f[1], "variante": f[2]}) as CorpsAnime
	if i < 6 or groupe:
		c.echelle = 1.0
	c.position.x = (7 - i) * 0.84 if i >= 6 and not groupe else 0.0
	c.rotation.y = f[5]
	studio.add_child(c)
	modele.append(c)
	c.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	c.poser(f[3])
	c.exprimer(f[4], 0.48)
	# Il n'y a pas de plan précédent depuis lequel interpoler le regard.
	c._tete.duration = 0.0
	for oeil in c._yeux:
		oeil.duration = 0.0
	c.regarder(studio.to_global(Vector3(0.17 if i % 2 else -0.17,1.71 * c.echelle,-2.0)))
	c._drape.maille.lod_bias = 8.0
	var duree := 52 if i == 5 else (19 if i == 3 else 38)
	for k in duree:
		c.animer(Vector3.ZERO, true, 1.0 / 60.0)
	if i < 4 or groupe:
		# Conserver l'attitude du buste et fixer l'angle de prise de vue au
		# milieu du mouvement de tête, sans attendre la fin d'une réplique.
		var id := c.squelette.find_bone("tete")
		var t := c.squelette.get_bone_global_pose(id)
		var lacet := float([-0.27,0.32,-0.23,0.24,0.38,0.0,-0.48,0.23,-0.31][i]) if groupe else (-0.17 if i%2 == 0 else 0.26)
		t.basis = Basis.from_euler(Vector3(-0.035, lacet, 0.025 if i % 2 else -0.032))
		c.squelette.set_bone_global_pose(id, t)
		c._tete.influence = 0.0
		c._oeil.position = c.to_local(studio.to_global(Vector3(-lacet*2.6,1.24,-3)))
	c._drape.clignement = 0.0
	c.squelette.advance(0.016)
	c.reset_physics_interpolation()


func _cadrer(i: int, groupe := false) -> void:
	var corps := modele[0]
	var s := corps.squelette
	var os := s.get_bone_global_pose(s.find_bone("mainD" if not groupe and i in [4,5] else "tete"))
	var centre := studio.to_local(s.to_global(os.origin))
	objectif.basis = Basis.looking_at(Vector3.BACK)
	if groupe:
		objectif.size = 0.413
		centre.y -= 0.017
	elif i >= 6:
		objectif.size = 2.12
		centre = Vector3(0,0.93,0)
	elif i in [4,5]:
		objectif.size = 0.285 if i == 4 else 0.465
		centre += os.basis * Vector3(-0.02,-0.092,-0.086 if i == 5 else 0.0)
		var axe := Vector3(0.93,-0.58,-0.35) if i == 4 else Vector3(0.92,0.56,-0.17)
		objectif.basis = Basis.looking_at(-(os.basis * axe), os.basis.y)
	else:
		objectif.size = 0.465
		centre += Vector3(0,-0.025,0)
	objectif.position = centre + objectif.basis.z * 2.4
	fond.position = centre - objectif.basis.z * 1.55
	fond.basis = objectif.basis.scaled_local(Vector3(8,6,0.1))


func _tirage(i: int, ombre: bool, groupe := false) -> Image:
	for c in modele:
		c.free()
	modele.clear()
	var taille := Vector2i(720,900) if logiciel else Vector2i(880,1100)
	if logiciel and Time.get_ticks_msec()-debut > 29000:
		taille = Vector2i(576,720)
	if groupe:
		taille = Vector2i(440,550)
		_poser(i,true)
	elif i == 6:
		taille.x *= 2
		for j in range(6,9):
			_poser(j)
	else:
		_poser(i)
	_cadrer(i,groupe)
	_eclairer(ombre)
	if logiciel:
		var tirage := await EPREUVE.new().tirer(modele, objectif, taille, ombre, jour)
		if tirage.get_height() > 720:
			tirage.resize(1152 if i == 6 else 576,720,Image.INTERPOLATE_LANCZOS)
		return tirage
	ecran.size = taille
	await get_tree().process_frame
	ecran.render_target_update_mode = SubViewport.UPDATE_ONCE
	await RenderingServer.frame_post_draw
	return ecran.get_texture().get_image()


func _prendre() -> void:
	_installer()
	for numero in range(1,7):
		var i := 0 if numero <= 2 else (2 if numero <= 4 else (4 if numero == 5 else 6))
		var ombre := numero in [2,4]
		var photo: Image
		if numero in [3,4]:
			photo = await _planche(ombre)
		else:
			photo = await _tirage(i, ombre)
		if numero in [1,2,5]:
			var autre := await _tirage(i+1, ombre)
			var rect := Rect2i(Vector2i.ZERO, photo.get_size())
			var paire := Image.create_empty(2*rect.size.x, rect.size.y, false, photo.get_format())
			paire.blit_rect(photo, rect, Vector2i.ZERO)
			paire.blit_rect(autre, rect, Vector2i(rect.size.x, 0))
			photo = paire
		# Une séquence de six JPEG doit garder le même format. Sinon
		# l'assemblage vidéo repart de zéro à chaque changement de taille.
		var format := Vector2i(1760,1100)
		if photo.get_size() != format:
			photo.resize(format.x,format.y,Image.INTERPOLATE_LANCZOS)
		var fichier := dossier.path_join("portrait-%d.jpg" % numero)
		if photo.save_jpg(fichier, 0.96) != OK:
			push_error("Écriture impossible de " + fichier)
			get_tree().quit(1)
			return
		print("Portrait ", numero, " en ", Time.get_ticks_msec()-debut, " ms cumulées")
		await get_tree().process_frame
	get_tree().quit()


func _planche(ombre: bool) -> Image:
	var planche := Image.create_empty(1760,1100,false,Image.FORMAT_RGB8)
	for k in GROUPE.size():
		var portrait := await _tirage(GROUPE[k],ombre,true)
		planche.blit_rect(portrait,Rect2i(0,0,440,550),Vector2i(k%4*440,(k>>2)*550))
	return planche
