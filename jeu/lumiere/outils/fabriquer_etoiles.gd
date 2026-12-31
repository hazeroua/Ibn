extends SceneTree
## Carte octaédrique des voisines les plus proches. La texture indique une
## position, pas une couleur à étirer. Le disque reste rond même à la Polaire.
## Ascension droite (heures), déclinaison (degrés), magnitude apparente,
## teinte du bleu au roux. Repères équatoriaux J2000 arrondis.

const REPERES := [
	# Petite Ourse, Grande Ourse, Dragon
	[2.53,89.26,1.98,0.5], [14.85,74.16,2.1,0.87], [15.35,71.83,3.0,0.18],
	[16.77,82.04,4.2,0.48], [17.54,86.59,4.4,0.16], [15.73,77.79,4.3,0.3], [16.29,75.76,4.9,0.4],
	[11.062,61.75,1.79,0.76], [11.03,56.38,2.37,0.26], [11.897,53.69,2.44,0.22],
	[12.257,57.03,3.31,0.27], [12.9,55.96,1.76,0.3], [13.399,54.93,2.23,0.21],
	[13.42,54.99,4.0,0.3], [13.792,49.31,1.86,0.12], [9.526,63.06,3.65,0.45],
	[9.85,59.04,3.8,0.45], [17.943,51.49,2.24,0.88], [17.507,52.3,2.8,0.63],
	[17.943,56.87,3.73,0.66], [14.073,64.38,3.65,0.13],
	# Cassiopée, Céphée, Persée, Andromède, Pégase
	[0.153,59.15,2.28,0.51], [0.675,56.54,2.24,0.81], [0.945,60.72,2.16,0.09],
	[1.43,60.24,2.68,0.26], [1.907,63.67,3.35,0.11],
	[21.31,62.59,2.46,0.26], [21.478,70.56,3.23,0.06], [23.655,77.63,3.21,0.73],
	[22.828,66.2,3.5,0.74], [22.18,58.2,3.35,0.88],
	[3.405,49.86,1.79,0.46], [3.136,40.96,2.12,0.13], [3.965,40.01,2.89,0.08],
	[0.14,29.09,2.06,0.16], [1.162,35.62,2.05,0.94], [2.065,42.33,2.1,0.86],
	[23.063,28.08,2.42,0.95], [23.079,15.21,2.49,0.18], [0.221,15.18,2.83,0.05],
	[21.736,9.88,2.39,0.79], [2.119,23.46,2.0,0.74], [1.911,20.81,2.64,0.27],
	# Triangle d'été, Croix du Nord, Lyre, Aigle, Dauphin
	[18.616,38.78,0.03,0.28], [20.69,45.28,1.25,0.24], [19.846,8.87,0.77,0.39],
	[20.37,40.26,2.23,0.54], [19.75,45.13,2.87,0.15], [20.77,33.97,2.48,0.78],
	[19.512,27.96,3.08,0.75], [18.835,33.36,3.52,0.16], [18.982,32.69,3.25,0.15],
	[18.746,37.61,4.34,0.3], [19.771,10.61,2.72,0.83], [19.921,6.41,3.7,0.67],
	[19.09,13.86,2.99,0.27], [19.425,3.11,3.36,0.44], [19.105,-4.88,3.43,0.16],
	[20.626,14.6,3.77,0.1], [20.554,14.0,3.63,0.43], [20.77,16.12,4.27,0.72],
	# Orion, Grand et Petit Chien, Gémeaux, Cocher
	[5.9195,7.407,0.48,1.0], [5.242,-8.202,0.13,0.09], [5.419,6.35,1.64,0.04],
	[5.796,-9.67,2.07,0.05], [5.679,-1.94,1.74,0.05], [5.603,-1.202,1.69,0.09],
	[5.533,-0.299,2.23,0.06], [5.585,-5.91,2.77,0.1], [5.585,-5.39,4.0,0.15],
	[5.585,9.93,3.54,0.09], [4.83,6.96,3.19,0.37], [4.853,5.61,3.69,0.12],
	[6.7525,-16.716,-1.46,0.24], [6.378,-17.96,1.98,0.1], [6.977,-28.97,1.5,0.05],
	[7.14,-26.39,1.83,0.54], [7.402,-29.3,2.45,0.1], [6.338,-30.06,3.01,0.09],
	[7.655,5.225,0.34,0.51], [7.453,8.29,2.9,0.1], [7.755,28.03,1.14,0.77],
	[7.577,31.89,1.58,0.25], [6.629,16.4,1.93,0.25], [6.383,22.51,2.87,0.92],
	[7.336,21.98,3.53,0.47], [5.278,45.998,0.08,0.64], [5.992,44.95,1.9,0.25],
	[5.995,37.21,2.62,0.2], [5.438,28.61,1.65,0.09], [4.95,33.17,2.69,0.87],
	# Taureau, Pléiades, Baleine, Éridan
	[4.599,16.51,0.86,0.93], [4.477,19.18,3.53,0.69], [4.33,15.63,3.65,0.8],
	[4.382,17.54,3.77,0.67], [5.627,21.14,3.0,0.13], [3.791,24.105,2.87,0.13],
	[3.747,24.11,3.7,0.11], [3.772,23.95,4.18,0.17], [3.819,24.05,3.62,0.12],
	[3.763,24.37,3.87,0.14], [0.726,-17.99,2.04,0.79], [3.038,4.09,2.54,0.95],
	[5.131,-5.09,2.79,0.29], [2.97,-40.3,2.88,0.26], [2.94,-8.9,3.88,0.8],
	# Lion, Vierge, Bouvier, Couronne boréale, Hydre et Corbeau
	[10.14,11.97,1.35,0.15], [11.818,14.57,2.14,0.29], [10.33,19.84,2.01,0.82],
	[10.278,23.42,3.44,0.47], [9.88,26.01,3.88,0.85], [9.765,23.77,2.98,0.62],
	[11.235,20.52,2.56,0.22], [11.237,15.43,3.34,0.24], [13.42,-11.16,0.97,0.08],
	[12.694,-1.45,2.74,0.44], [13.036,10.96,2.85,0.66], [14.261,19.18,-0.05,0.86],
	[14.75,27.07,2.37,0.8], [14.535,38.31,3.03,0.37], [15.033,40.39,3.5,0.55],
	[15.578,26.71,2.23,0.29], [9.46,-8.66,1.98,0.89], [12.263,-17.54,2.59,0.1],
	[12.497,-16.52,2.94,0.13], [12.573,-23.4,2.65,0.61], [12.169,-22.62,3.0,0.8],
	# Balance, Scorpion, Serpentaire, Sagittaire et Poisson austral
	[14.848,-16.04,2.75,0.32], [15.283,-9.38,2.61,0.11], [16.49,-26.43,0.96,1.0],
	[16.091,-19.81,2.62,0.1], [16.005,-22.62,2.32,0.09], [15.98,-26.11,2.89,0.1],
	[16.353,-25.59,2.9,0.12], [16.598,-28.22,2.82,0.1], [16.836,-34.29,2.29,0.8],
	[16.864,-38.05,3.0,0.15], [16.91,-42.36,3.62,0.75], [17.622,-43.0,1.87,0.42],
	[17.793,-40.13,2.41,0.14], [17.561,-37.1,1.62,0.05], [17.512,-37.3,2.69,0.13],
	[17.582,12.56,2.07,0.27], [17.173,-15.72,2.43,0.33], [16.619,-10.57,2.54,0.24],
	[18.403,-34.38,1.79,0.1], [18.35,-29.83,2.72,0.74], [18.097,-30.42,2.99,0.85],
	[18.466,-25.42,2.81,0.82], [18.921,-26.3,2.05,0.12], [18.76,-26.99,3.17,0.15],
	[19.044,-29.88,2.6,0.29], [19.162,-21.02,2.89,0.44], [22.961,-29.62,1.16,0.28],
	[21.784,-16.13,2.85,0.33], [21.526,-5.57,2.89,0.61], [22.096,-0.32,2.96,0.6],
]

