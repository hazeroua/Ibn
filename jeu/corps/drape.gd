extends SkeletonModifier3D
## Deux couronnes de huit ressorts. La collision lit les jambes APRÈS les appuis.
## Les déplacements sont mesurés dans le plan horizontal autour du bassin.
## Les quatre autres ressorts suivent poignets, nuque et tête dans le repère du corps.

const N := 8
const RAYON := 0.19
const OURLET := 0.228
static var _matiere: ShaderMaterial
var maille: MeshInstance3D
var articulations := preload("res://corps/articulations.gd").new()
var bras := true
var coude_visible := false
var vitesse := Vector3.ZERO
var virage := 0.0
var phase := 0.0
var sol := true
var portee_complete := true
var clignement := 0.0
var regard := Vector2.ZERO
var vise := false
var mimique := Vector4.ZERO
var gain := 1.0
var _clin_precedent := 0.0
var distance := 0.0
var _fondu := 0.0
var _effacement := 0.0
var _ombre := 0.0
var neuf := true
var _part := 0.0
var _axes := PackedVector2Array()
var _rayons := PackedFloat32Array()
var _elans := PackedFloat32Array()
var _attaches := PackedInt32Array()
var _origine := PackedVector3Array()
var _ecart := PackedVector3Array()
var _elan := PackedVector3Array()
var _bassin: int
var _jointure_g: int
var _jointure_d: int
var pression := Vector2.ZERO
var _genou_g: int
var _genou_d: int
var _pied_g: int
var _pied_d: int
var _oeil_g: int
var _oeil_d: int
var _avant := Vector3.ZERO
var _temps := 0.0
var _rang: ShaderMaterial


## Les orants de même carrure partagent leur squelette et ses appuis.
func partager(habit: MeshInstance3D) -> void:
	if not _rang:
		_rang = _matiere.duplicate() as ShaderMaterial
		_rang.set_shader_parameter(&"groupe",true)
	habit.material_override = _rang


func tramer(fondu: float, ombre: float = _ombre) -> void:
	# Atteindre exactement zéro pour désactiver le tramage en fin de fondu.
	if fondu != _effacement or ombre != _ombre or distance!=_fondu:
		_fondu = distance
		_effacement = fondu
		_ombre = ombre
		maille.set_instance_shader_parameter(&"effacement", Vector4(maxf(fondu,distance), ombre, regard.x, regard.y))


func preparer(s: Skeleton3D, surface: MeshInstance3D, decalage: float) -> void:
	maille = surface
	articulations.preparer(s,maille)
	coude_visible = maille.mesh.get_meta(&"coude_visible",false)
	phase = decalage
	if not _matiere:
		_matiere = ShaderMaterial.new()
		_matiere.shader = load("res://corps/three_corps.gdshader")
		_matiere.set_shader_parameter(&"tissages", (load("res://corps/donnees/tissages.res") as Planches).couches())
		_matiere.set_shader_parameter(&"sillons", (load("res://corps/donnees/sillons.res") as Planches).couches())
	maille.material_override = _matiere
	_bassin = s.find_bone("bassin")
	_jointure_g = s.find_bone("majeur1G")
	_jointure_d = s.find_bone("majeur1D")
	_genou_g = s.find_bone("tibiaG")
	_genou_d = s.find_bone("tibiaD")
	_pied_g = s.find_bone("piedG")
	_pied_d = s.find_bone("piedD")
	_oeil_g = s.find_bone("oeilG")
	_oeil_d = s.find_bone("oeilD")
	for nom: String in ["mainG", "mainD", "cou", "tete"]:
		_attaches.append(s.find_bone(nom))
	for i in N:
		_axes.append(Vector2.from_angle(i * TAU / N))
	_rayons.resize(2 * N)
	_elans.resize(2 * N)
	_origine.resize(4)
	_ecart.resize(4)
	_elan.resize(4)
	s.add_child(self)


func _process_modification_with_delta(delta: float) -> void:
	suivre(get_skeleton(), delta, portee_complete)


# Une main dirigée peut presser le pan étalé. Garder la prise intacte
# et céder seulement au voisinage de la rotule, après le dernier geste.
func _pression(s: Skeleton3D, doigt: int, genou: Vector3) -> float:
	var paume := s.get_bone_global_pose(doigt).origin
	var poignet := s.get_bone_global_pose(s.get_bone_parent(doigt)).origin
	var d := Vector2(paume.x-genou.x,paume.z-genou.z)
	var poids := 1.0-smoothstep(.055,.135,d.length())
	var inclinaison := smoothstep(-.018,0,poignet.y-paume.y)
	return 0.37*poids*inclinaison*clampf(genou.y+.126-paume.y,0,.056)

