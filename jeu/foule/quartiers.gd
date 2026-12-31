extends RefCounted
## Les voisins ont un domicile fixe. Ils sont déjà dans la rue quand on tourne le coin.
## x,z du rendez-vous, direction de la conversation et nombre de voisins.
const RENDEZ_VOUS := [
	Vector4(56.5,-1.7,0.3,2), Vector4(62.8,-2.6,1.1,2), Vector4(64,0.55,1.5,2), Vector4(57.4,2.2,0.5,2),
	Vector4(20.3,-8.1,1.8,2), Vector4(26.4,-9.6,0.6,2), Vector4(26.0,-2.4,1.0,2), Vector4(23.3,-0.7,1.2,2),
	Vector4(28,59,0.1,2), Vector4(31.5,56.4,2.1,2), Vector4(31.55,61.65,2.3,2), Vector4(28.8,63.4,1.6,2),
	Vector4(116,0,1.1,2), Vector4(123.6,-2.4,0.4,2), Vector4(131,-3.0,0.1,2), Vector4(119.6,-4.05,1.8,2),
	Vector4(58.15,-2.5,0.7,2), Vector4(30.7,69.5,0.4,2), Vector4(112.4,-1.8,0.9,2), Vector4(127.3,-6,2.5,2),
	Vector4(108,2.1,-0.46,2), Vector4(135,-4.7,1.6,2),
]
const PROFILS := [&"mere", &"apprenti", &"ancien", &"fillette", &"paysan", &"tisseuse", &"garcon", &"lettre", &"porteuse", &"marchand", &"forgeron", &"boulanger"]
var foyers: Array[PlaceFoule] = []
var voisins: Array[Array] = []
var tour := 0

func preparer(f: Foule) -> void:
	var utilisees := {}
	for g in f.gens:
		utilisees[g.corps.squelette.get_node(^"Chair").mesh.resource_path] = true
	var fichiers := ResourceLoader.list_directory(Corps.DOSSIER)
	fichiers.sort()
	for i in RENDEZ_VOUS.size():
		var rdv: Vector4 = RENDEZ_VOUS[i]
		var pl := PlaceFoule.new()
		pl.centre = Vector3(rdv.x, Monde.SOL_TUNIS, rdv.y)
		var groupe: Array[PassantFoule] = []
		var coiffes := {}
		for j in foyers.size():
			if foyers[j].centre.distance_squared_to(pl.centre) < 16.0:
				for voisin: PassantFoule in voisins[j]:
					coiffes[voisin.coiffe] = true
		for k in int(rdv.w):
			var angle := rdv.z + k * TAU / rdv.w
			var q := pl.centre + Vector3(sin(angle),0,cos(angle)) * 0.62
			var assis := k == 0 and i in [3, 10, 15, 17, 18]
			pl.au_sol = pl.au_sol or assis
			pl._ajouter(q, PlaceFoule._vers(q, pl.centre), assis)
			var numero := f.gens.size()
			var profil: StringName = &"porteur" if k == 1 and i in [3, 9, 14] else PROFILS[(i * 5 + k * 7) % PROFILS.size()]
			var options := {"profil": profil}
			var prefixe := "three_%s_" % profil
			var choix := ""
			var modele: ArrayMesh
			for j in fichiers.size():
				var nom := fichiers[(numero * 31 + j) % fichiers.size()]
				if nom.begins_with(prefixe) and nom.ends_with(".res") and not utilisees.has(Corps.DOSSIER + nom):
					modele = load(Corps.DOSSIER + nom) as ArrayMesh
					choix = nom
					if not coiffes.has(modele.get_meta(&"coiffe", &"")):
						break
			if not choix.is_empty():
				var parties := choix.trim_prefix(prefixe).get_basename().split("_")
				options["tenue"] = StringName(parties[0])
				options["variante"] = parties[1].to_int()
				utilisees[Corps.DOSSIER + choix] = true
			var p := PassantFoule.new()
			f.add_child(p)
			p.preparer(numero, options)
			coiffes[p.coiffe] = true
			groupe.append(p)
			f.gens.append(p)
		f.rues.aligner(pl)
		foyers.append(pl)
		voisins.append(groupe)

func actualiser(f: Foule, ouverture: bool) -> void:
	var i := tour % foyers.size()
	tour += 1
	var pl := foyers[i]
	if pl.refusee:
		return
	var groupe := voisins[i]
	# Les conversations du premier plan restent réparties des deux côtés de la rue,
	# même en qualité légère. L'heure et la qualité règlent d'abord l'arrière-plan.
	var seuil := 0.14 + 0.1 * (i % 4)
	if i in [17, 18, 19]:
		seuil += 0.32
	var dehors := f.part_dehors() * float(Reglages.niveau()["foule"]) > seuil
	if pl.gens.size() < groupe.size() and dehors:
		if not ouverture and f._place_vue(pl):
			return
		if not f.rues.disponible(f, pl.centre, groupe.size(), pl):
			return
		for k in pl.postes.size():
			if (groupe[k] as PassantFoule).etat != PassantFoule.Etat.RESERVE:
				continue
			var q := f._au_sol(pl.postes[k])
			if q == Vector3.INF or not f._tient(q) or absf(q.y - Monde.SOL_TUNIS) > 0.4:
				pl.refusee = true
				return
			if not f._degage(q, 0.61):
				return
			pl.postes[k] = q
		for k in groupe.size():
			var p: PassantFoule = groupe[k]
			if p.etat != PassantFoule.Etat.RESERVE:
				continue
			p.tenir(pl, pl.postes[k], pl.caps[k], pl.assis[k])
			p.corps.decaler()
			pl.gens.append(p)
			f.apparu.emit(p)
	elif not dehors and not pl.gens.is_empty():
		for p in pl.gens:
			if p.appele:
				return
		for p in pl.gens:
			if f.protege(p.global_position):
				for voisin: PassantFoule in groupe:
					if voisin.place == pl:
						rentrer(f, voisin)
				return
		for p: PassantFoule in groupe:
			if p.place == pl:
				f.disparu.emit(p)
				p.ranger()

## Une personne encore visible à la fermeture rejoint à pied une rue de traverse.
func rentrer(f: Foule, p: PassantFoule) -> void:
	if p.rentre or p.appele:
		return
	var seuil := INF
	var destination := Vector3.INF
	for b in f._proches:
		var d := p.global_position.distance_squared_to(b)
		if d < 36.0 or d >= seuil:
			continue
		if not f.protege(b):
			seuil = d
			destination = b
	if destination != Vector3.INF:
		p.rentre = true
		p.marcher_vers(destination)
