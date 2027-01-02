extends Node3D
## Rejouer les mêmes demandes dans la ville ou sur un sol de contrôle.
const Couture := preload("res://corps/couture/personne.gd")
const R := preload("res://foule/liens.gd").Rencontre
const E := PassantFoule.Etat
const NOMS := ["fontaine","vendeur","pains","lettre"]
const DT := .05
var camera: Camera3D
var rendu := DisplayServer.get_name()!="headless"
var vides := 0
var retour := 0
var retraits:=Vector2i.ZERO
var maximum := 0
var actif := 0
var croises := 0
var etoles := 0
var minimum := INF
var serie := 0
var anomalies := 0
var plongee := "--plongee" in OS.get_cmdline_user_args()
var trace := "--trace" in OS.get_cmdline_user_args()
var lectures := 0
var prises := 0
var paumes:=Vector2.ZERO

func _paumes() -> void:
	lectures+=1
	var s:=a.corps.squelette
	paumes=Vector2(s.get_bone_global_pose(12).origin.y,s.get_bone_global_pose(36).origin.y)
var photo: Image
var a: PassantFoule
var b: PassantFoule

func _ready() -> void:
	seed(1347)
	Heure.regler(10.)
	Heure.set_process(false)
	Reglages.qualite=2
	get_tree().physics_interpolation=false
	Engine.physics_ticks_per_second=20
	_revoir.call_deferred()

