extends RefCounted
## Les seuils restent fixes. Les voisins quittent leur poste et rejoignent la circulation.
## x,z du rendez-vous, direction de la conversation et nombre de voisins.
const RENDEZ_VOUS := [
	Vector4(56.5,-1.7,0.3,2), Vector4(62.8,-2.6,1.1,2), Vector4(64,0.55,1.5,2), Vector4(57.4,2.2,0.5,2),
	Vector4(20.3,-8.1,1.8,2), Vector4(26.4,-9.6,0.6,2), Vector4(26.0,-2.4,1.0,2), Vector4(23.3,-0.7,1.2,2),
	Vector4(28,59,0.1,2), Vector4(31.5,56.4,2.1,2), Vector4(31.55,61.65,2.3,2), Vector4(28.8,63.4,1.6,2),
	Vector4(116,0,1.1,2), Vector4(123.6,-2.4,0.4,2), Vector4(131,-3.0,0.1,2), Vector4(119.6,-4.05,1.8,2),
	Vector4(58.15,-2.5,0.7,2), Vector4(30.7,69.5,0.4,2), Vector4(112.4,-1.8,0.9,2), Vector4(127.3,-6,2.5,2),
	Vector4(108,2.1,-0.46,2), Vector4(135,-4.7,1.6,2),
]
var foyers: Array[PlaceFoule] = []
var tour := 0

# Les outils de reportage ne demandent que les emplacements. Le jeu aussi
# partage désormais sa réserve au lieu de créer des corps par adresse.
func preparer(f: Foule, _reperes_seuls := false) -> void:
	for i in RENDEZ_VOUS.size():
		var rdv: Vector4 = RENDEZ_VOUS[i]
		var pl := PlaceFoule.new()
		pl.centre = Vector3(rdv.x, Monde.SOL_TUNIS, rdv.y)
		for k in int(rdv.w):
			var angle := rdv.z+k*TAU/rdv.w
			var q := pl.centre+Vector3(sin(angle),0,cos(angle))*.62
			var assis := k==0 and i in [3,10,15,17,18]
			pl.au_sol = pl.au_sol or assis
			pl._ajouter(q,PlaceFoule._vers(q,pl.centre),assis)
		f.rues.aligner(pl)
		foyers.append(pl)

## Les mêmes corps passent de la rue au seuil puis reprennent leur route.
## Une seule réserve et un seul quota, même dans les rues commerçantes.
func actualiser(f: Foule, ouverture: bool) -> void:
	if foyers.is_empty():
		return
	var pl := foyers[tour%foyers.size()]
	tour += 1
	if not pl.gens.is_empty() or pl.centre.distance_squared_to(Monde.heros.position)>576:
		return
	var limite := f._quota(Foule.FLANER)
	if f._compter(Foule.FLANER)+pl.postes.size()>limite or f._compter(Foule.MARCHER)>f._quota(Foule.MARCHER)+2:
		return
	if ouverture or not f._place_vue(pl):
		f._occuper(pl)

## Une personne encore visible à la fermeture rejoint à pied une rue de traverse.
func rentrer(f: Foule, p: PassantFoule) -> void:
	if p.rentre or p.protege():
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
