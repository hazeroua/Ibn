extends SceneTree
## Éclaircir les deux prises du jeu exactement avec la même courbe.
func _initialize() -> void:
	var origine:=OS.get_environment("MESURE")
	var dossier:=OS.get_environment("VUES")
	if origine.is_empty() or dossier.is_empty():
		quit(1)
		return
	var courbe:=PackedByteArray()
	for i in 256: courbe.append(roundi(255.*pow(i/255.,.68)))
	var planche: Image
	for j in 2:
		var photo:=Image.load_from_file(origine.path_join("avant.jpg" if j==0 else "det-1-12.jpg"))
		if not photo:
			quit(1)
			return
		photo.convert(Image.FORMAT_RGB8)
		var pixels:=photo.get_data()
		for i in pixels.size(): pixels[i]=courbe[pixels[i]]
		photo.set_data(photo.get_width(),photo.get_height(),false,Image.FORMAT_RGB8,pixels)
		if j==0:
			planche=Image.create_empty(photo.get_width(),photo.get_height()*2,false,Image.FORMAT_RGB8)
		if planche.get_size()!=photo.get_size()*Vector2i(1,2):
			quit(1)
			return
		planche.blit_rect(photo,Rect2i(Vector2i.ZERO,photo.get_size()),Vector2i(0,j*photo.get_height()))
	quit(int(planche.save_jpg(dossier.path_join("avant-apres.jpg"),.97)!=OK))
