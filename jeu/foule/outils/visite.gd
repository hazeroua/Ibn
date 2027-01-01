extends Node3D
## Les six observatoires lisent le même jeu et les mêmes données de lieu.
const Principal := preload("res://principal/principal.tscn")
const Reportage := preload("res://foule/outils/jeu_reportage.gd")
const PLAN := "res://foule/donnees/vie.cfg"
var jeu: Reportage
var foule: Foule
var cadre: Camera3D
var plan := ConfigFile.new()

func ouvrir(qualite := 2) -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(9)
	Reglages.qualite = qualite
	plan.load(PLAN)
	var scene := Principal.instantiate()
	scene.set_script(Reportage)
	jeu = scene as Reportage
	# Principal._charger charge alors chaque scène en une fois. Les images
	# intermédiaires sont désactivées et ne doivent pas servir de minuterie.
	jeu._sans_fenetre = true
	jeu.depart_reportage = Vector2(Monde.DEPART.x, Monde.DEPART.z)
	add_child(jeu)
	await Monde.pret
	foule = jeu.get_node(^"Foule")
	cadre = Camera3D.new()
	add_child(cadre)
	while not foule._pret:
		await get_tree().process_frame
	Monde.heros.set_physics_process(false)
	Monde.heros.velocity = Vector3.ZERO

func installer(nom: String, heure: float) -> void:
	var dehors := nom == "village"
	var lieu := Monde.IFRIQIYA.cle if dehors else &"tunis"
	var vue: Vector4 = plan.get_value(lieu, nom)
	var point := Vector2(vue.x, vue.y)
	if dehors:
		point += Monde.IFRIQIYA.centre
	await get_tree().physics_frame
	Heure.regler(heure if heure > 0 else vue.w)
	seed(1347)
	foule._hasard.seed = 1347
	foule.hameaux._hasard.seed = 1347
	foule._pret = false
	for p in foule.gens:
		if p.visible:
			p.ranger()
	foule.hameaux._choisir_lieu(Vector3(point.x, 0, point.y))
	if dehors:
		foule.hameaux.lieu.bande = -1
	foule._quartiers.tour = 0
	var h := Monde.heros as Heros
	h.placer(Vector3(point.x, 0, point.y), vue.z)
	h.camera.rejoindre(vue.z)
	jeu.call(&"_placer_barq", h.position + Vector3(14, 0, 5))
	cadre.make_current()
	cadre.look_at_from_position(h.position+Vector3.UP*2, h.position+Vector3(0, 15, 0.1))
	await foule.ouverture.peupler(foule)
	foule._pret = true
	await pas(roundi(Engine.physics_ticks_per_second*2.5))
	cadre.global_transform = Transform3D(Basis(Vector3.UP, vue.z), h.position + Vector3.UP*1.6)
	await pas(roundi(Engine.physics_ticks_per_second*.5))

func pas(n: int) -> void:
	for i in n:
		await get_tree().physics_frame
