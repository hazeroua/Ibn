extends RefCounted
## Départs et destinations des marcheurs, dans le quota courant de la foule.

var passages: Array[Vector3] = []


func ouvrir(f: Foule) -> void:
	if not _sur_place():
		return
	# Réserver des marcheurs avant que les groupes ne prennent les derniers visages.
	for i in 3:
		if f._compter(Foule.MARCHER) >= f._quota(Foule.MARCHER):
			break
		_poser(f, passages[i], true)


func ajouter(f: Foule, libre: bool) -> void:
	var nombre := f._compter(Foule.MARCHER)
	if nombre >= f._quota(Foule.MARCHER) or f._proches.is_empty():
		return
	var local := _sur_place()
	var voies := passages if local and nombre < 6 else f._proches
	var b := voies[f._hasard.randi() % voies.size()]
	if not local:
		for essai in 5:
			if b.distance_squared_to(Monde.heros.global_position) < 784.0:
				break
			b = voies[f._hasard.randi() % voies.size()]
	_poser(f, b, libre)


func _poser(f: Foule, b: Vector3, libre: bool) -> void:
	var rue := f.rues.ici(b)
	if rue:
		if not f.rues.disponible(f, b, 1):
			return
		b = rue.rive(b, 1.0 if rue.ecart(b) >= 0 else -1.0)
	var p := f._libre(false, b, f._aucun, &"", true)
	if p and b.distance_to(Monde.heros.global_position) > 6.0 and f._degage(b, 1.0) and f._tient(b) and (libre or not f.protege(b)):
		b = f._au_sol(b)
		if b == Vector3.INF:
			return
		p.paraitre(b, f._hasard.randf() * TAU)
		p.etat = PassantFoule.Etat.PAUSE
		p.attente = 0.0
		p.poser(&"debout")
		p.sans_but = true
		f.apparu.emit(p)


func _sur_place() -> bool:
	return Monde.heros.global_position.distance_squared_to(Vector3(32, 12, -3)) < 1024.0


func but_pour(f: Foule, p: PassantFoule) -> Vector3:
	var ombre := f.attention.fraicheur(f, p)
	if ombre.is_finite():
		return ombre
	# Traverser les deux rangées par la voie centrale avant de gagner les rues.
	var ici := Vector2(p.global_position.x, p.global_position.z)
	if _sur_place() and Rect2(45, -9, 13, 18).has_point(ici) and p.bloque == 0:
		var voie := Vector3(34, Monde.SOL_TUNIS, clampf(p.global_position.z, -3.0, -1.0))
		if f._visibilite.ecart(voie).length_squared() > 3.24:
			return voie
	# Les porteurs reviennent chercher leur charge côté porte.
	if p.profil == &"porteur" and _sur_place() and p.global_position.x < 40.0 and p.bloque == 0:
		var porte := passages[p.numero % 3]
		if f._visibilite.ecart(porte).length_squared() > 3.24 and not f._sosie_pres(p, porte, f._aucun, Foule.SOSIES):
			return porte
	var bon := Vector3.INF
	var voies := passages if p.profil == &"porteur" and _sur_place() else f._proches
	for essai in 8:
		if voies.is_empty():
			break
		var b := voies[f._hasard.randi() % voies.size()]
		var d := b.distance_to(p.global_position)
		if d > 14.0 and f._visibilite.ecart(b).length_squared() > 3.24 and f.rues.disponible(f, b, 1):
			bon = b
			if d < 60.0 and not f._sosie_pres(p, b, f._aucun, Foule.SOSIES_EN_MARCHE):
				break
	return bon
