extends RefCounted
## Les scènes à un seul figurant, jouées par tout le corps.
## Une partition par scène : le bassin, le dos, la tête, les pieds et les
## mains ont chacun leurs clés, décalées. Le poids précède la main, le
## regard précède le poids. Les mains et les semelles sont des buts : ce
## qui touche quelque chose le touche vraiment, quelle que soit la taille.
const Limites := preload("res://corps/naturel/limites.gd")
const Partition := preload("res://corps/naturel/partitions.gd")
const TETE := 5
const LEVRE := Vector3(0.,1.567,-.116)
const RAYON := .061
const BORD := .059
const TAILLE := Vector3(.56,1.08,.56)
## Axe du gobelet dans la main : le pouce est du côté du bord.
const AXE := Vector3(0.,.19,-.982)
const CHEVILLE := .085
const PLANTE := Vector3(0.,-.085,-.095)
var _pieds := [Transform3D.IDENTITY,Transform3D.IDENTITY]
var _sol := 0.
var _part := 0.
var anse := Vector3.ZERO

## Hermite monotone : les clés traversées gardent leur élan, les paliers
## et les changements de sens s'arrêtent sans dépasser.
static func voie(c: Array,t: float) -> float:
	var n := c.size()
	if t<=c[0]: return c[1]
	if t>=c[n-2]: return c[n-1]
	var i := 0
	while t>c[i+2]: i+=2
	var h: float=c[i+2]-c[i]
	var p: float=(c[i+3]-c[i+1])/h
	var a := 0.
	var b := 0.
	if i>0: a=_pente((c[i+1]-c[i-1])/(c[i]-c[i-2]),p)
	if i+4<n: b=_pente(p,(c[i+5]-c[i+3])/(c[i+4]-c[i+2]))
	var u: float=(t-c[i])/h
	var v := 1.-u
	return c[i+1]*v*v*(1.+2.*u)+c[i+3]*u*u*(3.-2.*u)+h*u*v*(a*v-b*u)

static func _pente(p: float,q: float) -> float:
	return 0. if p*q<=0. else 2.*p*q/(p+q)

static func levre(s: Skeleton3D) -> Vector3:
	return s.get_bone_global_pose(TETE)*(s.get_bone_global_rest(TETE).affine_inverse()*LEVRE)

## Le point du bord posé contre la lèvre, lu sur le gobelet affiché.
static func bord(s: Skeleton3D,objet: Node3D) -> Vector3:
	var b := s.global_basis.inverse().orthonormalized()*objet.global_basis
	var haut := b.y.normalized()
	var vers := s.get_bone_global_pose(TETE).basis.z
	vers=(vers-haut*vers.dot(haut)).normalized()
	return s.to_local(objet.global_position)+b.y*BORD+vers*b.x.length()*RAYON

func jouer(p: PassantFoule) -> void:
	var s := p.corps.squelette
	var solo := p.lien.solo
	var cote := float(p.geste.fixe.cote)
	var seau := solo.objet==&"seau"
	var marche := solo.marche()
	var t := 0. if marche else solo.temps
	var fin := solo.duree()
	var entier := 0. if marche else smoothstep(0.,.55,t)*smoothstep(fin,fin-.5,t)
	if marche:
		_part=0.
		for i in 2: _pieds[i]=s.get_bone_global_pose(30+24*i)
		balancer(s,9 if cote>0. else 33,-cote,p.corps._marche,p.geste.style.ampleur)
	else:
		_corps(s,Partition.SEAU if seau else Partition.GOBELET,t,fin,cote,entier,p.corps._temps)
	if seau: _seau(p,s,t,cote,entier)
	else: _gobelet(p,s,t,cote,entier)