const COTE := 512
var _carte := Image.create_empty(COTE, COTE, false, Image.FORMAT_RGBA8)
var _distances := PackedFloat32Array()

func _initialize() -> void:
	var chemin := "res://lumiere/outils/galaxie.bin"
	var donnees := FileAccess.get_file_as_bytes(chemin)
	if donnees.size() != 2048 * 224:
		printerr("Lancer d'abord galaxie.mjs")
		quit(1)
		return
	var bande := Image.create_from_data(2048, 224, false, Image.FORMAT_R8, donnees)
	var erreur := bande.generate_mipmaps()
	if erreur == OK:
		erreur = ResourceSaver.save(bande, "res://lumiere/galaxie.res", ResourceSaver.FLAG_COMPRESS)
	if erreur != OK:
		printerr(error_string(erreur))
		quit(1)
		return
	print("Voie lactée, octets avec niveaux de détail ", bande.get_data_size())
	DirAccess.remove_absolute(chemin)
	_distances.resize(COTE * COTE)
	_distances.fill(1.0)
	var tirage := RandomNumberGenerator.new()
	tirage.seed = 1347
	# Fond faible, plus dense le long du disque galactique.
	var pole := Vector3(-0.86767, -0.19808, 0.45598)
	for i in 14800:
		var a := tirage.randf() * TAU
		var h := asin(tirage.randf_range(-1.0, 1.0))
		var v := Vector3(cos(h) * cos(a), cos(h) * sin(a), sin(h))
		if i >= 10900:
			v = (v - pole * v.dot(pole) * tirage.randf_range(0.80, 0.97)).normalized()
		_inscrire(v, 3.9 + 2.7 * sqrt(tirage.randf()), tirage.randf_range(0.06, 0.92))
	for e in REPERES:
		var a := deg_to_rad(e[0] * 15.0)
		var h := deg_to_rad(e[1])
		_inscrire(Vector3(cos(h) * cos(a), cos(h) * sin(a), sin(h)), e[2], e[3])
	print("Repères ", REPERES.size())
	erreur = ResourceSaver.save(_carte, "res://lumiere/etoiles.res", ResourceSaver.FLAG_COMPRESS)
	quit(erreur)

