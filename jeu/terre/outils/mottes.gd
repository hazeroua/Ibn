extends SceneTree
## Convertir la sortie de mottes.mjs une seule fois.
func _initialize() -> void:
	var chemin := "res://terre/donnees/mottes.bin"
	var octets := FileAccess.get_file_as_bytes(chemin)
	if octets.size() != 2048 * 2048 * 4:
		printerr("Lancer d’abord node jeu/terre/outils/mottes.mjs")
		quit(1)
		return
	var image := Image.create_from_data(2048, 2048, false, Image.FORMAT_RGBA8, octets)
	image.generate_mipmaps()
	var e := image.compress(Image.COMPRESS_BPTC, Image.COMPRESS_SOURCE_GENERIC)
	if e == OK:
		e = ResourceSaver.save(image, "res://terre/donnees/mottes.res", ResourceSaver.FLAG_COMPRESS)
	if e == OK:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(chemin))
	print("mottes : ", error_string(e))
	quit(0 if e == OK else 1)
