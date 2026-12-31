extends SceneTree
## Range les images de Three.js pour Godot, après les scripts Node de ce dossier :
## node outils/godot.mjs script res://ville/outils/three/importer_images.gd
##
## Matières photographiées, objets scannés, pavés, carte des rues, carte de lumière, bruit des nuages, tables de couleurs.

const VERS := "res://fabrique/"
const MATIERES: Array[String] = ["chaux", "chaux_lisse", "pierre", "pierre_taillee", "tapis", "laine", "cuir", "satin", "bois", "bois_fonce",
	"roche", "sable", "sable_humide", "terre", "ecorce", "pave", "peau", "metal", "poil"]
const FAMILLES: Array[String] = ["poterie", "cuivre", "bois", "table", "nature", "plantes", "etoffe"]

var _racine: String
var _export: String


func _init() -> void:
	_racine = ProjectSettings.globalize_path("res://").path_join("..").simplify_path()
	_export = _racine.path_join(".moteur/export/")
	DirAccess.make_dir_recursive_absolute(VERS)
	_matieres()
	_scans()
	_lumiere()
	_sol()
	preload("res://ville/outils/three/reliefs.gd").fabriquer(_export)
	_tables()
	_mosquee()
	quit()


func _garder(images: Array[Image], nom: String, infos := {}) -> void:
	var p := Planches.new()
	p.images = images
	p.infos = infos
	var erreur := ResourceSaver.save(p, VERS + nom + ".res", ResourceSaver.FLAG_COMPRESS)
	print("%s : %d images, %.1f Mo, erreur %d" % [nom, images.size(), FileAccess.get_file_as_bytes(VERS + nom + ".res").size() / 1e6, erreur])


## Assemble quatre gris en une image, un par canal.
func _quatre(r: PackedByteArray, v: PackedByteArray, b: PackedByteArray, a: PackedByteArray, cote: int) -> Image:
	var d := PackedByteArray()
	d.resize(cote * cote * 4)
	for i in cote * cote:
		d[4 * i] = r[4 * i]
		d[4 * i + 1] = v[4 * i]
		d[4 * i + 2] = b[4 * i]
		d[4 * i + 3] = a[4 * i]
	return Image.create_from_data(cote, cote, false, Image.FORMAT_RGBA8, d)


func _bande(i: Image, k: int) -> PackedByteArray:
	var c := i.get_width()
	return i.get_region(Rect2i(0, c * k, c, c)).get_data()


func _serrer(i: Image, srgb := false) -> Image:
	i.generate_mipmaps()
	i.compress(Image.COMPRESS_BPTC, Image.COMPRESS_SOURCE_SRGB if srgb else Image.COMPRESS_SOURCE_GENERIC)
	return i


## Cinq bandes par photo : couleur, relief x, relief y, rugosité, creux.
func _matieres() -> void:
	var couleurs: Array[Image] = []
	var reliefs: Array[Image] = []
	for nom in MATIERES:
		var i := Image.load_from_file(_racine.path_join("ressources/matieres/%s.webp" % nom))
		i.convert(Image.FORMAT_RGBA8)
		var c := i.get_width()
		var photo := _bande(i, 0)
		var creux := _bande(i, 4)
		var clarte := photo.duplicate()
		for k in range(0, photo.size(), 4):
			clarte[k] = (photo[k] * 77 + photo[k + 1] * 151 + photo[k + 2] * 28) >> 8
			photo[k + 3] = creux[k]
		couleurs.append(_serrer(Image.create_from_data(c, c, false, Image.FORMAT_RGBA8, photo)))
		reliefs.append(_serrer(_quatre(_bande(i, 1), _bande(i, 2), _bande(i, 3), clarte, c)))
	_garder(couleurs, "matieres_couleurs")
	_garder(reliefs, "matieres_reliefs")


## L'image de chaque famille est dans le fichier de ses formes, après une tête en JSON.
func _scans() -> void:
	var couleurs: Array[Image] = []
	var reliefs: Array[Image] = []
	for nom in FAMILLES:
		var d := FileAccess.get_file_as_bytes(_racine.path_join("ressources/objets/%s.bin" % nom))
		var tete := d.decode_u32(0)
		var infos: Dictionary = JSON.parse_string(d.slice(4, 4 + tete).get_string_from_utf8())
		if not infos.get("image"):
			continue
		var i := Image.new()
		if i.load_webp_from_buffer(d.slice(4 + tete, 4 + tete + int(infos["image"]))) != OK:
			push_error("image illisible : " + nom)
			continue
		i.convert(Image.FORMAT_RGBA8)
		var c := i.get_width()
		couleurs.append(_serrer(i.get_region(Rect2i(0, 0, c, c)), true))
		reliefs.append(_serrer(_quatre(_bande(i, 1), _bande(i, 2), _bande(i, 3), _bande(i, 4), c)))
	_garder(couleurs, "scans_couleurs")
	_garder(reliefs, "scans_reliefs")


