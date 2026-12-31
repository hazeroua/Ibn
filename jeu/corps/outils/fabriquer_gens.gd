extends "res://corps/outils/fabriquer_ressources.gd"
## Change `sortie/gens_*.bin` en ressources (donnees/gens/), écrit le catalogue et la scène commune des passants.
## node outils/godot.mjs script res://corps/outils/fabriquer_gens.gd

const Catalogue := preload("res://corps/catalogue_gens.gd")

const MAINTIENS: Array[String] = ["voute", "ventre", "large", "frele"]


func _initialize() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(DONNEES + "gens"))
	var peau := load(DONNEES + "peau.res") as Material
	var etoffe := load(DONNEES + "etoffe.res") as Material
	var liste := Catalogue.new()
	var os: Array = []
	var yeux: Array = []
	var noms: Array[String] = []
	for f in DirAccess.get_files_at(ProjectSettings.globalize_path(SORTIE)):
		if f.begins_with("gens_") and f.ends_with(".bin"):
			noms.append(f.trim_prefix("gens_").trim_suffix(".bin"))
	noms.sort()
	for m in MAINTIENS:
		_ouvrir("gestes_" + m)
		_ranger(_gestes(), "gestes_%s.res" % m)
	for nom in noms:
		_ouvrir("gens_" + nom)
		var g: Dictionary = _tete["gens"]
		os = _tete["os"]
		yeux = g["yeux"]
		_ranger(_maillage("chair", peau), "gens/%s_chair.res" % nom)
		var fiche := {"nom": StringName(nom), "femme": bool(g["femme"]), "ans": int(g["ans"]), "taille": float(g["taille"]), "noir": bool(g["noir"]), "barbe": String(g["barbe"]), "maintien": String(g["maintien"]), "bras": _v(g["bras"]), "yeux": [_v(yeux[0]), _v(yeux[1])], "tenues": []}
		for t: Dictionary in g["tenues"]:
			_ranger(_maillage("habit_" + String(t["nom"]), etoffe), "gens/%s_%s.res" % [nom, t["nom"]])
			(fiche["tenues"] as Array).append({"nom": StringName(t["nom"]), "cape": bool(t["cape"]), "tablier": bool(t["tablier"])})
		liste.gens.append(fiche)
	_ranger(liste, "gens.res")
	_ouvrir("gestes")
	_corps("CorpsPassant", _tete["os"], yeux, "")
	print("gens : ", noms.size(), " personnes")
	quit()
