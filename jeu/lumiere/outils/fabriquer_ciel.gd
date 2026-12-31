extends SceneTree
## Après cumulus.mjs. Les quatre voies sont des mesures linéaires, sans correction sRGB.

func _initialize() -> void:
	var chemin := "res://lumiere/outils/cumulus.bin"
	var donnees := FileAccess.get_file_as_bytes(chemin)
	assert(donnees.size() == 4096 * 288 * 4)
	var banc := Image.create_from_data(4096, 288, false, Image.FORMAT_RGBA8, donnees)
	var erreur := banc.generate_mipmaps()
	if erreur == OK:
		erreur = banc.compress(Image.COMPRESS_BPTC)
	if erreur == OK:
		erreur = ResourceSaver.save(banc, "res://lumiere/cumulus.res", ResourceSaver.FLAG_COMPRESS)
	if erreur != OK:
		printerr(error_string(erreur))
		quit(1)
		return
	print("Bancs de nuages, octets avec niveaux de détail ", banc.get_data_size())
	DirAccess.remove_absolute(chemin)
	quit()