func _corps(s: Skeleton3D,c: Dictionary,t: float,fin: float,cote: float,w: float,horloge: float) -> void:
	var venus := [s.get_bone_global_pose(30),s.get_bone_global_pose(54)]
	var souffle := sin(horloge*1.65)
	var lent := sin(horloge*.53)
	# Le bassin.
	var place := Vector3(cote*voie(c.bx,t)+.006*lent,s.get_bone_rest(1).origin.y+voie(c.by,t),voie(c.bz,t))
	var tour := Quaternion.from_euler(Vector3(-voie(c.penche,t),cote*voie(c.lacet,t),cote*voie(c.roulis,t)+.008*lent))
	s.set_bone_pose_rotation(0,Quaternion.IDENTITY)
	s.set_bone_pose_position(1,s.get_bone_pose_position(1).lerp(place,w))
	s.set_bone_pose_rotation(1,s.get_bone_pose_rotation(1).slerp(tour,w))
	# Les pieds, sur leur appui. Un pas déplace le pied par un arc.
	var buts := [Transform3D.IDENTITY,Transform3D.IDENTITY]
	for i in 2:
		var signe := -1. if i==0 else 1.
		var devant := signe!=cote
		var arrive := smoothstep(.0,.34,t) if devant else smoothstep(.22,.52,t)
		var pas := voie(c.pas,t) if devant else 0.
		var leve := voie(c.leve,t) if devant else 0.
		var talon := 0. if devant else voie(c.talon,t)
		var b := Basis(Vector3.UP,-signe*.16)*Basis(Vector3.RIGHT,-talon)
		var plante := Vector3(signe*.105,CHEVILLE+_sol,.02-pas)+Basis(Vector3.UP,-signe*.16)*PLANTE
		var but := Transform3D(b,plante-b*PLANTE+Vector3.UP*leve)
		var parti: Transform3D=_pieds[i]
		var chemin := Vector2(but.origin.x-parti.origin.x,but.origin.z-parti.origin.z).length()
		but=Transform3D(parti.basis.orthonormalized().slerp(but.basis,arrive),parti.origin.lerp(but.origin,arrive)+Vector3.UP*minf(.05,chemin*.35)*sin(PI*arrive))
		var retour := smoothstep(fin-.5,fin,t)
		if retour>0.:
			var v: Transform3D=venus[i]
			but=Transform3D(but.basis.slerp(v.basis.orthonormalized(),retour),but.origin.lerp(v.origin,retour)+Vector3.UP*.03*sin(PI*retour))
		buts[i]=but
	# Une jambe ne s'allonge pas : le bassin descend s'il le faut.
	for passe in 2:
		for i in 2:
			var k := 28+24*i
			var hanche := s.get_bone_global_pose(k).origin
			var l := s.get_bone_pose_position(k+1).length()+s.get_bone_pose_position(k+2).length()-.004
			var ecart: Vector3=hanche-buts[i].origin
			var plat := Vector2(ecart.x,ecart.z).length_squared()
			var trop := ecart.y-sqrt(maxf(.01,l*l-plat))
			if trop>0.: s.set_bone_pose_position(1,s.get_bone_pose_position(1)+Vector3.DOWN*trop)
	for i in 2:
		var signe := -1. if i==0 else 1.
		var k := 28+24*i
		_membre(s,k,buts[i].origin,Vector3(signe*.22,0.,-1.),-1.,1.)
		s.set_bone_pose_rotation(k+2,(s.get_bone_global_pose(k+1).basis.orthonormalized().inverse()*buts[i].basis).get_rotation_quaternion())
	# Le dos se plie en deux endroits, la tête garde son propre but.
	var dos := voie(c.dos,t)+.012*souffle
	var cote_dos := cote*voie(c.cote_dos,t)-.006*lent
	var vrille := cote*voie(c.vrille,t)
	_os(s,2,Quaternion.from_euler(Vector3(-dos*.45,vrille*.4,cote_dos*.45)),w)
	_os(s,3,Quaternion.from_euler(Vector3(-dos*.55,vrille*.6,cote_dos*.55)),w)
	var torse := s.get_bone_global_pose(3).basis.get_rotation_quaternion()
	var regard := Quaternion.from_euler(Vector3(voie(c.tete,t),cote*voie(c.cou,t),cote*voie(c.incline,t)))
	var ecart := (torse.inverse()*regard).normalized()
	if ecart.w<0.: ecart=-ecart
	var angle := ecart.get_angle()
	if angle>1.05: ecart=Quaternion.IDENTITY.slerp(ecart,1.05/angle)
	_os(s,4,Quaternion.IDENTITY.slerp(ecart,.42),w)
	_os(s,5,Quaternion.IDENTITY.slerp(ecart,.58),w)
	var yeux := Quaternion.from_euler(Vector3(voie(c.yeux,t),0.,0.))
	_os(s,6,yeux,w)
	_os(s,7,yeux,w)
	var hausse := voie(c.epaules,t)+.01*souffle
	_os(s,8,Quaternion.from_euler(Vector3(0.,0.,-hausse)),w)
	_os(s,32,Quaternion.from_euler(Vector3(0.,0.,hausse)),w)

static func _os(s: Skeleton3D,i: int,q: Quaternion,w: float) -> void:
	s.set_bone_pose_rotation(i,q if w>=1. else s.get_bone_pose_rotation(i).slerp(q,w))

