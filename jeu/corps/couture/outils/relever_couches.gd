extends Node3D
## Export temporaire pour les rayons. Seuls les vêtements et les extrémités
## réellement rendues sont lus, à l'instant de l'évaluation du squelette.
const Couture:=preload("res://corps/couture/personne.gd")
var dossier:=OS.get_environment("MESURE")
var args:=OS.get_cmdline_user_args()
var hz:=60 if "--60" in args else 30
var dt:=1./hz
var personnes: Array[CorpsAnime]=[]
var mesures: Array[FileAccess]=[]
var etat:=0
var seconde:=0.
var lignes:=0
var demandes:=0
var noms:=[]
# Capturer les valeurs envoyées par le véritable lecteur, y compris si
# le serveur sans rendu ne garde aucun paramètre de matière.
class Releve extends "res://corps/naturel/tissu.gd":
	var points:=PackedVector4Array()
	const CHAMPS:=[&"nat_axe",&"nat_coude_g",&"nat_poignet_g",&"nat_bout_g",&"nat_coude_d",&"nat_poignet_d",&"nat_bout_d"]
	func _point(nom: StringName,p: Vector3,r: float) -> void:
		var j:=CHAMPS.find(nom)
		if j>=0: points[j]=Vector4(p.x,p.y,p.z,r)

var capteur:=Releve.new()


func _ready() -> void:
	capteur.active=false
	capteur.points.resize(7)
	add_child(capteur)
	_derouler.call_deferred()

func _surface(f: FileAccess,m: ArrayMesh,nom:="",port:="") -> void:
	var a:=m.surface_get_arrays(0)
	var formes:=m.surface_get_blend_shape_arrays(0)
	f.store_32(a[0].size())
	f.store_32(a[12].size())
	f.store_32(formes.size())
	f.store_buffer(a[0].to_byte_array())
	f.store_buffer(a[4].to_byte_array())
	var pli:=PackedVector2Array()
	if a[5]!=null and not nom.is_empty(): pli=a[5]
	elif not nom.is_empty(): pli=preload("res://corps/couture/ordre.gd").lire(a,nom,port,0)
	else: pli.resize(a[0].size())
	f.store_buffer(pli.to_byte_array())
	var tons:=PackedFloat32Array()
	for c: Color in a[3]: tons.append(c.a)
	f.store_buffer(tons.to_byte_array())
	f.store_buffer(a[10].to_byte_array())
	f.store_buffer(a[11].to_byte_array())
	f.store_buffer(a[12].to_byte_array())
	for forme: Array in formes: f.store_buffer(forme[0].to_byte_array())

func _ajouter(nom: String) -> void:
	var c:=Couture.creer(nom)
	c.phase=0.
	c._manuel=true
	var naturel:=nom!="heros" and "--atelier" not in args
	if naturel: Couture.Foulee.installer(c)
	add_child(c)
	if naturel: preload("res://corps/naturel/relais.gd").new().installer(c)
	var s:=c.squelette
	var p:=s.get_node("Pans") as Couture.Plis
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var f:=FileAccess.open(dossier.path_join(nom+".le"),FileAccess.WRITE)
	var portraits: Array=[p.niveaux[0]]
	portraits.append_array(p.niveaux[0].get_meta("variantes",[]))
	f.store_32(0x47495232)
	f.store_32(portraits.size())
	f.store_32(s.get_bone_count())
	_surface(f,p.niveaux[1],nom,p.niveaux[0].get_meta(&"port"))
	for autre: ArrayMesh in portraits: _surface(f,autre)
	for i in s.get_bone_count():
		f.store_buffer(PackedVector3Array([s.get_bone_global_rest(i).origin]).to_byte_array())
	s.skeleton_updated.connect(_instant.bind(s,p,f))
	personnes.append(c)
	mesures.append(f)
	noms.append(nom)

func _instant(s: Skeleton3D,p: Couture.Plis,f: FileAccess) -> void:
	if not f.is_open() or etat==0: return
	var v:=PackedVector3Array([Vector3(etat,seconde,p.niveau),Vector3.ZERO,Vector3.ZERO])
	for j in p.habit.get_blend_shape_count():
		var a:=1+j/3
		var b:=v[a]
		b[j%3]=p.habit.get_blend_shape_value(j)
		v[a]=b
	for i in s.get_bone_count():
		var t:=s.get_bone_global_pose(i)*p.habit.skin.get_bind_pose(i)
		v.append(t.basis.x)
		v.append(t.basis.y)
		v.append(t.basis.z)
		v.append(t.origin)
	f.store_buffer(v.to_byte_array())
	capteur.pans=p
	capteur.bords=p.contacts.lecteur.bords if p.contacts.debout(s,p) else p.contacts.vide
	capteur.manteau=p.contacts.appui_sol(p) or p.contacts.lecteur.manteau
	capteur.suivre(s,true)
	if p.contacts.appui_sol(p): capteur.points[0].w=-3.
	f.store_buffer(capteur.points.to_byte_array())
	f.store_buffer(p.contacts.guides.to_byte_array())
	lignes+=1

func _pas(allure: float) -> void:
	for c in personnes:
		# Évaluer chaque image au lieu de sauter une pose sur deux en foule.
		c._intervalle=1
		c._dernier=0
		c.animer(Vector3.FORWARD*allure,true,dt)
	demandes+=personnes.size()
	await get_tree().process_frame

func _partie(numero: int,pose: StringName,v: float,duree: float) -> void:
	etat=numero
	for c in personnes:
		c.set_meta("accroupi",numero==6)
		c.poser(pose)
	for k in roundi(duree*hz):
		seconde=(k+1)*dt
		await _pas(v)

func _derouler() -> void:
	get_tree().physics_interpolation=false
	var cam:=Camera3D.new()
	add_child(cam)
	cam.position=Vector3(0,1.15,-1.7)
	cam.make_current()
	Couture.precharger()
	for nom in Couture._collection:
		if "--choix" not in args or nom in args: _ajouter(nom)
	await get_tree().process_frame
	if "--bref" in args:
		etat=7
		var precedent:=0.
		for c in personnes: c.prier()
		for t: float in [0.,2.55,14.4,20.55,20.88333,20.9,21.2666667,21.6,24.,28.4,33.,36.1,36.8,38.]:
			seconde=t
			for c in personnes:
				c.arbre.advance(t-precedent)
				c.squelette.advance(dt)
			precedent=t
			demandes+=personnes.size()
			await get_tree().process_frame
	else:
		await _partie(1,&"debout",0.,.5)
		await _partie(2,&"debout",1.4,1.5)
		await _partie(3,&"debout",5.5,1.5)
		for cas in [[4,&"assis_siege"],[5,&"assis"],[6,&"debout"],[8,&"en_selle"]]:
			await _partie(1,&"debout",0.,.8)
			await _partie(cas[0],cas[1],0.,1.1)
		await _partie(1,&"debout",0.,.8)
		for c in personnes: c.prier()
		etat=7
		for k in 40*hz:
			seconde=dt*(k+1)
			await _pas(0.)
		await _partie(5,&"assis",0.,1.)
		await _partie(1,&"debout",0.,1.)
	etat=0
	for f in mesures: f.close()
	for c in personnes: c.free()
	print("Série ",hz," Hz, ",lignes," poses pour ",demandes," étapes, ",noms)
	get_tree().quit(int(lignes<demandes or demandes==0))
