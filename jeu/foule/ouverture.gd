extends RefCounted
## Les emplacements sont déjà en mémoire. Répartir uniquement la mise
## en place des acteurs, selon le temps réel, même si le menu est ouvert.
const BUDGET := 1050
var lecture := 0
var total := 0
var pic := 0
var temps := 0
var tranches := 0
var _depuis := 0

func _finir() -> void:
	var duree := Time.get_ticks_usec() - _depuis
	temps += duree
	pic = maxi(pic, duree)
	tranches += 1

func _ceder(f: Foule) -> void:
	if Time.get_ticks_usec() - _depuis < BUDGET:
		return
	_finir()
	await f.get_tree().process_frame
	_depuis = Time.get_ticks_usec()

func peupler(f: Foule) -> void:
	var debut := Time.get_ticks_usec()
	_depuis = debut
	if Monde.heros is Heros:
		(Monde.heros as Heros).salle = f.priere
	f._trier()
	for pl in f.places:
		if pl.distance > Foule.RAYON:
			break
		if pl.vendeur and pl.assis[0] and f._compter(Foule.VENDRE) < f._quota(Foule.VENDRE):
			f._occuper(pl)
			await _ceder(f)
	for i in f._quartiers.foyers.size():
		f._quartiers.actualiser(f, true)
		await _ceder(f)
	if f._circulation._sur_place():
		for i in mini(3, f._circulation.passages.size()):
			if f._compter(Foule.MARCHER) >= f._quota(Foule.MARCHER):
				break
			f._circulation._poser(f, f._circulation.passages[i], true)
			await _ceder(f)
	var cible := roundi(9.0 * f.part_dehors() * float(Reglages.niveau()["foule"]))
	for pl in f.places:
		if f._compter(Foule.FLANER) >= cible:
			break
		if pl.entree and pl.postes.size() <= cible and pl.centre.distance_to(Monde.heros.global_position) < Foule.RAYON:
			f._occuper(pl)
			await _ceder(f)
	# Personne ne libère de place pendant l'ouverture. Garder l'ordre
	# de priorité, sans reparcourir les mêmes refus à chaque arrivée.
	for vendre: bool in Foule.ORDRE:
		var etats := Foule.VENDRE if vendre else Foule.FLANER
		var quota := f._quota(etats)
		for pl in f.places:
			if pl.distance > Foule.RAYON:
				break
			if pl.vendeur != vendre or not pl.gens.is_empty():
				continue
			if f._compter(etats) >= quota:
				break
			f._occuper(pl)
			await _ceder(f)
	var marche := f._quota(Foule.MARCHER)
	for i in 80:
		if f._compter(Foule.MARCHER) >= marche or f._proches.is_empty():
			break
		f._circulation.ajouter(f, true)
		await _ceder(f)
	f._trier()
	_finir()
	total = Time.get_ticks_usec() - debut

func bilan(f: Foule) -> bool:
	var poses := 0
	for p in f.gens:
		poses += int(p.visible)
	print("Ouverture : lecture avant Monde.pret ", lecture, " µs, après signal ", total/1000.0,
		" ms, CPU ", temps, " µs en ", tranches, " tranches, pic ", pic, " µs, ", poses, " présents")
	return poses > 0 and total < 2000000 and pic <= 4000
