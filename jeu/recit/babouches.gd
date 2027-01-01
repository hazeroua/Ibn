extends Node3D
## La paire de l'ancien récit, portée par les talons. La droite peut glisser.
const Teinture := preload("res://recit/teinture.gd")
var teinte := Teinture.new()
var gauche := MeshInstance3D.new()
var droite := MeshInstance3D.new()
var main := BoneAttachment3D.new()
var chute := -1.0
var depart := Vector3.ZERO
var arrivee := Vector3.ZERO
var porte := false
var h: Heros
var retenu := false

func installer(c: CorpsAnime) -> void:
	h = c.get_parent() as Heros
	process_physics_priority = -10
	set_physics_process(false)
	teinte.installer(c,false)
	var cuir := ArrayMesh.new()
	for partie: Dictionary in preload("res://recit/lieux.gd").lire("babouche"):
		var table := []
		table.resize(Mesh.ARRAY_MAX)
		table[Mesh.ARRAY_VERTEX] = _triplets(partie.points)
		table[Mesh.ARRAY_NORMAL] = _triplets(partie.normales)
		if not partie.indices.is_empty():
			table[Mesh.ARRAY_INDEX] = PackedInt32Array(partie.indices)
		var m := StandardMaterial3D.new()
		m.albedo_color = Color(partie.couleur)
		m.roughness = .78
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		cuir.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,table)
		cuir.surface_set_material(cuir.get_surface_count()-1,m)
	gauche.mesh = cuir
	droite.mesh = cuir
	c.squelette.add_child(main)
	main.bone_name = "mainG"
	main.add_child(gauche)
	main.add_child(droite)
	gauche.position = Vector3(-.037,-.108,.014)
	gauche.rotation = Vector3(1.69,0,.12)
	_ranger()
	main.hide()

func _triplets(liste: Array) -> PackedVector3Array:
	var points := PackedVector3Array()
	for i in range(0,liste.size(),3):
		points.append(Vector3(liste[i],liste[i+1],liste[i+2]))
	return points

func _ranger() -> void:
	chute = -1
	if droite.get_parent()!=main:
		droite.reparent(main,false)
	droite.position = Vector3(.041,-.111,-.024)
	droite.rotation = Vector3(1.47,.2,-.16)
	droite.reset_physics_interpolation()

func montrer(dedans: bool) -> void:
	if porte==dedans:
		return
	porte = dedans
	set_physics_process(dedans)
	teinte.dechausser(dedans)
	main.visible = dedans
	if not dedans:
		_ranger()

# Avant le pas du héros, lui laisser la marche et retenir seulement le
# pas où il demande un saut ou le sifflement de Barq dans la salle.
func _physics_process(dt: float) -> void:
	if not h.is_physics_processing() or h.etat!=Heros.Etat.A_PIED:
		return
	var v := Vector2(h.velocity.x,h.velocity.z).limit_length(maxf(0,Heros.MARCHE-16*dt))
	h.velocity.x = v.x
	h.velocity.z = v.y
	if Input.is_action_just_pressed(&"siffler") or Input.is_action_just_pressed(&"sauter"):
		retenu = true
		h.set_physics_process(false)

func apres_pas() -> void:
	if retenu:
		h.set_physics_process(true)
		retenu = false

func tomber(p: Vector3) -> void:
	if chute>=0:
		return
	depart = gauche.global_position
	if depart.distance_to(p)>1.65 or depart.y<p.y+.38:
		depart = p+Vector3.UP*.78
	arrivee = p+Vector3.UP*.015
	droite.reparent(self)
	droite.global_position = depart
	droite.reset_physics_interpolation()
	chute = 0

func avancer(dt: float) -> void:
	if chute<0 or chute>=.86:
		return
	chute += dt
	var duree := sqrt(maxf(.01,2*(depart.y-arrivee.y)/9.81))
	var t := minf(1,chute/duree)
	var rebond := clampf((chute-duree)/.21,0,1)
	var p := depart.lerp(arrivee,t)
	p.y = lerpf(depart.y,arrivee.y,t*t)+.038*sin(rebond*PI)
	droite.global_position = p
	droite.rotation = Vector3(1.5*(1-t),.9*t,.78*(1-t))
