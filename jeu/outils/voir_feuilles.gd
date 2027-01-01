extends SceneTree
## Identifier la première vignette de feuillage dans la planche du dernier niveau.
func _initialize() -> void:
	var flore := load("res://terre/donnees/flore.res") as DonneesFlore
	for nom in flore.formes:
		var m: Mesh = flore.formes[nom].back()
		var a := m.surface_get_arrays(0)
		var t: PackedVector2Array = a[4]
		var c: PackedColorArray = a[3]
		for k in c.size():
			if c[k].r*255.>=16. and c[k].r*255.<80.:
				print(nom," ",m.surface_get_array_index_len(0)/3," ",roundi(c[k].r*255.)," ",t.slice(k,k+5))
				break
	quit()
