extends Resource
## Dalles fixes fabriquées hors jeu. L'empreinte permet de jouer avec un
## nouveau village même avant d'avoir refait la projection en atelier.
@export_storage var empreinte := ""
@export_storage var pages: Dictionary[Vector2i,PackedInt32Array] = {}
@export_storage var atlas: Image
@export_storage var eaux := PackedVector4Array()
@export_storage var origine := Vector2.ZERO
@export_storage var sol := 0.


static func signature(source: String) -> String:
	return "2:"+str(Monde.LIEUX)+FileAccess.get_md5(source)+FileAccess.get_md5("res://terre/donnees/lieux.scn") + \
		FileAccess.get_md5("res://terre/donnees/camp.scn")


# Les terrasses plates répètent beaucoup de blocs identiques. Les conserver
# une seule fois, à la précision native, sans décompression pendant la marche.
# Une dalle de 32 × 32 contient 8 × 8 blocs. Les six bits bas donnent la
# destination dans la dalle, les autres l'emplacement dans la planche.
const BLOC := 4
const COLONNES := 128


func ranger(dalles: Dictionary[Vector2i,Image]) -> void:
	var index := {}
	var blocs: Array[Image] = []
	var vide := Image.create(BLOC,BLOC,false,Image.FORMAT_RGBAH).get_data()
	for cle in dalles:
		var emplacements := PackedInt32Array()
		for position in 64:
			var morceau := dalles[cle].get_region(Rect2i(_coin(position),Vector2i(BLOC,BLOC)))
			var brut := morceau.get_data()
			if brut==vide: continue
			if not index.has(brut):
				index[brut] = blocs.size()
				blocs.append(morceau)
			emplacements.append((int(index[brut])<<6)|position)
		pages[cle] = emplacements
	atlas = Image.create(COLONNES*BLOC,ceili(float(blocs.size())/COLONNES)*BLOC,false,Image.FORMAT_RGBAH)
	for i in blocs.size():
		atlas.blit_rect(blocs[i],Rect2i(0,0,BLOC,BLOC),_source(i))


func _coin(position: int) -> Vector2i:
	return Vector2i(position&7,position>>3)*BLOC


func _source(i: int) -> Vector2i:
	return Vector2i(i%COLONNES,i/COLONNES)*BLOC


func copier(cle: Vector2i, cible: Image, debut: Vector2i) -> void:
	var adresses := pages[cle]
	for adresse in adresses:
		var source := Rect2i(_source(adresse>>6),Vector2i(BLOC,BLOC))
		cible.blit_rect(atlas,source,debut+_coin(adresse&63))


func octets() -> int:
	var total := atlas.get_data_size() if atlas else 0
	for cle in pages:
		total += pages[cle].size()*4
	return total
