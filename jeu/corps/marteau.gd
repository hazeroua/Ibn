extends BoneAttachment3D
## Marteau de dinandier. Une seule surface partagée, sans texture.
## Le pouce fermé indique l'axe du manche, vers -Z dans le repère du poing.
static var _outil: ArrayMesh
var _maille := MeshInstance3D.new()


func fixer(s: Skeleton3D) -> void:
	if not _outil:
		_outil = _fabriquer()
	s.add_child(self)
	bone_name = "mainD"
	_maille.mesh = _outil
	# L'axe descend vers l'index et remonte au creux de l'auriculaire.
	_maille.position = Vector3(-0.034, -0.079, 0)
	_maille.rotation.x = -0.277
	_maille.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_maille.visibility_range_end = 7.25
	_maille.visibility_range_end_margin = 0.25
	add_child(_maille)


static func _fabriquer() -> ArrayMesh:
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Frêne poli, virole en laiton et fer à panne effilée.
	_tourner(s, Vector3.ZERO, Vector3.BACK, [
		Vector2(-0.249, 0.012), Vector2(-0.245, 0.014), 
		Vector2(-0.09, 0.0118), Vector2(-0.042, 0.0116), Vector2(0.044, 0.0115),
		Vector2(0.063, 0.014), Vector2(0.069, 0.014), Vector2(0.072, 0.011)
	], Color("93613c"), 6)
	_tourner(s, Vector3.ZERO, Vector3.BACK, [
		Vector2(-0.206, 0.017), Vector2(-0.201, 0.019), Vector2(-0.18, 0.016),
		  Vector2(-0.173, 0.014)
	], Color("a17a43"), 5)
	_tourner(s, Vector3(0, 0, -0.222), Vector3.UP, [
		Vector2(-0.086, 0.026), Vector2(-0.084, 0.032), Vector2(-0.081, 0.034),
		 Vector2(-0.071, 0.032), Vector2(-0.053, 0.029),
		 Vector2(-0.021, 0.024), Vector2(-0.017, 0.027),
		Vector2(0.015, 0.027), Vector2(0.021, 0.025), Vector2(0.068, 0.011),
		Vector2(0.073, 0.011), Vector2(0.075, 0.009)
	], Color("525153"), 6)
	s.generate_normals()
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.56
	s.set_material(mat)
	return s.commit()


static func _tourner(s: SurfaceTool, origine: Vector3, axe: Vector3, profil: Array[Vector2], teinte: Color, n: int) -> void:
	for i in n:
		var a := Vector3.RIGHT.rotated(axe, TAU * i / n)
		var b := Vector3.RIGHT.rotated(axe, TAU * (i + 1) / n)
		for j in range(1, profil.size()):
			var bas := origine + axe * profil[j-1].x
			var haut := origine + axe * profil[j].x
			var p := bas + a * profil[j-1].y
			var q := bas + b * profil[j-1].y
			var r := haut + a * profil[j].y
			var t := haut + b * profil[j].y
			var valeur := 0.94 + 0.07 * sin(7.5 * i + 0.23 * j)
			if axe == Vector3.UP:
				# Les arêtes frappées restent polies, le creux est noirci.
				valeur *= 1.78 if j <= 3 or j >= 10 else (0.65 if j in [6, 8] else 1.0)
			elif origine == Vector3.ZERO and profil.size() == 8:
				valeur *= 0.68 if j == 5 else 1.0
			s.set_color(teinte.srgb_to_linear() * Color(valeur, valeur, valeur))
			for point: Vector3 in [p, r, t, p, t, q]:
				s.add_vertex(point)
			if j == 1:
				for point: Vector3 in [bas, p, q]:
					s.add_vertex(point)
			if j == profil.size() - 1:
				for point: Vector3 in [haut, t, r]:
					s.add_vertex(point)
