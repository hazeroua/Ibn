extends "res://foule/outils/visite.gd"
## node outils/godot.mjs lancer res://foule/outils/essai_allures.tscn 90
## Toutes les réserves actives aux six points de contrôle de vie.cfg.
## Contrôle court : une observation continue > 20 s par heure, plus cinq
## traversées. --complet ou --heure=9/13/17 : 22 s par halte.
const SITES := ["place","souk","ruelle","maison","traverse","village"]
const Etat := PassantFoule.Etat
const HAUT := [&"jarre",&"ballot",&"pain",&"sac",&"fagot",&"enfant",&"panier"]
const HZ := 12
var actif := false
var site := ""
var fiches := {}
var couts := PackedInt32Array()
var caps := 0
var mains := 0
var appuis := 0
var derapes := 0
var pire := 0.
var echos := 0
var sans_raison := 0
var visites := 0
var neutres := 0
var secondes := 0.
var record := 0.
var causes := {}
var temp := 0
var pied := Vector2i()

class Suivi:
	var avant := Vector3.INF
	var angle := 0.
	var cote := 0.
	var lateral := 0.
	var rate := false
	var main := 0.
	var repos := 0.
	var vide := 0.
	var dernier := -100
	var compte := false
	var vu := false
	var nu := false
	var position := [Vector3.INF,Vector3.INF]
	var leve := false
	var ancre := [Vector3.INF,Vector3.INF]
	var semelle := [-1,-1]
	var pose := [Vector4.ZERO, Vector4.ZERO]

func _ready() -> void:
	# Le lanceur borne aussi le nombre d'images simulées à 30 images/s.
	# Regrouper les pas du parcours court en conservant exactement dt = 1/12.
	var args := " ".join(OS.get_cmdline_user_args())
	var facteur := 1 if "--complet" in args or "--heure=" in args else 4
	Engine.time_scale = facteur
	Engine.physics_ticks_per_second = HZ*facteur
	_mesurer.call_deferred()

func pas(n: int) -> void:
	# Les délais d'installation de la visite sont exprimés en temps de jeu.
	await super.pas(roundi(n/Engine.time_scale))

func _mesurer() -> void:
	await ouvrir()
	for n in jeu.get_children():
		if n!=foule and n!=Monde.heros and n!=Monde.barq:
			n.set_process(false)
			n.set_physics_process(false)
	for p in foule.gens:
		var s := p.corps.squelette
		pied = Vector2i(s.find_bone("piedG"),s.find_bone("piedD"))
		s.skeleton_updated.connect(_lire.bind(p))
	var args := " ".join(OS.get_cmdline_user_args())
	for h in [9,13,17]:
		if "--heure=" in args and not "--heure=%d"%h in args:
			continue
		for lieu in SITES:
			site = lieu
			await installer(lieu,h)
			var n := visites
			var a := neutres
			var d := secondes
			var b := caps
			var m := mains
			for p in foule.gens:
				fiches[p] = Suivi.new()
			actif = true
			var long: bool = lieu==({9:"ruelle",13:"village",17:"place"})[h]
			var duree := 22 if long or "--heure=" in args or "--complet" in args else 5
			for i in HZ*duree:
				await get_tree().physics_frame
				temp += 1
				couts.append(foule.cout_us)
				for p in foule.gens:
					if p.visible and not p.protege():
						_relever(p,fiches[p])
					else:
						var suivi: Suivi = fiches[p]
						if suivi.vu:
							fiches[p] = Suivi.new()
			actif = false
			print("SITE ",h," ",lieu," vus ",visites-n," neutres ",neutres-a," secondes ",snappedf(secondes-d,.01)," caps ",caps-b," mains ",mains-m)
	couts.sort()
	print("BILAN ",visites," présences, caps ",caps,", mains ",mains," ",causes,", appuis ",appuis," glissades ",derapes," pire mm ",pire*1000)
	print("BILAN neutres ",neutres," cumul ",secondes," max ",record," sans raison ",sans_raison," échos ",echos," CPU médian µs ",couts[couts.size()>>1])
	var ok := visites>0 and appuis>0 and caps+mains+derapes+neutres+sans_raison+echos==0
	print("VERDICT allures ","OK" if ok else "ÉCHEC")
	get_tree().quit(int(not ok))

