extends "res://ville/outils/photos_ouvrages.gd"
## Vues sans figurants. Partir d'une autre case avant la téléportation,
## sinon le premier test de visibilité masque les mauvais volumes de tri.
const REP := "res://ville/outils/integrite/temoins/"
const TAILLE := Vector2i(480,270)


func _modules() -> Array:
	return ["terre","ville"]


func _regler_vue() -> void:
	# Même finesse projetée qu'en 1080p, même à la résolution de contrôle.
	get_viewport().mesh_lod_threshold = .55


func _comparer(im: Image, cle: String, dossier: String) -> void:
	if cle == "depart":
		return
	var apres := im.duplicate() as Image
	apres.resize(TAILLE.x,TAILLE.y,Image.INTERPOLATE_LANCZOS)
	var nom := REP+cle+".webp"
	if "--etalonner" in OS.get_cmdline_user_args():
		if apres.save_webp(dossier.path_join(cle+"-temoin.webp"),false)!=OK:
			_resultat = 2
		return
	var avant := Image.load_from_file(nom)
	if not avant or avant.get_size()!=TAILLE:
		push_error("Référence absente ou invalide "+cle)
		_resultat = 2
		return
	avant.convert(Image.FORMAT_RGB8)
	var zones := comparer(avant,apres,dossier.path_join(cle+"-comparaison.png"))
	if zones != 0:
		_resultat = maxi(_resultat,1)
	print(cle," blocs modifiés ",zones)


static func comparer(avant: Image, apres: Image, cible: String) -> int:
	# Comparaison locale après réduction. Six pixels francs suffisent
	# pour signaler un joint cassé même sur une façade très uniforme.
	var a := avant.get_data()
	var b := apres.get_data()
	var planche := Image.create_empty(TAILLE.x*3,TAILLE.y,false,Image.FORMAT_RGB8)
	var cadre := Rect2i(Vector2i.ZERO,TAILLE)
	planche.blit_rect(avant,cadre,Vector2i.ZERO)
	planche.blit_rect(apres,cadre,Vector2i(TAILLE.x,0))
	var nombre := 0
	for y in range(0,TAILLE.y,15):
		for x in range(0,TAILLE.x,15):
			var forts := 0
			var ecart := 0
			for j in range(y,y+15):
				for i in range(x,x+15):
					var k := 3*(j*TAILLE.x+i)
					var d := maxi(absi(a[k]-b[k]),maxi(absi(a[k+1]-b[k+1]),absi(a[k+2]-b[k+2])))
					forts += int(d>=28)
					ecart += d
					planche.set_pixel(2*TAILLE.x+i,j,Color(minf(1,d/32.),minf(1,d/100.),.06))
			if forts>=6 or ecart>225*7:
				nombre+=1
				planche.fill_rect(Rect2i(2*TAILLE.x+x,y,4,2),Color.CYAN)
				planche.fill_rect(Rect2i(2*TAILLE.x+x,y,2,4),Color.CYAN)
	if planche.save_png(cible)!=OK:
		return -1
	return nombre
