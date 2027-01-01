extends Node3D
## Une source par foyer, immobile dans la salle. Seul vacille le cœur du feu.
const Torche := preload("res://recit/damas_torche.gd")
const COUCHE_JEU := 2 # Le prince de damas_acteur.gd, le plateau et le roi.
const BRAISES := [3,5,7]
const PUISSANCES := [2.12,.97,.84]
const PORTEES := [5.65,7.65,5.6]
var lampes: Array[OmniLight3D] = []
var foyers := PackedVector3Array()
var forces := PackedFloat32Array()
var ampleurs := PackedFloat32Array()
var flammes := MultiMesh.new()
var feu := ShaderMaterial.new()
var torches := MultiMesh.new()

func installer(lieux: Array,pieds: Array,chandeliers: Array) -> void:
	var qualite := mini(Reglages.qualite,2)
	feu.shader = preload("res://recit/damas_flamme.gdshader")
	feu.set_shader_parameter(&"volutes",qualite>0)
	var voile := QuadMesh.new()
	voile.material = feu
	var langues: int = BRAISES[qualite]
	var total := lieux.size()+pieds.size()+chandeliers.size()
	_lot(flammes,voile,total+langues,true)
	_lot(torches,Torche.new().fabriquer(),pieds.size(),false)
	# Brasero et huile. Les faibles mèches ne portent pas jusqu'au fond.
	_allumer(_point(lieux[0]),.245,1.05,.94,5.1,Color("ffa959"))
	_allumer(_point(lieux[1]),.081,.57,.42,3.15,Color("ffbc7a"))
	_allumer(_point(lieux[2]),.072,.53,.27,2.15,Color("ffb76a"))
	for i in pieds.size():
		var bas := _point(pieds[i])
		torches.set_instance_transform(i,Transform3D(Basis(Vector3.UP,i*.7),bas))
		var meche := bas+Vector3.UP*1.27
		var l := _allumer(meche,.336-i*.03,.86,PUISSANCES[i],PORTEES[i],Color("ffcd95"))
		if i==1: l.omni_attenuation = 1.36
		# La torche auprès du jeu porte aussi les ombres des pièces.
		l.shadow_enabled = i==0
		# Sur puce intégrée la salle reçoit l'ombre du jeu, sans redessiner
		# toute la salle et les figurants dans les deux faces de la carte.
		if i==0 and qualite==0: l.shadow_caster_mask = COUCHE_JEU
		l.omni_shadow_mode = OmniLight3D.SHADOW_DUAL_PARABOLOID
		l.shadow_bias = .028
		l.shadow_normal_bias = .29
		l.shadow_blur = 1.46
		l.shadow_opacity = .90
		if qualite<2: l.light_size = 0.
	# Les chandeliers existants séparent le turban des tentures.
	_allumer(_point(chandeliers[0]),.083,.50,.32,2.66,Color("ffae62"))
	_allumer(_point(chandeliers[1]),.086,.56,.50,5.7,Color("ffb563"))
	for j in langues:
		var r := .18*sqrt((j+.5)/langues)
		var p := _point(lieux[0])+Vector3(r*cos(j*2.4),-.025,r*sin(j*2.4))
		_langue(total+j,p,.245-.5*r,.89,.0)
	pas(0.)

func _point(xyz: Array) -> Vector3:
	return Vector3(xyz[0],xyz[1],xyz[2])

func _lot(lot: MultiMesh,maille: Mesh,n: int,lueur: bool) -> void:
	lot.transform_format = MultiMesh.TRANSFORM_3D
	lot.use_custom_data = lueur
	lot.mesh = maille
	lot.instance_count = n
	var m := MultiMeshInstance3D.new()
	m.multimesh = lot
	if lueur:
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		m.extra_cull_margin = .8
	add_child(m)

func _langue(i: int,p: Vector3,h: float,largeur: float,fumee: float) -> void:
	flammes.set_instance_transform(i,Transform3D(Basis.IDENTITY,p))
	flammes.set_instance_custom_data(i,Color(i*7.37,largeur,fumee,h))

func _allumer(p: Vector3,h: float,largeur: float,force: float,portee: float,c: Color) -> OmniLight3D:
	_langue(lampes.size(),p,h,largeur,1. if h>.2 else 0.)
	var l := OmniLight3D.new()
	add_child(l)
	l.light_color = c
	l.omni_range = portee
	l.omni_attenuation = 1.87
	l.light_size = h*.20
	l.light_specular = .45
	lampes.append(l)
	foyers.append(p+Vector3.UP*h*.41)
	forces.append(force)
	ampleurs.append(h)
	return l

func pas(t: float) -> void:
	feu.set_shader_parameter(&"instant_feu",t)
	for i in lampes.size():
		var phase := t+i*7.37
		var souffle := sin(phase*5.01)+.61*sin(phase*10.34)+.26*sin(phase*19.7)
		var l := lampes[i]
		var h := ampleurs[i]
		l.light_energy = forces[i]*(1.+(.05 if h>.2 else .029)*souffle)
		l.position = foyers[i]+Vector3(.059*sin(phase*3.1),.033*souffle,.028*sin(phase*3.72))*h
