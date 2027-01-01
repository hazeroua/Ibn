extends Node3D
const Personne := preload("res://corps/couture/personne.gd")
const Surface := preload("res://corps/naturel/surface_appui.gd")
var args := OS.get_cmdline_user_args()
var cle := ""
var etape := -1
var erreurs := 0
var mesures := 0
var min_p := INF
var min_d := INF
var max_p := -INF
var donnees := ConfigFile.new()
var niveau := 0

func _ready() -> void:
	_lancer.call_deferred()

func _lancer() -> void:
	for n in range(1,4):
		if "--niveau="+str(n) in args: niveau=n
	var cam := Camera3D.new()
	add_child(cam)
	cam.look_at_from_position(Vector3(.5,1.3,-2.),Vector3.UP)
	var vus := {}
	for numero in Foule.RESERVE:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(numero,Personne.tenue_de_rue(Foule.PROFILS,numero,Foule.METIERS))
		p.paraitre(Vector3.ZERO,0.)
		var c := p.corps
		c.voisin=true
		c._mesurer()
		p.geste.equiper(&"",&"libre")
		cle=str(c.get_meta(&"couture"))+("+" if c.get_meta(&"dessus","")!="" else "")
		if vus.has(cle) and not "--tous" in args:
			p.free()
			continue
		vus[cle]=true
		var s := c.squelette
		var pans := s.get_node("Pans")
		pans.regler(niveau)
		s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		s.skeleton_updated.connect(_lire.bind(s))
		c._manuel=true
		c.prier()
		for t in [15.,29.]:
			etape=-1
			c.arbre.advance((15. if t<20. else 14.)-.35)
			for k in 7:
				etape=int(t>20.) if k==6 else -1
				pans.regler(niveau)
				c.animer(Vector3.ZERO,true,.05)
				await get_tree().process_frame
			etape=-1
		p.free()
		if "--un" in args: break
	print("Appuis ",mesures," paume mm ",min_p*1000," à ",max_p*1000," doigt min ",min_d*1000," erreurs ",erreurs)
	if "--cuire" in args and not "--un" in args and erreurs==0 and mesures==4*vus.size():
		var fichier := "res://corps/naturel/salut"+(str(niveau) if niveau else "")+".cfg"
		if donnees.save(fichier)!=OK: erreurs+=1
	get_tree().quit(int(mesures==0 or erreurs>0))

func _lire(s: Skeleton3D) -> void:
	if etape<0: return
	s.get_node("Pans").regler(niveau)
	var assis := etape==1
	if "--os" in args:
		for j in [32,33,34,35,36,37,40,41,43,46,49,65,66,67,68]:
			print(j," ",s.get_bone_name(j)," ",s.get_bone_parent(j)," ",s.get_bone_pose(j)," global ",s.get_bone_global_pose(j).origin)
	var surface := Surface.new()
	surface.charger(s)
	for i in 2:
		var m := s.get_bone_global_pose(12+24*i)
		var genou := s.get_bone_global_pose(29+24*i).origin
		if "--cuire" in args: _poser(s,i,assis,genou,surface)
		var d := surface.distance(s,i,assis)
		if "--un" in args: print("Pose ",cle," ",m," genou ",genou," melange ",s.get_node("Habit").get_blend_shape_value(0)," ",d)
		var echelle := s.global_basis.y.length()
		min_p=minf(min_p,d.x*echelle)
		min_d=minf(min_d,d.y*echelle)
		var q := s.get_bone_pose_rotation(12+i*24)
		var torsion := Quaternion(0,q.y,0,q.w).normalized()
		var paume := (torsion.inverse()*q)*Vector3.DOWN
		var deviation := rad_to_deg(asin(-paume.z))
		var pli := rad_to_deg(atan2((1.-i*2.)*paume.x,-paume.y))
		if deviation< -45 or deviation>20 or pli< -70 or pli>80:
			erreurs+=1
			print("Poignet ",cle," ",etape,i," ",deviation," ",pli)
		max_p=maxf(max_p,d.x*echelle)
		mesures+=1
		if d.x*echelle>.015 or d.x<0 or d.y<0 or not d.is_finite():
			erreurs+=1
			print("Ecart ",cle," ",etape," ",i," ",d*1000)

