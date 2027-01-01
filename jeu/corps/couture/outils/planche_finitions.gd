extends SceneTree
## Même exposition pour les deux prises. Les plans larges se lisent de haut en bas.
func _initialize() -> void:
	var origine:=OS.get_environment("MESURE")
	var dossier:=OS.get_environment("VUES")
	if origine.is_empty() or dossier.is_empty():
		quit(1)
		return
	var nombre:=0
	for nom in DirAccess.get_files_at(origine.path_join("avant")):
		if not nom.ends_with(".jpg"): continue
		var plans: Array[Image]=[]
		for serie: String in ["avant","apres"]:
			var photo:=Image.load_from_file(origine.path_join(serie).path_join(nom))
			if not photo or (not plans.is_empty() and photo.get_size()!=plans[0].get_size()):
				push_error("Prises manquantes ou différentes pour "+nom)
				quit(1)
				return
			plans.append(photo)
		var taille:=plans[0].get_size()
		var large:=taille.x>taille.y
		var courbe:=PackedByteArray()
		var expo:=.68 if nom=="det-1-12.jpg" else (.80 if large else .89)
		for i in 256: courbe.append(roundi(255.*pow(i/255.,expo)))
		var pas:=Vector2i(0,taille.y) if large else Vector2i(taille.x,0)
		var planche:=Image.create_empty(taille.x+pas.x,taille.y+pas.y,false,Image.FORMAT_RGB8)
		for j in 2:
			var photo:=plans[j]
			photo.convert(Image.FORMAT_RGB8)
			var pixels:=photo.get_data()
			for i in pixels.size(): pixels[i]=courbe[pixels[i]]
			photo.set_data(taille.x,taille.y,false,Image.FORMAT_RGB8,pixels)
			planche.blit_rect(photo,Rect2i(Vector2i.ZERO,taille),pas*j)
		if planche.save_jpg(dossier.path_join(nom),.97)!=OK:
			push_error(nom)
			quit(1)
			return
		nombre+=1
	print(nombre," comparaisons")
	quit(int(nombre==0))
