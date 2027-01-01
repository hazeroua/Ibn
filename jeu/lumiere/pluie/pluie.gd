extends Node3D
## Une pluie par front du ciel de lumiere/temps. Sans simulation CPU de gouttes.
const Temps := preload("res://lumiere/temps.gd")
const CHUTE := preload("res://lumiere/pluie/chute.gdshader")
const GOUTTE := preload("res://lumiere/pluie/goutte.gdshader")
const AVERSE := preload("res://lumiere/pluie/averse.gdshader")
const NOMBRE := [760,1800,3250,3250]
var intensite := 0.
var mouille := 0.
var flaques := 0.
var gouttes: GPUParticles3D
var air: MeshInstance3D
var courant := ShaderMaterial.new()
var rideau := ShaderMaterial.new()
var eau := ShaderMaterial.new()
var meteo: Temps
var carte: Image
var grille: Vector4
var toits := preload("res://lumiere/pluie/toitures.gd").new()
var _lumiere: Lumiere
var _foule: Foule
var _normal: Jour
var _couvert := preload("res://lumiere/pluie/couvert.gd").new()
var _attente := 0.
var _lieu: StringName
var _avant := Vector3.INF
var _heure := 0.
var _sursis := 60.
var _repos := 0.
var _passe := false
var _age := -1.
var _plans := PackedVector4Array()
var _reserve := PackedVector4Array()
var _passant := 0
var _reaction := 0.
var _oeil := Vector3.INF
const ANNONCE := 60.
const MONTEE := 40.
const PLEIN := 62.
const FIN := 2.*(ANNONCE+MONTEE)+PLEIN


func installer(ciel: Node, lieu: String) -> void:
	_lumiere = ciel as Lumiere
	meteo = _lumiere._meteo
	_heure = Heure.jour*24.+Heure.heure
	_foule = ciel.get_node_or_null(^"../Foule") as Foule
	toits.preparer(ciel,lieu)
	carte = toits.carte
	courant.shader = CHUTE
	rideau.shader = AVERSE
	eau.shader = GOUTTE
	for m: ShaderMaterial in [rideau,eau,courant]:
		m.set_shader_parameter(&"av_toits",toits.texture)
	_plans.resize(12)
	_reserve.resize(12)
	_decaler()
	# Réutiliser la texture de terrain existante, sans copie ni rendu de dessus.
	var terre := ciel.get_node_or_null(^"../Terre")
	var tuiles: TuilesSol = terre.get(&"_tuiles") if terre else null
	var relief: Texture2D
	if tuiles:
		relief = tuiles.matiere.get_shader_parameter(&"carte_hauteurs")
	var pas := 1./(DonneesRelief.COTE*DonneesRelief.PAS) if relief else 0.
	rideau.set_shader_parameter(&"bruit_av",_lumiere._ciel.get_shader_parameter(&"bruit"))
	rideau.set_shader_parameter(&"relief_av",relief if relief else toits.texture)
	rideau.set_shader_parameter(&"terrain_av",Vector2(pas,toits.sol))
	rideau.render_priority = 6
	eau.render_priority = 7
	var ecran := QuadMesh.new()
	ecran.size = Vector2(2,2)
	ecran.material = rideau
	air = MeshInstance3D.new()
	air.mesh = ecran
	air.extra_cull_margin = 64.
	air.ignore_occlusion_culling = true
	air.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(air)
	var filet := QuadMesh.new()
	filet.material = eau
	gouttes = GPUParticles3D.new()
	gouttes.process_material = courant
	gouttes.draw_pass_1 = filet
	gouttes.amount_ratio = 0.
	gouttes.lifetime = .45
	gouttes.fixed_fps = 0
	gouttes.local_coords = false
	gouttes.emitting = false
	gouttes.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	gouttes.visibility_aabb = AABB(Vector3(-13,-6,-13),Vector3(26,18,26))
	add_child(gouttes)
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	process_priority = 120
	Reglages.change.connect(_regler)
	_regler()
	hide()


func _regler() -> void:
	gouttes.amount = NOMBRE[Reglages.qualite]
	rideau.set_shader_parameter(&"etat_av",Vector4(intensite,mouille,flaques,Reglages.qualite))
	_attente = 0.


# Déplacer ensemble les échantillons des trois passes, même après un voyage.
func _decaler() -> void:
	grille = toits.grille
	rideau.set_shader_parameter(&"av_lieu",grille)
	rideau.set_shader_parameter(&"abris_av",toits.occupe)
	courant.set_shader_parameter(&"av_lieu",grille)
	eau.set_shader_parameter(&"av_lieu",grille)
	var n := 0
	# Écrire dans le tableau libre pendant que la matière utilise l’autre.
	for plan in toits.eaux:
		if Vector2(plan.x,plan.z).distance_squared_to(toits.centre)<4900. and n<_reserve.size():
			_reserve[n] = plan
			n += 1
	rideau.set_shader_parameter(&"nb_bassins",n)
	if n>0:
		var ancien := _plans
		_plans = _reserve
		_reserve = ancien
		rideau.set_shader_parameter(&"eaux_av",_plans)


