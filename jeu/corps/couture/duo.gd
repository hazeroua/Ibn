extends Node3D
## Scène isolée et réutilisable. En scène principale, un tour d'essayage
## alterne marche, arrêt, pivot, banc, tailleur et accroupissement.
const Fabrique := preload("res://corps/couture/personne.gd")
var personnes: Array[CorpsAnime]=[]
var temps := 0.0
var siege: MeshInstance3D
var phase := -1

func _ready() -> void:
	for nom: String in ["marchand","porteuse"]:
		var sujet := Fabrique.creer(nom)
		sujet.position.x=-.43 if personnes.is_empty() else .43
		sujet.rotation.y=PI
		sujet.echelle=.995 if personnes.is_empty() else .988
		personnes.append(sujet)
		add_child(sujet)
	if get_tree().current_scene!=self:
		set_physics_process(false)
		return
	var camera := Camera3D.new()
	add_child(camera)
	camera.look_at_from_position(Vector3(.76,1.39,3.54),Vector3(0,.92,0))
	camera.fov=35
	camera.make_current()
	Monde.camera=camera
	Heure.regler(10.0)
	var lumiere := DirectionalLight3D.new()
	lumiere.rotation_degrees=Vector3(-39,-28,0)
	lumiere.shadow_enabled=true
	lumiere.light_energy=2.15
	add_child(lumiere)
	var environnement := WorldEnvironment.new()
	var fond := Environment.new()
	fond.background_mode=Environment.BG_COLOR
	fond.background_color=Color("64544a")
	fond.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	fond.ambient_light_color=Color("d7dce5")
	fond.ambient_light_energy=.72
	environnement.environment=fond
	add_child(environnement)
	_planche(Vector3(12,.1,12),Vector3(0,-.05,0),Color("988470"))
	siege=_planche(Vector3(1.86,.065,.42),Vector3(0,.397,0),Color("6d432e"))
	siege.visible=false
	for x: float in [-.76,.76]:
		var pied := _planche(Vector3(.1,.37,.31),Vector3(x,.185,0),Color("573827"))
		pied.reparent(siege)

func _planche(taille: Vector3,p: Vector3,c: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var boite := BoxMesh.new()
	boite.size=taille
	m.mesh=boite
	var surface := StandardMaterial3D.new()
	surface.albedo_color=c
	m.material_override=surface
	m.position=p
	add_child(m)
	return m

func _physics_process(dt: float) -> void:
	temps=fmod(temps+dt,21.0)
	var etape := int(temps/3.0)
	for c in personnes:
		if etape!=phase:
			c.poser(&"assis_siege" if etape==4 else (&"assis" if etape==5 else &"debout"))
			c.set_meta(&"accroupi",etape==6)
			siege.visible=etape==4
		var marche := etape==1 or etape==3
		var sens := -1.0 if etape==1 else 1.0
		if etape==0:
			c.rotation.y=PI
			c.position.z=0
		elif etape in [1,3]:
			c.position.z+=sens*dt*.74
		c.rotation.y=PI*(1.0-smoothstep(2.35,3.05,temps)+smoothstep(6.38,7.27,temps))
		c.animer(Vector3.FORWARD*(.74 if marche else 0.0),true,dt)
	phase=etape
