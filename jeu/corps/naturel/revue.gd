extends Node3D
const Lecture := preload("res://corps/naturel/lecteur.gd")
const Personne := preload("res://corps/couture/personne.gd")
var dossier := OS.get_environment("VUES")

func _ready() -> void:
	RenderingServer.render_loop_enabled=false
	get_tree().physics_interpolation=false
	_examiner.call_deferred()

func _examiner() -> void:
	var cam := Camera3D.new()
	cam.fov=39.
	cam.look_at_from_position(Vector3(.85,1.35,-3.15),Vector3(0,.92,0))
	add_child(cam)
	var lumiere := DirectionalLight3D.new()
	lumiere.rotation_degrees=Vector3(-42,151,0)
	lumiere.light_energy=1.6
	add_child(lumiere)
	var ciel := Environment.new()
	ciel.background_mode=Environment.BG_COLOR
	ciel.background_color=Color("929390")
	ciel.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	ciel.ambient_light_color=Color.WHITE
	ciel.ambient_light_energy=.7
	cam.environment=ciel
	var c := Personne.passant(25,{"profil":&"paysan","dessus":false})
	add_child(c)
	var l := Lecture.new()
	l.installer(c)
	l.complet=true
	l.miroir=false
	l.regard=false
	l.sol=false
	l.souffle=false
	var revue := "--revue" in OS.get_cmdline_user_args()
	var prises := Lecture.PRISES
	if revue:
		prises=load("res://corps/naturel/etude.res")
		l.lecteur.remove_animation_library(&"")
		l.lecteur.add_animation_library(&"",prises)
	var s := c.squelette
	var feuille := Image.create_empty(9*184,9*228,false,Image.FORMAT_RGB8)
	var i := 0
	await get_tree().process_frame
	for nom in prises.get_animation_list():
		if nom.ends_with("_M") or nom.ends_with("_fort") or nom.begins_with("marche_"): continue
		print(i/3," ",nom)
		c.pose=&"assis_siege" if nom.begins_with("Sitting") else &"debout"
		s.get_node("Pans").banc=0.
		for k in 3: l.tissu.habit.set_blend_shape_value(k,0.)
		l.lecteur.stop()
		l.actuel=&""
		l.jouer(nom,0.)
		for t in [.14,.48,.78]:
			l.lecteur.seek(l.lecteur.current_animation_length*t,true)
			l.avancer(.001)
			await get_tree().process_frame
			RenderingServer.force_draw(false,.033)
			var vue := get_viewport().get_texture().get_image()
			vue.convert(Image.FORMAT_RGB8)
			vue.resize(406,228)
			feuille.blit_rect(vue,Rect2i(111,0,184,228),Vector2i(i%9*184,i/9*228))
			i+=1
	feuille.save_jpg(dossier.path_join("choix.jpg" if revue else "retenus.jpg"),.97)
	get_tree().quit(int(revue and i!=81))
