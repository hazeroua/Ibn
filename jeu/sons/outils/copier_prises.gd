extends SceneTree
## Copie, octet pour octet, les enregistrements dont le jeu se sert, de `ressources/sons/` vers `jeu/sons/prises/`.
## `node outils/godot.mjs script res://sons/outils/copier_prises.gd`, puis `importer`.

const DEBUTS: Array[String] = ["pas_pierre", "pas_terre", "pas_sable", "reception", "sabot_", "galop_", "hennir", "ebrouer", "marteau", "foule_proche", "vent", "oiseaux", "grillons", "fontaine", "souffle", "tissu", "pluie", "rivage", "mouton"]


func _initialize() -> void:
	var source := ProjectSettings.globalize_path("res://").path_join("../ressources/sons").simplify_path()
	var but := ProjectSettings.globalize_path("res://sons/prises")
	DirAccess.make_dir_recursive_absolute(but)
	var n := 0
	for f in DirAccess.get_files_at(source):
		if f.get_extension() == "ogg" and DEBUTS.any(func(d: String) -> bool: return f.begins_with(d)):
			n += int(DirAccess.copy_absolute(source.path_join(f), but.path_join(f)) == OK)
	var appel := source.path_join("adhan/marrakech.mp3")
	DirAccess.copy_absolute(appel, but.path_join("appel_marrakech.mp3"))
	print("prises copiées : ", n, " ; appel intact : ", FileAccess.get_md5(appel) == FileAccess.get_md5(but.path_join("appel_marrakech.mp3")))
	quit()
