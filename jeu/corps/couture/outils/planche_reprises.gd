extends SceneTree
func _initialize():
	var dossier:=OS.get_environment("VUES")
	var grande:=Image.create_empty(2880,2160,false,Image.FORMAT_RGB8)
	var i:=0
	for nom in ["det-1-6","heros","det-1-11","potier","matelot","auditeur3","porteur","porteur_marche","boulanger","paysan","det-1-10","det-1-9"]:
		var vue:=Image.load_from_file(dossier.path_join(nom+".jpg"))
		if not vue or vue.get_size()!=Vector2i(1600,900):
			quit(1)
			return
		vue.resize(960,540,Image.INTERPOLATE_LANCZOS)
		grande.blit_rect(vue,Rect2i(0,0,960,540),Vector2i(i%3*960,i/3*540))
		i+=1
	quit(grande.save_jpg(dossier.path_join("planche.jpg"),.96))
