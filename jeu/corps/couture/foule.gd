extends "res://corps/distances.gd"
## Une tenue par position, même quand plusieurs orants portent le même
## squelette. Les sondes et la fréquence de pose restent du ressort de
## Distances. Elles ne fixent jamais le détail du portrait ou de l'habit.
const Plis := preload("res://corps/couture/pans.gd")
const PROTEGE := 5.0

class Tenue:
	var portrait: MeshInstance3D
	var habit: MeshInstance3D
	var mailles: Array[ArrayMesh] = []
	var cout := PackedInt32Array()
	var plis: Plis
	var mobile: Figure
	var distance := 0.0
	var voulu := 0
	var demande := 0
	var niveau := -1
	var limites := AABB()
	var hors_champ := false

	func cadrer(plans: Array[Plane]) -> void:
		# La boîte de la fabrique englobe aussi la prosternation. Ne
		# libérer le budget que si la boîte entière a quitté le champ.
		var boite := habit.global_transform*limites
		var centre := boite.get_center()
		var marge := 0.0 if hors_champ else .2
		hors_champ=false
		for plan in plans:
			if plan.distance_to(centre)>boite.size.dot(plan.normal.abs())*.5+marge:
				hors_champ=true
				return

	func appliquer() -> void:
		if demande==niveau:
			return
		niveau=demande
		if plis:
			plis.regler(niveau)
		else:
			Plis.habiller(portrait,habit,mailles,niveau)

var panneaux: Dictionary[CorpsAnime,Plis] = {}
var tenues: Array[Tenue] = []
var _visibles: Array[Tenue] = []
var _loin: Array[Tenue] = []
var _camera: Camera3D
var _origine := Vector3.INF
var _axe := Basis.IDENTITY
var _champ := 0.0

func _ready() -> void:
	process_physics_priority=-20
	# Après la caméra à l'épaule et le fondu de VisibiliteFoule.
	process_priority=102
	process_mode=Node.PROCESS_MODE_ALWAYS
	RenderingServer.frame_pre_draw.connect(_avant_dessin)

func _process(_dt: float) -> void:
	var cam := get_viewport().get_camera_3d()
	if cam:
		_classer(cam)

func _avant_dessin() -> void:
	# Une coupe tardive ou un dessin manuel peut encore déplacer la vue
	# après le passage des noeuds. Éviter un deuxième tri en jeu courant.
	var cam := get_viewport().get_camera_3d()
	if cam and (cam!=_camera or _oeil(cam)!=_origine or cam.global_basis!=_axe or cam.fov!=_champ):
		_classer(cam)

func suivre(c: CorpsAnime,plis: Plis) -> void:
	var t := Tenue.new()
	t.portrait=c._drape.maille
	t.habit=plis.habit
	t.plis=plis
	t.mailles=plis.niveaux
	t.niveau=plis.niveau
	if c.get_parent() is PassantFoule:
		var f := Figure.new()
		f.corps=c
		f.personne=c.get_meta(&"personne")
		f.chair=t.portrait
		f.origine=f.chair.skeleton
		f.accessoire=(c.get_parent() as PassantFoule).geste._objet
		panneaux[c]=plis
		figures.append(f)
		_candidats.resize(figures.size())
		_sondes.resize(figures.size())
		t.mobile=f
	# PassantFoule lit encore la coiffe individuelle juste après l'entrée
	# du corps. Le premier classement attend donc la fin de sa préparation.
	_inscrire(t)

func inviter(portrait: MeshInstance3D,habit: MeshInstance3D) -> void:
	var t := Tenue.new()
	t.portrait=portrait
	t.habit=habit
	# La ressource racine est elle-même le premier visage.
	t.mailles.append(portrait.mesh)
	t.mailles.append_array(portrait.mesh.get_meta(&"niveaux"))
	_inscrire(t)
	habit.tree_entered.connect(_inscrire.bind(t))

func _inscrire(t: Tenue) -> void:
	if t.cout.is_empty():
		# La réserve de 48 reste comptée au complet. Pour les orants
		# supplémentaires, tenir compte du rejet par la caméra du jeu.
		if not t.mobile and (not t.plis or t.plis.sujet.rang):
			t.limites=t.mailles[0].custom_aabb.merge(t.mailles[1].custom_aabb)
		for i in 4:
			var tissu := t.mailles[2*i+1]
			var n := tissu.surface_get_array_index_len(0)
			if not tissu.has_meta(&"fusion"):
				n+=t.mailles[2*i].surface_get_array_index_len(0)
			t.cout.append(n/3)
	tenues.append(t)
	t.habit.tree_exiting.connect(_retirer.bind(t),CONNECT_ONE_SHOT)

func _retirer(t: Tenue) -> void:
	tenues.erase(t)
	_visibles.erase(t)
	_loin.erase(t)
	if t.mobile:
		panneaux.erase(t.mobile.corps)
		_oublier(t.mobile)
		_nombre=0

