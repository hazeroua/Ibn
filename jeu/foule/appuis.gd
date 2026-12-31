extends RefCounted
## Mesures ponctuelles pendant la préparation. L'origine de la pose assise
## reste au niveau des semelles. Le bassin est 6 cm derrière cette origine.
const MASQUE := Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
const PLAN := Vector3(1, 0, 1)
const PORTEE := 2.5
const RAYON := 0.30
const ECART := 0.10
const TRANCHES := [-0.19, 0.0, 0.19]
enum Defaut { SAIN, MEUBLE, OBJET, VIDE, SANS_SIEGE }
var _espace: PhysicsDirectSpaceState3D
var _rayon := PhysicsRayQueryParameters3D.new()
var _volume := PhysicsShapeQueryParameters3D.new()
var _corps := CylinderShape3D.new()
var _jambes := BoxShape3D.new()
var _recherche := BoxShape3D.new()
const Rues := preload("res://foule/rues.gd")
var _rues: Rues
var village := false
var direction := 0.0
var niveau := Vector3.INF
var plateaux := preload("res://foule/plateaux.gd").new()
var marchandises := preload("res://foule/marchandises.gd").new()

func _init(f: Foule) -> void:
	_espace = f.get_world_3d().direct_space_state
	_rues = f.rues
	_rayon.collision_mask = MASQUE
	_volume.collision_mask = MASQUE
	_corps.radius = RAYON
	_corps.height = 1.77
	_jambes.size = Vector3(0.45, 0.72, 0.36)
	_recherche.size = Vector3(2 * PORTEE, 0.36, 2 * PORTEE)

func _base(p: Vector3) -> float:
	var bord := Rues.Plan.REMPART
	if village or absf(p.x) > bord.x or absf(p.z) > bord.y:
		return Monde.hauteur(p.x, p.z)
	return Rues.Plan.SOL

func _haut(p: Vector3) -> float:
	_rayon.from = p + Vector3.UP * 1.95
	_rayon.to = p - Vector3.UP * 0.35
	var touche := _espace.intersect_ray(_rayon)
	if touche.is_empty():
		return -INF
	return touche.position.y

func _libre(p: Vector3, forme: Shape3D, angle := 0.0) -> bool:
	_volume.shape = forme
	_volume.transform = Transform3D(Basis(Vector3.UP, angle), p)
	return _espace.intersect_shape(_volume, 1).is_empty()

## Appui sous le centre et les deux pieds. Exclure les ressauts du mobilier
## et le terrain nu que la ville recouvre. Le cylindre descend aux chevilles.
func sonder(p: Vector3, controle := false) -> Defaut:
	var q := Vector3(p.x, _base(p), p.z)
	var sol := _haut(q)
	if sol > q.y + 0.14:
		return Defaut.MEUBLE
	if sol < q.y - 0.19 or (controle and absf(sol - p.y) > 0.035):
		return Defaut.VIDE
	q.y = sol
	if not _libre(q + Vector3.UP * 0.964, _corps) or marchandises.touche(q):
		return Defaut.OBJET
	for cote: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		var bord := _haut(q + cote * 0.17)
		if bord < sol - 0.095:
			return Defaut.VIDE
		if bord > sol + 0.095:
			return Defaut.OBJET
	niveau = q
	return Defaut.SAIN

## Échantillonner le plateau sur 38 × 26 cm et réserver l'espace des
## mollets et des pieds jusqu'au bout des sandales.
func siege(q: Vector3, cap: float, controle := false) -> bool:
	var avant := Vector3.FORWARD.rotated(Vector3.UP, cap)
	var droite := Vector3.RIGHT.rotated(Vector3.UP, cap)
	var appui := q + avant * 0.42
	appui.y = _base(appui)
	var sol := _haut(appui)
	if absf(sol - appui.y) > 0.16 or (controle and absf(q.y - sol) > 0.035):
		return false
	q.y = sol
	var centre := q - avant * 0.06
	var plateau := _haut(centre)
	if plateau - sol < 0.32 or plateau - sol > 0.60:
		return false
	for x: float in TRANCHES:
		if absf(_haut(q + avant * 0.39 + droite * x) - sol) > 0.055:
			return false
		for z: float in [-0.13, 0.0, 0.13]:
			if absf(_haut(centre + droite*x + avant*z) - plateau) > 0.035:
				return false
	if not _libre(q + Vector3.UP * (plateau - sol + 0.91), _corps):
		return false
	if not _libre(q + avant * 0.43 + Vector3.UP * 0.44, _jambes, cap):
		return false
	if marchandises.touche(q + Vector3.UP * (plateau - sol)) or marchandises.touche(q + avant*0.49, 0.75):
		return false
	centre.y = plateau
	if not plateaux.confirme(centre, avant, droite):
		return false
	niveau = q
	direction = cap
	return true

