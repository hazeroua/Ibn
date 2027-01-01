extends RefCounted
## Ticket de lecture unique par ressource. Le moteur décompresse en parallèle.
## Garder une référence jusqu'à la fin du montage évite une nouvelle lecture
## des matières communes et des corps provisoires libérés entre deux modules.
const Poses := preload("res://principal/poses.gd")
const LOTS := {
	&"lumiere": ["fabrique/clarte.res","fabrique/feux.res","fabrique/tables.res",
		"fabrique/matieres_couleurs.res","fabrique/matieres_reliefs.res","fabrique/rues.res","ville/pierres.res"],
	&"terre": ["principal/lointains.res","terre/donnees/relief.res","terre/donnees/mottes.res","terre/donnees/lieux.scn",
		"terre/donnees/semis.res","terre/donnees/flore.res","terre/donnees/navigation.scn",
		"terre/flore/couleurs.webp","terre/flore/reliefs.webp","corps/donnees/gestes.res",
		"corps/donnees/peau_os.res","corps/donnees/tissages.res","corps/donnees/sillons.res"],
	&"ville": ["ville/quartiers_lies.scn","ville/decors_lies.scn","ville/series_liees.scn",
		"ville/assises.scn","ville/marche.scn","ville/reliefs.res","principal/series.res",
		"fabrique/mosquees.scn","fabrique/mosquee_couleurs.res","fabrique/mosquee_reliefs.res",
		"fabrique/scans_couleurs.res","fabrique/scans_reliefs.res","fabrique/mosquee_sculpture.res",
		"fabrique/mosquee_nuage.res","fabrique/mosquee_suie.res"],
}
var _poses := Poses.new()
var _attente := {}
var _garde := {}
var _taches := {}
var _arbre: SceneTree
var _menu: Menu
var _direct := false

func ouvrir(menu: Menu, modules: Array[StringName]) -> void:
	_menu = menu
	_arbre = menu.get_tree()
	_direct = DisplayServer.get_name() == "headless"
	for nom in modules + [&"heros"]:
		_taches[nom] = []
		_demander(nom, "res://%s/%s.tscn" % [nom,nom])
		for fichier: String in LOTS.get(nom, []):
			_demander(nom, "res://" + fichier)
		if nom == &"terre" and ResourceLoader.exists(Poses.FICHIER) and not _arbre.root.has_meta(&"atelier_poses"):
			_demander(nom, Poses.FICHIER)
		if nom == &"sons" and DirAccess.dir_exists_absolute("res://sons/prises"):
			for prise in ResourceLoader.list_directory("res://sons/prises"):
				if prise.ends_with(".ogg") or prise.ends_with(".mp3"):
					_demander(nom, "res://sons/prises/" + prise)

func _demander(nom: StringName, chemin: String) -> void:
	if _attente.has(chemin):
		return
	_attente[chemin] = true
	_taches[nom].append(chemin)

func _recevoir(chemin: String) -> void:
	var r := ResourceLoader.load(chemin) if _direct else ResourceLoader.load_threaded_get(chemin)
	_garde[chemin] = r
	if chemin == Poses.FICHIER:
		_poses.ouvrir(r)
		for fichier: String in _poses.chemins():
			_demander(&"foule", fichier)
			if fichier.contains("/fins/"):
				_demander(&"foule", fichier.replace("/fins/","/"))
	elif r:
		_poses.appliquer(chemin, r)

func attendre(nom: StringName, titre: String, debut: float, pas: float) -> void:
	var liste: Array = _taches[nom]
	var total := liste.size()
	var budget := clampi(roundi(_menu.get_process_delta_time() * 300000.0), 4000, 16000)
	var tranche := Time.get_ticks_usec()
	var demandes := {}
	for fichier: String in liste:
		if ResourceLoader.exists(fichier) and (_direct or ResourceLoader.load_threaded_request(fichier) == OK):
			demandes[fichier] = true
		if not _direct and Time.get_ticks_usec() - tranche > budget:
			_menu.avancer(titre, debut + pas * 0.25 * demandes.size() / (total + 1.0))
			await _arbre.process_frame
			tranche = Time.get_ticks_usec()
	debut += pas * 0.25
	pas *= 0.75
	if nom == &"foule":
		await _poses.attendre(_arbre)
	for i in total:
		var chemin: String = liste[i]
		if not demandes.has(chemin):
			continue
		if not _direct:
			while ResourceLoader.load_threaded_get_status(chemin) == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
				_menu.avancer(titre, debut + pas * i / (total + 1.0))
				await _arbre.process_frame
				tranche = Time.get_ticks_usec()
		_recevoir(chemin)
		if Time.get_ticks_usec() - tranche > budget:
			_menu.avancer(titre, debut + pas * (i+1) / (total+1.0))
			await _arbre.process_frame
			tranche = Time.get_ticks_usec()
