extends Node
## Même galop à 60 Hz sans dessin. Chronomètre le calcul des poses, hors physique et rendu natif.
func _ready() -> void:
	var c := CorpsCheval.new()
	add_child(c)
	c.set_process(false)
	var temps := PackedFloat64Array()
	for lot in 8:
		var debut := Time.get_ticks_usec()
		for k in 800:
			c.position.z -= 0.15
			c.reset_physics_interpolation()
			c.avancer(9.0, 1.0 / 60.0)
			c.assise()
			c._process(1.0 / 60.0)
			c.appuis._process_modification_with_delta(1.0 / 60.0)
		if lot > 0:
			temps.append((Time.get_ticks_usec() - debut) / 800.0)
	temps.sort()
	print("Galop, médiane en µs : ", temps[3], " ; lots : ", temps)
	get_tree().quit()
