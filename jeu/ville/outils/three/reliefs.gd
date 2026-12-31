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


## Les canaux sont indépendants. Une compression par blocs mélangeait la hauteur
## et le tirage du calcaire, ce qui découpait les pierres en petites taches.
static func fabriquer_pierres(dossier: String) -> void:
	var p := Planches.new()
	for nom: String in ["paves", "dalles"]:
		var pixels := FileAccess.get_file_as_bytes(dossier.path_join(nom + ".bin"))
		if pixels.size() != 2048 * 2048 * 4:
			push_error("Carte de pierres invalide : " + nom)
			return
		var i := Image.create_from_data(2048, 2048, false, Image.FORMAT_RGBA8, pixels)
		i.generate_mipmaps()
		p.images.append(i)
	var erreur := ResourceSaver.save(p, "res://ville/pierres.res", ResourceSaver.FLAG_COMPRESS)
	if erreur != OK:
		push_error(error_string(erreur))