## Deux os vers un but, le coude ou le genou du côté de `pole`.
static func _membre(s: Skeleton3D,k: int,but: Vector3,pole: Vector3,sens: float,w: float) -> void:
	var haut := s.get_bone_global_pose(k).origin
	var a := s.get_bone_pose_position(k+1).length()
	var fin := k+2 if sens<0. else k+3
	var b := s.get_bone_pose_position(fin).length()
	var n := but-haut
	var d := clampf(n.length(),absf(a-b)+.02,a+b-.003)
	n=n.normalized()
	var p := (pole-n*pole.dot(n)).normalized()
	var c := clampf((a*a+d*d-b*b)/(2.*a*d),-1.,1.)
	var u := n*c+p*sqrt(1.-c*c)
	var coude := haut+u*a
	var f := (haut+n*d-coude).normalized()
	var x := n.cross(-p)*sens
	var base := Basis(x,-u,x.cross(-u))
	var parent := s.get_bone_global_pose(s.get_bone_parent(k)).basis.orthonormalized()
	var ancien := s.get_bone_pose_rotation(k)
	var ancien_pli := s.get_bone_pose_rotation(k+1)
	s.set_bone_pose_rotation(k,(parent.inverse()*base).get_rotation_quaternion())
	s.set_bone_pose_rotation(k+1,Quaternion(Vector3.RIGHT,sens*acos(clampf(u.dot(f),-1.,1.))))
	var bout := s.get_bone_global_pose(fin).origin-haut
	base=Basis(Quaternion(bout.normalized(),n))*base
	s.set_bone_pose_rotation(k,(parent.inverse()*base).get_rotation_quaternion())
	if w<1.:
		s.set_bone_pose_rotation(k,ancien.slerp(s.get_bone_pose_rotation(k),w))
		s.set_bone_pose_rotation(k+1,ancien_pli.slerp(s.get_bone_pose_rotation(k+1),w))
	if sens>0.:
		# Les os de volume de la manche suivent à moitié.
		s.set_bone_pose_rotation(65 if k==9 else 67,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k),.5))
		s.set_bone_pose_rotation(66 if k==9 else 68,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k+1),.5))

## Orienter la main : l'avant-bras tourne d'abord, le poignet finit.
## `local` est une direction de la main, `vers` où elle doit regarder.
static func _tourner(s: Skeleton3D,k: int,cote: float,local: Vector3,vers: Vector3,w: float) -> void:
	var a := s.get_bone_global_pose(k+1).basis.orthonormalized().inverse()*vers
	var angle := atan2(a.x,a.z)-atan2(local.x,local.z)
	angle=clampf(wrapf(angle,-PI,PI),-1.75,1.75)
	var q := Quaternion(Vector3.UP,angle)
	q=Limites.poignet((Quaternion((q*local).normalized(),a.normalized())*q).normalized(),-cote)
	if w<1.: q=s.get_bone_pose_rotation(k+3).slerp(q,w)
	s.set_bone_pose_rotation(k+3,q)
	s.set_bone_pose_rotation(k+2,Quaternion.IDENTITY.slerp(Quaternion(0,q.y,0,q.w).normalized(),.58))

## Un triplet de flexions par doigt, puis le pouce. `f` ferme la main.
static func _doigts(s: Skeleton3D,k: int,cote: float,prise: Array,f: float,w: float) -> void:
	var os := k+7
	for i in 4:
		for j in 3:
			var ouvert: float=Partition.DETENDUE[i+1][j]
			var ferme: float=prise[i+1][j]
			_os(s,os+i*3+j,Quaternion(Vector3.BACK,-cote*lerpf(ouvert,ferme,f)),w)
	var pouce: Vector3=Vector3(Partition.DETENDUE[0]).lerp(prise[0],f)*Vector3(1.,cote,cote)
	_os(s,k+4,Quaternion.from_euler(pouce),w)
	_os(s,k+5,Quaternion.from_euler(Vector3(-.19,.13*cote,pouce.z*.67)),w)
	_os(s,k+6,Quaternion.from_euler(Vector3(-.13,.14*cote,-.08*cote)),w)

## Le bras au repos : il pend de l'épaule, coude souple, paume vers la cuisse.
static func _pendre(s: Skeleton3D,k: int,cote: float,avance: float) -> Vector3:
	return s.get_bone_global_pose(k).origin+Vector3(cote*.085,-.505,-.085-avance)

