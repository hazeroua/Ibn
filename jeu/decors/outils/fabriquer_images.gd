extends SceneTree
## Réunit les images des objets scannés et les matières communes en deux planches de douze cases, lues comme
## des tableaux de textures : tous les décors tiennent ainsi dans une seule matière.
## `node outils/godot.mjs script res://decors/outils/fabriquer_images.gd`, puis `importer`.

const COTE := 1024
const COLONNES := 4
const LIGNES := 3
const FAMILLES: Array[String] = ["poterie", "cuivre", "bois", "table", "nature"]
const MATIERES: Array[String] = ["bois", "laine", "cuir", "tapis", "pierre_taillee", "satin", "sable"]
const DOSSIER := "res://decors/images/"


func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DOSSIER))
	var couleurs := Image.create_empty(COTE * COLONNES, COTE * LIGNES, false, Image.FORMAT_RGB8)
	# Relief x, relief y, rugosité, métal.
	var reliefs := Image.create_empty(COTE * COLONNES, COTE * LIGNES, false, Image.FORMAT_RGBA8)
	var racine := ProjectSettings.globalize_path("res://").path_join("../ressources/objets").simplify_path()
	var n := 0
	for f in FAMILLES:
		var bande := _image_famille(racine.path_join(f + ".bin"))
		var cases: Array[Image] = []
		for k in 5:
			cases.append(bande.get_region(Rect2i(0, COTE * k, COTE, COTE)))
		_poser(couleurs, reliefs, n, cases[0], _reunir(cases[1], cases[2], cases[3], cases[4]))
		n += 1
	for m in MATIERES:
		var c := _matiere(m + "_couleur")
		var r := _matiere(m + "_relief")
		var o := _matiere(m + "_orm")
		_poser(couleurs, reliefs, n, _doubler(c), _doubler(_reunir(r, r, o, null, 1, 1)))
		n += 1
	couleurs.save_webp(DOSSIER + "couleurs.webp", true, 0.9)
	reliefs.save_webp(DOSSIER + "reliefs.webp", true, 0.92)
	for nom: String in ["couleurs", "reliefs"]:
		var chemin := DOSSIER + nom + ".webp.import"
		if not FileAccess.file_exists(chemin):
			FileAccess.open(chemin, FileAccess.WRITE).store_string(
				"[remap]\n\nimporter=\"2d_array_texture\"\ntype=\"CompressedTexture2DArray\"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality=%s\nmipmaps/generate=true\nslices/horizontal=%d\nslices/vertical=%d\n" % [
				"true" if nom == "reliefs" else "false", COLONNES, LIGNES])
	print("images de décor : ", n, " cases")
	quit()


func _image_famille(chemin: String) -> Image:
	var d := FileAccess.get_file_as_bytes(chemin)
	var lt := d.decode_u32(0)
	var tete: Dictionary = JSON.parse_string(d.slice(4, 4 + lt).get_string_from_utf8())
	var i := Image.new()
	i.load_webp_from_buffer(d.slice(4 + lt, 4 + lt + int(tete["image"])))
	i.convert(Image.FORMAT_RGBA8)
	return i


func _matiere(nom: String) -> Image:
	var i := Image.load_from_file(ProjectSettings.globalize_path("res://matieres/" + nom + ".webp"))
	i.convert(Image.FORMAT_RGBA8)
	return i


## Canal vert de `b` et `c` pour les matières (relief x et y dans la même image, rugosité en vert), rouge pour les scans.
func _reunir(a: Image, b: Image, c: Image, d: Image, canal_b := 0, canal_c := 0) -> Image:
	var da := a.get_data()
	var db := b.get_data()
	var dc := c.get_data()
	var dd := d.get_data() if d else PackedByteArray()
	var s := PackedByteArray()
	s.resize(da.size())
	for i in range(0, da.size(), 4):
		s[i] = da[i]
		s[i + 1] = db[i + canal_b]
		s[i + 2] = dc[i + canal_c]
		# Jamais transparent : le webp efface ce qu'il croit invisible. Métal = 2 x (1 - alpha).
		s[i + 3] = 255 - (dd[i] >> 1) if d else 255
	return Image.create_from_data(a.get_width(), a.get_height(), false, Image.FORMAT_RGBA8, s)


## Les matières font 512 points : quatre fois la même case, la densité reste celle des murs.
func _doubler(i: Image) -> Image:
	var s := Image.create_empty(COTE, COTE, false, i.get_format())
	for y in 2:
		for x in 2:
			s.blit_rect(i, Rect2i(0, 0, 512, 512), Vector2i(x * 512, y * 512))
	return s


func _poser(couleurs: Image, reliefs: Image, n: int, c: Image, r: Image) -> void:
	var ou := Vector2i(n % COLONNES, n / COLONNES) * COTE
	c.convert(Image.FORMAT_RGB8)
	couleurs.blit_rect(c, Rect2i(0, 0, COTE, COTE), ou)
	reliefs.blit_rect(r, Rect2i(0, 0, COTE, COTE), ou)