func suivre(s: Skeleton3D, delta: float, proche: bool) -> void:
	# La manche courte découvre les deux coudes, y compris en prière
	# et aux niveaux où le squelette est avancé manuellement.
	if bras or coude_visible:
		articulations.suivre(s)
	# Les écarts des lèvres, paupières et poils suivent la tête après le regard.
	if vise or clignement != 0.0 or mimique != Vector4.ZERO:
		var tete := s.get_bone_global_pose(_attaches[3]).basis
		var pli := clignement
		if vise:
			# Les paupières supérieures suivent l'élévation des deux globes
			# dans le repère du crâne. Conserver la fermeture complète du clin.
			var g := tete.transposed() * -s.get_bone_global_pose(_oeil_g).basis.z
			var d := tete.transposed() * -s.get_bone_global_pose(_oeil_d).basis.z
			regard = Vector2(_coder(g),_coder(d))
			maille.set_instance_shader_parameter(&"effacement",Vector4(maxf(_effacement,distance),_ombre,regard.x,regard.y))
			pli -= (1.0 - pli) * clampf(0.5*(g.y+d.y),-0.156,0.156) * 0.64
		maille.set_instance_shader_parameter(&"arriere", Vector4(tete.z.x, tete.z.y, tete.z.z, gain))
		maille.set_instance_shader_parameter(&"paupiere", Vector4(tete.y.x, tete.y.y, tete.y.z, pli))
		maille.set_instance_shader_parameter(&"mimique", mimique)
		_clin_precedent = 1.0
	elif _clin_precedent > 0.0:
		maille.set_instance_shader_parameter(&"paupiere", Vector4.ZERO)
		maille.set_instance_shader_parameter(&"mimique", Vector4.ZERO)
		_clin_precedent = 0.0
	var b := s.get_bone_global_pose(_bassin).origin
	var g := s.get_bone_global_pose(_genou_g).origin
	var d := s.get_bone_global_pose(_genou_d).origin
	var pg := s.get_bone_global_pose(_pied_g).origin
	var pd := s.get_bone_global_pose(_pied_d).origin
	pression = Vector2.ZERO
	if b.y<.24 and absf(g.x-d.x)>.46:
		pression.x = _pression(s,_jointure_g,g)
		pression.y = _pression(s,_jointure_d,d)
		g.y -= pression.x
		d.y -= pression.y
	var allure := minf(6.0, Vector2(vitesse.x, vitesse.z).length())
	_part = move_toward(_part, 1.0 if proche else 0.0, delta * 5.0)
	maille.set_instance_shader_parameter(&"taille", Vector4(b.x, b.y, b.z, _part))
	maille.set_instance_shader_parameter(&"genou_g", Vector4(g.x, g.y, g.z, phase))
	maille.set_instance_shader_parameter(&"genou_d", Vector4(d.x, d.y, d.z, allure))
	maille.set_instance_shader_parameter(&"pied_g", Vector4(pg.x, pg.y, pg.z, virage))
	maille.set_instance_shader_parameter(&"pied_d", Vector4(pd.x, pd.y, pd.z, float(sol)))
	if _rang:
		_rang.set_shader_parameter(&"rang_taille",Vector4(b.x,b.y,b.z,0.0))
		_rang.set_shader_parameter(&"rang_genou_g",Vector4(g.x,g.y,g.z,phase))
		_rang.set_shader_parameter(&"rang_genou_d",Vector4(d.x,d.y,d.z,0.0))
		_rang.set_shader_parameter(&"rang_pied_g",Vector4(pg.x,pg.y,pg.z,0.0))
		_rang.set_shader_parameter(&"rang_pied_d",Vector4(pd.x,pd.y,pd.z,1.0))
	if not proche:
		neuf = true
		return
	var dt := clampf(delta, 0.001, 0.066)
	_temps += dt
	var acceleration := Vector3.ZERO if neuf else ((vitesse - _avant) / dt).limit_length(18.0)
	_avant = vitesse
	var air := Vector2(-vitesse.x, -vitesse.z) * 0.013 - Vector2(acceleration.x, acceleration.z) * 0.002
	air.x += virage * 0.027 + 0.005 * sin(phase + _temps * 2.7)
	var centre := Vector2(b.x, b.z)
	_tendre(dt, air, Vector2(g.x, g.z) - centre, Vector2(d.x, d.z) - centre,
			Vector2(pg.x, pg.z) - centre, Vector2(pd.x, pd.z) - centre)
	maille.set_instance_shader_parameter(&"milieu_a", _quatre(0, RAYON))
	maille.set_instance_shader_parameter(&"milieu_b", _quatre(4, RAYON))
	maille.set_instance_shader_parameter(&"ourlet_a", _quatre(8, OURLET))
	maille.set_instance_shader_parameter(&"ourlet_b", _quatre(12, OURLET))
	_suspendre(s, dt, air, acceleration)
	neuf = false


