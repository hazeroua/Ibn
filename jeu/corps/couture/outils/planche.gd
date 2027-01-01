extends SceneTree
## Assembler les pages sans ouvrir de fenêtre. La liste fixe le même ordre
## pour les 19 tenues et les personnages du récit que dans le studio.
func _initialize() -> void:
	var dossier := OS.get_environment("VUES")
	if dossier.is_empty():
		quit(1)
		return
	var pages := PackedStringArray()
	var nombre := 0
	for serie in ["tenues","portraits"]:
		var liste := FileAccess.get_file_as_string(dossier.path_join(serie+".txt"))
		for ligne in liste.split("\n",false):
			pages.append(ligne)
			nombre+=ligne.count("·")+1
	if nombre<19:
		quit(1)
		return
	var colonnes := ceili(nombre/3.)
	var largeur := 180
	var hauteur := 1500
	var planche := Image.create_empty(colonnes*largeur,3*hauteur,false,Image.FORMAT_RGB8)
	planche.fill(Color("afa297"))
	var rang := 0
	for ligne in pages:
		var photo := Image.load_from_file(dossier.path_join(ligne.get_slice(" ",0)+".jpg"))
		if not photo or photo.get_size()!=Vector2i(1440,3000):
			push_error(ligne)
			quit(1)
			return
		photo.resize(largeur*4,hauteur,Image.INTERPOLATE_LANCZOS)
		for j in ligne.count("·")+1:
			var origine := Vector2i(rang%colonnes*largeur,rang/colonnes*hauteur)
			planche.blit_rect(photo,Rect2i(j*largeur,0,largeur,hauteur),origine)
			rang+=1
	print(nombre," silhouettes de face, de profil et de dos")
	quit(planche.save_jpg(dossier.path_join("catalogue.jpg"),.96))