func _gobelet(p: PassantFoule,s: Skeleton3D,t: float,cote: float,w: float) -> void:
	var c := Partition.GOBELET
	var k := 33 if cote>0. else 9
	var autre := 42-k
	var torse := s.get_bone_global_pose(3)
	var centre := p.geste.fixe.centre
	# Tenu devant soi, l'avant-bras presque à plat, le coude près du corps.
	var balance := sin(TAU*p.corps._cycle)*p.corps._marche
	var tenu := torse*Vector3(cote*voie(c.tenu_x,t),voie(c.tenu_y,t)-.013*absf(balance),voie(c.tenu_z,t)-.012*balance)
	var monte := voie(c.monte,t)
	var verse := voie(c.verse,t)
	var face := s.get_bone_global_pose(TETE).basis.z
	var plat := Vector3(face.x,0.,face.z).normalized()
	var axe := Vector3.UP*cos(verse)+plat*sin(verse)
	var vers := (plat-axe*plat.dot(axe)).normalized()
	var bouche := levre(s)-vers*RAYON*TAILLE.x-axe*BORD*TAILLE.y
	# L'arc passe devant la poitrine, jamais au travers.
	var creux := Vector3(cote*.035,-.02,-.085)*4.*monte*(1.-monte)
	var but := tenu.lerp(bouche,monte)+creux
	var pole := Vector3(cote*.5,-1.,.42).lerp(Vector3(cote*1.15,-1.,-.12),monte)
	for passe in 4:
		var m := s.get_bone_global_pose(k+3)
		_membre(s,k,but-m.basis*centre,pole,1.,1.)
		_tourner(s,k,cote,AXE,axe,1.)
	_doigts(s,k,cote,Partition.VERRE,1.,1.)
	var main := s.get_bone_global_pose(k+3)
	var b := main.basis.orthonormalized()*Basis(Quaternion(Vector3.UP,AXE))
	b=Basis(Quaternion(b.y,axe))*b
	p.geste._objet.transform=Transform3D(b.scaled_local(TAILLE),main*centre)
	if w>0.: _libre(s,autre,-cote,w,p.corps._temps)

static func _libre(s: Skeleton3D,k: int,cote: float,w: float,horloge: float) -> void:
	_membre(s,k,_pendre(s,k,cote,.008*sin(horloge*.71)),Vector3(cote*.35,-.1,1.),1.,w)
	_tourner(s,k,cote,Vector3(-cote,0.,0.),Vector3(-cote,0.,.25),w)
	_doigts(s,k,cote,Partition.DETENDUE,0.,w)

## Le bras libre d'un marcheur : un pendule accroché à l'épaule, en
## opposition avec la jambe du même côté. Le coude plie en avançant et se
## rouvre derrière. La phase vient des pieds affichés, jamais d'un autre film.
static func balancer(s: Skeleton3D,k: int,cote: float,w: float,ample: float) -> void:
	var meme := 54 if cote>0. else 30
	var phase := clampf((s.get_bone_global_pose(meme).origin.z-s.get_bone_global_pose(84-meme).origin.z)/.52,-1.,1.)
	var haut := .05+phase*(.33 if phase>0. else .25)*ample
	var parent := s.get_bone_global_pose(k-1).basis.orthonormalized()
	var q := Quaternion(Vector3.BACK,cote*.085)*Quaternion(Vector3.RIGHT,haut)
	_os(s,k,parent.get_rotation_quaternion().inverse()*q,w)
	_os(s,k+1,Quaternion(Vector3.RIGHT,.17+.13*(phase+1.)*ample),w)
	s.set_bone_pose_rotation(65 if k==9 else 67,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k),.5))
	s.set_bone_pose_rotation(66 if k==9 else 68,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k+1),.5))
	# Le poignet traîne derrière l'avant-bras, paume vers la cuisse.
	var main := Quaternion(Vector3.UP,cote*.22)*Quaternion(Vector3.RIGHT,.10-.09*phase)
	_os(s,k+3,main,w)
	_os(s,k+2,Quaternion(Vector3.UP,cote*.13),w)
	_doigts(s,k,cote,Partition.DETENDUE,0.,w)

