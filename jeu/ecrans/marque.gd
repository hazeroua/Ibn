extends RefCounted
## Le signet garde un point de reprise à pied, la date et les lieux visités.
## Le chargement du monde reste celui de principal, y compris au retour en ville.

const FICHIER := "user://signet.cfg"
var position := Monde.DEPART
var angle := -PI/2
var heure := 9.0
var jour := 1
var lieux: Dictionary[StringName, bool] = {}
var existe := false
var repere := Vector2.INF


func lire(fichier := FICHIER) -> void:
	var f := ConfigFile.new()
	if f.load(fichier) != OK:
		return
	position = f.get_value("voyage", "position", Monde.DEPART)
	if position.is_finite():
		position = preload("res://heros/secours.gd").new().relire(position)
	angle = f.get_value("voyage", "angle", angle)
	heure = f.get_value("voyage", "heure", heure)
	jour = f.get_value("voyage", "jour", jour)
	repere = f.get_value("voyage", "repere", Vector2.INF)
	if f.has_section("lieux"):
		for nom in f.get_section_keys("lieux"):
			if Monde.LIEUX.has(nom) or preload("res://ecrans/quartiers.gd").NOMS.has(nom):
				lieux[StringName(nom)] = true
	existe = position.is_finite() and maxf(absf(position.x), absf(position.z)) <= Monde.DEMI_MONDE


func garder(h: Heros, decouverts: Dictionary[StringName, bool], but := Vector2.INF, fichier := FICHIER) -> void:
	if not h:
		return
	var f := ConfigFile.new()
	f.set_value("voyage", "position", h.secours.dernier)
	f.set_value("voyage", "angle", h.camera.lacet)
	f.set_value("voyage", "heure", Heure.heure)
	f.set_value("voyage", "jour", Heure.jour)
	if but.is_finite():
		f.set_value("voyage", "repere", but)
	for nom: StringName in decouverts:
		f.set_value("lieux", nom, true)
	if f.save(fichier) != OK:
		push_warning("Impossible de garder le point de reprise.")
