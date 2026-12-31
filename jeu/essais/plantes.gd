class_name PlantesEssai
## Où sont vraiment les plantes et les pierres. `terre` ne dessine que ce qui entoure le regard :
## compter ce qui est affiché ferait croire que tout le reste est nu.

const SEMIS := "res://terre/donnees/semis.res"


static func lieux() -> PackedVector3Array:
	var r := PackedVector3Array()
	if not ResourceLoader.exists(SEMIS):
		return r
	var places: Dictionary = load(SEMIS).get(&"places")
	for nom: StringName in places:
		var t: PackedFloat32Array = places[nom]
		for i in range(0, t.size() - 11, 12):
			r.append(Vector3(t[i + 3], t[i + 7], t[i + 11]))
	return r
