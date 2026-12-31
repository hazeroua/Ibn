extends SceneTree
## Fabrique nuages.res et etalonnage.res : `node outils/godot.mjs script res://lumiere/outils/fabriquer_lumiere.gd`.


func _initialize() -> void:
	var b := FastNoiseLite.new()
	b.seed = 1347
	b.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	b.frequency = 0.008
	b.fractal_octaves = 5
	b.fractal_gain = 0.52
	b.domain_warp_enabled = true
	b.domain_warp_amplitude = 22.0
	b.domain_warp_frequency = 0.012
	var nuages := b.get_seamless_image(512, 512)
	nuages.convert(Image.FORMAT_L8)
	nuages.generate_mipmaps()
	print("nuages : ", error_string(ResourceSaver.save(nuages, "res://lumiere/nuages.res", ResourceSaver.FLAG_COMPRESS)))
	_part_couverte(nuages)

	var n := Etalonnage.COTE
	var t := Image.create_empty(n * n, n * 3, false, Image.FORMAT_RGBA8)
	for choix in 3:
		for z in n:
			for y in n:
				for x in n:
					# Centre de case : le moteur lit la table sans la décaler.
					var c := Color((x + 0.5) / n, (y + 0.5) / n, (z + 0.5) / n)
					t.set_pixel(z * n + x, choix * n + y, Etalonnage.etalonner(c, choix))
	print("étalonnage : ", error_string(ResourceSaver.save(t, Etalonnage.FICHIER, ResourceSaver.FLAG_COMPRESS)))
	quit()


## Le ciel doit rester en grande partie bleu.
func _part_couverte(i: Image) -> void:
	var dedans := 0
	for y in range(0, 512, 4):
		for x in range(0, 512, 4):
			dedans += int(i.get_pixel(x, y).r > 0.66)
	print("nuages : %d %% du ciel franchement couvert" % (dedans * 100 / 16384))