func _inscrire(v: Vector3, magnitude: float, teinte: float) -> void:
	assert(v.is_normalized())
	var p := Vector2(v.x, v.y) / (absf(v.x) + absf(v.y) + absf(v.z))
	if v.z < 0:
		p = (Vector2.ONE - Vector2(p.y, p.x).abs()) * p.sign()
	p = (p * 0.5 + Vector2.ONE * 0.5) * COTE
	var force := clampf((7.0 - magnitude) / 8.5, 0.0, 1.0)
	# Une seule couronne suffit aux points faibles, deux pour les aigrettes.
	var rayon := 1 if force < 0.38 else 2
	for j in range(int(p.y) - rayon, int(p.y) + rayon + 1):
		for i in range(int(p.x) - rayon, int(p.x) + rayon + 1):
			var q := Vector2(i + 0.5, j + 0.5)
			var ecart := p - q
			# Replier aussi les voisines de l'autre côté d'une arête.
			if i < 0 or i >= COTE:
				q = Vector2(0 if i < 0 else 2 * COTE, COTE) - q
				ecart = -ecart
			if q.y < 0 or q.y >= COTE:
				q = Vector2(COTE, 0 if q.y < 0 else 2 * COTE) - q
				ecart = -ecart
			var indice := int(q.y) * COTE + int(q.x)
			var d := ecart.length_squared() / (1.1 + force * 5.0)
			if d < _distances[indice]:
				_distances[indice] = d
				_carte.set_pixel(int(q.x), int(q.y), Color(0.5 + ecart.x / 5.0, 0.5 + ecart.y / 5.0, force, teinte))
