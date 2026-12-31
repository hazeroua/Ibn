extends Resource
## Un seul chargement par lieu. Les empreintes et les mesures sont réservées
## à l'atelier. Un chantier en cours ne retire jamais les places déjà livrées.
const DOSSIER := "res://foule/donnees/"
const VILLE := &"tunis"
const COMMANDE := "node outils/godot.mjs script res://foule/outils/fabriquer_places.gd"
const Hameaux := preload("res://foule/hameaux.gd")
@export_storage var empreinte := ""
@export_storage var groupes: Array[Dictionary] = []
@export_storage var voisins: Array[Dictionary] = []
@export_storage var buts: Array[Vector3] = []
@export_storage var passages: Array[Vector3] = []
@export_storage var departs: Dictionary[Vector3,Vector3] = {}
@export_storage var abris := PackedVector3Array()
@export_storage var bassin := PackedVector3Array()
@export_storage var seuils := PackedVector3Array()
@export_storage var rangs: Array[Transform3D] = []
@export_storage var hasard := 0

static func chemin(cle: StringName) -> String:
	return DOSSIER + String(cle).validate_filename() + ".res"

static func lire(cle: StringName) -> Resource:
	var fichier := chemin(cle)
	if ResourceLoader.exists(fichier):
		return load(fichier)
	push_warning("Places absentes pour %s. Relancer %s" % [cle, COMMANDE])
	return null

static func charger(f: Foule) -> void:
	var debut := Time.get_ticks_usec()
	var ville := lire(VILLE)
	if ville:
		ville.poser_ville(f)
	if f.get_parent().has_node(^"Terre/Lieux"):
		for l in f.hameaux.lieux:
			var liste := lire(l.donnee.geographie.cle)
			if liste:
				f.hameaux.lieu = l
				liste.poser_lieu(f.hameaux)
		f.hameaux.lieu = null
	f.ouverture.lecture = Time.get_ticks_usec() - debut

static func restaurer(pl: PlaceFoule, d: Dictionary) -> void:
	pl.postes.assign(d.postes)
	pl.caps.assign(d.caps)
	pl.assis.assign(d.assis)
	pl.centre = d.centre
	pl.au_sol = d.au_sol
	pl.vendeur = d.vendeur
	pl.spectateur = d.spectateur
	pl.entree = d.entree
	pl.metier = d.metier

func poser_ville(f: Foule) -> void:
	f._hasard.state = hasard
	for d in groupes:
		if d.refusee:
			continue
		var pl := PlaceFoule.new()
		restaurer(pl, d)
		if not d.repere.is_empty():
			pl.repere = f.get_parent().get_node_or_null(d.repere) as Node3D
		f.places.append(pl)
	var q := f._quartiers
	for i in range(q.foyers.size()-1,-1,-1):
		if i >= voisins.size() or voisins[i].refusee or voisins[i].postes.size() != q.voisins[i].size():
			q.foyers.remove_at(i)
			q.voisins.remove_at(i)
		else:
			restaurer(q.foyers[i], voisins[i])
	f._buts.assign(buts)
	f._circulation.passages.assign(passages)
	f._circulation.departs.assign(departs)
	f.attention.abris = abris
	f.attention.bassin = bassin

func poser_lieu(h: Hameaux) -> void:
	h.lieu.seuils = seuils
	for d in groupes:
		if d.refusee:
			continue
		var poste := Hameaux.Poste.new()
		restaurer(poste.place, d)
		poste.options = d.options
		poste.chemin = d.chemin
		poste.reserver(poste.place.postes.size())
		h.lieu.postes.append(poste)
		h.lieu.ordre.append(poste)
	h.salle_du_lieu()
	h.ouvrir_salle(rangs)
