extends Node
## Réglages du joueur : qualité, couleurs, son. Gardés d'une partie à l'autre.
## Un module lit `Reglages.niveau()` et se remet à jour au signal `change`.

signal change

const FICHIER := "user://reglages.cfg"
## L'échelle de rendu et les ombres restent indépendantes de la portée choisie.
const DISTANCES := ["Courte", "Normale", "Loin", "Très loin"]
const FACTEURS := [0.72, 0.86, 1.0, 1.25]
const QUALITES: Array[Dictionary] = [
	{"nom":"Légère", "echelle":0.5, "ombre":1024, "portee":52., "distance":0.72, "foule":0.5, "cran":0, "densite":.48, "detail":.77},
	{"nom":"Normale", "echelle":0.59, "ombre":2048, "portee":60., "distance":0.86, "foule":0.8, "cran":1, "densite":.67, "detail":.89},
	{"nom":"Belle", "echelle":0.67, "ombre":2048, "portee":70., "distance":1., "foule":1., "cran":2, "densite":.83, "detail":1.},
	{"nom":"Très belle", "echelle":0.77, "ombre":4096, "portee":112., "distance":1.25, "foule":1., "cran":3, "densite":.92, "detail":1.14},
	{"nom":"Ultra", "echelle":1., "ombre":4096, "portee":158., "distance":1.25, "foule":1., "cran":3, "densite":1., "detail":1.36},
]
const COULEURS: Array[String] = ["Naturelles", "Franches", "Éclatantes"]

## Les modules pluie et flamants indexent quatre variantes. Ultra partage
## leur dernière variante. Le livre et le décor lisent le profil complet.
var profil := 2
var distance := 2
var qualite: int:
	get: return mini(profil, 3)
	set(valeur):
		profil = clampi(valeur,0,QUALITES.size()-1)
		distance = QUALITES[profil].cran
var _niveau := {}
var vision := preload("res://principal/vision.gd").new()
## « Naturelles » : exactement les couleurs de la version Three.js.
var couleurs := 0
var volume := 0.8
var souris := 1.0


func _ready() -> void:
	process_priority = 105
	var f := ConfigFile.new()
	if f.load(FICHIER) == OK:
		qualite = clampi(int(f.get_value("image", "qualite", qualite)), 0, QUALITES.size() - 1)
		distance = clampi(int(f.get_value("image","distance",distance)),0,DISTANCES.size()-1)
		couleurs = clampi(int(f.get_value("image", "teintes", couleurs)), 0, COULEURS.size() - 1)
		volume = clampf(float(f.get_value("son", "volume", volume)), 0.0, 1.0)
		souris = clampf(float(f.get_value("commandes", "souris", souris)), 0.2, 3.0)
	appliquer(false)


func niveau() -> Dictionary:
	if _niveau.get("profil",-1)!=profil or _niveau.get("cran",-1)!=distance:
		_niveau = QUALITES[profil].duplicate()
		_niveau.profil = profil
		_niveau.cran = distance
		_niveau.distance = FACTEURS[distance]
	return _niveau


func _process(delta: float) -> void:
	var c := get_viewport().get_camera_3d()
	if c:
		vision.suivre(c,delta)


func appliquer(garder := true) -> void:
	var n := niveau()
	vision.regler(n)
	get_window().scaling_3d_scale = n["echelle"]
	RenderingServer.directional_shadow_atlas_set_size(n["ombre"], true)
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(volume, 0.0001)))
	AudioServer.set_bus_mute(0, volume <= 0.0)
	if garder:
		var f := ConfigFile.new()
		f.set_value("image", "qualite", profil)
		f.set_value("image", "distance", distance)
		f.set_value("image", "teintes", couleurs)
		f.set_value("son", "volume", volume)
		f.set_value("commandes", "souris", souris)
		f.save(FICHIER)
	change.emit()
