extends "res://foule/outils/visite.gd"
## node outils/godot.mjs lancer res://foule/outils/essai_vie.tscn 120
## Relevé complet avec --mesures, ou par tranche avec --heure=9 etc.
## Chaque demi-seconde, dans les 22 m. Charge = marche avec marchandise.
## Travail = geste manuel en cours. Les intervalles sont censurés aux bords.
const TRAVAUX := [&"puiser",&"marteler",&"petrir",&"balayer",&"peser",&"plier",&"tisser",&"charger",&"aider",&"ranger",&"nettoyer",&"payer"]
const Vie := preload("res://foule/activites.gd")
const SITES := ["place", "souk", "ruelle", "maison", "traverse", "village"]
var total := PackedInt32Array([0,0,0,0,0,0,0,0])
var couts := PackedInt32Array()
var pic := Vector2i.ZERO
var echos := 0
var doublons := 0
var maximum := 0.0
var absences := 0
var mesures := false
var saboter := false
var durees := {}
var positions := {}

func _ready() -> void:
	_mesurer.call_deferred()

func _mesurer() -> void:
	await ouvrir()
	# Conserver navigation, collisions et corps, laisser le ciel et le son au repos.
	for n in jeu.get_children():
		if n!=foule and n!=Monde.heros and n!=Monde.barq:
			n.set_process(false)
			n.set_physics_process(false)
	var octets := 0
	for cle in ["tissages","sillons"]:
		for image in (load("res://corps/donnees/%s.res"%cle) as Planches).images:
			octets += image.get_data_size()
	print("Textures partagées (octets) ", octets)
	print("Site heure | sujets, immobiles, marche, charge, travail, regard, discussion, séquences | % et durée s")
	var args := OS.get_cmdline_user_args()
	mesures = args.has("--mesures") or " ".join(args).contains("--heure=")
	saboter = args.has("--saboter")
	for heure in [9,13,17,20]:
		if args.size() and not args.has("--heure=%d"%heure) and " ".join(args).contains("--heure="):
			continue
		var debut := couts.size()
		var avant := total.duplicate()
		for site in SITES:
			if not mesures and heure!=[9,17,13,20,9,17][SITES.find(site)]:
				continue
			await installer(site, heure)
			await _suivre(site, heure)
		var plage := couts.slice(debut)
		plage.sort()
		for i in avant.size():
			avant[i] = total[i]-avant[i]
		print("Heure ",heure," ",avant," ",_resume(avant)," CPU ",plage[plage.size()>>1])
	couts.sort()
	print("Ensemble ",total," ",_resume(total)," échos ",echos," pics triangles/appels ",pic,
		" CPU médian µs ",couts[couts.size()>>1])
	var echec := absences>0 or total[0] == 0 or total[1] > total[0]*0.55 or total[6]*6 > total[0] or echos>0 or maximum>1.0/3 or doublons>0 or total[3]*3>total[0]
	print("Charges en double à 15 m ",doublons," maximum simultané ", maximum)
	print("VERDICT Vie ", "ÉCHEC" if echec else "OK", " | lieux vides ",absences)
	get_tree().quit(int(echec))

func _resume(a: PackedInt32Array) -> String:
	var s := ""
	for i in range(1,7):
		s += "%.1f " % (100.0*a[i]/maxi(1,a[0]))
	return s+"%.2f"%(0.5*a[0]/maxi(a[7],1))

func _suivre(site: String, heure: int) -> void:
	var a := total.duplicate()
	a.fill(0)
	durees.clear()
	positions.clear()
	for p in foule.gens:
		positions[p] = p.position
	for t in (40 if mesures else 16):
		await pas(30)
		couts.append(foule.cout_us)
		var d := foule.gens[0].corps._distances
		if d:
			pic.x = maxi(pic.x, d.dernier_total)
			pic.y = maxi(pic.y, d.appels)
		var gestes := {}
		var fardeaux := {}
		var presents := 0
		for p in foule.gens:
			var ecart: Vector3 = p.position-positions[p]
			positions[p] = p.position
			if p.visible and not p.protege():
				presents += 1
				var cle := p.geste._charge
				if p.geste._objet.visible and Vie.marchandise(cle):
					if fardeaux.has(cle) and p.position.distance_squared_to(fardeaux[cle])<225:
						doublons += 1
						if doublons<5:
							print("Double ",cle," ",site," ",heure," ",p.position," ",fardeaux[cle])
					fardeaux[cle] = p.position
			if not p.visible or p.protege() or p.position.distance_squared_to(Monde.heros.position)>484:
				durees.erase(p)
				continue
			var marche := Vector2(ecart.x, ecart.z).length() > 0.11 and ecart.length()<2
			var g := p.geste
			var action := g.nom if g.temps>0 else &""
			if saboter:
				action = &"saluer"
				marche = false
			if p.corps._etat in [&"marteler",&"petrir",&"balayer"]:
				action = p.corps._etat
			if action != &"":
				if not gestes.has(action):
					gestes[action] = []
				for voisin: Vector3 in gestes[action]:
					if voisin.distance_squared_to(p.position)<16:
						echos += 1
						if echos < 5:
							print("Doublon ",site," ",heure," ",action," ",t)
				gestes[action].append(p.position)
			var outil := g._objet.is_visible_in_tree() and g._objet.mesh!=null
			var frappe := action==&"marteler" and p.corps._marteau and p.corps._marteau.is_visible_in_tree()
			var travail := action in TRAVAUX and (outil or frappe)
			var charge := marche and g._objet.visible and Vie.marchandise(g._charge)
			var regard := p.corps._vise and p.corps._cible.distance_squared_to(Monde.heros.position+Vector3.UP*1.58)<0.16
			var parle := not marche and not travail and not p.assis and p.corps.pose==&"parler" and p.geste.present()
			var etape := action if travail else (&"marche" if marche else (&"parle" if parle else &"repos"))
			a[0]+=1
			a[1]+=int(not marche and not travail)
			a[2]+=int(marche)
			a[3]+=int(charge)
			a[4]+=int(travail)
			a[5]+=int(regard)
			a[6]+=int(parle)
			a[7]+=int(durees.get(p,&"")!=etape)
			durees[p] = etape
		if float(fardeaux.size())/maxi(1,presents)>maximum:
			maximum = float(fardeaux.size())/maxi(1,presents)
			if maximum>1.0/3:
				print("Excès ",site," ",heure," ",presents," ",fardeaux.keys())
	if a[0]==0:
		absences+=1
	for i in a.size():
		total[i]+=a[i]
	print(site," ",heure," ",a," ",_resume(a))