func _lire(p: PassantFoule) -> void:
	if not actif or not p.visible or p.protege():
		return
	var c := p.corps
	var s := c.squelette
	var fiche: Suivi = fiches[p]
	fiche.dernier = temp
	fiche.nu = true
	fiche.leve = false
	for i in 2:
		var bras := p.geste.fixe if not i else p.geste.libre
		var coude := s.get_bone_global_pose(bras.avant).origin
		var main := s.get_bone_global_pose(bras.main).origin
		var epaule := s.get_bone_global_pose(bras.bras).origin
		# Un bras pendant peut être animé. Détecter l'immobilité dans
		# le repère du corps, même si le passant tourne sur place.
		if main.distance_squared_to(fiche.position[i])>.005*.005:
			fiche.nu=false
			fiche.position[i]=main
		var charge: bool = p.geste._objet.is_visible_in_tree() and p.geste._objet.mesh and p.geste._charge in HAUT
		if main.y>coude.y+.005 and not (charge and (not i or p.geste._deux)):
			fiche.leve = true
		if epaule.y-main.y < (bras._a+bras._b)*.88:
			fiche.nu = false
		if not c._pieds.active or c._pied<.999 or not c._pieds._pose[i]:
			fiche.semelle[i] = -1
			continue
		var t := s.global_transform*s.get_bone_global_pose(pied[i])
		var a := t*PiedsAuSol.TALON
		var b := t*PiedsAuSol.PLANTE
		var q := a if a.y<b.y else b
		var point := int(b.y<=a.y)
		if fiche.semelle[i]!=point:
			fiche.semelle[i] = point
			fiche.ancre[i] = q
			fiche.pose[i] = Vector4(temp,c._cycle,(t.origin-s.to_global(c._pieds._buts[i])).length(),c._pieds._tour)
			appuis += 1
		else:
			var glisse := ((q-Vector3(fiche.ancre[i]))*Vector3(1,0,1)).length()
			pire = maxf(pire,glisse)
			if glisse>.02:
				derapes += 1
				if derapes<=10:
					print("Ancre ",fiche.ancre[i]," (temps, phase, manque, tour) ",fiche.pose[i]," fin ",temp," tour ",c._pieds._tour," pied ",i," pivot ",point," verrou ",c._pieds._ancre[i]," contact ",q)
					print("Glisse ",site," ",p.numero," ",p.corps.pose," ",glisse," v ",c._vitesse," manque ",(t.origin-s.to_global(c._pieds._buts[i])).length()," hors sol ",q.y-p.position.y," appui ",c._pieds._pas," phase ",c._cycle," écart ",c._pieds._ecart[i].length())
				fiche.semelle[i] = -1

func _relever(p: PassantFoule, a: Suivi) -> void:
	if not a.vu:
		a.vu = true
		visites += 1
		a.avant = p.position
		a.angle = p.rotation.y
	var dt := 1./HZ
	var v := (p.position-a.avant)*Vector3(1,0,1)
	var virage := absf(angle_difference(a.angle,p.rotation.y))>.025
	a.angle = p.rotation.y
	a.avant = p.position
	var marche := v.length()>.12*dt
	var g := p.geste
	var objet := g._objet.is_visible_in_tree() and g._objet.mesh!=null
	var heurt := p.corps.equilibre._impact>0 or p.corps.equilibre._reprise>0
	var mauvais := marche and not heurt and v.normalized().dot(-p.global_basis.z)<cos(deg_to_rad(25 if virage else 15))
	var court: bool = p.get("pas_lateral") if "pas_lateral" in p else false
	a.cote = a.cote+dt if court else 0.
	a.lateral = a.lateral+v.length() if court else 0.
	var faute := a.cote>=.6 or a.lateral>=.4 or (mauvais and not court)
	if faute and not a.rate:
		caps += 1
		if caps<=4:
			print("Cap ",site," ",p.numero," ",rad_to_deg(v.angle_to(-p.global_basis.z)),"° ",p.etat," écart ",a.cote," ",a.lateral," vitesse ",v.length()/dt," geste ",g.nom," delta ",v," vitesse ",p.velocity," chute ",p.corps.equilibre._impact," retard ",p._retard," écoulé ",foule._ecoules[p.numero]," fuite ",p._fuite_reste," distance ",p.corps.distance)
	a.rate = faute
	var recent := temp-a.dernier<=6
	var haut := recent and a.leve and marche and not heurt
	a.main = a.main+dt if haut else 0.
	if a.main>1.001 and a.main-dt<=1.001:
		mains += 1
		var cle := str(g._charge,"/",g.nom,"/",p.corps.pose)
		causes[cle] = causes.get(cle,0)+1
		if mains<8:
			print("Main ",p.profil," ",site," ",p.numero," ",cle," objet ",objet)
	var attend := not marche and not heurt and not p.assis and not objet and not g.importance
	var attitude := int(g.get("attitude")) if "attitude" in g else -1
	var neutre := attend and a.nu and recent
	a.repos = a.repos+dt if neutre else 0.
	a.vide = a.vide+dt if attend and attitude<0 else 0.
	if a.vide>20.001 and a.vide-dt<=20.001:
		sans_raison += 1
	if a.repos>1.001:
		if not a.compte:
			a.compte = true
			neutres += 1
			print("Neutre ",site," ",p.numero," ",p.profil," pose ",p.corps.pose," état ",p.etat," geste ",g.nom," distance ",p.corps.distance," tâche ",p.lien.tache!=null," coincé ",p._coince)
		secondes += a.repos if a.repos-dt<=1.001 else dt
		record = maxf(record,a.repos)
	if attend and attitude>=0:
		for voisin in foule.gens:
			if voisin==p:
				break
			if voisin.visible and voisin.position.distance_squared_to(p.position)<16 and voisin.geste.get("attitude")==attitude:
				echos += 1
				if echos<=4:
					print("Posture ",attitude," ",site," à ",Heure.heure," h, ",p.numero," et ",voisin.numero," états ",p.etat,"/",voisin.etat," à ",p.position.distance_to(voisin.position)," m")
