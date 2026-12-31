extends RefCounted
const Forme := preload("res://terre/outils/palmier_forme.gd")
const Peinture := preload("res://terre/outils/palmier_peinture.gd")
const Rendu := preload("res://terre/outils/palmier_rendu.gd")


static func fabriquer(f: DonneesFlore) -> bool:
	var peinture := Peinture.new()
	peinture.peindre()
	var octets := Peinture.comprimer(peinture.feuille,"feuille")
	var relief := Peinture.comprimer(peinture.bois,"bois")
	var fruits := Peinture.comprimer(peinture.dattes,"dattes")
	if mini(octets,mini(fruits,relief))<0:
		return false
	octets += fruits
	var rendu := Rendu.new()
	rendu.dattes = peinture.dattes
	rendu.feuille = peinture.feuille
	rendu.bois = peinture.bois
	var arbres := []
	for type in 2:
		var formes := []
		for niveau in 3:
			var m := Forme.new().fabriquer(type,niveau)
			print(type," niveau ",niveau," : ",m.surface_get_array_index_len(0)/3," triangles ",m.get_aabb())
			formes.append(m)
		arbres.append(formes)
		f.formes[[&"palmier_a",&"palmier_b"][type]] = formes
	var atlas := rendu.planche(arbres)
	var loin := Peinture.comprimer(atlas,"vues")
	print("Textures dattier ",octets," + ",relief," + ",loin," = ",octets+relief+loin)
	return loin>0 and octets+relief+loin<=1048576
