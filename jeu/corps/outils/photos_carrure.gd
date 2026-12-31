extends Node
## Ouvrir seule ou lancer sans fenêtre. Aucun mouvement de la foule n'est chargé.
const DOSSIER := "res://corps/outils/"
const VUES := [
	["marchand_ceinte_0", 0, 0],
	["porteur_ceinte_0", 36, 0],
	["tisseuse_haik_0", 0, 0],
	["tisseuse_foulard_0", -29, 90],
	["forgeron_tablier_0", -23, 0],
	["ancien_burnous_0", 21, 0],
	["heros", 180, 0],
	["porteur_ceinte_0", 12, 0],
]

func _ready() -> void:
	var debut := Time.get_ticks_msec()
	var dossier := OS.get_environment("VUES")
	if dossier.is_empty():
		dossier = DOSSIER + "sortie"
	if DirAccess.make_dir_recursive_absolute(dossier) != OK:
		push_error("Dossier inaccessible " + dossier)
		get_tree().quit(1)
		return
	var tirage := Atelier.new()
	for i in VUES.size():
		var vue: Array = VUES[i]
		var photo := tirage.comparer(vue[0], vue[1], vue[2], i)
		var chemin := dossier.path_join("car-%d.jpg" % (i+1))
		if photo.save_jpg(chemin, 0.96) != OK:
			push_error("Écriture impossible " + chemin)
			get_tree().quit(1)
			return
		print(chemin)
	print("Huit photographies en %.2f s" % ((Time.get_ticks_msec()-debut)*0.001))
	get_tree().quit()


class Atelier extends "res://corps/outils/epreuve.gd":
	func _init() -> void:
		palette = Jour.new()
		palette.astre = Color(1.0,0.98,0.94)
		palette.force = 5.3
		palette.sol = Color(0.55,0.54,0.52)
		palette.ciel = Color(0.68,0.74,0.82)
		palette.hemi = 0.93
		jour = Vector3(-0.74,0.82,1.0).normalized()
		lampe = Basis.looking_at(-jour).transposed()
		taille = 1.37
		hauteur = 920
		occultation.resize(COTE*COTE)
		_cartes()


	func _tourner(i: int, angle: float, axe: float) -> Transform3D:
		var pivot := Vector3(-axe if i == 9 else axe, 1.109, 0.005)
		var rotation := Basis(Vector3.RIGHT,deg_to_rad(angle))
		return Transform3D(rotation,pivot-rotation*pivot)


	func comparer(nom: String, angle: float, coude: float, numero: int) -> Image:
		var dossier := DOSSIER+"sortie/temoins/"
		var temoin := FileAccess.file_exists(dossier+nom+".res")
		if numero == 7:
			temoin = temoin and FileAccess.file_exists(dossier+"marchand_ceinte_0.res")
		largeur = 532 if temoin else 1064
		hauteur = 800
		var double := Image.create_empty(1064,hauteur,false,Image.FORMAT_RGB8)
		for cote in (2 if temoin else 1):
			var fichier := "res://corps/donnees/fins/three_" if cote or not temoin else dossier
			var modele := load(fichier+nom+".res") as ArrayMesh
			if numero == 6:
				for j in 2:
					var v := _vue(modele, 180 if j == 0 else -38, 0, 1.89, Vector3(0,0.9,0), 400)
					double.blit_rect(v,Rect2i(0,0,largeur,400),Vector2i(cote*largeur,j*400))
			elif numero == 7:
				var manche := load(fichier+"marchand_ceinte_0.res") as ArrayMesh
				var haut := _vue(manche, 0, 0, 0.30, Vector3(0.23,0.94,0), 400)
				double.blit_rect(haut,Rect2i(0,0,largeur,400),Vector2i(cote*largeur,0))
				var bas := _vue(modele,angle,0,0.38,Vector3(0,0.54,0),400)
				double.blit_rect(bas,Rect2i(0,0,largeur,400),Vector2i(cote*largeur,400))
			else:
				var v := _vue(modele,angle,coude,1.88,Vector3(0,0.9,0),800)
				double.blit_rect(v,Rect2i(0,0,largeur,800),Vector2i(cote*largeur,0))
		return double


	func _vue(modele: ArrayMesh, angle: float, coude: float, champ: float, centre: Vector3, pixels: int) -> Image:
		taille = champ
		hauteur = pixels
		var rotation := Basis(Vector3.UP,deg_to_rad(180.0+angle))
		var vue := Transform3D(rotation,-(rotation*centre))
		liens.resize(80)
		liens.fill(vue)
		tete = vue.basis
		var axe := float(modele.get_meta(&"axe_coude",0.176))
		for i in [9,33]:
			var bas := _tourner(i,coude,axe)
			for j in range(i+1,i+19):
				liens[j] = vue*bas
			liens[66 if i==9 else 68] = vue*_tourner(i,coude*0.5,axe)
		profondeur.resize(largeur*hauteur)
		image = Image.create_empty(largeur,hauteur,false,Image.FORMAT_RGB8)
		profondeur.fill(-10.0)
		occultation.fill(-10.0)
		for y in hauteur:
			var fond := Color("dedfdf").lerp(Color("acb1b5"),float(y)/hauteur)
			image.fill_rect(Rect2i(0,y,largeur,1),fond)
		_preparer(modele,Vector4.ZERO)
		_tracer(true)
		_tracer(false)
		return image