# Hors ligne seulement. Une rotation autour de la charnière et une
# orientation du bras, sans modifier la longueur d'aucun segment.
func _bras(s: Skeleton3D,i: int,cible: Transform3D) -> void:
	var j := 9+24*i
	var signe := i*2.-1.
	var epaule := s.get_bone_global_pose(j).origin
	var axe := epaule.direction_to(cible.origin)
	var h := s.get_bone_rest(j+1).origin
	var b := s.get_bone_rest(j+3).origin
	var cosinus := ((cible.origin-epaule).length_squared()-h.length_squared()-b.length_squared()-2*h.x*b.x)/(2.*h.y*b.y)
	var angle := acos(clampf(cosinus,-.999,.999))
	var coude := Basis(Vector3.RIGHT,angle)
	var local := (h+coude*b).normalized()
	var y := (h-local*local.dot(h)).normalized()
	var z := local.cross(y)
	var pole := Vector3(.35*signe,-.35,1.)
	var vers := (pole-axe*axe.dot(pole)).normalized()
	var bras := Basis(axe,vers,axe.cross(vers))*Basis(local,y,z).transposed()
	var q := (s.get_bone_global_pose(j-1).basis.inverse()*bras).get_rotation_quaternion()
	var main := ((bras*coude).inverse()*cible.basis).get_rotation_quaternion()
	s.set_bone_pose_rotation(j,q)
	s.set_bone_pose_rotation(j+1,coude.get_rotation_quaternion())
	s.set_bone_pose_rotation(j+2,Quaternion.IDENTITY.slerp(Quaternion(0,main.y,0,main.w).normalized(),.58))
	s.set_bone_pose_rotation(j+3,main)
	s.set_bone_pose_rotation(65+2*i,Quaternion.IDENTITY.slerp(q,.5))
	s.set_bone_pose_rotation(66+2*i,Quaternion(Vector3.RIGHT,angle*.5))

func _poser(s: Skeleton3D,i: int,assis: bool,genou: Vector3,surface: Surface) -> void:
	var signe := i*2.-1.
	for doigt in 4:
		for k in 3:
			var j := 16+24*i+doigt*3+k
			var ecart := (-.065 if assis else -.027)*(doigt-1.6) if k==0 else .0
			s.set_bone_pose_rotation(j,Quaternion.from_euler(Vector3(-ecart,0.,-signe*(-.17 if k==0 else .015))))
	for k in 3:
		s.set_bone_pose_rotation(13+24*i+k,Quaternion.from_euler(Vector3(-.04 if k==0 else -.07,(-.73 if k==0 else -.04)*signe,(.24 if k==0 else .015)*signe)))
	var poignet := genou+Vector3(.013*signe,.16,.154) if assis else genou+Vector3(.018*signe,.072,-.16)
	var normale := Vector3.UP if assis else Vector3.FORWARD
	var meilleur := INF
	var trouve := Transform3D.IDENTITY
	var initial := poignet
	# Pour la maille détaillée, conserver le centre du genou sur son axe.
	var decalages := [0.] if niveau==0 else [0.,.019,-.019,.034,-.034]
	var pentes := range(-5,7) if niveau==0 else range(-6,8)
	for glisse in decalages:
		if meilleur<.010: break
		for changement in [0.,.014,-.014,.028,.041,-.028]:
			if meilleur<.004: break
			poignet=initial+Vector3(signe*changement,0. if assis else glisse,glisse if assis else 0.)
			for k: int in pentes:
				var pente := (.14 if assis else -.05)+k*.08
				var y := Vector3(.065*signe,pente,1.).normalized() if assis else Vector3(.021*signe,1.,-pente).normalized()
				var z := (normale*signe).cross(y).normalized()
				var vise := Transform3D(Basis(y.cross(z),y,z),poignet)
				_bras(s,i,vise)
				surface.lier(s)
				var d := surface.distance(s,i,assis)
				if not d.is_finite(): continue
				var cout := maxf(0.,d.x-d.y)+.23*absf(d.x-d.y)+.00065*absf(k)
				if niveau==0: cout=absf(d.x-d.y)+.001*absf(k)
				if cout<meilleur:
					vise.origin+=normale*(.0045-minf(d.x,d.y))
					_bras(s,i,vise)
					var q := s.get_bone_pose_rotation(12+i*24)
					var torsion := Quaternion(0,q.y,0,q.w).normalized()
					var v := (torsion.inverse()*q)*Vector3.DOWN
					var dev := rad_to_deg(asin(-v.z))
					var pli := rad_to_deg(atan2(-signe*v.x,-v.y))
					if dev< -44. or dev>19. or pli< -69.5 or pli>79.: continue
					meilleur=cout
					trouve=vise
	if meilleur==INF:
		erreurs+=1
		print("Hors appui ",cle)
		return
	_bras(s,i,trouve)
	surface.lier(s)
	# Sur les mailles réduites, l'appui peut basculer d'une facette à la suivante.
	# Mesurer à nouveau après la résolution, en restant hors du tissu.
	var reel := surface.distance(s,i,assis)
	if reel.x>.014 and reel.y>.002:
		trouve.origin-=normale*minf(reel.x-.014,reel.y-.002)
		_bras(s,i,trouve)
		surface.lier(s)
	var liste: Array[Quaternion]=[]
	for j in range(9+24*i,28+24*i): liste.append(s.get_bone_pose_rotation(j))
	for j in [65+2*i,66+2*i]: liste.append(s.get_bone_pose_rotation(j))
	print("Cuisson ",cle," ",etape,i," ",trouve.origin-genou," ",trouve.basis.y," ",liste[3].get_euler())
	donnees.set_value(cle,str(etape,i),liste)