func _tranches(fichier: String, large: int, haut: int, nombre: int, forme: Image.Format, octets: int) -> Array[Image]:
	var d := FileAccess.get_file_as_bytes(_export + fichier)
	var t := large * haut * octets
	var l: Array[Image] = []
	for k in nombre:
		l.append(Image.create_from_data(large, haut, false, forme, d.slice(k * t, (k + 1) * t)))
	return l


func _lumiere() -> void:
	var infos: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(_export + "lumiere.json"))
	var g: Dictionary = infos["grille"]
	var tout: Array[Image] = []
	for k in (infos["heures"] as Array).size():
		tout.append_array(_tranches("clarte_%d.bin" % k, int(g["nx"]), int(g["ny"]), int(g["nz"]), Image.FORMAT_RGBA8, 4))
	_garder(tout, "clarte", {"heures": infos["heures"], "nz": int(g["nz"])})
	_garder(_tranches("feux.bin", int(g["nx"]), int(g["ny"]), int(g["nz"]), Image.FORMAT_RGBA8, 4), "feux")
	_garder([Image.create_from_data(256, 256, false, Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes(_export + "bruit.bin"))], "bruit")


func _sol() -> void:
	var infos: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(_export + "lumiere.json"))
	var c: Dictionary = infos["carte"]
	_garder([Image.create_from_data(int(c["nx"]), int(c["nz"]), false, Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes(_export + "carte.bin"))], "rues", c)
	var pierres: Array[Image] = []
	for nom: String in ["paves", "dalles"]:
		var i := Image.create_from_data(2048, 2048, false, Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes(_export + nom + ".bin"))
		pierres.append(_serrer(i))
	_garder(pierres, "pierres")


func _tables() -> void:
	var infos: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(_export + "tables.json"))
	var n := int(infos["cote"])
	_garder(_tranches("tables.bin", n, n, n * (infos["noms"] as Array).size(), Image.FORMAT_RGB8, 3), "tables", infos)


## Par matière : la couleur, puis dessous le relief et, à sa droite ou plus bas, les creux (voir preparerMatieres dans Three.js).
func _mosquee() -> void:
	var noms: Array[String] = ["marbre", "cipolin", "granit", "breche", "sombre", "travertin", "chaux", "jonc", "bois", "peint", "stuc", "panneau", "tapis", "dalles"]
	var couleurs: Array[Image] = []
	var reliefs: Array[Image] = []
	for nom in noms:
		var i := Image.load_from_file(_racine.path_join("ressources/mosquee/%s.webp" % nom))
		i.convert(Image.FORMAT_RGBA8)
		couleurs.append(_serrer(i.get_region(Rect2i(0, 0, 1024, 1024)), true))
		var r := i.get_region(Rect2i(0, 1024, 512, 512)).get_data()
		var c := i.get_region(Rect2i(512, 1024, 512, 512)).get_data()
		for k in range(0, r.size(), 4):
			r[k + 3] = c[k]
		reliefs.append(_serrer(Image.create_from_data(512, 512, false, Image.FORMAT_RGBA8, r)))
	_garder(couleurs, "mosquee_couleurs")
	_garder(reliefs, "mosquee_reliefs")
	var s := Image.load_from_file(_racine.path_join("ressources/mosquee/sculpture.webp"))
	s.convert(Image.FORMAT_RGBA8)
	var pieces: Array[Image] = []
	for k in s.get_height() / 256:
		pieces.append(_serrer(s.get_region(Rect2i(0, 256 * k, 512, 256))))
	_garder(pieces, "mosquee_sculpture")
	var dit: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(_export + "tunis.json"))
	for nom: String in ["mosquee_suie", "mosquee_nuage"]:
		var t: Array = dit[nom]
		var i := Image.create_from_data(int(t[0]), int(t[1]), false, Image.FORMAT_R8 if int(t[2]) == 1 else Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes(_export + nom + ".bin"))
		i.generate_mipmaps()
		_garder([i], nom)
