extends "res://ecrans/plume.gd"
var camp: Node3D
var dernier := -1
var texte := ""

func _draw() -> void:
	var vue := get_viewport().get_camera_3d()
	var taille := get_viewport_rect().size
	for i in camp.points.size():
		if camp.vus[i]:
			var p := vue.unproject_position(camp.points[i]+Vector3.UP*.23)
			draw_circle(p,6,ENCRE)
			draw_circle(p,4,OR)
	var centre := taille*Vector2(.5,.866)
	draw_rect(Rect2(centre-Vector2(103,28),Vector2(206,56)),Color(.11,.06,.03,.87))
	if dernier!=camp.nombre:
		dernier = camp.nombre
		texte = "%d / %d" % [dernier,camp.points.size()]
	ecrire(texte,centre.x,centre.y,33,CREME,gras,174)
