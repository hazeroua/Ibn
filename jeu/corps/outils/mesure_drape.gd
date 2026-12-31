extends Node
## node outils/godot.mjs script res://corps/outils/controle_drape.gd
## Contrôle les données et le solveur avant rendu. Un moteur sans fenêtre
## ne permet pas de vérifier les intersections des triangles après le nuanceur.

var _defauts := 0
var _penetre := 0.0
var _lectures := 0


## Godot restitue la pose du film après la notification du squelette.
## Mesurer les appuis corrigés pendant cette notification.
func _lire(c: CorpsAnime) -> void:
	var d := c._drape
	if d.neuf:
		return
	_lectures += 1
	var b := c.squelette.get_bone_global_pose(d._bassin).origin
	var g := c.squelette.get_bone_global_pose(d._pied_g).origin - b
	var p := c.squelette.get_bone_global_pose(d._pied_d).origin - b
	var gauche := c.squelette.get_bone_global_pose(d._genou_g).origin - b
	var droite := c.squelette.get_bone_global_pose(d._genou_d).origin - b
	for i in 8:
		var axe := d._axes[i]
		var contact := maxf(axe.dot(Vector2(g.x, g.z)), axe.dot(Vector2(p.x, p.z)))
		var genou := maxf(axe.dot(Vector2(gauche.x, gauche.z)), axe.dot(Vector2(droite.x, droite.z)))
		_penetre = maxf(_penetre, contact + 0.06 - d._rayons[i + 8])
		_penetre = maxf(_penetre, genou + 0.075 - d._rayons[i])


func _ready() -> void:
	_mesurer.call_deferred()


func _voir(bon: bool, texte: String) -> void:
	if not bon:
		_defauts += 1
		printerr("ERREUR ", texte)
	else:
		print(texte)


func _pieces(c: CorpsAnime) -> void:
	var surface := c.get_node(^"Squelette/Chair") as MeshInstance3D
	var t := surface.mesh.surface_get_arrays(0)
	var uv: PackedVector2Array = t[Mesh.ARRAY_TEX_UV]
	var patrons: PackedFloat32Array = t[Mesh.ARRAY_CUSTOM0]
	var libres := PackedInt32Array()
	libres.resize(11)
	for i in uv.size():
		var piece := roundi(uv[i].y)
		var poids := patrons[i * 4 + 3]
		if poids > 0.01:
			libres[piece] += 1
		elif poids < -0.01 and piece == 5:
			libres[0] += 1
	_voir(libres[1] > 0 and libres[2] > 0 and libres[5] > 0 and libres[7] > 0 and libres[0] > 0,
			"Sommets libres de robe, manches, manteau, turban, capuche : %d, %d, %d, %d, %d" % [libres[1], libres[2], libres[5], libres[7], libres[0]])


func _mesurer() -> void:
	Reglages.qualite = 2
	var c := (load("res://corps/corps_heros.tscn") as PackedScene).instantiate() as CorpsAnime
	add_child(c)
	_pieces(c)
	var d := c._drape
	var amplitude := 0.0
	var calme := 0.0
	var pan := 0.0
	var manche := 0.0
	c.squelette.skeleton_updated.connect(_lire.bind(c))
	var appui := 0.0
	var dt := 1.0 / 60.0
	var cam := Camera3D.new()
	add_child(cam)
	cam.make_current()
	var voisin := Corps.passant(39) as CorpsAnime
	add_child(voisin)
	var second := Corps.passant(40, {"profil": voisin.get_meta(&"personne")}) as CorpsAnime
	second.echelle = voisin.echelle
	second.longueur = voisin.longueur
	add_child(second)
	var decalage := 0.0
	var pied := voisin.squelette.find_bone("piedG")
	var loin := false
	for k in 540:
		var v := 1.4 if k < 120 else (5.4 if k < 240 else 0.0)
		if k >= 240 and k < 270:
			c.rotate_y(PI / 30.0)
		c.position.z -= v * dt
		c.animer(Vector3.FORWARD * v, true, dt)
		# Changement de niveau, puis retour avec les brins réinitialisés.
		cam.position.z = 34.0 if k >= 120 and k < 360 else 1.0
		var promenade := Vector3.FORWARD * 1.32 if k < 120 else Vector3.ZERO
		voisin.position += promenade * dt
		second.position += promenade * dt
		voisin.animer(promenade, true, dt)
		second.animer(promenade, true, dt)
		if k > 30 and k < 120:
			var ecart := voisin.squelette.get_bone_global_pose(pied).origin - second.squelette.get_bone_global_pose(pied).origin
			decalage = maxf(decalage, absf(ecart.z))
		if k == 360:
			second.vente_assise = true
			second.poser(&"assis")
		await get_tree().physics_frame
		if k == 300:
			loin = voisin._niveau > 0 and voisin._drape._part == 0.0
		if k < 20:
			continue
		for i in 8:
			var r := d._rayons[i + 8]
			if k < 240:
				amplitude = maxf(amplitude, absf(r - d.OURLET))
				manche = maxf(manche, d._ecart[0].length())
				pan = maxf(pan, d._ecart[3].length())
			if k > 420:
				calme = maxf(calme, absf(r - d.OURLET))
				appui = maxf(appui, absf(c._pieds.poids.x))
	_voir(amplitude > 0.06 and calme < 0.04, "Ouverture maximale %.1f cm, puis %.1f cm au repos" % [amplitude * 100.0, calme * 100.0])
	_voir(manche > 0.003 and pan > 0.003, "Manche %.1f cm, pan %.1f cm" % [manche * 100.0, pan * 100.0])
	_voir(_lectures > 500 and _penetre < 0.001, "Pénétration genoux et chevilles dans les couronnes %.2f cm sur %d poses" % [100.0 * _penetre, _lectures])
	_voir(appui > 0.01, "Transfert de poids %.1f cm" % (100.0 * appui))
	_voir(loin and voisin._drape._part > 0.99, "Relais du nuanceur et retour aux ressorts")
	_voir(decalage > 0.04, "Deux voisins à foulée et vitesse égales : déphasage du pied %.1f cm" % (decalage * 100.0))
	get_tree().quit(1 if _defauts else 0)
