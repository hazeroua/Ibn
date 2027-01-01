extends "res://outils/essai.gd"
## Contrôle complémentaire. Mêmes actions et mêmes seuils que la balade.
## L'animation de mise en selle dure jusqu'à 2,48 s dans les deux sens.
## node outils/godot.mjs lancer res://faune/outils/balade.tscn 60

const Faune := preload("res://faune/faune.gd")

func _ready() -> void:
	await Monde.pret
	await get_tree().physics_frame
	var faune := $Principal/Faune as Faune
	_voir("voliers",faune.vols.size()==4,faune.vols.size())
	var masque: PackedByteArray = faune.pluie.carte.get_data()
	var libres := masque.count(0)
	_voir("couvertures",libres>0 and libres<masque.size(),masque.size()-libres)
	super._ready()


func _tenir(actions: Array[StringName], s: float) -> void:
	await super._tenir(actions,s)
	if actions.has(&"monter"):
		var h := Monde.heros as Heros
		for i in 60:
			if not h.passage.actif:
				break
			await _attendre(.05)