func _revoir() -> void:
	Couture.precharger()
	if "--ecarts" in OS.get_cmdline_user_args():
		for nom in Couture._collection:
			preload("res://corps/couture/outils/ecarts.gd").mesurer(nom,Couture._collection[nom])
		get_tree().quit()
		return
	for nom in Couture._collection:
		var peau:=Couture._collection[nom]
		if peau.get_meta("port")=="rejete": etoles+=1
		for variante: ArrayMesh in peau.get_meta("variantes",[]):
			if variante.get_meta("port")=="rejete" and peau.get_meta("port")!="rejete": etoles+=1
	if rendu:
		for lieu in ["terre","lumiere","ville"]:
			add_child((load("res://%s/%s.tscn"%[lieu,lieu]) as PackedScene).instantiate())
	else:
		var sol:=StaticBody3D.new()
		var forme:=CollisionShape3D.new()
		forme.shape=WorldBoundaryShape3D.new()
		sol.add_child(forme)
		add_child(sol)
	camera=Camera3D.new()
	add_child(camera)
	camera.make_current()
	Monde.camera=camera
	camera.fov=36
	if rendu: Monde.pret.emit()
	await get_tree().physics_frame
	if not rendu and "--incidents" in OS.get_cmdline_user_args():
		await _incidents()
		get_tree().quit(int(anomalies>0))
		return
	for i in 4:
		if trace and i>0: break
		if plongee and i!=2: continue
		seed(1347+i)
		var q:=Vector3(30,12,-11.2) if i==0 else Vector3(30,12,72)
		q.y=Monde.sol_sous(q) if rendu else 0.
		var centre:=q+Vector3.UP*(1.12 if i==3 else .96)
		camera.look_at_from_position(centre+Vector3(.34 if i!=3 else 0.,.21,[3.2,3.55,4.6,2.52][i]),centre)
		if plongee:
			var sol:=q-Vector3.BACK*.45
			camera.projection=Camera3D.PROJECTION_ORTHOGONAL
			camera.size=3.55
			camera.look_at_from_position(sol+Vector3(0,2.55,.09),sol)
		a=_acteur([&"paysan",&"marchand",&"boulanger",&"lettre"][i],q-Vector3.RIGHT*(.59 if i in [1,2] else 0.),-PI*.5,92)
		a.corps.squelette.skeleton_updated.connect(_paumes)
		b=_acteur(&"apprenti",q+Vector3.RIGHT*.59,PI*.5,93)
		b.ranger()
		a.etat=E.VENDEUR if i==1 else E.PAUSE
		if i==2:
			a.geste.equiper(&"",&"pain")
			b.paraitre(q+Vector3.RIGHT*.59,PI*.5)
			b.etat=E.PAUSE
			a.attente=30
			b.attente=30
		if i==1: a.poser(&"vendre")
		if i==0:
			b.paraitre(q+Vector3.RIGHT*1.18,PI*.5)
			b.etat=E.PAUSE
			a.lien.rencontrer(a,b,R.BAVARDER)
			a.lien.preter_attention(a,b,true,&"offre")
		if i==3:
			Couture.teindre(a.geste.relais.pans.habit,Color("345856").srgb_to_linear())
		serie=0
		if rendu: photo=Image.create_empty(6*320,6*240,false,Image.FORMAT_RGB8)
		for k in range(-10,161):
			await get_tree().physics_frame
			if trace and k>42:
				camera.look_at_from_position(centre+Vector3(.34,.21,3.2).rotated(Vector3.UP,(k-42)*.05),centre)
			if i==0 and k==0:
				b.ranger()
				a.attente=30
			if i==2 and k==40:
				b.lien.rencontrer(b,a,R.SALUER)
				b.lien.fin=2.
			if i==1 and k==80:
				b.paraitre(q+Vector3.RIGHT*.59,PI*.5)
				b.etat=E.PAUSE
				b.lien.rencontrer(b,a,R.MARCHANDER)
			_avancer(a,1.,i)
			if b.visible: _avancer(b,-1.,i)
			if k<0: continue
			if i==2:
				var d:=Vector2(a.position.x-b.position.x,a.position.z-b.position.z).length()
				minimum=minf(minimum,d)
				if d<a.agent.radius+b.agent.radius: croises+=1
			if rendu: await RenderingServer.frame_post_draw
			if i==2:
				if not a.geste._objet.is_visible_in_tree() or a.geste._charge!=&"pain" or b.geste._objet.visible:
					anomalies+=1
				if a.geste.nom==&"charger" or b.geste.nom==&"aider": anomalies+=1
				if k==160 and (a.position.x<=q.x or b.position.x>=q.x): anomalies+=1
			var contact:=_face()
			_observer(a,contact)
			if b.visible: _observer(b,contact)
			if i==1 and contact and (a.corps.pose==&"parler" or b.corps.pose==&"parler"): actif+=1
			if not b.visible:
				serie=serie+1 if maxf(paumes.x,paumes.y)>1.05 else 0
				maximum=maxi(maximum,serie)
			else: serie=0
			if rendu and k%5==0:
				var vue:=get_viewport().get_texture().get_image()
				vue.convert(Image.FORMAT_RGB8)
				vue.resize(320,240,Image.INTERPOLATE_LANCZOS)
				var n:=k/5
				photo.blit_rect(vue,Rect2i(0,0,320,240),Vector2i(n%6*320,n/6*240))
		if rendu:
			var chemin: String=OS.get_environment("VUES")+"-"+NOMS[i]+".jpg"
			print(chemin," ",photo.save_jpg(chemin,.94))
		a.free()
		b.free()
	if not rendu: await _incidents()
	print("avec client ",actif," retrait ",retour)
	print("essai : gestes vides ",vides," bras levé (pas de 50 ms) ",maximum," croisements ",croises," minimum ",minimum," étoles ",etoles)
	print("Lectures des mains ",lectures," anomalies ",anomalies," étole visible ",prises)
	var ok:=vides==0 and maximum<=20 and croises==0 and etoles+prises==0 and anomalies==0 and lectures>0 and (trace or plongee or actif>0)
	print("VERDICT gens ","OK" if ok else "ÉCHEC")
	get_tree().quit(int(not ok))

func _acteur(profil: StringName,q: Vector3,cap: float,n: int) -> PassantFoule:
	var p:=PassantFoule.new()
	add_child(p)
	p.preparer(n,{"profil":profil,"dessus":true,"variante":2})
	p.paraitre(q,cap)
	p.corps.voisin=true
	p.geste.equiper(&"",&"libre")
	p.poser(&"attendre")
	p.attente=30
	if p.geste.relais.pans.habit.mesh.get_meta("port","")=="rejete": prises+=1
	return p

func _avancer(p: PassantFoule,sens: float,i: int) -> void:
	if i==2 and (p.sans_but or p.etat==E.MARCHE):
		p.etat=E.MARCHE
		p.poser(&"debout")
		p.lien.temps(p,DT)
		p._bouger(Vector3.RIGHT*sens*1.1,DT,true)
	else:
		p.vivre(DT)

# Ne pas réutiliser le prédicat de jeu pour établir le verdict.
func _face() -> bool:
	if not b.is_visible_in_tree() or b.lien.partenaire!=a or a.lien.partenaire!=b: return false
	var d:=b.position-a.position
	if d.length_squared()>6.25: return false
	d.y=0.
	d=d.normalized()
	return -a.basis.z.dot(d)>.45 and b.basis.z.dot(d)>.45

