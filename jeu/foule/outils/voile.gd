extends RefCounted
## Calcul en lumière linéaire avant exposition. Même œil, même rayon
## horizontal au cœur du souk, sans franchir de bord ni d'oculus simulé.
## Les valeurs du mur et du vêtement sont des témoins, pas des pixels lus.
## Godot 4.8, scene_forward_clustered.glsl, lignes 1373–1413 et 2876–2911 :
## CUSTOM_FOG_USED remplace le prélèvement du volume par FOG. Après éclairage
## (ou directement sur ALBEDO pour lueur), L' = (1 - alpha) L + alpha teinte.
const TEMOINS := [0.18, 0.006, 0.0]

static func verifier(jeu: Node, motifs := PackedStringArray()) -> bool:
	var l := jeu.get_node("Lumiere") as Lumiere
	var cam := Camera3D.new()
	jeu.add_child(cam)
	var zone := Lumiere.LIEUX[0]
	cam.global_position = Vector3((zone[0]+zone[1])*0.5, Monde.SOL_TUNIS+1.6, zone[3]-5.0)
	cam.make_current()
	var qualite := Reglages.qualite
	Reglages.qualite = 2
	l._tout_refaire(11.0)
	var j := l.jour
	var h := cam.global_position.y
	var rho := l._air_commun.w
	var cosinus := Vector3.FORWARD.dot(Jour.direction_soleil(11.0))
	var fond := j.horizon.lerp(j.soleil, minf(j.halo,1.0)*pow(0.5+0.5*cosinus,j.exposant))
	print("Densité observée ",rho," attendue ",zone[6])
	var bon := is_equal_approx(rho, zone[6])
	if not bon:
		motifs.append("densité du souk %.6f au lieu de %.6f" % [rho,zone[6]])
	print("Voile à 11 h : mur / habit noir / lanterne éteinte. Luminances linéaires.")
	for d: float in [5,15,30,40,45]:
		var air := pow(d*j.brume/1000,1.35) * lerpf(0.5,1.0,exp(-h/260))
		air += j.nappe*(1.0-exp(-d/420))*exp(-h/17)
		var poussiere := rho*0.60*maxf(0,d-1.5)
		var ancien := 1.0-exp(-air)
		var commun := 1.0-exp(-air-poussiere)
		var teinte := fond.lerp(Color(0.92,0.68,0.4),poussiere/(air+poussiere))
		var avant := Vector3.ZERO
		var apres := Vector3.ZERO
		for i in 3:
			# Autrefois seuls les matériaux de la liste Ambiance.RUES
			# recevaient poussiere_souk et rais_simples.
			apres[i] = lerpf(TEMOINS[i],teinte.get_luminance(),commun)
			avant[i] = apres[i] if i == 0 else lerpf(TEMOINS[i],fond.get_luminance(),ancien)
		print("%d m, alpha avant %.5f/%.5f/%.5f, après %.5f pour tous, Y %s → %s" %
			[d,commun,ancien,ancien,commun,avant,apres])
		if apres.x!=avant.x or apres.y<=avant.y or apres.z<=avant.z:
			motifs.append("voile à %d m, luminances %s → %s" % [d,avant,apres])
			bon = false
	Reglages.qualite = 0
	l._tout_refaire(11.0)
	print("Rais simples ",l._air_commun.w," attendus ",-rho,". Voile commun ",bon)
	if not is_equal_approx(l._air_commun.w, -rho):
		motifs.append("densité des rais simples %.6f au lieu de %.6f" % [l._air_commun.w,-rho])
		bon = false
	Reglages.qualite = qualite
	cam.free()
	Monde.camera.make_current()
	l._tout_refaire(Heure.heure)
	return bon
