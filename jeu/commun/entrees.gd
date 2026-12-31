extends Node
## Les commandes. Touches repérées par leur place : ZQSD sur un clavier français, WASD sur un clavier anglais.

const TOUCHES: Dictionary[StringName, Array] = {
	&"avancer": [KEY_W, KEY_UP],
	&"reculer": [KEY_S, KEY_DOWN],
	&"gauche": [KEY_A, KEY_LEFT],
	&"droite": [KEY_D, KEY_RIGHT],
	&"courir": [KEY_SHIFT],
	&"sauter": [KEY_SPACE],
	&"monter": [KEY_F],
	&"siffler": [KEY_H],
	&"asseoir": [KEY_C],
	&"regarder": [KEY_V],
	&"pause": [KEY_ESCAPE],
	&"mesures": [KEY_F3],
}
const BOUTONS: Dictionary[StringName, JoyButton] = {
	&"courir": JOY_BUTTON_LEFT_STICK,
	&"sauter": JOY_BUTTON_A,
	&"monter": JOY_BUTTON_Y,
	&"siffler": JOY_BUTTON_DPAD_UP,
	&"asseoir": JOY_BUTTON_B,
	&"regarder": JOY_BUTTON_LEFT_SHOULDER,
	&"pause": JOY_BUTTON_START,
	&"carte": JOY_BUTTON_BACK,
}
## Action, axe, sens.
const AXES: Array[Array] = [
	[&"gauche", JOY_AXIS_LEFT_X, -1.0], [&"droite", JOY_AXIS_LEFT_X, 1.0],
	[&"avancer", JOY_AXIS_LEFT_Y, -1.0], [&"reculer", JOY_AXIS_LEFT_Y, 1.0],
	[&"camera_gauche", JOY_AXIS_RIGHT_X, -1.0], [&"camera_droite", JOY_AXIS_RIGHT_X, 1.0],
	[&"camera_haut", JOY_AXIS_RIGHT_Y, -1.0], [&"camera_bas", JOY_AXIS_RIGHT_Y, 1.0],
	[&"courir", JOY_AXIS_TRIGGER_RIGHT, 1.0],
]


func _ready() -> void:
	# La lettre M change de place entre AZERTY et QWERTY.
	var lettre := InputEventKey.new()
	lettre.keycode = KEY_M
	_ajouter(&"carte", lettre)
	for action: StringName in TOUCHES:
		for touche: Key in TOUCHES[action]:
			var e := InputEventKey.new()
			e.physical_keycode = touche
			_ajouter(action, e)
	for action: StringName in BOUTONS:
		var e := InputEventJoypadButton.new()
		e.button_index = BOUTONS[action]
		_ajouter(action, e)
	for a in AXES:
		var e := InputEventJoypadMotion.new()
		e.axis = a[1]
		e.axis_value = a[2]
		_ajouter(a[0], e)


func _ajouter(action: StringName, e: InputEvent) -> void:
	if not InputMap.has_action(action):
		InputMap.add_action(action, 0.2)
	InputMap.action_add_event(action, e)


## Direction voulue : x vers la droite, y vers l'arrière, longueur de 0 à 1.
func direction() -> Vector2:
	return Input.get_vector(&"gauche", &"droite", &"avancer", &"reculer")


func camera() -> Vector2:
	return Input.get_vector(&"camera_gauche", &"camera_droite", &"camera_haut", &"camera_bas")
