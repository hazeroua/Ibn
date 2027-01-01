extends RefCounted
## Mesurer uniquement dans l’atelier. L’essai reconstitue les mêmes
## repères et contrôle séparément les places vraiment relues dans le jeu.
const Donnees := preload("res://foule/preparation.gd")
const Appuis := preload("res://foule/appuis.gd")
const Hameaux := preload("res://foule/hameaux.gd")
const COMMUN := ["terre/donnees/relief.res", "terre/donnees/rives.res",
	"foule/appuis.gd", "foule/plateaux.gd", "foule/marchandises.gd"]
const URBAIN := ["foule/donnees/vie.cfg", "ville/ville.tscn", "ville/ville.gd", "ville/assemblage.gd", "ville/assemblage.res",
	"ville/debris.gd", "ville/grimpantes.gd",
	"ville/fontaines.gd", "ville/tunis_fontaines.gd", "ville/outils/plan_tunis.gd",
	"foule/rues.gd", "foule/place_foule.gd", "foule/quartiers.gd", "foule/outils/description.gd"]
var _sommes := {}

func empreinte(f: Foule, l: Hameaux.Lieu = null) -> String:
	var chemins := COMMUN.duplicate()
	var origine: Array = []
	if l:
		chemins.append_array(["terre/donnees/lieux.scn", "foule/abri.gd",
			l.donnee.resource_path, l.donnee.geographie.resource_path])
		origine.append_array([l.centre, l.visite, l.donnee.abris, l.seuils])
		for p in l.postes:
			origine.append([_decrire(f,p.place), p.chemin])
	else:
		chemins.append_array(URBAIN)
		# Inclure aussi les scènes assemblées et les variantes de secours.
		for dossier: String in ["res://ville/", Ambiance.FABRIQUE]:
			var noms := DirAccess.get_files_at(dossier)
			noms.sort()
			for nom in noms:
				if nom.ends_with(".scn"):
					chemins.append(dossier + nom)
		origine.append_array([f._buts, f._circulation.passages, f.attention.abris, f.attention.bassin])
		for pl in f.places + f._quartiers.foyers:
			origine.append(_decrire(f,pl))
	var somme := HashingContext.new()
	somme.start(HashingContext.HASH_SHA256)
	somme.update(var_to_bytes(origine))
	for fichier: String in chemins:
		var chemin := fichier if fichier.begins_with("res://") else "res://" + fichier
		if not _sommes.has(chemin):
			_sommes[chemin] = FileAccess.get_sha256(chemin) if FileAccess.file_exists(chemin) else "absent"
		somme.update((chemin + "=" + _sommes[chemin]).to_utf8_buffer())
	return somme.finish().hex_encode()

func _decrire(f: Foule, pl: PlaceFoule) -> Dictionary:
	return {"postes": pl.postes, "caps": pl.caps, "assis": pl.assis, "centre": pl.centre,
		"refusee": pl.refusee, "au_sol": pl.au_sol, "vendeur": pl.vendeur, "entree": pl.entree,
		"spectateur": pl.spectateur, "metier": pl.metier,
		"repere": f.get_parent().get_path_to(pl.repere) if pl.repere else NodePath()}

func sonder(f: Foule, l: Hameaux.Lieu = null) -> Appuis:
	var m := Appuis.new(f)
	m.village = l != null
	if l:
		m.plateaux.relever(f.get_parent().get_node(^"Terre/Lieux"), true)
		m.marchandises.relever_lieu(f,l.centre,l.visite)
	else:
		m.plateaux.relever(f.get_parent().get_node(^"Ville/Quartiers"))
		m.marchandises.relever(f)
	return m

func _filtrer(points: Variant, m: Appuis) -> void:
	for i in range(points.size()-1,-1,-1):
		var q := m.glisser(points[i])
		if q.is_finite():
			points[i] = q
		else:
			points.remove_at(i)

func _ville(f: Foule) -> Donnees:
	var d := Donnees.new()
	d.empreinte = empreinte(f)
	d.hasard = f._hasard.state
	var m := sonder(f)
	for pl in f.places:
		m.regler(pl)
		d.groupes.append(_decrire(f,pl))
	for pl in f._quartiers.foyers:
		m.regler(pl)
		d.voisins.append(_decrire(f,pl))
	for points in [f._buts, f._circulation.passages, f.attention.abris, f.attention.bassin]:
		_filtrer(points,m)
	d.buts = f._buts
	d.passages = f._circulation.passages
	d.abris = f.attention.abris
	d.bassin = f.attention.bassin
	for p in d.buts:
		var rue := f.rues.ici(p)
		d.departs[p] = m.glisser(rue.rive(p, 1.0 if rue.ecart(p) >= 0 else -1.0)) if rue else p
	return d

func _village(f: Foule, l: Hameaux.Lieu) -> Donnees:
	var d := Donnees.new()
	f.hameaux.lieu = l
	f.hameaux.decrire()
	d.empreinte = empreinte(f,l)
	var m := sonder(f,l)
	for p in l.postes:
		m.regler(p.place)
		_filtrer(p.chemin,m)
		var description := _decrire(f,p.place)
		description.chemin = p.chemin
		description.options = p.options
		d.groupes.append(description)
	_filtrer(l.seuils,m)
	d.seuils = l.seuils
	var salle := f.hameaux.salle_du_lieu()
	for p: Vector2 in l.donnee.geographie.rangs:
		var rang := salle.translated_local(Vector3(p.x, 0, p.y))
		rang.origin = f._au_sol(rang.origin)
		if rang.origin.is_finite() and f._tient(rang.origin):
			d.rangs.append(rang)
	return d

func fabriquer(f: Foule) -> bool:
	if not f.get_parent().has_node(^"Terre/Lieux") or not f.get_parent().has_node(^"Ville/Quartiers") or f.places.is_empty():
		push_error("Décor incomplet, les anciennes places sont conservées.")
		return false
	var debut := Time.get_ticks_usec()
	var resultats := {Donnees.VILLE: _ville(f)}
	for l in f.hameaux.lieux:
		resultats[l.donnee.geographie.cle] = _village(f,l)
	print("Mesures et empreintes en ", (Time.get_ticks_usec()-debut)/1000.0, " ms")
	if DirAccess.make_dir_recursive_absolute(Donnees.DOSSIER) != OK:
		return false
	for cle: StringName in resultats:
		var d: Donnees = resultats[cle]
		var fichier := Donnees.chemin(cle)
		var erreur := ResourceSaver.save(d, fichier, ResourceSaver.FLAG_COMPRESS)
		if erreur != OK:
			push_error("Écriture de %s impossible, %s" % [fichier,error_string(erreur)])
			return false
		print(fichier, " : ", d.groupes.size()+d.voisins.size(), " places examinées, empreinte ",d.empreinte)
	return true
