extends Node
## Les réglages du livre complètent ceux de Reglages, sans changer les autres modules.

const FICHIER := "user://lecture.cfg"
const MIXAGE := &"Volume des ambiances"
const INVITES := ["Auto", "Clavier", "Manette", "Masquées"]
var corps := 0
var ambiance := 1.0
var inverse := false
var invites := 0
var plein := true


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	process_priority = 99
	var f := ConfigFile.new()
	if f.load(FICHIER) == OK:
		corps = clampi(int(f.get_value("lecture", "corps", 0)), 0, 2)
		ambiance = clampf(float(f.get_value("son", "ambiances", 1.0)), 0, 1)
		inverse = bool(f.get_value("camera", "inverse", false))
		plein = bool(f.get_value("image", "plein_ecran", true))
		invites = clampi(int(f.get_value("lecture", "invites", 0)), 0, INVITES.size()-1)
		if f.has_section_key("image", "plein_ecran"):
			afficher()
	Monde.pret.connect(mixer)
	orienter()


func sauver() -> void:
	var f := ConfigFile.new()
	f.set_value("lecture", "corps", corps)
	f.set_value("lecture", "invites", invites)
	f.set_value("son", "ambiances", ambiance)
	f.set_value("camera", "inverse", inverse)
	f.set_value("image", "plein_ecran", plein)
	if f.save(FICHIER) != OK:
		push_warning("Impossible de garder les réglages de lecture.")


func afficher() -> void:
	if DisplayServer.get_name() == "headless":
		return
	var fenetre := get_window()
	fenetre.mode = Window.MODE_FULLSCREEN if plein else Window.MODE_WINDOWED
	if not plein:
		var bureau := DisplayServer.screen_get_usable_rect(fenetre.current_screen)
		fenetre.size = Vector2i(Vector2(bureau.size)*0.85)
		fenetre.position = bureau.get_center() - fenetre.size/2


func mixer() -> void:
	# La baisse passagère du souk pendant l'appel reste indépendante du volume choisi.
	var source := AudioServer.get_bus_index(&"Ambiance")
	if source < 0:
		return
	var canal := AudioServer.get_bus_index(MIXAGE)
	if canal < 0:
		canal = source
		AudioServer.add_bus(canal)
		AudioServer.set_bus_name(canal, MIXAGE)
		AudioServer.set_bus_send(AudioServer.get_bus_index(&"Ambiance"), MIXAGE)
	AudioServer.set_bus_mute(canal, ambiance == 0)
	AudioServer.set_bus_volume_db(canal, linear_to_db(maxf(0.0001, ambiance)))


func orienter() -> void:
	# Changer le sens du stick avant la lecture par CameraSuivi, même en butée.
	for action: StringName in [&"camera_haut", &"camera_bas"]:
		var haut := (action == &"camera_haut") != inverse
		for e in InputMap.action_get_events(action):
			if e is InputEventJoypadMotion and e.axis == JOY_AXIS_RIGHT_Y:
				InputMap.action_erase_event(action, e)
				e.axis_value = -1.0 if haut else 1.0
				InputMap.action_add_event(action, e)
	set_process(not is_equal_approx(Reglages.souris, 1.0))


func orienter_souris(e: InputEventMouseMotion) -> void:
	if inverse and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and Monde.camera is CameraSuivi:
		var mouvement := e.screen_relative
		e.screen_relative = Vector2(mouvement.x, -mouvement.y)
		Monde.camera._unhandled_input(e)
		e.screen_relative = mouvement
		get_viewport().set_input_as_handled()


func _process(delta: float) -> void:
	# CameraSuivi lit déjà le stick à 2,6 rad/s. Appliquer le complément avant son pas.
	if Monde.camera is CameraSuivi:
		(Monde.camera as CameraSuivi)._tourner(Entrees.camera() * (Reglages.souris-1.0) * 2.6 * delta)
