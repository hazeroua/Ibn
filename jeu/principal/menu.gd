class_name Menu
extends "res://ecrans/livre.gd"
## Le livre reste le seul propriétaire des boutons, du papier et de la pause.
signal histoire(etape: String)
signal recommencer
signal rejouer
signal abandonner
var chapitre_fini := false
var _demande := ""
var _confirmation := false
var _deuxieme := false

# Le livre de base pose aussi son signet à la fermeture de la fenêtre.
# Pendant l'histoire seul le ConfigFile du chapitre peut changer.
class SignetRecit extends "res://ecrans/marque.gd":
	func garder(_h: Heros, _decouverts: Dictionary[StringName, bool], _but := Vector2.INF, _fichier := FICHIER) -> void:
		pass

var en_recit := false
var sauvegarde := "user://histoire.cfg"

class Feuillet extends "res://ecrans/composition.gd":
	var mission := ""
	var attente := ""
	var preparation := false

	func _legende() -> void:
		if not preparation:
			super._legende()
			return
		var texte := chapitre if attente.is_empty() else attente + " · " + chapitre
		ecrire(texte, centre, 975, 28, LAPIS, kufi, 550, false)
		filet(centre-248, 1011, 496)
		draw_line(Vector2(centre-248,1011), Vector2(centre-248+496*part,1011), ROUGE, 5)
		fleur(centre-248+496*part,1011,34)

	func ligne(i: int) -> float:
		if page==Page.TITRE and not mission.is_empty():
			if i==0:
				return 580
			return 713+(i-1)*(70 if choix.size()>4 else 88)
		return super.ligne(i)

	func _action(i: int) -> void:
		super._action(i)
		if page==Page.TITRE and i==0 and not mission.is_empty():
			ecrire(mission,centre,ligne(0)+54,29,LAPIS,italique,590)

func _ready() -> void:
	_page.free()
	_page = Feuillet.new()
	super._ready()

func preparer_titre() -> void:
	_preparation = true
	(_page as Feuillet).preparation = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	_afficher(Page.TITRE, 0, false)
	# Le premier dessin doit déjà porter toutes les lettres du titre.
	_page._sechage.kill()
	_page._encrage.set_shader_parameter(&"depot", 1.0)

func terminer_titre() -> void:
	_preparation = false
	_charge = false
	(_page as Feuillet).preparation = false
	# Le signet de la partie peut être fourni après la première ouverture du livre.
	if not _partie and _page.page == Page.TITRE:
		_zones()
		_adapter()
	_page.queue_redraw()
	if not _demande.is_empty():
		var choix := _page.choix.find(_demande)
		_demande = ""
		_action(choix)

func _reprendre() -> void:
	if _preparation:
		_action(_page.choix.find("Continuer" if _marque.existe and not demonstration else "Balade libre"))
		return
	super._reprendre()

func _titre() -> String:
	_deuxieme = false
	var f := ConfigFile.new()
	if sauvegarde.is_empty() or f.load(sauvegarde)!=OK:
		return ""
	var etape := str(f.get_value("chapitre","etape",""))
	_deuxieme = etape=="libre" or etape.begins_with("m2_")
	if f.has_section_key("chapitre","titre"):
		return str(f.get_value("chapitre","titre"))
	# Les premiers signets ne portaient que l'identifiant d'étape.
	const FICHE := "res://recit/donnees/mission1.json"
	if FileAccess.file_exists(FICHE):
		var fiche: Variant = JSON.parse_string(FileAccess.get_file_as_string(FICHE))
		if fiche is Dictionary:
			return fiche.get("titre","")
	return ""

func _zones() -> void:
	if _colonne.visible and _page.page == Page.TITRE:
		(_page as Feuillet).mission = _titre()
		_page.choix.assign(["Reprendre" if _deuxieme else "Histoire","Balade libre","Réglages","Quitter"])
		if _marque.existe and not demonstration:
			_page.choix.insert(2,"Continuer")
	elif en_recit and _colonne.visible and _page.page == Page.PAUSE:
		if _confirmation:
			_page.choix.assign(["Reprendre","Rejouer le chapitre" if chapitre_fini else "Recommencer l’étape","Abandonner"])
		else:
			_page.choix[3] = "Histoire"
	super._zones()

func _action(i: int, sens := 1) -> void:
	if (_charge and not _preparation) or i<0 or i>=_page.choix.size():
		return
	if _preparation and _page.page == Page.TITRE:
		var libelle := _page.choix[i]
		var depart := libelle in ["Histoire","Reprendre","Balade libre","Continuer"]
		_demande = libelle if depart and libelle != _demande else ""
		(_page as Feuillet).attente = _demande
		_choisir(i)
		_page.queue_redraw()
		if depart:
			return
	if _colonne.visible:
		match _page.choix[i]:
			"Histoire","Reprendre":
				if not _partie:
					histoire.emit("")
					return
				if _page.choix[i]=="Histoire":
					_confirmation = true
					_afficher(Page.PAUSE,0,false)
					return
			"Rejouer le chapitre":
				jouer()
				rejouer.emit()
				return
			"Recommencer l’étape":
				jouer()
				recommencer.emit()
				return
			"Balade libre":
				jouer()
				return
			"Abandonner":
				_partie = false
				_charge = true
				abandonner.emit()
				return
	super._action(i,sens)

func taille_recit() -> float:
	return _page.facteur

func manette_recit() -> bool:
	return _page.manette

func jouer() -> void:
	_confirmation = false
	super.jouer()
	if en_recit:
		if not _marque is SignetRecit:
			_marque = SignetRecit.new()
		if not chapitre_fini:
			veille.fermer()
