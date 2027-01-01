extends EssaiBase
## Caméra du jeu active pendant tout le trajet. Aucune intervention sur son recul.
const Tour := preload("res://essais/tournee.gd")
var h: Heros
var s: Skeleton3D
var precedent := INF
var cran := 0.0
var marche := false
var ecart := 0.0
var echantillons := 0
var bassin := 0
var pieds := PackedInt32Array()
var mains := PackedInt32Array()
var repos := INF
var detail := "--detail" in OS.get_cmdline_user_args()

func _derouler() -> void:
	add_child(preload("res://ville/ville.tscn").instantiate())
	h = preload("res://heros/heros.tscn").instantiate()
	add_child(h)
	h.camera.make_current()
	s = h.corps.squelette
	bassin = s.find_bone("bassin")
	for c: String in ["G","D"]:
		pieds.append(s.find_bone("pied"+c))
		mains.append(s.find_bone("main"+c))
	s.skeleton_updated.connect(_relever)
	await pas(12)
	await _trajet(Tour.PATIO,0,false)
	await _trajet(Tour.RUE,PI/2,true)
	h.placer(Tour.RUE,PI/2)
	await pas(18)
	Input.action_press(&"courir")
	Input.action_press(&"avancer")
	await pas(42)
	get_tree().paused = true
	await get_tree().process_frame
	await get_tree().process_frame
	voir("mains au repos",repos<1.08,repos)
	get_tree().paused = false
	lacher()
	finir()

func _relever() -> void:
	if get_tree().paused:
		repos = maxf(s.get_bone_global_pose(mains[0]).origin.y,s.get_bone_global_pose(mains[1]).origin.y)
	if not marche: return
	var y := (s.global_transform*s.get_bone_global_pose(bassin)).origin.y
	if precedent!=INF: cran = maxf(cran,absf(y-precedent))
	precedent = y
	var c := h.corps as CorpsAnime
	for i in 2:
		if not c._pieds._marche[i] or not c._pieds._pose[i]: continue
		var pied := s.global_transform*s.get_bone_global_pose(pieds[i])
		var bas := minf((pied*PiedsAuSol.TALON).y,(pied*PiedsAuSol.PLANTE).y)
		if detail:
			print(i," cible ",snappedf(c._pieds._point[i].y,.001)," plante ",snappedf(bas,.001)," but ",snappedf((s.global_transform*c._pieds._buts[i]).y,.001)," hanche ",snappedf(y,.001)," sol ",snappedf(h.position.y,.001)," point ",snappedf(c._pieds._point[i].z,.001)," pied ",snappedf(pied.origin.z,.001))
		ecart = maxf(ecart,absf(bas-c._pieds._point[i].y))
		echantillons += 1

func _trajet(p: Vector3, angle: float, saut: bool) -> void:
	h.placer(p,angle)
	await pas(12)
	var min_recul := INF
	var fondu := 0.0
	var visibles := 0
	var haut := h.position.y
	var precedent_sol := haut
	var maxi := 0.0
	marche = not saut
	Input.action_press(&"avancer")
	if saut: Input.action_press(&"sauter")
	for i in (65 if saut else 68):
		await pas(1)
		if i==1: Input.action_release(&"sauter")
		fondu = maxf(fondu,h.camera._fondu)
		min_recul = minf(min_recul,h.camera._recul)
		if h.camera._fondu>.001 and h.camera._fondu<.999: visibles += 1
		maxi = maxf(maxi,absf(h.position.y-precedent_sol))
		precedent_sol = h.position.y
		haut = maxf(haut,h.position.y)
	lacher()
	marche = false
	print("Caméra ", "saut" if saut else "escalier"," recul min ",min_recul," fondu max ",fondu," pas translucides ",visibles)
	voir("suivi réel",h.camera.current and haut-p.y>.55 and visibles==0,h.position)
	if not saut:
		print("Cran capsule ",maxi," bassin ",cran," pied ",ecart," sur ",echantillons," appuis échantillonnés")
		voir("amorti du bassin et hauteur sous le pied",echantillons>10 and cran<.05 and ecart<.04,Vector2(cran,ecart))
