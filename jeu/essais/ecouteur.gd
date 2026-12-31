class_name EcouteurErreurs
extends Logger
## Compte les erreurs du moteur, des scripts et des nuanceurs pendant un essai. Appelé depuis n'importe quel fil.

var erreurs: Dictionary[String, int] = {}
var _verrou := Mutex.new()


func _log_error(_fonction: String, fichier: String, ligne: int, code: String, raison: String, _editeur: bool, genre: int, _piles: Array[ScriptBacktrace]) -> void:
	if genre == ERROR_TYPE_WARNING:
		return
	var quoi := raison if raison else code
	# Les ratés d'un essai passent aussi par la sortie d'erreur : ils ont déjà leur compte.
	if quoi.begins_with("ERREUR essai"):
		return
	var cle := "%s (%s:%d)" % [quoi.left(110), fichier.get_file(), ligne]
	_verrou.lock()
	erreurs[cle] = erreurs.get(cle, 0) + 1
	_verrou.unlock()


func total() -> int:
	_verrou.lock()
	var n := 0
	for k in erreurs:
		n += erreurs[k]
	_verrou.unlock()
	return n


func resume() -> String:
	return "%d %s" % [total(), erreurs.keys().slice(0, 5)]
