extends SceneTree
## Compare les tirages de la tournée. Aucun besoin de GPU pour relire les JPEG.
## Deux dossiers puis la liste des noms de tirage, sans extension.
const FORMAT := Vector2i(1600, 900)
const TUILE := Vector2i(16, 15)
const SEUIL_GLOBAL := 0.025
const SEUIL_LOCAL := 0.14
const SEUIL_EXPOSITION := 0.06

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() < 3:
		push_error("Dossiers avant, après et vues obligatoires")
		quit(1)
		return
	var erreurs := 0
	for nom in args.slice(2):
		var avant := _lire(args[0], nom)
		var apres := _lire(args[1], nom)
		if avant == null or apres == null or not _comparer(nom, avant, apres):
			erreurs += 1
	print("VERDICT images · ", args.size() - 2, " vues · ", erreurs, " défaut(s)")
	quit(1 if erreurs else 0)

func _lire(dossier: String, nom: String) -> Image:
	var chemin := dossier.path_join(nom + ".jpg")
	var img := Image.load_from_file(chemin)
	if not img or img.get_size() != FORMAT:
		push_error("Capture manquante ou incomplète " + chemin)
		return null
	# Atténuer le bruit du rééchantillonnage et les brins qui bougent au vent.
	img.resize(400, 225, Image.INTERPOLATE_LANCZOS)
	return img

func _rgb(p: Color) -> Vector3:
	return Vector3(p.r, p.g, p.b)

func _moyenne(v: Vector3) -> float:
	return (absf(v.x) + absf(v.y) + absf(v.z)) / 3.0

func _zone(img: Image, x: int, y: int) -> Vector3:
	var total := Vector3.ZERO
	for j in range(y, y + TUILE.y):
		for i in range(x, x + TUILE.x):
			total += _rgb(img.get_pixel(i, j))
	return total / (TUILE.x * TUILE.y)

func _proche(a: Image, b: Image, x: int, y: int, biais: Vector3) -> float:
	var cible := _zone(a, x, y) - biais
	var minimum := INF
	for dy: int in [-7, 0, 7]:
		for dx: int in [-8, 0, 8]:
			var u := clampi(x + dx, 0, b.get_width() - TUILE.x)
			var v := clampi(y + dy, 0, b.get_height() - TUILE.y)
			minimum = minf(minimum, _moyenne(cible - _zone(b, u, v)))
	return minimum

func _comparer(nom: String, a: Image, b: Image) -> bool:
	# La durée de préparation change l'exposition. Isoler la variation uniforme
	# sans laisser passer une grande dérive de couleur ou une image vide.
	var biais := Vector3.ZERO
	var minimum := 1.0
	var maximum := 0.0
	for y in a.get_height():
		for x in a.get_width():
			var p := a.get_pixel(x, y)
			minimum = minf(minimum, p.get_luminance())
			maximum = maxf(maximum, p.get_luminance())
			biais += _rgb(p) - _rgb(b.get_pixel(x, y))
	biais /= a.get_width() * a.get_height()
	# Les petites feuilles peuvent toutes bouger à la fois. Comparer les
	# masses de couleur après un filtrage spatial pour le score global.
	var gauche := a.duplicate() as Image
	var droite := b.duplicate() as Image
	gauche.resize(80, 45, Image.INTERPOLATE_LANCZOS)
	droite.resize(80, 45, Image.INTERPOLATE_LANCZOS)
	var somme := 0.0
	for y in gauche.get_height():
		for x in gauche.get_width():
			somme += _moyenne(_rgb(gauche.get_pixel(x, y)) - _rgb(droite.get_pixel(x, y)) - biais)
	var pire := 0.0
	var position := Vector2i.ZERO
	for y in range(0, a.get_height(), TUILE.y):
		for x in range(0, a.get_width(), TUILE.x):
			# Si un détail a bougé d’une demi-zone, chercher une couleur voisine
			# dans les deux sens. La comparaison globale garde les positions exactes.
			var ecart := _moyenne(_zone(a, x, y) - _zone(b, x, y) - biais)
			if ecart > SEUIL_LOCAL:
				ecart = maxf(_proche(a, b, x, y, biais), _proche(b, a, x, y, -biais))
			if ecart > pire:
				pire = ecart
				position = Vector2i(x, y) * 4
	var moyenne := somme / (gauche.get_width() * gauche.get_height())
	var bon := maximum - minimum > 0.08 and _moyenne(biais) <= SEUIL_EXPOSITION and moyenne <= SEUIL_GLOBAL and pire <= SEUIL_LOCAL
	print(nom, " · exposition ", _moyenne(biais), " · global ", moyenne, " · pire zone ", pire, " à ", position, " · ", "OK" if bon else "ÉCHEC")
	return bon
