extends SceneTree
## Découpe `ressources/matieres/*.webp` (cinq images empilées : couleur, relief x, relief y, rugosité, creux)
## en trois textures par matière dans `jeu/matieres/`. À relancer seulement si les sources changent.

const COTE := 512
const MOYENNE := 0.6


func _initialize() -> void:
	var source := ProjectSettings.globalize_path("res://").path_join("../ressources/matieres").simplify_path()
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://matieres"))
	var n := 0
	for f in DirAccess.get_files_at(source):
		if f.get_extension() != "webp":
			continue
		var bande := Image.load_from_file(source.path_join(f))
		if bande == null or bande.get_height() != COTE * 5:
			printerr("ERREUR : bande inattendue ", f)
			continue
		bande.convert(Image.FORMAT_RGBA8)
		_decouper(bande.get_data(), f.get_basename())
		n += 1
	print("matières : ", n)
	quit()


func _decouper(d: PackedByteArray, nom: String) -> void:
	var o := COTE * COTE * 4
	var c := PackedByteArray()
	var r := PackedByteArray()
	var g := PackedByteArray()
	c.resize(COTE * COTE * 3)
	r.resize(COTE * COTE * 3)
	g.resize(COTE * COTE * 3)
	# La source garde 0,5 x racine(couleur / moyenne).
	var table := PackedByteArray()
	table.resize(256)
	for i in 256:
		var lin := minf(pow(i / 255.0 * 2.0, 2.0) * MOYENNE, 1.0)
		table[i] = roundi(Color(lin, lin, lin).linear_to_srgb().r * 255.0)
	for p in COTE * COTE:
		var i := p * 4
		var j := p * 3
		for k in 3:
			c[j + k] = table[d[i + k]]
		var x := d[o + i] / 127.5 - 1.0
		var y := d[o * 2 + i] / 127.5 - 1.0
		r[j] = d[o + i]
		r[j + 1] = d[o * 2 + i]
		r[j + 2] = roundi((sqrt(maxf(0.0, 1.0 - x * x - y * y)) * 0.5 + 0.5) * 255.0)
		g[j] = d[o * 4 + i]
		g[j + 1] = d[o * 3 + i]
		g[j + 2] = 0
	_ranger(c, nom + "_couleur", 0.9)
	_ranger(r, nom + "_relief", 0.95)
	_ranger(g, nom + "_orm", 0.85)


func _ranger(d: PackedByteArray, nom: String, q: float) -> void:
	var chemin := "res://matieres/" + nom + ".webp"
	Image.create_from_data(COTE, COTE, false, Image.FORMAT_RGB8, d).save_webp(chemin, true, q)
	if nom.ends_with("_relief") and not FileAccess.file_exists(chemin + ".import"):
		var f := FileAccess.open(chemin + ".import", FileAccess.WRITE)
		f.store_string("[remap]\n\nimporter=\"texture\"\ntype=\"CompressedTexture2D\"\n\n[params]\n\ncompress/mode=2\ncompress/normal_map=1\nmipmaps/generate=true\n")
