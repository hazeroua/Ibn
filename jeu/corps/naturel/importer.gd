extends SceneTree
## Convertir une fois en pistes natives partagées. Ne créer aucune piste
## de position des membres, qui dépendrait des longueurs du modèle source.
func chaine(f: FileAccess) -> String:
	return f.get_buffer(f.get_32()).get_string_from_ascii()

func _initialize() -> void:
	var f := FileAccess.open(ProjectSettings.globalize_path("res://../outils/gestes/transfert.bin"),FileAccess.READ)
	if not f:
		quit(1)
		return
	var noms := PackedStringArray()
	for i in f.get_32():
		noms.append(chaine(f))
	var collection := AnimationLibrary.new()
	while f.get_position()<f.get_length():
		var nom := chaine(f)
		var total := f.get_32()
		var a := Animation.new()
		a.length=f.get_float()
		if "_Loop" in nom or "marche_" in nom:
			a.loop_mode=Animation.LOOP_LINEAR
		a.add_track(Animation.TYPE_POSITION_3D)
		a.track_set_path(0,^"Squelette:bassin")
		for os in noms:
			a.track_set_path(a.add_track(Animation.TYPE_ROTATION_3D),NodePath("Squelette:"+os))
		for k in total:
			var t := a.length*k/(total-1.)
			a.position_track_insert_key(0,t,Vector3(f.get_float(),f.get_float(),f.get_float()))
			for i in noms.size():
				var q := Quaternion(f.get_float(),f.get_float(),f.get_float(),f.get_float())
				a.rotation_track_insert_key(i+1,t,q.normalized())
		collection.add_animation(nom,a)
	var etude := collection.get_animation_list().size()>40
	var destination := "res://corps/naturel/etude.res" if etude else "res://corps/naturel/prises.res"
	var erreur := ResourceSaver.save(collection,destination,ResourceSaver.FLAG_COMPRESS)
	print(collection.get_animation_list().size()," animations, ",error_string(erreur))
	quit(int(erreur!=OK))
