extends RefCounted
## Le même CharacterBody, la même entrée et la même accélération que pendant le jeu.
func essayer(parent: Node3D, vols: Array) -> Array:
	var h := (load("res://heros/heros.tscn") as PackedScene).instantiate() as Heros
	parent.add_child(h)
	h.franchissement = not ("--avant" in OS.get_cmdline_user_args())
	h.set_physics_process(false)
	h.camera.set_physics_process(false)
	h.camera.set_process(false)
	# Le corps et ses contacts restent actifs, sans dépense de rendu entre les pas.
	var dt := parent.get_physics_process_delta_time()
	var erreurs := []
	Input.action_press(&"avancer")
	for v: Dictionary in vols:
		for sens: int in [1,-1]:
			var axe := Vector3(v.u,0,v.v)
			var longueur: float = v.g*v.n
			var pied := Vector3(v.x,v.y,v.z)
			var d := axe*sens
			var approche := float(v.get("approche",0.7))
			var arrivee := float(v.get("arrivee",0.45))
			var bas := pied-axe*approche
			var haut := pied+axe*(longueur+arrivee)+Vector3.UP*float(v.h)
			var but := haut if sens>0 else bas
			# Une prise amorcée sur le passage précédent visait encore
			# l'ancien toit après téléportation sur une autre volée.
			h.escalade.effacer()
			h._rebord = false
			h.global_position = (bas if sens>0 else haut)+Vector3.UP*0.06
			h.rotation.y = atan2(-d.x,-d.z)
			h.camera.lacet = h.rotation.y
			h.velocity = Vector3.ZERO
			var arret := 0.0
			var passe := false
			for k in ceili((longueur+approche+arrivee+3.0)/dt):
				var avant := h.position
				h._marcher(dt)
				var avance := (h.position-avant).dot(d)
				# La première partie d'un franchissement est verticale.
				# Conserver les mêmes critères d'arrivée et le délai global.
				var monte := h.escalade.actif and h.position.y-avant.y>.08*dt
				arret = arret+dt if avance<0.08*dt and not monte else 0.0
				if arret>0.32 or absf((h.position-pied).dot(axe.cross(Vector3.UP)))>float(v.l)*0.5:
					break
				if (but-h.position).dot(d)<0.05 and absf(h.position.y-but.y)<0.18 and h.is_on_floor():
					passe = true
					break
				if (but-h.position).dot(d)<-0.4:
					break
			if not passe:
				if erreurs.size()<4:
					var essai := KinematicCollision3D.new()
					var sonde := h.global_transform.translated(Vector3.UP*.46)
					var verticale := h.test_move(h.global_transform,Vector3.UP*.46,essai)
					var front := h.test_move(sonde,d*.18,essai)
					var descend := h.test_move(sonde.translated(d*.18),Vector3.DOWN*.46,essai)
					print(v.i," au sol ",h.is_on_floor()," mur ",h.is_on_wall()," rebord ",h._rebord," vitesse ",h.velocity," haut ",verticale," front ",front," bas ",descend," ",essai.get_travel()," ",essai.get_normal() if descend else Vector3.ZERO)
				erreurs.append([v.i,sens,h.position.x,h.position.y,h.position.z])
	Input.action_release(&"avancer")
	h.free()
	return erreurs

