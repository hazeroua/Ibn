extends "res://foule/outils/photos_postures.gd"
## node outils/godot.mjs lancer res://foule/outils/essai_postures.tscn 90 --double
## --double pour éprouver aussi chaque attitude inversée.
## Une même ligne droite sans obstacle pour tous les squelettes de réserve.
## La lecture se fait après les modificateurs, dans skeleton_updated.
var c: CorpsAnime
var p: PassantFoule
var film := false
var numero := 0
var trace := false
var serie: Array[Vector4] = []
var pas_reels: Array[float] = []
var dernier := Vector3.INF
var recent := -1
var points := 0
var contacts := 0
var essais := 0
var distance_min := INF
var distance_max := -INF
var lateral := 0.
var arriere := -INF
var avant := INF
var entrees := 0
var genoux := PackedFloat32Array()

func _exiger(ok: bool, raison: String, valeur: Variant) -> void:
	if not ok:
		echecs += 1
		if echecs<=18:
			print("ÉCART ",numero," ",raison," ",valeur)

var second := false
var fini := false

func _examiner(i: int) -> void:
	numero = i
	trace = i==25 and "--trace" in OS.get_cmdline_user_args()
	if i<Foule.RESERVE:
		p = _passant(i,Vector3.ZERO,&"sac" if Foule.PROFILS[i]==&"porteur" else &"libre")
		c = p.corps
	else:
		p = null
		c = preload("res://corps/couture/personne.gd").heros()
		c._manuel = true
		add_child(c)
		c.squelette.modifier_callback_mode_process = Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	c.squelette.skeleton_updated.connect(_lire)
	if not "--repos" in OS.get_cmdline_user_args():
		await _marche()
	if p and not "--pas" in OS.get_cmdline_user_args():
		await _attitudes()
	c.squelette.skeleton_updated.disconnect(_lire)
	if p:
		p.ranger()
		p.free()
	else:
		c.free()
	fini = true

func _ready() -> void:
	if second:
		return
	Engine.physics_ticks_per_second = 60
	_lancer.call_deferred()

