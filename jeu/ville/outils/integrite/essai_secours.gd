extends Node3D
## Décor physique isolé. Ne jamais lire ni écrire le signet de la partie.
const SIGNET := "res://ville/.banc/essai_signet.cfg"
const MARQUE := preload("res://ecrans/marque.gd")
var h: Heros
var erreurs := 0


func verifier(ok: bool, texte: String) -> void:
	if not ok:
		erreurs += 1
		push_error(texte)
	else:
		print("oui, ",texte)


func obstacle(p: Vector3, taille: Vector3, foule := false) -> PhysicsBody3D:
	var corps: PhysicsBody3D = CharacterBody3D.new() if foule else StaticBody3D.new()
	corps.collision_layer = Monde.COUCHE_PASSANTS if foule else Monde.COUCHE_DECOR
	corps.collision_mask = 0
	var c := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size = taille
	c.shape = b
	corps.add_child(c)
	corps.position = p
	add_child(corps)
	return corps


func efforts(p: Vector3, sens: Vector3, secondes: int, sauter := false) -> bool:
	h.position = p+Vector3.UP*.02
	h.secours.effort = 0
	h.secours.depart = p
	h.velocity = Vector3.DOWN*2
	h.move_and_slide()
	for i in secondes*60:
		if sauter and i%66==2:
			Input.action_press(&"sauter")
			h.velocity.y = Heros.SAUT
		elif sauter:
			Input.action_release(&"sauter")
		h.velocity.x = sens.x*Heros.MARCHE
		h.velocity.z = sens.z*Heros.MARCHE
		h.velocity.y -= h._gravite/60
		h.move_and_slide()
		h.secours.suivre(h,sens,1.0/60)
		if h.secours.fondu>0:
			Input.action_release(&"sauter")
			return true
	return false


func _ready() -> void:
	var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(get_meta(&"lieu")))
	var rue := Vector3(lieu.rue[0],lieu.rue[1],lieu.rue[2])
	var p := Vector3(lieu.ancien_signet[0],lieu.ancien_signet[1],lieu.ancien_signet[2])
	h = (load("res://heros/heros.tscn") as PackedScene).instantiate()
	add_child(h)
	h.set_physics_process(false)
	h.camera.set_process(false)
	h.camera.set_physics_process(false)
	verifier(h.secours.sur(rue) and not h.secours.sur(p),"point dans la rue et ancien creux reconnus")
	obstacle(rue-Vector3.UP*.1,Vector3(32,.2,32))
	obstacle(p-Vector3.UP*.1,Vector3(8,.2,8))
	obstacle(p+Vector3(.51,1.5,0),Vector3(.12,3,3))
	await get_tree().physics_frame
	await get_tree().physics_frame
	verifier(not efforts(rue,Vector3.RIGHT,6) and h.position.distance_to(rue)>1,"marche libre en rue")
	verifier(not efforts(rue,Vector3.ZERO,1) and h.is_on_floor(),"appui de départ")
	var dernier := h.secours.dernier
	verifier(not efforts(p,Vector3.RIGHT,6) and h.is_on_floor() and h.is_on_wall(),"mur ordinaire, même hors des cases sûres")
	verifier(not efforts(p,Vector3.RIGHT,6,true) and h.is_on_wall(),"même mur avec sauts répétés")
	for sens: Vector3 in [Vector3.LEFT,Vector3.FORWARD,Vector3.BACK]:
		obstacle(p+Vector3.UP*1.5+sens*.51,Vector3(.12,3,3) if sens.x else Vector3(3,3,.12))
	var passant := obstacle(p+Vector3(.66,.9,0),Vector3(.26,1.8,.4),true)
	await get_tree().physics_frame
	verifier(not efforts(p,Vector3.RIGHT,6),"présence d'un passant dans l'impasse")
	passant.free()
	await get_tree().physics_frame
	verifier(not efforts(p,Vector3.ZERO,6),"pause dans l'impasse")
	var marque := MARQUE.new()
	var lieux: Dictionary[StringName,bool] = {}
	marque.garder(h,lieux,Vector2.INF,SIGNET)
	var f := ConfigFile.new()
	verifier(f.load(SIGNET)==OK and (f.get_value("voyage","position") as Vector3).is_equal_approx(dernier),"signet resté au dernier appui sûr")
	f.set_value("voyage","position",p)
	f.save(SIGNET)
	marque.lire(SIGNET)
	verifier(marque.existe and marque.position!=p and h.secours.sur(marque.position),"ancien signet corrigé "+str(p)+" vers "+str(marque.position))
	verifier(efforts(p,Vector3.RIGHT,7,true),"efforts et sauts dans le creux fermé")
	for i in 30:
		h.secours.suivre(h,Vector3.ZERO,1.0/60)
	verifier(h.position.distance_to(dernier)<.1 and not h.secours.voile.visible,"retour et fin du fondu")
	verifier(efforts(p,Vector3.ZERO,7,true),"sauts répétés seuls dans le creux")
	for i in 30:
		h.secours.suivre(h,Vector3.ZERO,1.0/60)
	# Rejouer Continuer, cette fois contre les vrais volumes de la ville.
	for objet in get_children():
		if objet is StaticBody3D:
			objet.free()
	var ville := (load(lieu.scene) as PackedScene).instantiate()
	add_child(ville)
	await get_tree().physics_frame
	await get_tree().physics_frame
	h.placer(marque.position,marque.angle)
	for i in 30:
		h.velocity = Vector3.DOWN*1.5
		h.move_and_slide()
	var reprise := h.position
	verifier(h.is_on_floor() and h.secours.sur(reprise) and reprise.distance_to(marque.position)<.2,"reprise sur le vrai sol "+str(reprise))
	var sortie := false
	for i in 16:
		var axe := Vector3.RIGHT.rotated(Vector3.UP,i*TAU/16)
		if h.test_move(h.global_transform.translated(Vector3.UP*.1),axe*1.05):
			continue
		h.placer(reprise,atan2(-axe.x,-axe.z))
		Input.action_press(&"avancer")
		for k in 60:
			h._marcher(1.0/60)
		Input.action_release(&"avancer")
		if Vector2(h.position.x-reprise.x,h.position.z-reprise.z).length()>=1.0:
			sortie = true
			break
		h.placer(reprise)
	verifier(sortie,"sortie à pied d’au moins un mètre après Continuer")
	if erreurs==0:
		print("Secours validé")
	get_tree().quit(1 if erreurs else 0)
