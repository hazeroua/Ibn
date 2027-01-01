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
	var chemin := "res://corps/naturel/paumes.cfg"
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
		var lecteur := AnimationPlayer.new()
		c.add_child(lecteur)
		lecteur.add_animation_library(&"",Bibliotheque)
		lecteur.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		for j in 2:
			var points := PackedVector3Array()
			for clip in ["Idle_Loop","Idle_Loop_M","Idle_No_Loop","Idle_No_Loop_M"]:
				lecteur.play(clip)
				for k in 6:
					lecteur.seek(lecteur.current_animation_length*k/6.,true)
					for h in t.plis.size():
						var o := t.peau.get_bind_bone(h)
						if o<0: o=s.find_bone(t.peau.get_bind_name(h))
						if o>=0: t.plis[h]=s.get_bone_global_pose(o)*t.peau.get_bind_pose(h)
					var main := s.get_bone_global_pose(12+24*j)
					var sens := 1. if j>0 else -1.
					for pente: float in [0.,.48]:
						var interieur := Vector3.ZERO
						var d := INF
						for id: int in t.paume[j]:
							var v := t._plier(id)
							if v.x*sens+pente*v.y<d:
								d=v.x*sens+pente*v.y
								interieur=v
						var p := main.affine_inverse()*interieur
						var nouveau := true
						for proche in points:
							if p.distance_to(proche)<.002: nouveau=false
						if nouveau: points.append(p)
			fichier.set_value(cle,"D" if j else "G",points)
		c.free()
		print("Coupe ",index," ",cle," à ",Time.get_ticks_msec())
	fichier.save(chemin)
	get_tree().quit()
