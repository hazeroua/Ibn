extends RefCounted
## Ressources communes aux rues et aux plantes murales, préparées hors jeu.

static func fabriquer(dossier: String) -> void:
	var p := Planches.new()
	var donnees := FileAccess.get_file_as_bytes(dossier + "nappe.bin")
	var nappe := Image.create_from_data(2817, 2497, false, Image.FORMAT_RGBAH, donnees)
	p.images.append(nappe)
	var especes: Array = JSON.parse_string(FileAccess.get_file_as_string(dossier + "grimpantes.json"))
	for espece: Dictionary in especes:
		var feuille := Image.new()
		if feuille.load_svg_from_string(espece.dessin) != OK or feuille.is_invisible():
			push_error("Dessin de feuillage absent")
			return
		feuille.fix_alpha_edges()
		feuille.generate_mipmaps()
		p.images.append(feuille)
		espece.erase("dessin")
		for cle in ["points", "normales", "uv", "couleurs", "souplesse"]:
			espece[cle] = PackedFloat32Array(espece[cle])
	p.infos = {"especes": especes}
	var erreur := ResourceSaver.save(p, "res://ville/reliefs.res", ResourceSaver.FLAG_COMPRESS)
	if erreur != OK:
		push_error(error_string(erreur))
