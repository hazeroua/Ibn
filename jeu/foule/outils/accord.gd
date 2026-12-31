extends Node3D
## Banc déterministe, 40 voisins à 30 poses/s. Même arbre, modificateurs et
## prises qu'en ville. Isoler l'animation de la navigation et du rendu.
## node outils/godot.mjs lancer res://foule/outils/accord.tscn 200
## --court --raccords ajoute métiers, assise et interruptions forcées.
## Mesurer la fondamentale du poignet par rapport au thorax et celle
## de l'écart des pieds sur la phase réelle. Sous 1 cm, phase indéfinie.
const DT := 1.0/30
const OBJETS := [&"panier",&"enfant",&"livre",&"chapelet",&"sacoche",&"baton"]
const METIERS := [&"epices",&"tapis",&"tissus"]
const MOTS := [&"offre",&"montre",&"refuse",&"compte",&"coeur",&"bonjour",&"front",&"oui"]
var raccords := "--raccords" in OS.get_cmdline_user_args()
var retournes := 0
var travers := 0
var leves := 0
var ecart := 0.0
var pic := 0.0
var os_pic := ""
var lectures := 0
var prises := 0
var jeu := 0.0
var pesees := 0
var plateau := 0.0
var cout := 0
var phases := PackedFloat32Array()
var brutes := PackedFloat32Array()
var faible := 0
var details := "--details" in OS.get_cmdline_user_args()
var triangles := 0
var appels := 0
var chrono := 0
var modifie := 0
var passage := 0
var bilan := PackedInt64Array()
var borne := 0
var durees := PackedFloat32Array()
var pointes := PackedFloat32Array()
var profilage := "--profil" in OS.get_cmdline_user_args()
var couts := PackedInt32Array()
var cumul := 0
var textures := 0

func marquer(i: int) -> void:
	var maintenant := Time.get_ticks_usec()
	if i>0:
		bilan[i] += maintenant-borne
	borne = maintenant

func commencer() -> void:
	passage = Time.get_ticks_usec()

func terminer() -> void:
	modifie += Time.get_ticks_usec()-passage

class Temoin:
	var p: PassantFoule
	var s: Skeleton3D
	var torse: int
	var os := PackedInt32Array()
	var avant := PackedVector4Array()
	var mains := Vector2i()
	var pieds := Vector2i()
	var jambes := Vector2.ZERO
	var gauche := Vector2.ZERO
	var droite := Vector2.ZERO
	var brut := Vector2.ZERO
	var instant := Vector2.ZERO
	var pas := 0
	var mesure := false
	var marche := false
	var poignet := Vector3.INF
	var vitesse := 0.0
	var longueur := 0.0
	var suivi := 0


func _ready() -> void:
	examiner.call_deferred()

