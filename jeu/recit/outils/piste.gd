extends Node3D
const Lieux := preload("res://recit/lieux.gd")
const Pilote := preload("res://recit/outils/pilote.gd")
const Reseau := preload("res://recit/navigation.gd")
const Acteur := preload("res://recit/acteur.gd")
var lieux := Lieux.new()
var pilote := Pilote.new()

func courir(debut: int, nombre: int, marche := false) -> bool:
	get_tree().physics_interpolation = false
	lieux.ouvrir(Lieux.lire("mission1").etapes)
	var ville := (load("res://ville/ville.tscn") as PackedScene).instantiate()
	add_child(ville)
	var h := (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	add_child(h)
	var reseau := Reseau.new()
	add_child(reseau)
	reseau.installer(lieux)
	var guide := Acteur.new()
	add_child(guide)
	guide.installer("rachid",Lieux.lire("personnages").rachid,reseau)
	await get_tree().physics_frame
	await get_tree().physics_frame
	var route := lieux.marche if marche else lieux.course
	var origine := "maison_terrasse" if marche else route.front() as String
	var p := lieux.points[origine]
	var cap := (p-lieux.points[route[1]]).normalized()
	var reussies := 0
	var dernier_indice := 0
	for k in range(debut,debut+nombre):
		var depart := p+cap.cross(Vector3.UP)*(.045*(k-4.5))+cap*.05*(k%3)
		h.placer(depart,atan2(cap.x,cap.z))
		guide.poser("terrasse_rachid" if marche else origine)
		guide.partir(route)
		pilote.vitesse = not marche
		# Varier aussi l'appel, pour ne pas dépendre d'une seule image d'élan.
		pilote.elan = .13+.055*(k%5)
		pilote.bavard = "--detail" in OS.get_cmdline_user_args()
		pilote.commencer(h,lieux,route)
		while not pilote.conduire(1.0/60):
			guide.avancer(2.4 if marche else 5.65,1.0/60)
			if dernier_indice != guide.indice:
				dernier_indice = guide.indice
				if pilote.bavard:
					print("Rachid ",guide.indice," ",guide.global_position)
			await get_tree().physics_frame
		pilote.relacher()
		print("Départ ",k+1," ",depart," · ",pilote.indice," repères · ",pilote.sauts," sauts · %.2f s " % pilote.duree,pilote.erreur," guide ",guide.indice," ",guide.global_position)
		if pilote.erreur.is_empty() and guide.termine and (marche or pilote.sauts==lieux.sauts.size()):
			reussies += 1
		else:
			break
	return reussies==nombre
