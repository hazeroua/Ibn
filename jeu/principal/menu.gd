class_name Menu
extends CanvasLayer
## Chargement, menu du début et pause : jouer, qualité, couleurs, son, quitter. Tout se fait aussi à la manette.

const OR := Color("d9b26a")
const ENCRE := Color("120d0a")

@onready var _fond := ColorRect.new()
@onready var _etat := Label.new()
@onready var _barre := ProgressBar.new()
@onready var _colonne := VBoxContainer.new()
@onready var _mesures := Label.new()
var _boutons: Array[Button] = []
var _charge := true


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	layer = 10
	_fond.color = ENCRE
	_fond.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_fond)
	_colonne.set_anchors_preset(Control.PRESET_CENTER_LEFT)
	_colonne.offset_left = 140
	_colonne.offset_top = -260
	_colonne.custom_minimum_size.x = 460
	_colonne.add_theme_constant_override(&"separation", 10)
	add_child(_colonne)
	var titre := Label.new()
	titre.text = "IBN"
	titre.add_theme_font_size_override(&"font_size", 92)
	titre.add_theme_color_override(&"font_color", OR)
	_colonne.add_child(titre)
	_etat.add_theme_font_size_override(&"font_size", 24)
	_colonne.add_child(_etat)
	_barre.custom_minimum_size = Vector2(460, 6)
	_barre.show_percentage = false
	_barre.max_value = 1.0
	_colonne.add_child(_barre)
	for fait: Callable in [jouer, _changer_qualite, _changer_couleurs, _changer_son, get_tree().quit]:
		_ajouter_bouton(fait)
	_mesures.position = Vector2(16, 10)
	_mesures.hide()
	add_child(_mesures)
	_ecrire()


func _ajouter_bouton(fait: Callable) -> void:
	var b := Button.new()
	b.alignment = HORIZONTAL_ALIGNMENT_LEFT
	b.flat = true
	b.hide()
	b.add_theme_font_size_override(&"font_size", 30)
	b.add_theme_color_override(&"font_color", Color("eadfca"))
	b.add_theme_color_override(&"font_hover_color", OR)
	b.add_theme_color_override(&"font_focus_color", OR)
	b.pressed.connect(fait)
	_colonne.add_child(b)
	_boutons.append(b)


func avancer(quoi: String, part: float) -> void:
	_etat.text = quoi + "…"
	_barre.value = part


func ouvrir() -> void:
	_charge = false
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	_etat.text = "Tunis, 1347"
	_barre.hide()
	_fond.color = Color(ENCRE, 0.45)
	_fond.show()
	_colonne.show()
	for b in _boutons:
		b.show()
	_boutons[0].grab_focus()


func jouer() -> void:
	_charge = false
	_boutons[0].text = "Reprendre"
	_fond.hide()
	_colonne.hide()
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _input(e: InputEvent) -> void:
	if _charge:
		return
	if e.is_action_pressed(&"pause"):
		get_viewport().set_input_as_handled()
		if get_tree().paused:
			jouer()
		else:
			ouvrir()
	elif e.is_action_pressed(&"mesures"):
		_mesures.visible = not _mesures.visible


func _notification(quoi: int) -> void:
	if quoi == NOTIFICATION_APPLICATION_FOCUS_OUT and not _charge and is_inside_tree() and not get_tree().paused:
		ouvrir()


func _process(_delta: float) -> void:
	if _mesures.visible and Engine.get_process_frames() % 20 == 0:
		_mesures.text = "%d images/s   %d objets dessinés   %d k triangles   %d Mo" % [
			Engine.get_frames_per_second(),
			Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
			int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME) / 1000.0),
			int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.0)]


func _ecrire() -> void:
	if _boutons[0].text.is_empty():
		_boutons[0].text = "Jouer"
	_boutons[1].text = "Qualité : " + String(Reglages.niveau()["nom"])
	_boutons[2].text = "Couleurs : " + Reglages.COULEURS[Reglages.couleurs]
	_boutons[3].text = "Son : %d %%" % roundi(Reglages.volume * 100.0)
	_boutons[4].text = "Quitter"


func _changer_qualite() -> void:
	Reglages.qualite = (Reglages.qualite + 1) % Reglages.QUALITES.size()
	_retenir()


func _changer_couleurs() -> void:
	Reglages.couleurs = (Reglages.couleurs + 1) % Reglages.COULEURS.size()
	_retenir()


func _changer_son() -> void:
	Reglages.volume = 0.0 if Reglages.volume > 0.95 else snappedf(Reglages.volume + 0.2, 0.2)
	_retenir()


func _retenir() -> void:
	Reglages.appliquer()
	_ecrire()