func examiner() -> void:
	seed(1347)
	bilan.resize(10)
	for cle in ["tissages","sillons"]:
		for couche in (load("res://corps/donnees/%s.res"%cle) as Planches).images:
			textures += couche.get_data_size()
	Reglages.qualite = 2
	Engine.physics_ticks_per_second = 30
	var groupe: Array[Temoin] = []
	for i in 40:
		var t := Temoin.new()
		groupe.append(t)
		var p := PassantFoule.new()
		t.p = p
		add_child(p)
		var metier: StringName = METIERS[i-37] if i>=37 else &""
		p.preparer(i,{"metier":metier})
		p.geste.style.objet = OBJETS[i-31] if i>=31 and i<37 else &""
		p.geste.equiper(metier)
		if profilage:
			var j := 0
			for composant in p.corps.squelette.get_children():
				if composant is SkeletonModifier3D:
					if i==0:
						print(j," ",composant.name,composant.get_script())
					composant.modification_processed.connect(marquer.bind(j))
					j+=1
		p.corps._souplesse.modification_processed.connect(commencer)
		p.corps._drape.modification_processed.connect(terminer)
		p.paraitre(Vector3.RIGHT*i*2,0)
		t.marche = i<20
		p.poser(&"debout" if i<24 or i in [31,32] else (&"parler" if i<31 else &"ecouter"))
		t.s = p.corps.squelette
		t.torse = t.s.find_bone("torse")
		for j in 2:
			var cote := "G" if j==0 else "D"
			t.mains[j] = t.s.find_bone("main"+cote)
			t.pieds[j] = t.s.find_bone("pied"+cote)
			for k in range(t.s.find_bone("epaule"+cote),t.mains[j]+16):
				t.os.append(k)
		t.avant.resize(t.os.size())
		p.corps.arbre.mixer_applied.connect(original.bind(t))
		t.s.skeleton_updated.connect(lire.bind(t))
		for surface: MeshInstance3D in [p.corps._drape.maille,p.geste._objet,p.geste.pincee]:
			if surface and surface.mesh and surface.visible:
				var m := surface.mesh as ArrayMesh
				appels += m.get_surface_count()
				for j in m.get_surface_count():
					triangles += int(maxi(m.surface_get_array_index_len(j),m.surface_get_array_len(j))/3.0)
	var duree := 12 if "--court" in OS.get_cmdline_user_args() else 180
	for k in range(-30,30*duree):
		await get_tree().physics_frame
		if k>0:
			couts.append(cout+modifie-cumul)
		cumul = cout+modifie
		for t in groupe:
			var p := t.p
			var i := p.numero
			t.pas = k
			t.mesure = k>=0
			var rang := k+13*i
			if k>=0 and rang%120==0:
				if i>=24 and i<31:
					var cible := p.position+Vector3(.32,1.53,-1.3)
					p.voir(cible,2)
					p.geste.jouer(MOTS[(i+floori(rang/120.0))%8],1.18+.09*(i%6),2,cible)
				elif i>=37:
					p.geste.jouer(p.geste._outil if p.geste.dernier!=p.geste._outil else &"offre",1.58,4)
				elif i==31:
					p.geste.jouer(&"charger" if p.geste.dernier!=&"charger" else &"oui",1.72,4)
			if raccords and i>=20 and i<24 and k>=0 and k%60==0:
				var poses := [&"assis",&"ecouter",&"petrir",&"marteler",&"debout",&"balayer"]
				p.poser(poses[(i+floori(k/60.0))%6])
			if raccords and i>=24 and i<31 and rang%120==22:
				p.geste.effacer()
			var v := Vector3.FORWARD*(.84+.052*(i%20)) if i<20 or i==31 or i==32 else Vector3.ZERO
			p.position += v*DT
			chrono = Time.get_ticks_usec()
			p.geste.avancer(DT)
			p.corps.animer(v,true,DT)
			cout += Time.get_ticks_usec()-chrono
	await get_tree().physics_frame
	couts.append(cout+modifie-cumul)
	couts.sort()
	var mediane := couts[couts.size()>>1]
	print("Références fournies sur 40 (µs) HEAD 4240, première passe 8060 ; médiane avant reprise (12 s) 7690")
	print("Médiane actuelle sur 40 (µs) ",mediane," ; budget 4300 ; textures (octets) ",textures)
	if profilage:
		for i in range(1,bilan.size()):
			print(i," temps ",bilan[i]/float(30*duree+30))
	if not durees.is_empty():
		durees.sort()
		pointes.sort()
		print("Gestes de parole complets ",durees.size()," durée min/médiane/max (s) ",durees[0]," / ",durees[durees.size()>>1]," / ",durees[-1]," pointe du poignet médiane/max (m/s) ",pointes[pointes.size()>>1]," / ",pointes[-1])
	print(lectures," ; µs modif ",modifie/float(30*duree+30))
	for t in groupe:
		if not t.marche:
			continue
		brutes.append(absf(rad_to_deg(t.jambes.angle_to(t.brut))))
		for bras: Vector2 in [t.gauche,t.droite]:
			if bras.length()/(duree*15)<.01:
				faible+=1
			else:
				phases.append(absf(rad_to_deg(t.jambes.angle_to(bras))))
		if details:
			print(t.p.profil," ",t.p.numero," ",t.jambes.angle()*57.3," brut ",t.jambes.angle_to(t.brut)*57.3," ",t.jambes.angle_to(t.gauche)*57.3," ",t.jambes.angle_to(t.droite)*57.3)
	phases.sort()
	brutes.sort()
	print("40 × ",duree," s, poses ",lectures," ; phase brute G médiane ",brutes[10]," ; bras <1 cm ",faible," ; phase min/médiane/max ",phases[0]," ",phases[phases.size()>>1]," ",phases[-1])
	print("Retournés ",retournes," ; Pic ",pic," rad/s ",os_pic," ; écart max mm ",ecart*1000," ; traversées (main-images) ",travers," ; levés (bras.s) ",leves*DT)
	print("Triangles/appels ",triangles,"/",appels," ; animation µs pour 40 ",(cout+modifie)/float(duree*30+30))
	print("Pesées ",pesees," ; écart pincée/plateau (mm) ",plateau*1000)
	print("Prises ",prises," ; jeu au contact (mm) ",jeu*1000)
	var bon := lectures==40*duree*30 and faible==0 and phases[0]>=165 and pic<=12.0 and retournes==0
	bon = bon and travers==0 and prises==12*duree*30 and jeu<.002 and ecart<.020
	bon = bon and pesees>0 and plateau<.002
	if not raccords:
		bon = bon and not durees.is_empty() and durees[0]>=1.2 and durees[-1]<=2.5
	if not profilage and not raccords:
		bon = bon and mediane<=4300
	# Dans l'épreuve d'interruption le retour continue après l'annulation.
	bon = bon and (raccords or leves==0)
	print("VERDICT accord ", "bon" if bon else "échec")
	get_tree().quit(0 if bon else 1)

