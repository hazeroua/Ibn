extends RefCounted
## Les repères ne verrouillent pas le trajet. On peut couper et retrouver
## le chemin plus loin. La porte elle-même décide du passage.
var points := PackedVector3Array()
var prochain := 0
var r: Node
var lu := ""
var h: Heros
var dernier := Vector3.ZERO

func construire(recit: Node, reprise: bool) -> void:
	r = recit
	h = r.h
	var t: Dictionary = r.lieux.ville.matin
	points.clear()
	prochain = 0
	lu = ""
	match r.id:
		"m2_matin":
			_ajouter(t.vers_cour)
			_ajouter(t.vers_nattes)
		"m2_lecon": _ajouter(t.vers_nattes)
		"m2_conteur": _ajouter(t.vers_conteur)
		"m2_envoi": _ajouter(t.vers_maitre)
		"m2_barq":
			if reprise:
				_ajouter(t.vers_maitre)
			_ajouter(t.vers_barq)
		"m2_porte": _ajouter(t.vers_porte)
	if r.id=="m2_matin" or r.id=="m2_lecon":
		points.append(r.lieux.points.lecon_place)
	_rejoindre()
	if reprise or r.id=="m2_matin":
		var d := h.global_position-cible()
		if r.id=="m2_porte" or r.id=="m2_barq" and proche_barq():
			d = h.global_position-Monde.barq.global_position
		h.camera.rejoindre(atan2(d.x,d.z))

func _ajouter(route: Array) -> void:
	for q: Array in route:
		points.append(Vector3(q[0],Monde.SOL_TUNIS,q[1]))

func _rejoindre() -> void:
	var d := INF
	var p := h.global_position
	for i in range(1,points.size()):
		var q := Geometry3D.get_closest_point_to_segment(p,points[i-1],points[i])
		var distance := q.distance_squared_to(p)
		if distance<d:
			d = distance
			prochain = i if not i==1 or (q-points[0]).length()>.2 else 0
	if prochain==1 and h.global_position.distance_to(points[0])>5 and d>36:
		prochain = 0
	dernier = p

func proche_barq() -> bool:
	return Monde.barq!=null and h.global_position.distance_squared_to(Monde.barq.global_position)<144

func cible() -> Vector3:
	var p := h.global_position
	var en_selle := h.etat==Heros.Etat.EN_SELLE
	if Monde.barq and not en_selle and (r.id=="m2_porte" or r.id=="m2_barq" and (proche_barq() or Monde.barq.global_position.distance_squared_to(r.lieux.points.barq_attache)>9)):
		return Monde.barq.global_position+Vector3.UP*1.72
	var dernier_indice := points.size()-1
	if p.distance_squared_to(dernier)>100:
		_rejoindre()
	for i in range(dernier_indice,prochain,-1):
		if p.distance_squared_to(points[i])<9:
			prochain = i
			break
	var rayon := 2.45 if en_selle else 1.18
	while prochain<dernier_indice and Vector2(p.x-points[prochain].x,p.z-points[prochain].z).length()<rayon:
		prochain += 1
	var q := points[prochain]
	if prochain==dernier_indice and r.etape.has("pnj"):
		return r.lieux.points["conteur" if r.id=="m2_conteur" else "abd_salam"]+Vector3.UP*2.08
	return q+Vector3.UP*(2.3 if en_selle else (.35 if prochain==dernier_indice else 1.3))

func invite(texte: String) -> void:
	if texte==lu:
		return
	lu = texte
	r.ecran.invite(texte)

func indiquer(p: Vector3,alerte: float) -> void:
	var fleur: Sprite2D = r.ecran.repere
	var vue := h.camera
	if not vue.current:
		fleur.hide()
		return
	var taille := vue.get_viewport().get_visible_rect().size
	var local := vue.to_local(p)
	var point := taille*Vector2(.5,.4)
	if local.z<-.1:
		point = vue.unproject_position(p)
	else:
		point.x = 0 if local.x<0 else taille.x
	fleur.position = point.clamp(taille*Vector2(.055,.185),taille*Vector2(.945,.692))
	fleur.modulate = Color.WHITE.lerp(Color(1,.27,.12),alerte)
	fleur.scale = r.ecran.encre.scale*(.325+.15*alerte)
	fleur.show()