func _process(dt: float) -> void:
	if not meteo: return
	_attente += dt
	if _attente>=.1-1.e-7:
		var h := Monde.heros
		if is_instance_valid(h):
			_arrivee(h.global_position)
		_avancer(_attente)
		_attente = 0.
	if visible:
		var cam := get_viewport().get_camera_3d()
		if cam and cam.global_position!=_oeil:
			_oeil = cam.global_position
			global_position = _oeil
			if toits.suivre(_oeil):
				_decaler()
			courant.set_shader_parameter(&"oeil_pluie",_oeil)


# Même rayon et même marge de sortie que la découverte des lieux.
# Un déplacement impossible au galop protège aussi une reprise en pleine route.
func _arrivee(p: Vector3) -> void:
	if p==_avant: return
	var ici: StringName
	for cle: StringName in Monde.LIEUX:
		var l := Monde.LIEUX[cle]
		var rayon := l.z+(6. if cle==_lieu else 0.)
		if Vector2(p.x-l.x,p.z-l.y).length_squared()<rayon*rayon:
			ici = cle
			break
	if (ici!=_lieu and ici!=&"") or _avant.distance_squared_to(p)>64.:
		_sursis = 60.
	_lieu = ici
	_avant = p


# La prévision autorise un départ. Seul le temps joué déroule la courbe.
# Si on arrive pendant l'annonce, le ciel reste en suspens, sans première
# goutte. Un changement de prévision fait refluer la pluie en douceur.
func _avancer(dt: float) -> void:
	var heure := Heure.jour*24.+Heure.heure
	if absf(heure-_heure)>maxf(.1,dt*24./Heure.duree_jour+.01):
		_sursis = 60.
	_heure = heure
	var protege := _sursis>0.
	_sursis = maxf(0.,_sursis-dt)
	_repos = maxf(0.,_repos-dt)
	var front := meteo.air
	if front.w<.35:
		_passe = false
		# Quand on rejoint une heure sèche, reprendre la même courbe en sens inverse.
		if _age>=0. and _age<FIN*.5:
			_age = FIN-minf(_age,ANNONCE+MONTEE)
	if _age<0. and front.w>=.8 and not _passe and not protege and _repos<=0.:
		_age = 0.
		_passe = true
	if _age<0. and not visible: return
	if _age>=0.:
		if not protege or _age>ANNONCE:
			if _age<=ANNONCE and _age+dt>ANNONCE:
				_repos = 3600.
			_age += dt
		var phase := minf(_age,FIN-_age)
		_eclairer(smoothstep(0.,ANNONCE,phase))
		intensite = smoothstep(ANNONCE,ANNONCE+MONTEE,phase)
		if _age>=FIN:
			_age = -1.
	# La pluie recharge la pellicule avant les creux. L'évaporation
	# reprend dès que l'apport devient insuffisant, sans seuil de débit.
	var sec := .55+.45*maxf(0.,Heure.direction_soleil().y)
	mouille = _imbiber(mouille,intensite,dt,4.,sec/85.)
	flaques = _imbiber(flaques,intensite*mouille,dt,9.,sec/65.)
	var tombe := intensite>0.
	visible = tombe or mouille>0. or flaques>0.
	if not is_equal_approx(gouttes.amount_ratio,intensite):
		gouttes.amount_ratio = intensite
	if gouttes.emitting!=tombe:
		gouttes.visible = tombe
		gouttes.emitting = tombe
	rideau.set_shader_parameter(&"etat_av",Vector4(intensite,mouille,flaques,Reglages.qualite))
	if tombe and _foule:
		_reaction += dt*(1.+9.*intensite)
		if _reaction>=1.:
			_reaction = fmod(_reaction,1.)
			_regards()


func _imbiber(valeur: float, apport: float, dt: float, delai: float, perte: float) -> float:
	var taux := 1./delai if apport>valeur else perte
	var suite := lerpf(valeur,apport,1.-exp(-dt*taux))
	return 0. if apport==0. and suite<.002 else suite


func _eclairer(voile: float) -> void:
	if _couvert.voile==voile: return
	_couvert.voile = voile
	_lumiere._meteo.voile = voile
	if voile>0. and not _normal:
		_normal = _lumiere.jour
		_couvert.melanger(_normal,1.)
		_lumiere.jour = _couvert
	elif voile<=0. and _normal:
		_normal.melanger(_couvert,1.)
		_lumiere.jour = _normal
		_normal = null
	_lumiere._attente = 0.


# Espacer les réactions et respecter une occupation ou la prière.
# Le passant regarde venir les gouttes, puis baisse la tête dans le vent.
func _regards() -> void:
	var gens := _foule.gens
	if gens.is_empty(): return
	_passant = (_passant+1)%gens.size()
	var p := gens[_passant]
	if not p.visible or p.protege() or not p.distrait() or p.lien.partenaire or p.lien.voisin:
		return
	var tete := p.tete()
	if tete.distance_squared_to(global_position)>400. or toits.exposition(tete)<.7: return
	var baisse := lerpf(1.3,-1.15,intensite)
	p.voir(tete-p.global_basis.z*3.+Vector3.UP*baisse,.45+1.85*intensite)


func _exit_tree() -> void:
	if _normal and is_instance_valid(_lumiere) and _lumiere.is_inside_tree():
		_eclairer(0.)