func _seau(p: PassantFoule,s: Skeleton3D,t: float,cote: float,w: float) -> void:
	var c := Partition.SEAU
	var solo := p.lien.solo
	var k := 33 if cote>0. else 9
	var autre := 42-k
	var bien := p.geste._objet
	var centre := p.geste.fixe.centre
	var fond := -bien.mesh.get_aabb().position.y
	# La main qui porte : bras long, tiré par le poids.
	var epaule := s.get_bone_global_pose(k).origin
	var balance := sin(TAU*p.corps._cycle)*p.corps._marche
	var porte := epaule+Vector3(cote*.115,-.605,-.02-.045*balance*cote)
	var depose := Vector3(cote*Partition.DEPOT.x,fond+_sol,Partition.DEPOT.z)
	if solo.au_sol or solo.repris: depose=anse
	var pose := voie(c.pose,t)
	var but := porte.lerp(depose,pose)+Vector3(cote*.05,0.,0.)*4.*pose*(1.-pose)
	# La main vide : elle quitte l'anse, puis se cale sur les reins.
	var vide := voie(c.vide,t)
	if vide>0.:
		but=but.lerp(_pendre(s,k,cote,0.),vide)
	var reins := voie(c.reins,t)
	var bassin := s.get_bone_global_pose(1)
	var hanche := bassin*Vector3(cote*.185,.095,.075)
	var recul := Vector3(cote*.13,-.02,.05)*4.*reins*(1.-reins)
	but=but.lerp(hanche,reins)+recul
	var pole := Vector3(cote*.3,-.1,1.).lerp(Vector3(cote*1.1,-.1,.75),reins)
	var serre := voie(c.serre,t)
	for passe in 3:
		var m := s.get_bone_global_pose(k+3)
		_membre(s,k,but-m.basis*centre,pole,1.,1.)
		# Le crochet des doigts regarde le ciel, la paume la cuisse.
		_tourner(s,k,cote,Vector3(-cote,0.,0.),Vector3(-cote,0.,.1).lerp(Vector3(-cote,-.35,-.25),reins),1.)
	_doigts(s,k,cote,Partition.ANSE,serre,1.)
	solo.contact(p)
	if not solo.au_sol:
		var main := s.get_bone_global_pose(k+3)
		var b := Basis.IDENTITY
		var z := main.basis.z*Vector3(1.,0.,1.)
		if z.length_squared()>.001:
			z=z.normalized()
			b=Basis(z,Vector3.UP,z.cross(Vector3.UP))
		bien.transform=Transform3D(b,main*centre)
		solo.contact(p)
	if w<=0.: return
	# L'autre main : sur le genou pour se baisser, au front pour souffler.
	_libre(s,autre,-cote,w,p.corps._temps)
	var genou := voie(c.genou,t)
	if genou>0.:
		var jambe := 28 if cote>0. else 52
		var cuisse := s.get_bone_global_pose(jambe)
		var g := s.get_bone_global_pose(jambe+1).origin
		var sur := cuisse.origin.lerp(g,.84)-cuisse.basis.z.normalized()*.088
		_poser_main(s,autre,-cote,sur,cuisse.basis.z.normalized(),Vector3(-cote,-.15,.35),genou*w,.35)
	var front := voie(c.front,t)
	if front>0.:
		var tete := s.get_bone_global_pose(TETE)
		var essuie := voie(c.essuie,t)
		var point := tete*(Vector3(-cote*essuie,1.692,-.128)-s.get_bone_global_rest(TETE).origin)
		_poser_main(s,autre,-cote,point,-tete.basis.z,Vector3(-cote,-.35,-.35),front*w,.25)

## Poser la main sur un point : la paume y fait face si `paume` rentre
## dans la matière, le dos de la main s'il en sort.
static func _poser_main(s: Skeleton3D,k: int,cote: float,point: Vector3,paume: Vector3,pole: Vector3,w: float,ferme: float) -> void:
	var avant := [s.get_bone_pose_rotation(k),s.get_bone_pose_rotation(k+1),s.get_bone_pose_rotation(k+3)]
	for passe in 3:
		var m := s.get_bone_global_pose(k+3)
		_membre(s,k,point-m.basis*Vector3(0.,-.07,0.),pole,1.,1.)
		_tourner(s,k,cote,Vector3(-cote,0.,0.),paume,1.)
	if w<1.:
		var q: Quaternion=Quaternion(avant[2]).slerp(s.get_bone_pose_rotation(k+3),w)
		s.set_bone_pose_rotation(k,Quaternion(avant[0]).slerp(s.get_bone_pose_rotation(k),w))
		s.set_bone_pose_rotation(k+1,Quaternion(avant[1]).slerp(s.get_bone_pose_rotation(k+1),w))
		s.set_bone_pose_rotation(k+3,q)
		s.set_bone_pose_rotation(k+2,Quaternion.IDENTITY.slerp(Quaternion(0,q.y,0,q.w).normalized(),.58))
		s.set_bone_pose_rotation(65 if k==9 else 67,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k),.5))
		s.set_bone_pose_rotation(66 if k==9 else 68,Quaternion.IDENTITY.slerp(s.get_bone_pose_rotation(k+1),.5))
	_doigts(s,k,cote,Partition.VERRE,ferme*w,1.)