## Partir des vrais plateaux dans le volume du repère, et non d'une grille
## de rayons qui peut manquer un banc en biais. Essayer les deux faces.
func chercher(p: Vector3, cap: float) -> Vector3:
	_volume.shape = _recherche
	p.y = _base(p)
	_volume.transform = Transform3D(Basis.IDENTITY, p + Vector3.UP * 0.46)
	var meilleur := Vector3.INF
	var note := INF
	var angle := cap
	for hit in _espace.intersect_shape(_volume, 128):
		var corps := hit.collider as CollisionObject3D
		if not corps:
			continue
		var id := corps.shape_find_owner(hit.shape)
		var c := corps.shape_owner_get_owner(id) as CollisionShape3D
		if not c or not c.shape is BoxShape3D:
			continue
		var taille := (c.shape as BoxShape3D).size * c.global_basis.get_scale().abs()
		var haut := c.global_position.y + taille.y * 0.5 - p.y
		var large := maxf(taille.x, taille.z)
		var fond := minf(taille.x, taille.z)
		if haut < 0.25 or haut > 0.72 or large < 0.52 or fond < 0.30 or fond > 0.86:
			continue
		var axe := (c.global_basis.x if taille.x >= taille.z else c.global_basis.z).normalized()
		var marge := large * 0.5 - 0.25
		var u := clampf((p-c.global_position).dot(axe), -marge, marge)
		for sens: float in [1.0, -1.0]:
			var face := axe.cross(Vector3.UP) * sens
			var a := atan2(-face.x, -face.z)
			for k in range(1 + ceili(large / 0.16) * 2):
				var t := u + (1 if k % 2 else -1) * ceilf(k*0.5) * 0.16
				if absf(t) > marge:
					continue
				var q := c.global_position + axe*t + face*(fond*0.5 - 0.165)
				var d := ((q-p)*PLAN).length()
				var cout := d + absf(angle_difference(cap,a))*0.12
				if d >= PORTEE or cout >= note or not siege(q, a):
					continue
				note = cout
				angle = a
				meilleur = niveau
	direction = angle
	return meilleur

func _separe(q: Vector3, groupe: PlaceFoule, i: int) -> bool:
	if i == 1 and groupe.assis[0] and not groupe.au_sol:
		var face := Vector3.FORWARD.rotated(Vector3.UP, groupe.caps[0])
		if face.dot(q - groupe.postes[0]) < 0.62:
			return false
	for j in i:
		if ((groupe.postes[j]-q)*PLAN).length_squared() < 0.37:
			return false
	return true

## Dans une rue, ne pas dépasser l'axe. Sur une place sans axe, rejoindre
## l'espace ouvert par couronnes, d'abord dans le sens du regard.
func glisser(p: Vector3, cap := 0.0, groupe: PlaceFoule = null, i := 0) -> Vector3:
	p.y = _base(p)
	var rue := _rues.ici(p) if not village else null
	var distance := absf(rue.ecart(p)) if rue else PORTEE
	var vers := -signf(rue.ecart(p))*rue.travers if rue else Vector3.FORWARD.rotated(Vector3.UP, cap)
	for k in range(ceili(distance/ECART)+1):
		var n := 1 if rue or k == 0 else 12
		for j in n:
			var q := p + vers.rotated(Vector3.UP, TAU*j/n) * minf(distance, k*ECART)
			if _separe(q, groupe, i) and sonder(q) == Defaut.SAIN:
				return niveau
	return Vector3.INF

func regler(pl: PlaceFoule) -> void:
	var change := false
	for i in range(pl.postes.size()):
		var p := pl.postes[i]
		var q := Vector3.INF
		if pl.assis[i] and not pl.au_sol and not pl.vendeur:
			q = chercher(p, pl.caps[i])
			pl.assis[i] = q.is_finite()
			# Le repère imposait son cap même quand la rue décalait le voisin.
			change = true
			if q.is_finite():
				pl.caps[i] = direction
				if pl.postes.size() == 2:
					pl.postes[1] = q + Vector3.FORWARD.rotated(Vector3.UP, direction) * 1.17
		if not q.is_finite():
			q = glisser(p, pl.caps[i], pl, i)
		if not q.is_finite():
			pl.refusee = true
			return
		change = change or ((p-q)*PLAN).length_squared() > 0.001
		pl.postes[i] = q
	pl.centre = Vector3.ZERO
	for q in pl.postes:
		pl.centre += q / pl.postes.size()
	if change and not village and pl.postes.size() >= 3:
		# Si une personne a glissé plus loin, chacune doit encore voir ses deux voisines.
		for i in pl.postes.size():
			var axe := Vector3.ZERO
			for voisin in pl.postes:
				axe += ((voisin-pl.postes[i])*PLAN).normalized()
			if not pl.assis[i] and not axe.is_zero_approx():
				pl.caps[i] = atan2(-axe.x,-axe.z)
	elif change and pl.postes.size() > 1:
		for i in pl.postes.size():
			if not pl.assis[i]:
				pl.caps[i] = PlaceFoule._vers(pl.postes[i], pl.centre)
