extends EssaiBase
## Dix minutes de jeu accélérées, une journée entière : marcher, courir, sauter, s'asseoir, siffler, monter, galoper,
## ouvrir le menu. Aucune erreur, aucune mémoire qui gonfle, jamais hors du monde.
## `node outils/godot.mjs lancer res://essais/dix_minutes.tscn 700`

const MINUTES := 10
## Temps réel accordé : l'outil coupe à 100 s. Moins de dix minutes jouées = raté, et c'est dit.
const REEL_MAX := 85.0
## Les deux premières minutes remplissent les réserves : on compare à partir de là.
const REFERENCE := 2

var _ecouteur := EcouteurErreurs.new()
var _releves: Array[Array] = []
var _fuites: Array[Node] = []
var _lourd: Array[PackedByteArray] = []


func jouer() -> void:
	OS.add_logger(_ecouteur)
	Heure.duree_jour = MINUTES * 60.0
	var h := Monde.heros as Heros
	var debut := Time.get_ticks_msec()
	var perdu: Array[String] = []
	var metres := 0.0
	var montes := 0
	var jouees := 0
	for minute in MINUTES:
		var fin := Engine.get_physics_frames() + 60 * Engine.physics_ticks_per_second
		while Engine.get_physics_frames() < fin:
			var p := h.global_position
			await _geste(h)
			metres += minf(a_plat(p, h.global_position), 60.0)
			montes += 1 if h.etat == Heros.Etat.EN_SELLE else 0
			p = h.global_position
			if p.y < Monde.hauteur(p.x, p.z) - 3.0 or absf(p.x) > Monde.DEMI_MONDE or absf(p.z) > Monde.DEMI_MONDE or not p.is_finite():
				perdu.append("minute %d en %s" % [minute, p.round()])
			if sabote:
				_fuites.append(Node.new())
				var b := PackedByteArray()
				b.resize(2000000)
				_lourd.append(b)
		jouees += 1
		_releves.append([Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0, Performance.get_monitor(Performance.OBJECT_COUNT), Performance.get_monitor(Performance.OBJECT_NODE_COUNT), Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)])
		if (Time.get_ticks_msec() - debut) / 1000.0 > REEL_MAX:
			break
	if sabote:
		load("res://essais/n_existe_pas.tres")
	lacher()
	OS.remove_logger(_ecouteur)
	voir("dix minutes jouées", jouees == MINUTES, "%d minutes en %.0f s réelles, %.0f m, à cheval %d gestes" % [jouees, (Time.get_ticks_msec() - debut) / 1000.0, metres, montes])
	voir("aucune erreur", _ecouteur.total() == 0, _ecouteur.resume())
	voir("jamais hors du monde", perdu.is_empty(), "%d %s" % [perdu.size(), perdu.slice(0, 3)])
	voir("le joueur a vraiment joué", metres > 300.0 and (montes > 0 or Monde.barq == null), "%.0f m" % metres)
	_memoire()
	for n in _fuites:
		n.free()


func _memoire() -> void:
	if _releves.size() <= REFERENCE:
		absent("mémoire (trop peu de minutes)")
		return
	var a := _releves[REFERENCE - 1]
	var b := _releves[-1]
	var suite: Array[String] = []
	for r in _releves:
		suite.append("%.1f" % r[0])
	voir("la mémoire ne gonfle pas", b[0] - a[0] < 5.0, "%+.1f Mo entre la minute %d et la fin (%s)" % [b[0] - a[0], REFERENCE, ", ".join(suite)])
	voir("les objets ne s'accumulent pas", b[1] - a[1] < 300.0, "%+d objets, %+d nœuds" % [int(b[1] - a[1]), int(b[2] - a[2])])
	voir("aucun nœud oublié", b[3] < 1.0, int(b[3]))


## Un geste au hasard, de une à six secondes.
func _geste(h: Heros) -> void:
	var de := hasard.randf()
	h.camera.lacet += hasard.randf_range(-1.6, 1.6)
	if de < 0.45:
		Input.action_press(&"avancer")
		if hasard.randf() < 0.7:
			Input.action_press(&"courir")
		await secondes(hasard.randf_range(2.0, 6.0))
		if hasard.randf() < 0.5:
			await appuyer(&"sauter")
	elif de < 0.6:
		await appuyer(&"asseoir")
		await secondes(1.5)
	elif de < 0.75:
		await appuyer(&"siffler")
		await secondes(4.0)
	elif de < 0.95:
		if Monde.barq and h.etat == Heros.Etat.A_PIED and h.global_position.distance_to(Monde.barq.global_position) > 3.0:
			h.placer(Monde.barq.global_position + Monde.barq.global_basis.x * 1.5)
			await pas(6)
		await appuyer(&"monter")
	else:
		var menu := get_tree().root.find_children("*", "Menu", true, false)
		if menu.size():
			(menu[0] as Menu).ouvrir()
			for i in 10:
				await get_tree().process_frame
			(menu[0] as Menu).jouer()
	lacher()
	await secondes(hasard.randf_range(0.2, 1.0))
