class_name Menu
extends "res://ecrans/livre.gd"
## Le livre reste le seul propriétaire des boutons, du papier et de la pause.
signal histoire(etape: String)
signal recommencer
signal rejouer
signal abandonner
var chapitre_fini := false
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
	if _charge or i<0 or i>=_page.choix.size():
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
