extends Node
## Charge les mêmes lieux à chaque passage, sans lancer le monde.
## node outils/godot.mjs lancer res://ecrans/outils/mesurer.tscn 5
const Veille := preload("res://ecrans/veille.gd")
var _erreur := false


func _exiger(ok: bool, raison: String) -> void:
	if not ok:
		push_error(raison)
		_erreur = true


func _ready() -> void:
	var veille := Veille.new()
	add_child(veille)
	Monde.heros = CharacterBody3D.new()
	add_child(Monde.heros)
	Monde.heros.position = Monde.DEPART
	Monde.barq = CharacterBody3D.new()
	add_child(Monde.barq)
	Monde.barq.position = Monde.DEPART+Vector3(2,0,2)
	for lieu: StringName in Veille.LIEUX:
		veille.decouverts[lieu] = true
	for lieu: StringName in Veille.Quartiers.NOMS:
		veille.decouverts[lieu] = true
	veille.a_peindre[Monde.IFRIQIYA.cle] = true
	veille.a_peindre[&"tunis"] = true
	veille.a_peindre[&"zitouna"] = true
	var carte := (load("res://ecrans/carte.gd") as GDScript).new() as Node2D
	add_child(carte)
	carte.call(&"ouvrir",veille,false,1.0)
	carte.call(&"poser",Vector2(-120,-1080))
	var halte: Variant = carte._vues[-1]
	_exiger(halte.lieu == Monde.IFRIQIYA.cle and halte.point == Vector2(Monde.IFRIQIYA.origine)+Monde.IFRIQIYA.centre,"Emplacement du village.")
	_exiger(halte._image.texture.get_size() == Vector2(384,192) and halte._crayon.region_rect.position.x == 192,"Les deux encres du village.")
	_exiger(carte._vues[0]._image.modulate.a==0,"La gouache cache le dessin préparatoire.")
	for i in 12:
		carte.call(&"_process",0.03333)
	_exiger(carte._ouverture==1.0,"Le dépliage dépasse 0,4 s.")
	for i in 78:
		carte.call(&"_process",0.03333)
	_exiger(not veille.a_peindre.has(&"tunis") and veille.a_peindre.has(&"zitouna"),"Dépôt d'encre sur le mauvais plan.")
	await get_tree().process_frame
	for i in 3:
		var t := Time.get_ticks_usec()
		for j in 5000:
			carte.call(&"_process",0.01667)
		var u := Time.get_ticks_usec()
		for j in 5000:
			carte.set(&"_cible",Vector2(717+(j%200),498))
			carte.call(&"_process",0.01667)
		print("µs repos / mouvement ",(u-t)/5000.0," / ",(Time.get_ticks_usec()-u)/5000.0)
	carte.call(&"basculer")
	for i in 90:
		carte.call(&"_process",0.03333)
	_exiger(veille.a_peindre.is_empty(),"La Zitouna est restée en attente.")
	for taille: Vector2 in [Vector2(1440,1080),Vector2(1920,1080),Vector2(2560,1080),Vector2(1080,1920)]:
		carte.call(&"adapter",taille)
		_exiger(taille.is_equal_approx(carte._papier.size*carte.scale),"Bande hors du papier.")
		var clic := InputEventMouseButton.new()
		clic.button_index = MOUSE_BUTTON_LEFT
		clic.position = carte._contenu.to_global(Vector2(837,440))
		clic.pressed = true
		carte.call(&"lire",clic,false)
		clic.pressed = false
		carte.call(&"lire",clic,false)
		_exiger(veille.repere.distance_to(Vector2(120,-58)/2.55)<0.01,"Décalage du repère.")
	carte.queue_free()
	await get_tree().process_frame
	for nom in ["pays","miniatures","meules"]:
		_exiger(not ResourceLoader.has_cached("res://ecrans/"+nom+".png"),nom+" conservé en cache")
	print("Carte, découverte, formats et déchargement : ","échec" if _erreur else "OK")
	get_tree().quit(1 if _erreur else 0)
