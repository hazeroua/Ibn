extends SceneTree
## VUES contient les tirages éclaircis du reportage. Huit numéros en argument.
func _initialize() -> void:
	var dossier:=OS.get_environment("VUES")
	var choix:=OS.get_cmdline_user_args()
	if dossier.is_empty() or choix.size()!=8:
		quit(1)
		return
	var feuille:=Image.create_empty(1920,900,false,Image.FORMAT_RGB8)
	for i in 8:
		var photo:=Image.load_from_file(dossier.path_join("tirage-%02d.jpg"%int(choix[i])))
		if not photo:
			quit(1)
			return
		photo.convert(Image.FORMAT_RGB8)
		photo.resize(480,450,Image.INTERPOLATE_LANCZOS)
		feuille.blit_rect(photo,Rect2i(0,0,480,450),Vector2i(i%4*480,i/4*450))
	quit(int(feuille.save_jpg(dossier.path_join("poignets.jpg"),.97)!=OK))
