extends Node3D
## Calibrage de l'angle d'abduction des deux prises libres sur chaque
## patron, hors ligne. Aucun déplacement de main, le coude et toutes les
## articulations distales gardent exactement les clés du transfert.
const Personne := preload("res://corps/couture/personne.gd")
const Mesure := preload("res://foule/outils/mesure_tissu.gd")
const Bibliotheque := preload("res://corps/naturel/prises.res")
const NB := 25
var fichier := ConfigFile.new()

func _ready() -> void:
	examiner.call_deferred()

func examiner() -> void:
	var fait := {}
	var index := 0
	var depart := 0
	var fin := 25
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--de="): depart=arg.get_slice("=",1).to_int()
		if arg.begins_with("--a="): fin=arg.get_slice("=",1).to_int()
	var chemin := "res://corps/naturel/carrures.cfg"
	if FileAccess.file_exists(chemin): fichier.load(chemin)
	for i in Foule.RESERVE:
		var c := Personne.passant(i,Personne.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		var cle := str(c.get_meta(&"couture"))+("+" if c.get_meta(&"dessus")!="" else "")
		if fait.has(cle):
			c.free()
			continue
		fait[cle]=true
		index+=1
		if index<=depart or index>fin:
			c.free()
			continue
		add_child(c)
		c.arbre.active=false
		var s := c.squelette
		for n in s.get_children():
			if n is SkeletonModifier3D: n.active=false
		s.reset_bone_poses()
		var t := Mesure.new()
		t.preparer(s)
		var pans := s.get_node(^"Pans")
		c.set_meta(&"plan_rapproche",true)
		var lecteur := AnimationPlayer.new()
		c.add_child(lecteur)
		lecteur.add_animation_library(&"",Bibliotheque)
		lecteur.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		for clip in ["Idle_Loop","Idle_No_Loop"]:
			for miroir in ["","_M"]:
				var nom := str(clip,"_fort" if c.get_meta(&"personne")==&"porteur" else "",miroir)
				lecteur.play(nom)
				var courbe := PackedVector2Array()
				for k in range(NB+1):
					lecteur.seek(lecteur.current_animation_length*k/NB,true)
					pans._process_modification_with_delta(.22)
					var correction := Vector2.ZERO
					for j in 2:
						var sens := -1 if j==0 else 1
						var d := t.mesurer(s,sens,3)
						var angle := clampf((.0065-d)/.625,-.112,.16)
						var os := 9+j*24
						var original := s.get_bone_pose_rotation(os)
						s.set_bone_pose_rotation(os,Quaternion(Vector3.BACK,sens*angle)*original)
						var ecart := t.mesurer(s,sens,3)
						var gain := clampf((ecart-d)/angle,.4,.92) if absf(angle)>.002 else .62
						correction[j]=clampf(angle+(.0065-ecart)/gain,-.12,.166)
					courbe.append(correction)
				fichier.set_value(cle,nom,courbe)
		c.free()
		print("Coupe ",index," ",cle," à ",Time.get_ticks_msec())
		fichier.save(chemin)
	get_tree().quit()