func _lancer() -> void:
	await _studio()
	_bloc(Vector3(0,-.1,0),Vector3(10,.2,16),false)
	Monde.heros = CharacterBody3D.new()
	add_child(Monde.heros)
	await pas(2)
	var args := OS.get_cmdline_user_args()
	# Six corps par série, chacun avec ses propres ancres et relevés. Le
	# lanceur garde sa limite de 2700 images, même avec les deux côtés.
	var postes: Array[Node] = []
	for i in 6:
		var poste: Node = get_script().new()
		poste.second = true
		poste.cadre = cadre
		add_child(poste)
		postes.append(poste)
	for depart in range(0,Foule.RESERVE+1,6):
		var nombre := mini(6,Foule.RESERVE+1-depart)
		for j in nombre:
			postes[j].fini = false
			postes[j]._examiner(depart+j)
		for j in nombre:
			while not postes[j].fini:
				await get_tree().physics_frame
	for poste in postes:
		points += poste.points
		contacts += poste.contacts
		entrees += poste.entrees
		essais += poste.essais
		echecs += poste.echecs
		genoux.append_array(poste.genoux)
		lateral = maxf(lateral,poste.lateral)
		avant = minf(avant,poste.avant)
		arriere = maxf(arriere,poste.arriere)
		distance_min = minf(distance_min,poste.distance_min)
		distance_max = maxf(distance_max,poste.distance_max)
	if "--calibrer" in args:
		_proposer(postes)
	var nb := Foule.RESERVE
	if not "--repos" in args:
		_exiger(entrees==nb+1,"cycles incomplets",entrees)
		genoux.sort()
		if genoux.size():
			print("BILAN genou moyen par corps, min médiane max ",genoux[0]," ",genoux[genoux.size()>>1]," ",genoux[-1])
	if not "--pas" in args:
		_exiger(essais==nb*(16 if "--double" in args else 8),"attitudes incomplètes",essais)
		_exiger(contacts==essais*2,"contacts incomplets",contacts)
		print("BILAN ",contacts," contacts mm ",distance_min*1000," à ",distance_max*1000,", projection du centre en mm, x ±",lateral*1000," z ",avant*1000," à ",arriere*1000)
	print("VERDICT postures ","OK" if not echecs else "ÉCHEC"," ",echecs," écarts, ",points," poses en ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(echecs>0))

func _marche() -> void:
	serie.clear()
	pas_reels.clear()
	dernier = Vector3.INF
	recent = -1
	var pas_t := 1./60.
	var vitesse := 1.32*c.echelle
	var corps: Node3D = p if p else c
	for j in 196:
		corps.position.z -= vitesse*pas_t
		Monde.heros.position = corps.position+Vector3.RIGHT*1.6
		cadre.look_at_from_position(corps.position+Vector3(2,1.5,0),corps.position+Vector3.UP)
		c.voisin = true
		if p:
			p.geste.avancer(pas_t)
		film = j>=75
		c.animer(Vector3.FORWARD*vitesse,true,pas_t)
		await get_tree().physics_frame
	film = false
	var mini := INF
	var maxi := -INF
	var pic := 0.
	var milieu := 0.
	var n := 0
	var tronc := 0.
	for ligne in serie:
		mini = minf(mini,ligne.z)
		maxi = maxf(maxi,ligne.z)
		pic = maxf(pic,ligne.y)
		tronc += ligne.w
		if ligne.x>=.22 and ligne.x<=.32:
			milieu += ligne.y
			n += 1
	milieu /= maxi(1,n)
	tronc /= maxi(1,serie.size())
	var longueur := 0.
	for x in pas_reels:
		longueur += x
	longueur /= maxi(1,pas_reels.size())
	var special := p and (p.profil==&"ancien" or p.geste._charge!=&"")
	var court := special or c.pas_robe or (p and p.enfant)
	entrees += 1
	genoux.append(milieu)
	_exiger(n>=6 and milieu>=5. and milieu<=8.5,"genou mi-appui",milieu)
	_exiger(pic>=52 and pic<=66,"genou en vol",pic)
	_exiger(maxi>.946 and maxi<.963 and mini>.893 and maxi-mini>(.032 if court else .038) and maxi-mini<.052,"hauteur et oscillation du bassin",Vector2(mini,maxi))
	_exiger(tronc>=1.8 and tronc<(7.3 if special else 4.3),"buste",tronc)
	_exiger(pas_reels.size()>=2 and longueur>=(.59 if court else .645) and longueur<=(.685 if c.pas_robe else .755),"pas rapporté à la taille",longueur)
	print("CORPS %d %s %.2f appui %.1f pic %.1f bassin %.1f à %.1f Δ %.1f buste %.1f pas %.1f (%d)"%[numero,c.get_meta(&"tenue","heros"),c.echelle,milieu,pic,mini*100,maxi*100,(maxi-mini)*100,tronc,longueur*100,pas_reels.size()])

func _lire() -> void:
	if mesurer_repos:
		_relever_repos()
	if not film:
		return
	var s := c.squelette
	if serie.size() == 24:
		var pli_doigt := rad_to_deg(s.get_bone_pose_rotation(s.find_bone("majeur2G")).get_angle())
		if not p or not p.geste._accessoire:
			_exiger(pli_doigt>15 and pli_doigt<40,"majeur de la main libre",pli_doigt)
	var bassin := s.get_bone_global_pose(1).origin
	var buste := s.get_bone_global_pose(4).origin-bassin
	var angle := rad_to_deg(atan2(-buste.z,buste.y))
	for i in 2:
		var j := c._pieds._cuisses[i]
		var cuisse := s.get_bone_global_pose(j).origin
		var genou := s.get_bone_global_pose(j+1).origin
		var pied := s.get_bone_global_pose(j+2)
		var pli := rad_to_deg((genou-cuisse).angle_to(pied.origin-genou))
		var phase := fposmod(c._cycle+.5*i,1.)
		if phase>.22 and phase<.32:
			_exiger(c._pieds._pose[i] and pli<13,"appui effectif",Vector2(phase,pli))
		var talon := s.global_transform*(pied*PiedsAuSol.TALON)
		if c._pieds._pose[i] and c._pieds._sur_talon[i] and recent!=i:
			if dernier!=Vector3.INF:
				pas_reels.append((dernier.z-talon.z)/c.echelle)
			recent = i
			dernier = talon
		serie.append(Vector4(phase,pli,bassin.y,angle))
		if trace and not i and serie.size()<66:
			print("phase %.3f pli %.1f b %.3f angle %.1f pied %.3f %.3f descente %.3f posé %s"%[phase,pli,bassin.y,angle,pied.origin.y,-pied.origin.z,c._pieds._descente,c._pieds._pose[i]]," cible ",c._pieds._buts[i]," écart ",c._pieds._ecart[i])
		points += 1

const Tissu := preload("res://foule/outils/mesure_tissu.gd")
var tissu: Tissu
var mesurer_repos := false
func _attitudes() -> void:
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 60
	p.geste.equiper(&"",&"libre")
	p.poser(&"attendre")
	cadre.look_at_from_position(p.position+Vector3(0,1.58,-2.8),p.position+Vector3.UP)
	Monde.heros.position = p.position+Vector3.RIGHT*1.6
	tissu = Tissu.new()
	for k in (16 if "--double" in OS.get_cmdline_user_args() else 8):
		if k==8:
			p.geste.repos._cote *= -1
		p.geste.repos.changer(p,k%8,true)
		for j in 21:
			p.geste.avancer(.05)
			p.corps.animer(Vector3.ZERO,true,.05)
			mesurer_repos = j>=19
			await get_tree().physics_frame
		mesurer_repos = false

func _centre(s: Skeleton3D) -> Vector3:
	# Barycentre segmentaire, en fractions de masse corporelle.
	var base := s.get_bone_global_pose(1).origin
	var cou := s.get_bone_global_pose(4).origin
	var centre := .50*base.lerp(cou,.43)+.08*(s.get_bone_global_pose(5).origin+Vector3.UP*.04)
	for i in 2:
		var j := c._pieds._cuisses[i]
		var genou := s.get_bone_global_pose(j+1).origin
		var cheville := s.get_bone_global_pose(j+2).origin
		var bras := p.geste.fixe if i==0 else p.geste.libre
		var main := s.get_bone_global_pose(bras.main).origin
		var coude := s.get_bone_global_pose(bras.avant).origin
		centre += .10*s.get_bone_global_pose(j).origin.lerp(genou,.43)+.045*genou.lerp(cheville,.43)+.015*cheville
		centre += .028*s.get_bone_global_pose(bras.bras).origin.lerp(coude,.44)+.016*coude.lerp(main,.43)+.006*main
	return centre

func _relever_repos() -> void:
	mesurer_repos = false
	var s := c.squelette
	if tissu.positions.is_empty():
		tissu.preparer(s)
		if trace:
			print("TRI ",tissu.torse.size()," main ",tissu.paume[0].size()," ",tissu.paume[1].size())
	var r := p.geste.repos
	var pied := s.get_bone_global_pose(c._pieds._pieds[int(r._cote>0)])
	var centre := pied.affine_inverse()*_centre(s)
	essais += 1
	lateral = maxf(lateral,absf(centre.x))
	avant = minf(avant,centre.z)
	arriere = maxf(arriere,centre.z)
	_exiger(absf(centre.x)<.043 and centre.z>=-.095 and centre.z<=.055,"centre hors de la semelle",Vector3(centre.x,centre.z,r.index))
	var nom := str(c.get_meta(&"couture"))+("+" if c.get_meta(&"dessus")!="" else "")
	for sens in [-1,1]:
		var m := r.main_posee(sens)
		if not m: continue
		var d := tissu.mesurer(s,sens,m)
		contacts += 1
		distance_min = minf(distance_min,d)
		distance_max = maxf(distance_max,d)
		_exiger(d>=0. and d<.015 and d*c.echelle<.015,"écart de la main au tissu",Vector3(r.index,sens,d))
		if "--calibrer" in OS.get_cmdline_user_args():
			_noter(nom,sens,m,d)
		if "--mesures" in OS.get_cmdline_user_args() or trace:
			print("CONTACT %d %s %d %d %d %.1f %.1f %.1f"%[numero,nom,r.index,sens,m,d*1000,centre.x*1000,centre.z*1000])

# À la coupe d'un nouveau vêtement, donner l'écart de chaque main sans
# charger ces triangles en jeu. --calibrer ne réécrit pas les données.
var mesures := {}
func _noter(coupe: String, cote: int, zone: int, distance: float) -> void:
	var cle := Vector2i(zone,cote)
	if not mesures.has(coupe):
		mesures[coupe] = {}
	var avant_mesure: Vector2 = mesures[coupe].get(cle,Vector2(INF,-INF))
	mesures[coupe][cle] = Vector2(minf(avant_mesure.x,distance),maxf(avant_mesure.y,distance))

func _proposer(postes: Array[Node]) -> void:
	for poste in postes:
		for coupe in poste.mesures:
			for cle: Vector2i in poste.mesures[coupe]:
				var plage: Vector2 = poste.mesures[coupe][cle]
				_noter(coupe,cle.y,cle.x,plage.x)
				_noter(coupe,cle.y,cle.x,plage.y)
	var noms := mesures.keys()
	noms.sort()
	for coupe: String in noms:
		for cle: Vector2i in mesures[coupe]:
			var mm: Vector2 = mesures[coupe][cle]*1000.
			print("Jeu en mm ",coupe," côté ",cle.y," ",mm)
