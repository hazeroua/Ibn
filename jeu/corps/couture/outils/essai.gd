extends Node3D
const Fabrique := preload("res://corps/couture/personne.gd")
const Tirage := preload("res://corps/couture/outils/epreuve.gd")
const DT := 1.0/30.0
var dossier := OS.get_environment("VUES")

func _ready() -> void:
	if dossier.is_empty():
		dossier=ProjectSettings.globalize_path("res://../.moteur/revue/couture")
	if DirAccess.make_dir_recursive_absolute(dossier)!=OK:
		get_tree().quit(1)
		return
	examiner.call_deferred()

func examiner() -> void:
	var cam := Camera3D.new()
	add_child(cam)
	var tirage := Tirage.new()
	for nom: String in ["marchand","porteuse"]:
		if not ResourceLoader.exists("res://corps/couture/"+nom+".res"):
			continue
		if OS.get_cmdline_user_args().has("--marchand") and nom!="marchand":
			continue
		if OS.get_cmdline_user_args().has("--porteuse") and nom!="porteuse":
			continue
		var c := Fabrique.creer(nom)
		c.phase=.62
		c._manuel=true
		c.echelle=1
		c.rotation.y=PI
		add_child(c)
		var s := c.squelette
		var m := s.get_node(^"Habit") as MeshInstance3D
		await get_tree().process_frame
		for test in [["face",0,.89,1.94],["profil",90,.89,1.94],["dos",180,.89,1.94],
				["col",22,1.392,.62],["marche",78,.89,1.94],["tour",10,.89,1.94],
				["banc",10,.7,1.69],["banc_profil",84,.7,1.69],
				["assis",23,.49,1.43],["sol_profil",84,.49,1.43],
				["bas",15,.64,1.83],["bas_profil",84,.64,1.83],
				["moyen",0,.89,1.94],["loin",0,.89,1.94],["fond",0,.89,1.94]]:
			var vue: String = test[0]
			var au_sol := vue in ["assis","sol_profil"]
			var siege := vue in ["banc","banc_profil"]
			var vise := Vector3(0,test[2],.155 if au_sol or siege else 0.0)
			var recul: float = {"moyen":9.0,"loin":17.0,"fond":29.0}.get(vue,2.4)
			cam.size=test[3]
			cam.look_at_from_position(vise+Vector3(0,.35,recul).rotated(Vector3.UP,deg_to_rad(test[1])),vise)
			c.set_meta(&"accroupi",vue in ["bas","bas_profil"])
			c.position=Vector3.ZERO
			c.poser(&"assis_siege" if siege else (&"assis" if au_sol else &"debout"))
			var duree := 40 if vue=="marche" else (38 if vue not in ["profil","dos","col"] else 1)
			for j in duree:
				if vue=="marche":
					c.position.z=-(duree-1-j)*1.27*DT
				if vue=="tour":
					c.rotation.y+=PI/38
				else:
					c.rotation.y=PI
				c.animer(Vector3.FORWARD*(1.27 if vue=="marche" else 0.0),true,DT)
			var pose := []
			tirage.preparer_atelier(cam,vise)
			s.skeleton_updated.connect(tirage._lier.bind(s,m.skin,pose),CONNECT_ONE_SHOT)
			s.advance(DT)
			await get_tree().process_frame
			await get_tree().process_frame
			tirage.cousu(c,pose)
			tirage.image.save_jpg(dossier.path_join(nom+"-jeu-"+vue+".jpg"),.96)
			print(vue," ",m.mesh.surface_get_array_index_len(0)/3," triangles, appui ",snappedf(m.get_blend_shape_value(0)+m.get_blend_shape_value(1)+m.get_blend_shape_value(2),.001))
		c.queue_free()
		await get_tree().process_frame
	get_tree().quit()
