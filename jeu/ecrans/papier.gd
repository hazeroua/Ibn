extends Node2D
## Le repère du texte est le coin supérieur gauche du feuillet de droite.
var planche: Texture2D
var vernis := ShaderMaterial.new()
var table := ShaderMaterial.new()
var marge := false
var vertical := false
var largeur := 960.0


func _ready() -> void:
	vernis.shader = preload("res://ecrans/or.gdshader")
	material = vernis
	table.shader = preload("res://ecrans/ecritoire.gdshader")
	table.set_shader_parameter(&"bois", preload("res://ecrans/ecritoire.png"))
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS


func placer(taille: Vector2, pause: bool) -> void:
	marge = pause
	vertical = not pause and taille.y > taille.x*0.92
	var echelle := minf(taille.x/1920.0, taille.y/1080.0)*0.875
	var livre := Vector2(1920,1080)
	largeur = 960.0
	if marge:
		echelle = minf(taille.y/1080.0, taille.x/1150.0)
		largeur = 862.0
		livre = Vector2(largeur, 1080)
		position = Vector2(taille.x-largeur*echelle, (taille.y-1080*echelle)*0.5)
	elif vertical:
		# Sur un écran debout les pages se lisent l'une sous l'autre.
		livre = Vector2(960,2160)
		echelle = minf(taille.x/livre.x,taille.y/livre.y)*0.9
		position = (taille-Vector2(largeur*echelle,0))*0.5
	else:
		position = (taille-Vector2(0,livre.y*echelle))*0.5
	scale = Vector2.ONE*echelle
	table.set_shader_parameter(&"cadre", taille)
	table.set_shader_parameter(&"livre", livre*echelle)
	table.set_shader_parameter(&"pause", pause)
	queue_redraw()


func _draw() -> void:
	var recto := Rect2(836,0,836,941)
	if marge:
		for i in 6:
			draw_rect(Rect2(-3*i,0,3,1080), Color("92603a") if i%2 else Color("efcb8b"))
		draw_texture_rect_region(planche, Rect2(0,0,largeur,1080), recto)
		return
	var cadre := Rect2(0,-1080,960,2160) if vertical else Rect2(-960,0,1920,1080)
	# Le cuir et les tranches sont visibles dans l'épaisseur inférieure.
	draw_rect(Rect2(cadre.position-Vector2(6,4),cadre.size+Vector2(12,21)), Color("4a1b10"))
	for i in 4:
		draw_rect(Rect2(cadre.position.x,cadre.end.y+3*i, cadre.size.x,3), Color("9a6636") if i%2 else Color("c4945b"))
	if vertical:
		draw_texture_rect_region(planche, Rect2(0,-1080,960,1080), Rect2(0,0,836,941))
		draw_texture_rect_region(planche, Rect2(0,0,960,1080), recto)
	else:
		draw_texture_rect(planche, cadre, false)
