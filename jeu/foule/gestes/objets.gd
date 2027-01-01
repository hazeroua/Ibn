extends RefCounted
## Les charges du marché partagent leurs maillages et leur matériau.
const CHARGES := preload("res://foule/donnees/charges.res")
static var pincee: ArrayMesh
static var formes: Dictionary[StringName, ArrayMesh] = {}

static func preparer() -> void:
	if not formes.is_empty():
		return
	var decor := Ambiance.matiere(&"decor")
	for id in CHARGES.get_item_list():
		var forme := CHARGES.get_item_mesh(id) as ArrayMesh
		forme.surface_set_material(0,decor)
		formes[StringName(CHARGES.get_item_name(id))] = forme
	pincee = formes[&"pincee"]
