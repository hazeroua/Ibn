extends Node3D
## Même lot et mêmes poses d'estive, sans berger supplémentaire. La fumée
## se dissipe par les couleurs des sommets, sans carte de transparence.
const Estive := preload("res://terre/estive.gd")
var troupeau := Estive.Lot.new()
var fumee := CPUParticles3D.new()
var _niveau := -1
var _distance := 1.0
var _estive: Estive


func installer(estive: Estive) -> void:
	_estive = estive
	var d := Monde.IFRIQIYA
	var p: Vector2 = d.centre + Vector2(d.origine)
	position = Vector3(p.x,Monde.hauteur(p.x,p.y),p.y)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.instance_count = d.betes.size()
	mm.mesh = estive._catalogue.betes[2]
	troupeau.multimesh = mm
	troupeau.material_override = estive._matieres[0]
	troupeau.extra_cull_margin = 0.62
	add_child(troupeau)
	for i in d.betes.size():
		var v: Vector3 = d.betes[i]
		var ton: Vector3 = Estive.ROBES[i%4]
		var taille := 0.81 if i==1 else 1.06
		troupeau.planter(Transform3D(Basis(Vector3.UP,v.z).scaled(Vector3.ONE*taille),Vector3(v.x,0,v.y)))
		mm.set_instance_custom_data(i,Color(0.13+0.29*i,ton.x,ton.y,ton.z))
	_four(d.four)
	_regler()
	Reglages.change.connect(_regler)
	hide()


func _four(p: Vector2) -> void:
	var disque := SurfaceTool.new()
	disque.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 12:
		disque.set_color(Color.WHITE)
		disque.add_vertex(Vector3.ZERO)
		disque.set_color(Color(1,1,1,0))
		for j in 2:
			var a := (i+j)*TAU/12
			disque.add_vertex(Vector3(cos(a),sin(a),0)*0.63)
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.billboard_keep_scale = true
	fumee.mesh = disque.commit()
	fumee.material_override = mat
	fumee.position = Vector3(p.x,2.4,p.y)
	fumee.cast_shadow = Estive.SANS
	fumee.lifetime = 5.2
	fumee.preprocess = 4.8
	fumee.direction = Vector3(0.21,1,-0.05)
	fumee.spread = 11
	fumee.initial_velocity_min = 0.92
	fumee.initial_velocity_max = 1.24
	fumee.gravity = Vector3(0.18,-0.08,-0.035)
	var opacite := Gradient.new()
	opacite.colors = PackedColorArray([Color("b1a59700"),Color("c4bcb055"),Color("eee3d100")])
	opacite.offsets = PackedFloat32Array([0,0.12,1])
	fumee.color_ramp = opacite
	var taille := Curve.new()
	taille.add_point(Vector2(0,0.2))
	taille.add_point(Vector2(1,1))
	fumee.scale_amount_curve = taille
	fumee.scale_amount_min = 1.45
	fumee.scale_amount_max = 2.26
	add_child(fumee)


func _regler() -> void:
	_distance = Reglages.niveau()["distance"]
	fumee.amount = 16 if Reglages.qualite>=2 else 9


func suivre(oeil: Vector3, visiteur: Vector3) -> void:
	var d := oeil.distance_to(position)
	var proche := d < 145.0*_distance
	if visible != proche:
		visible = proche
	if not proche:
		return
	var niveau := 0 if d < 42*_distance else (1 if d < 70*_distance else 2)
	if niveau != _niveau:
		_niveau = niveau
		troupeau.multimesh.mesh = _estive._catalogue.betes[niveau]
		troupeau.cast_shadow = Estive.DOUBLE if niveau == 0 else Estive.SANS
	_estive._matieres[0].set_shader_parameter(&"visiteur",visiteur)


func compter(vue: Callable) -> Vector2i:
	if not visible:
		return Vector2i.ZERO
	return _estive._poids(troupeau,troupeau.multimesh.mesh,vue,troupeau.multimesh.instance_count) + Vector2i(12*fumee.amount,1)
