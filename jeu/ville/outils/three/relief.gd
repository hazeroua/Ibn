extends SceneTree
## Transmet à la fabrique les mêmes échantillons que la collision du pays.
func _init() -> void:
	quit(0 if ecrire() else 1)

static func ecrire() -> bool:
	var r := load("res://terre/donnees/relief.res") as DonneesRelief
	var dossier := "res://ville/.banc/"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dossier))
	var fichier := FileAccess.open(dossier+"relief.bin",FileAccess.WRITE)
	if not fichier or not r or r.hauteurs.size()!=r.COTE*r.COTE:
		push_error("Carte des hauteurs indisponible")
		return false
	fichier.store_32(r.COTE)
	fichier.store_float(r.PAS)
	fichier.store_float(r.DEMI)
	fichier.store_buffer(r.hauteurs.to_byte_array())
	fichier.close()
	return true