func _quatre(i: int, rayon: float) -> Vector4:
	return Vector4(_rayons[i], _rayons[i + 1], _rayons[i + 2], _rayons[i + 3]) - Vector4.ONE * rayon


## Chaque brin cède devant la plus avancée des deux jambes. La vitesse normale
## entrante est annulée au contact. En quittant la jambe, il garde son élan.
func _tendre(dt: float, air: Vector2, g: Vector2, d: Vector2, pg: Vector2, pd: Vector2) -> void:
	var pas := maxi(1, ceili(dt * 60.0 - 0.00001))
	var h := dt / pas
	for i in N:
		var axe := _axes[i]
		var genou := maxf(g.dot(axe), d.dot(axe)) + 0.092
		var cheville := maxf(pg.dot(axe), pd.dot(axe)) + 0.081
		var souffle := air.dot(axe)
		var milieu := RAYON + 0.44 * souffle
		if neuf:
			_rayons[i] = maxf(genou, milieu)
			_rayons[N + i] = maxf(cheville, OURLET + souffle)
			_elans[i] = 0.0
			_elans[N + i] = 0.0
		# Intégrer dans les registres locaux. Une seule écriture par ressort,
		# même quand une pose de 30 Hz demande deux pas de simulation.
		var rm := _rayons[i]
		var ro := _rayons[i + N]
		var vm := _elans[i]
		var vo := _elans[i + N]
		for k in pas:
			vm += h * 18.0 * (18.0 * (milieu - rm) - 1.3 * vm)
			rm += h * vm
			if rm < genou:
				rm = genou
				vm = maxf(vm, 0.0)
			var cible := OURLET + souffle + 0.56 * (rm - RAYON)
			vo += h * 12.5 * (12.5 * (cible - ro) - 1.3 * vo)
			ro += h * vo
			if ro < cheville:
				ro = cheville
				vo = maxf(vo, 0.0)
		_rayons[i] = rm
		_rayons[i + N] = ro
		_elans[i] = vm
		_elans[i + N] = vo


func _suspendre(s: Skeleton3D, dt: float, air: Vector2, acceleration: Vector3) -> void:
	for i in 4:
		var t := s.get_bone_global_pose(_attaches[i])
		var point := t.origin
		if i >= 2:
			point += t.basis.z * 0.14
		if neuf:
			_origine[i] = point
			_ecart[i] = Vector3.ZERO
			_elan[i] = Vector3.ZERO
		var tirage := Vector3(air.x, -0.001 * acceleration.y, air.y) * (0.32 if i < 3 else 0.85)
		tirage -= (point - _origine[i]) * (0.018 / dt)
		_origine[i] = point
		var w := 23.0 if i < 2 else (16.0 if i == 2 else 11.0)
		var v := (_elan[i] + dt * w * w * (tirage - _ecart[i])) / (1.0 + dt * w * (1.2 + dt * w))
		var e := (_ecart[i] + dt * v).limit_length(0.033 if i < 3 else 0.085)
		if i >= 2:
			e.z = maxf(-0.006, e.z)
		_ecart[i] = e
		_elan[i] = v
	maille.set_instance_shader_parameter(&"manches", Vector4(_ecart[0].x, _ecart[0].z, _ecart[1].x, _ecart[1].z))
	maille.set_instance_shader_parameter(&"nuque", Vector4(_ecart[2].x, _ecart[2].z, _ecart[3].x, _ecart[3].z))
	maille.set_instance_shader_parameter(&"retombee", Vector4(_ecart[0].y, _ecart[1].y, _ecart[2].y, _ecart[3].y))


# Deux composantes par œil, dans les canaux libres du fondu.
static func _coder(axe: Vector3) -> float:
	return roundf(axe.x*2048.0) + roundf(axe.y*2048.0)*4096.0