const CLIPS := [&"parler",&"vendre",&"dialogue_assis"]
const SIGNES := [&"offre",&"compte",&"parler",&"vendre",&"payer",&"montre",&"bonjour",&"aider"]

func _observer(p: PassantFoule,contact: bool) -> void:
	var cote:=int(p==b)
	if contact:
		retraits[cote]=0
		return
	var lu: StringName=p.corps.arbre.get("parameters/etat/current_state")
	var g:=p.geste
	if lu in CLIPS or (g.nom in SIGNES and g.temps>0):
		# Le fondu du départ est borné à six pas pour chaque personne.
		if g.get("retrait") and retraits[cote]<6:
			retraits[cote]+=1
			retour=maxi(retour,retraits[cote])
		else:
			if vides<3: print("Vide ",p.profil," ",lu," ",g.nom," ",g.get("retrait")," ",p.position)
			vides+=1

# Épreuves au sol sans rendu, avec les mêmes passants et le même pas de physique.
class Averse extends Node:
	var intensite := 0.

func _incidents() -> void:
	var faune:=Node.new()
	faune.name="Faune"
	get_parent().add_child(faune)
	var pluie:=Averse.new()
	pluie.name="Pluie"
	faune.add_child(pluie)
	camera.look_at_from_position(Vector3(.34,1.15,3.55),Vector3.UP)
	for cause: String in ["fin","départ","choc","prière","pluie","champ","dos","distance","gauche","droite","deux"]:
		a=_acteur(&"marchand",Vector3.LEFT*.59,-PI*.5,92)
		b=_acteur(&"apprenti",Vector3.RIGHT*.59,PI*.5,93)
		a.etat=E.PAUSE
		b.etat=E.PAUSE
		await get_tree().physics_frame
		a.lien.rencontrer(a,b,R.BAVARDER)
		a.lien.preter_attention(a,b,true,&"offre")
		for k in 12:
			await get_tree().physics_frame
			a.vivre(DT)
			b.vivre(DT)
		var valide:=a.corps.pose==&"parler" and a.geste.importance>0
		var obstacles:=Node3D.new()
		add_child(obstacles)
		var bloque:=cause in ["gauche","droite","deux"]
		match cause:
			"départ": b.ranger()
			"choc": b.corps.equilibre._impact=.25
			"prière": b.appele=true
			"pluie": pluie.intensite=1.
			"champ": camera.rotation.y=PI
			"dos": b.rotation.y=-PI*.5
			"distance": b.position.x+=2.
			_:
				a.lien.fin=0.
				if bloque:
					if cause!="gauche": _obstacle(obstacles,.78)
					if cause!="droite": _obstacle(obstacles,-.78)
		var ecart:=INF
		for k in (75 if bloque else 10):
			await get_tree().physics_frame
			a.vivre(DT)
			if b.visible: b.vivre(DT)
			if bloque:
				ecart=minf(ecart,Vector2(a.position.x-b.position.x,a.position.z-b.position.z).length())
		if cause=="champ":
			# La caméra se détourne : la conversation doit continuer.
			valide=valide and a.lien.partenaire==b and b.lien.partenaire==a
		else:
			valide=valide and not a.lien.partenaire and not b.lien.partenaire and not a.geste.importance and not b.geste.importance
			valide=valide and a.corps.pose not in CLIPS and b.corps.pose not in CLIPS
		if bloque:
			valide=valide and ecart>=.72 and a.sans_but and b.sans_but
			valide=valide and (absf(b.position.z)>.8 if cause=="deux" else absf(a.position.z)>.8)
		if not valide: anomalies+=1
		if not valide or "--incidents" in OS.get_cmdline_user_args(): print(cause," ",valide," ",a.position," ",b.position)
		obstacles.free()
		a.free()
		b.free()
		pluie.intensite=0.
		camera.look_at(Vector3.UP)
	faune.free()
	print("Incidents en échec ",anomalies)

func _obstacle(parent: Node3D,z: float) -> void:
	var mur:=StaticBody3D.new()
	var forme:=CollisionShape3D.new()
	var boite:=BoxShape3D.new()
	boite.size=Vector3(1.34,2.,.18)
	forme.shape=boite
	mur.add_child(forme)
	mur.position=Vector3(-.69,1.,z)
	mur.collision_layer=Monde.COUCHE_DECOR
	parent.add_child(mur)