func _choisir(cam: Camera3D) -> void:
	super._choisir(cam)
	for f in figures:
		var habit := panneaux[f.corps].habit
		if habit.skeleton!=f.chair.skeleton:
			habit.skeleton=f.chair.skeleton

# Pendant une coupe, la transformée interpolée peut encore décrire
# l'ancien cadre. Lire la position du noeud et les décalages du récit.
static func _oeil(cam: Camera3D) -> Vector3:
	if cam.h_offset==0 and cam.v_offset==0:
		return cam.global_position
	return cam.global_position+cam.global_basis.orthonormalized()*Vector3(cam.h_offset,cam.v_offset,0)

func _classer(cam: Camera3D) -> void:
	_camera=cam
	_origine=_oeil(cam)
	_axe=cam.global_basis
	_champ=cam.fov
	var basse := Reglages.qualite==0
	var budget := roundi(PLAFOND*.64) if basse else PLAFOND-1
	var total := 0
	var economie := 0
	var plans: Array[Plane] = []
	appels=0
	_visibles.clear()
	_loin.clear()
	for t in tenues:
		if not t.habit.is_visible_in_tree():
			# La réserve inactive n'a pas à conserver la maille du premier plan.
			if t.mobile and t.niveau!=3:
				t.demande=3
				t.appliquer()
			continue
		_visibles.append(t)
		t.distance=_origine.distance_to(t.habit.global_position)
		if t.mobile:
			total+=_passant(t,basse)
		elif t.limites.has_volume():
			if plans.is_empty():
				plans=cam.get_frustum()
			t.cadrer(plans)
		# L'hystérésis porte sur la distance, sans mémoire du délestage.
		var d := t.distance*(1.4 if basse else 1.0)
		var k := t.voulu
		while k<3 and d>Plis.SEUILS[k]*1.05:
			k+=1
		while k>0 and d<Plis.SEUILS[k-1]*.95:
			k-=1
		# En qualité basse, le premier seuil serait à moins de 5 m.
		# Garder une marge au retour, sans l'imposer au budget.
		if basse and t.voulu==0 and t.distance<PROTEGE*1.05:
			k=0
		var protege := t.distance<PROTEGE or (t.plis and bool(t.plis.sujet.get_meta(&"plan_rapproche",false)))
		if protege:
			k=0
		elif t.plis and t.plis.transfert:
			k=mini(k,1)
		elif k<3:
			_loin.append(t)
			if not t.hors_champ:
				economie+=t.cout[k]-t.cout[3]
		t.voulu=k
		t.demande=k
		if not t.hors_champ:
			total+=t.cout[k]
	if total>budget and total-economie>=budget:
		# Rangs serrés. Même le minimum ne suffit pas à tenir le plafond.
		# Aucun tri nécessaire, tous les voisins restent protégés.
		for t in _loin:
			t.demande=3
		total-=economie
	elif total>budget:
		_loin.sort_custom(_plus_loin)
		for t in _loin:
			# Garder l'ordre des distances, y compris derrière le joueur.
			# La géométrie rejetée ne libère aucun triangle de plus.
			if t.hors_champ:
				t.demande=3
				continue
			while total>budget and t.demande<3:
				total+=t.cout[t.demande+1]-t.cout[t.demande]
				t.demande+=1
			if total<=budget:
				break
	dernier_total=total
	for t in _visibles:
		t.appliquer()
		if not t.hors_champ:
			appels+=2 if t.demande<2 else 1

static func _plus_loin(a: Tenue,b: Tenue) -> bool:
	return a.distance>b.distance

func _passant(t: Tenue,basse: bool) -> int:
	var f := t.mobile
	var c := f.corps
	var limite := 12.0 if basse else 20.0
	var fin := 36.0 if basse else 60.0
	var drape := c._drape
	drape.distance=0.0 if c.rang else smoothstep(fin-5.,fin,t.distance)
	drape.tramer(drape._effacement,smoothstep(limite-5.,limite,t.distance))
	var masque := Vector2(maxf(drape._effacement,drape.distance),drape._ombre)
	if masque!=t.plis.fondu:
		t.plis.fondu=masque
		t.habit.set_instance_shader_parameter(&"fondu_cousu",masque)
	var portee := 0.0 if c.rang else fin
	if t.habit.visibility_range_end!=portee:
		t.habit.visibility_range_end=portee
	var total := 0
	if f.accessoire and f.accessoire.mesh and f.accessoire.is_visible_in_tree():
		if f.objet!=f.accessoire.mesh:
			f.objet=f.accessoire.mesh
			f.poids=0
			for surface in f.objet.get_surface_count():
				var objet := f.objet as ArrayMesh
				if objet:
					f.poids+=maxi(objet.surface_get_array_index_len(surface),objet.surface_get_array_len(surface))/3
				else:
					f.poids=f.objet.get_faces().size()/3
					break
		total+=f.poids
		appels+=f.objet.get_surface_count()
	if c._marteau and c._marteau.is_visible_in_tree():
		total+=280
		appels+=1
	return total
