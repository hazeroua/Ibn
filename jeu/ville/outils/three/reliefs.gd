extends RefCounted
## Ressources communes aux rues et aux plantes murales, préparées hors jeu.

static func fabriquer(dossier: String) -> void:
	var p := Planches.new()
	var donnees := FileAccess.get_file_as_bytes(dossier + "nappe.bin")
	var nappe := _compacter(donnees)
	if nappe == null:
		return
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


## Conserver les quatre canaux indépendants. Pas de compression par blocs
## sur le relief. Erreurs maximales de 0,79 mm au sol et 0,25 mm sur les rives.
static func _compacter(d: PackedByteArray) -> Image:
	var pixels := PackedByteArray()
	pixels.resize(2817 * 2497 * 4)
	for k in range(0, pixels.size(), 4):
		var h := d.decode_half(k * 2)
		var eau := d.decode_half(k * 2 + 4)
		if absf(h) > 0.2 or absf(eau) > 0.061:
			push_error("Relief hors plage")
			return null
		pixels[k] = roundi((h + 0.2) * 637.5)
		pixels[k + 1] = roundi(d.decode_half(k * 2 + 2) * 255.0)
		pixels[k + 2] = roundi(eau * 2048.0) + 128
		pixels[k + 3] = roundi(d.decode_half(k * 2 + 6) * 255.0)
	return Image.create_from_data(2817, 2497, false, Image.FORMAT_RGBA8, pixels)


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
