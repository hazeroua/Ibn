extends Node3D
## Au pied du mur, il ne reste que le lecteur et sa mule.
const Acteur := preload("res://recit/acteur.gd")
class Oreilles extends SkeletonModifier3D:
	var g: int
	var d: int
	var tete: int
	var gauche: Vector3
	var droite: Vector3

	func _ready() -> void:
		var s := get_skeleton()
		g = s.find_bone("oreilleG")
		d = s.find_bone("oreilleD")
		tete = s.find_bone("tete")

	func _process_modification_with_delta(_dt: float) -> void:
		var s := get_skeleton()
		s.set_bone_pose_scale(tete,Vector3(.88,1.08,1.12))
		_dresser(s,g,1.,-.135)
		_dresser(s,d,-1.,-.29)
		# Pointes dans le repère de chacun des pavillons, une fois dressés.
		gauche = s.to_global(s.get_bone_global_pose(g)*Vector3(-.0025,.1445,-.0152))
		droite = s.to_global(s.get_bone_global_pose(d)*Vector3(.0025,.1445,-.0152))

	func _dresser(s: Skeleton3D,i: int,cote: float,avance: float) -> void:
		# Garder le frémissement de Barq, sans que le hasard d'un bruit
		# puisse rabattre les deux pavillons sur le même profil.
		var ecoute := Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(i),.19)
		var ecart := Quaternion.from_euler(Vector3(avance,0,cote*.46))
		s.set_bone_pose_rotation(i,ecart*ecoute)
		s.set_bone_pose_scale(i,Vector3(1.13,1.58,1.15))

var bete := CorpsCheval.new()
var vieux := Acteur.new()
var lecture := preload("res://recit/lecture.gd").new()
var pied: Vector3
var oreilles := Oreilles.new()

func installer(fin: Node) -> void:
	var axe: Array = fin.t.axe_mule
	pied = Vector3(axe[0],0,axe[1])
	add_child(bete)
	bete.monte = true
	bete.scale = Vector3(.91,.855,.94)
	bete.os.get_node("Crins").hide()
	bete.os.add_child(oreilles)
	_robe(bete.os.get_node("Corps"))
	add_child(vieux)
	vieux.installer("vieux",fin.r.donnees.personnages.vieux,fin.ami.reseau,{"profil":"ancien","tenue":"burnous","variante":1})
	vieux.corps.poser(&"en_selle")
	lecture.installer(vieux.corps,fin.pages)
	fin.c.gens["vieux"] = vieux
	pas(0.,0.)
	reset_physics_interpolation()

func pas(t: float,dt: float) -> void:
	# La mule s'arrête puis hésite et s'écarte. Son cavalier reste en selle.
	var hesitation := smoothstep(26.5,28.,t)-smoothstep(28.,29.9,t)
	var reprise := maxf(0,t-29.)
	var de := pied+Vector3(-reprise*.63,0,minf(0,t-8.1)*1.36+reprise*1.12)
	de.y = Monde.hauteur(de.x,de.z)
	global_position = de
	rotation.y = -PI+.28*smoothstep(6,8,t)-.79*smoothstep(28,30,t)+.66*hesitation
	bete.avancer(1.36*(1.-smoothstep(7.7,8.35,t)+smoothstep(28.6,29.4,t)),dt)
	var assise := bete.assise()
	vieux.position = assise.origin*bete.scale+Vector3.DOWN*.083
	vieux.basis = assise.basis
	lecture.lecture = 1.-smoothstep(6.6,8.15,t)+smoothstep(24.6,25.9,t)-smoothstep(27.5,28.5,t)+smoothstep(34,35.6,t)
	vieux.corps.animer(Vector3.ZERO,true,dt)

func _robe(image: MeshInstance3D) -> void:
	# La peau de Barq reste partagée. Seule la copie locale reçoit le
	# dégradé du museau et la trame mate à grain court déjà utilisée sur la selle.
	var source := image.mesh as ArrayMesh
	var a := source.surface_get_arrays(0)
	var points: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var tons: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var zones: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
	var dos := Color("58483f")
	var ventre := Color("a99a85")
	var bout := Color("d2c2a8")
	var sombre := Color("372c26")
	for i in zones.size():
		if zones[i].x>.5: continue
		var p := Vector3(points[3*i],points[3*i+1],points[3*i+2])
		if p.y<.09: continue
		var ton := dos.lerp(ventre,.15+.58*smoothstep(-.65,.84,-uv[i].y))
		ton = ton.lerp(sombre,.81*(1.-smoothstep(.19,.62,p.y)))
		if p.z>.74 and p.y>1.22:
			var nez := -.8*(p.y-1.795)+.6*(p.z-.905)
			ton = ton.lerp(bout,smoothstep(.285,.435,nez))
			ton = ton.lerp(sombre,smoothstep(1.85,1.949,p.y))
			var narine := Vector2(nez-.493,.6*(p.y-1.795)+.8*(p.z-.905)-.019)
			if absf(p.x)>.035: ton = sombre.lerp(ton,smoothstep(.009,.028,narine.length()))
		ton.a = tons[i].a
		tons[i] = ton
		zones[i].x = 2.
		uv[i] = Vector2(p.z+.5*p.x,p.y-.41*p.x)*2.1
	a[Mesh.ARRAY_COLOR] = tons
	a[Mesh.ARRAY_TEX_UV] = uv
	a[Mesh.ARRAY_TEX_UV2] = zones
	var variante := ArrayMesh.new()
	variante.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a,[],{},source.surface_get_format(0))
	image.mesh = variante
