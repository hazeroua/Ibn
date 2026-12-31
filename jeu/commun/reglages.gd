extends Node
## Réglages du joueur : qualité, couleurs, son. Gardés d'une partie à l'autre.
## Un module lit `Reglages.niveau()` et se remet à jour au signal `change`.

signal change

const FICHIER := "user://reglages.cfg"
## echelle : part de l'écran calculée avant FSR 2 ; ombre : côté de la carte ; portee : distance des ombres (m) ;
## distance : multiplie les distances d'affichage ; foule : part des passants.
const QUALITES: Array[Dictionary] = [
	{"nom": "Légère", "echelle": 0.5, "ombre": 1024, "portee": 60.0, "distance": 0.6, "foule": 0.5},
	{"nom": "Normale", "echelle": 0.59, "ombre": 2048, "portee": 90.0, "distance": 0.85, "foule": 0.8},
	{"nom": "Belle", "echelle": 0.67, "ombre": 2048, "portee": 120.0, "distance": 1.0, "foule": 1.0},
	{"nom": "Très belle", "echelle": 0.77, "ombre": 4096, "portee": 150.0, "distance": 1.3, "foule": 1.0},
]
const COULEURS: Array[String] = ["Naturelles", "Franches", "Éclatantes"]

var qualite := 2
## « Naturelles » : exactement les couleurs de la version Three.js.
var couleurs := 0
var volume := 0.8
var souris := 1.0


func _ready() -> void:
	var f := ConfigFile.new()
	if f.load(FICHIER) == OK:
		qualite = clampi(int(f.get_value("image", "qualite", qualite)), 0, QUALITES.size() - 1)
		couleurs = clampi(int(f.get_value("image", "teintes", couleurs)), 0, COULEURS.size() - 1)
		volume = clampf(float(f.get_value("son", "volume", volume)), 0.0, 1.0)
		souris = clampf(float(f.get_value("commandes", "souris", souris)), 0.2, 3.0)
	appliquer(false)


func niveau() -> Dictionary:
	return QUALITES[qualite]


func appliquer(garder := true) -> void:
	var n := niveau()
	get_window().scaling_3d_scale = n["echelle"]
	RenderingServer.directional_shadow_atlas_set_size(n["ombre"], true)
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(volume, 0.0001)))
	AudioServer.set_bus_mute(0, volume <= 0.0)
	if garder:
		var f := ConfigFile.new()
		f.set_value("image", "qualite", qualite)
		f.set_value("image", "teintes", couleurs)
		f.set_value("son", "volume", volume)
		f.set_value("commandes", "souris", souris)
		f.save(FICHIER)
	change.emit()