func original(t: Temoin) -> void:
	var debut := Time.get_ticks_usec()
	if t.mesure and t.marche:
		t.instant = Vector2.from_angle(TAU*t.p.corps._cycle)
		var main := t.s.get_bone_global_pose(t.mains.x)
		t.brut += t.instant*(t.s.get_bone_global_pose(t.torse).affine_inverse()*main.origin).z
	chrono += Time.get_ticks_usec()-debut

func lire(t: Temoin) -> void:
	var debut := Time.get_ticks_usec()
	var s := t.s
	var g := t.p.geste
	for i in t.os.size():
		var q := s.get_bone_pose_rotation(t.os[i])
		var v := Vector4(q.x,q.y,q.z,q.w)
		if t.mesure:
			var d := absf(t.avant[i].dot(v))
			if d<cos(.5*pic*DT):
				pic = 2*acos(minf(d,1))/DT
				os_pic = "%s %s %s %s %d"%[s.get_bone_name(t.os[i]),t.p.numero,g.nom,t.p.corps.pose,t.pas]
		t.avant[i] = v
	if t.mesure:
		lectures+=1
		if g.nom==&"peser" and absf(g.temps/g.duree-.5)<.013:
			pesees+=1
			var grain := g._objet.transform*g._plateau()
			plateau = maxf(plateau,g.libre.attache().origin.distance_to(grain)*t.p.corps.echelle)
		var inv := s.get_bone_global_pose(t.torse).affine_inverse()
		for j in 2:
			var flexion := s.get_bone_pose_rotation(t.mains[j]-2)
			if flexion.x*flexion.w<-.001:
				if details and retournes<4:
					print("Retourné ",t.p.numero," ",t.pas," ",j," ",t.p.corps.pose," ",flexion)
				retournes+=1
			var main := s.get_bone_global_pose(t.mains[j])
			var m := inv*main
			if t.p.numero>=24 and t.p.numero<31 and t.mains[j]==g.libre.main:
				var pos := m.origin*t.p.corps.echelle
				if g.temps>0 and g.nom in MOTS and g.nom!=&"oui":
					if t.suivi!=g.serie:
						t.suivi = g.serie
						t.longueur = 0
						t.vitesse = 0
					t.longueur += DT
					if t.poignet.is_finite():
						t.vitesse = maxf(t.vitesse,pos.distance_to(t.poignet)/DT)
				elif t.suivi>0:
					if t.longueur>=g.duree-DT:
						durees.append(t.longueur)
						pointes.append(t.vitesse)
					t.suivi = 0
				t.poignet = pos
			var bout := m*Vector3(0,-.157,0)
			var a := Vector2(m.origin.x/.225,m.origin.z/.175)
			var b := Vector2(bout.x/.225,bout.z/.175)
			if Geometry2D.get_closest_point_to_segment(Vector2.ZERO,a,b).length_squared()<1:
				if details and travers<5:
					print("Traverse ",t.p.numero," ",g.nom," ",t.p.corps.pose," ",m.origin," ",bout)
				travers+=1
			if t.marche:
				if j==0:
					t.jambes+=t.instant*(s.get_bone_global_pose(t.pieds.x).origin.z-s.get_bone_global_pose(t.pieds.y).origin.z)
					t.gauche+=t.instant*m.origin.z
				else:
					t.droite-=t.instant*m.origin.z
			var cote := 2*j-1
			var double := g._charge==&"panier" or g._charge==&"enfant" or g._charge==&"plier"
			if g._objet.visible and (double or cote==g.fixe.cote):
				var paume := main*Vector3(0,-.076,0)
				var prise := g._objet.position
				if double:
					prise = g._objet.transform*Vector3(cote*(.17 if g._charge==&"panier" else (.18 if g._charge==&"plier" else .112)),0,0)
				else:
					paume = main*Vector3(-.031*cote,-.076,0)
				if details and t.pas==0:
					print(g._charge," écart ",paume.distance_to(prise)," main ",m.origin," angles ",s.get_bone_pose_rotation(t.mains[j]).get_euler())
				ecart = maxf(ecart,paume.distance_to(prise)*t.p.corps.echelle)
				# Distance résiduelle à la peau, 14 mm depuis le centre des paumes en appui.
				var contact := main*Vector3(-.014*cote,-.076,0) if double else paume
				jeu = maxf(jeu,contact.distance_to(prise)*t.p.corps.echelle)
				prises+=1
			elif not t.marche and g.nom==&"" and m.origin.y>-.20 and not (raccords and t.p.numero in [20,21,22,23]):
				if details and leves<4:
					print("Levée ",t.p.numero,g._charge,m.origin)
				leves+=1
	chrono += Time.get_ticks_usec()-debut
