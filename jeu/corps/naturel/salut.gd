extends RefCounted
## Les deux contacts ont été ajustés sur le vêtement hors ligne.
## Pendant le jeu, lire les rotations et fondre avec les pistes du rite.
static var tables: Dictionary[int,ConfigFile]={}
var cle := ""
var poids := 0.

func appliquer(c: CorpsAnime,niveau: int) -> void:
	poids=0.
	if c.pose!=&"priere": return
	var s := c.squelette
	var bassin := s.get_bone_global_pose(1)
	var h := bassin.origin.y
	var assis := h<.4
	if assis:
		poids=(1.-smoothstep(.247,.323,h))*smoothstep(.48,.74,s.get_bone_global_pose(5).origin.y)
	else:
		poids=smoothstep(.78,.89,h)*smoothstep(.45,1.15,-bassin.basis.get_euler().x)
	if poids<=0.: return
	# La simplification change la surface des genoux et des doigts.
	# La clef suit le maillage de l'habit, indépendant de la cadence des os.
	if not tables.has(niveau):
		var fichier := ConfigFile.new()
		var suffixe := str(niveau) if niveau>0 else ""
		if fichier.load("res://corps/naturel/salut"+suffixe+".cfg")!=OK: return
		tables[niveau]=fichier
	var table := tables[niveau]
	if cle.is_empty():
		cle=str(c.get_meta(&"couture",""))+("+" if c.get_meta(&"dessus","")!="" else "")
		if not table.has_section(cle): cle=cle.trim_suffix("+")
		if not table.has_section(cle): cle="forgeron"
	for i in 2:
		var poses: Array=table.get_value(cle,str(int(assis),i))
		for k in poses.size():
			var j := 9+24*i+k if k<19 else 65+2*i+k-19
			s.set_bone_pose_rotation(j,s.get_bone_pose_rotation(j).slerp(poses[k],poids))