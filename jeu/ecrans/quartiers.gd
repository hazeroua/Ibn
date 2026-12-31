extends RefCounted
## Les emprises du plan servent aussi bien à la découverte qu'au dessin.
const Plan := preload("res://ville/outils/plan_tunis.gd")
const NOMS := {
	&"zitouna": "La Zitouna", &"place": "La place", &"souk": "Le souk",
	&"bains": "Les bains", &"kasbah": "La Kasbah", &"bab_el_bhar": "Bab el-Bhar",
	&"bab_souika": "Bab Souika", &"bab_jedid": "Bab Jedid"
}
const EMPRISES := {
	&"zitouna": Plan.ZITOUNA, &"place": Plan.PLACE, &"souk": Plan.SOUK, &"kasbah": Plan.KASBAH
}


static func centre(nom: StringName) -> Vector2:
	if Plan.PORTES.has(nom):
		return Plan.PORTES[nom][0]
	if nom==&"bains":
		for entree in Plan.REMARQUABLES:
			if entree[0]==&"hammam":
				return entree[1]
	var zone: Rect2 = EMPRISES[nom]
	return zone.get_center()


static func visite(nom: StringName, q: Vector2) -> bool:
	if EMPRISES.has(nom):
		var r: Rect2 = EMPRISES[nom]
		return r.grow(2.0).has_point(q)
	return q.distance_squared_to(centre(nom))<144.0
