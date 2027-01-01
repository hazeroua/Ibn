extends "res://recit/outils/essai_matin.gd"
## Les mêmes caméras que pendant la partie, sur le vrai chemin de sauvegarde.
const Mesure := preload("res://recit/outils/mesure_tente.gd")
const Damas := preload("res://recit/damas.gd")
const MONTAGES := [["seuil","duo","roi","prince","silence","reconnaissance","figues"],["prince","reponse","temoin","adieu"]]
var salle := TriangleMesh.new()
var plateau := TriangleMesh.new()
var ecart := 0.
var profondeur := 0.
var cadres := 0
var contacts := 0
var temps_pose := 0
var poses := 0
var camera_libre := false
var pas_heure := 0
var pas_heros := 0
var temoins := 0
var battements := Vector3.ZERO
var bouches := Vector3.ZERO
var essai_siege := false
var ouverture := 0
var controles := 0
var meches := 0
var rayons := 0
var longueurs := [Vector4.ZERO,Vector4.ZERO,Vector4.ZERO]
var racine := 0.
var termine := false

class SansMobilier:
	extends "res://recit/passage.gd"
	func _mobilier() -> Resource:
		return null

func jouer_tente(parent: Node) -> void:
	essai = parent
	essai.get_tree().physics_interpolation = false
	essai.get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	essai.get_window().size = Vector2i(1920,1080)
	pas_heure = Heure.process_mode
	camera_libre = not essai.get_viewport().disable_3d
	await _seul("m1_prologue")
	if not r or not r.damas.film:
		essai.voir(false,"ouverture de la tente")
		return
	h = Monde.heros as Heros
	essai.r = r
	essai.h = h
	pas_heros = r.damas.pauses[h]
	var f: Damas = r.damas.film
	var sommets := Transform3D(Basis.IDENTITY.scaled(Vector3.ONE*100.),Vector3.ZERO)
	for m: MeshInstance3D in [f.monde.get_node(^"salle"),f.monde.get_node(^"plateau")]:
		var surface := salle if m.name==&"salle" else plateau
		surface.create_from_faces((sommets*m.global_transform)*m.mesh.get_faces())
	_cout(f)
	_lumieres(f)
	for i in 2:
		var id := "m2_tente" if i else "m1_prologue"
		if i: r.ouvrir(r.lire(id))
		await _lecture(i,id)
		await _coupes(i,id)
	await _secours()
	print("Paupières ",battements," parole ",bouches," chargement maximal ",ouverture," ms")
	for k in 3:
		essai.voir(battements[k]>.52 and bouches[k]>.16,"paupières et parole de l'acteur %d" % k)
	essai.voir(temoins==11,"toutes les coupes passées")
	essai.voir(contacts>=50 and cadres>=12,"mesures complètes")
	print(cadres," contrôles de cadre, ",contacts," mains, écart maximal %.2f mm, pénétration maximale %.2f mm" % [1000.*ecart,1000.*profondeur])
	print(meches," mèches vérifiées, ",rayons," rayons libres, écart maximal des racines %.2f mm" % (1000.*racine))
	for i in 3: print("Barbe, moustache, sourcils, joues (mm) ",longueurs[i]*1000.)
	essai.voir(meches>0 and rayons>0,"contrôle des visages")
	print(controles," contrôles de vêtement sur les poses animées")
	print("Animation %.0f µs par pas, hors rendu" % (float(temps_pose)/maxi(1,poses)))
	termine = true

func _lumieres(f: Damas) -> void:
	var ombres := 0
	var flammes := 0
	var ouvertures := 0
	for l: Light3D in f.monde.find_children("*","Light3D",true,false):
		if l.shadow_enabled:
			ombres += 1
			for objet: MeshInstance3D in [f.roi,f.monde.get_node("plateau"),f.gens[0].chair]:
				essai.voir((l.shadow_caster_mask&objet.layers)!=0,"ombre du jeu "+objet.name)
		if l is SpotLight3D and l.get_parent().get_script()==preload("res://recit/nuit.gd"):
			ouvertures += 1
		else:
			flammes += 1
			essai.voir(l in f.feux.lampes,"lumière sans flamme")
	essai.voir(ouvertures==1 and flammes==f.feux.lampes.size(),"tous les foyers")
	essai.voir(f.feux.torches.instance_count==3 and flammes==8,"trois torches, brasero, huiles et chandeliers")
	# Sans rendu, le pilote ne conserve pas les transformations du MultiMesh.
	# Mesurer depuis les pieds du mobilier décrits par le décor.
	var lieu: Dictionary = preload("res://recit/lieux.gd").lire("damas")
	var places: Array = lieu.foyers+lieu.torches+lieu.chandeliers
	for i in places.size():
		var xyz: Array = places[i]
		var p := Vector3(xyz[0],xyz[1],xyz[2])
		if i>=3 and i<=5: p.y += 1.27
		p.y += .41*f.feux.ampleurs[i]
		essai.voir(p.distance_to(f.feux.foyers[i])<.001,"flamme sur son support %d" % i)
	essai.voir(ombres>0 and ombres<=3,"nombre d'ombres")
	essai.voir(f.camera.environment.ambient_light_source==Environment.AMBIENT_SOURCE_DISABLED,"pas d'ambiance uniforme")
	# Une évolution du matériau partagé ne doit pas réintroduire le ciel
	# de Tunis, qui ne figure pas dans l’inventaire des Light3D.
	var local := (f.gens[0].etoffe as ShaderMaterial).shader.code
	essai.voir(not local.contains("AM_LUMIERE(") and not local.contains("AM_REBOND"),"éclairage propre à Damas")
	essai.voir(local.contains("if (matiere_directe.z>0.0)"),"reflets des flammes dans les yeux")
	print(flammes," foyers, ",ouvertures," ouverture, ",ombres," lumière(s) à ombres")

func _secours() -> void:
	var passage := r.damas
	r.damas = SansMobilier.new()
	for i in 2:
		var id := "m2_tente" if i else "m1_prologue"
		r.ouvrir(r.lire(id))
		await essai.pas(3)
		essai.voir(not r.damas.film and r.ecran.livre and r.ecran.encre.page.size()==4,"manuscrit "+id)
		if not i:
			r.avancer()
			essai.voir(r.page==1 and r.ecran.encre.page[0]==r.donnees.prologue[4],"suite du manuscrit")
		r.avancer()
		await essai.pas(4)
		essai.voir(r.matin.carton if i else r.id=="m1_terrasse","sortie du manuscrit "+id)
	r.damas = passage
	essai.voir(not ResourceLoader.has_cached(passage.DECOR),"ressource du décor libérée")
	essai.voir(not ResourceLoader.has_cached(Damas.Portrait.PORTRAITS),"portraits libérés")

func _cout(f: Damas) -> void:
	var triangles := 0
	var surfaces := 0
	for lot: MultiMesh in [f.feux.flammes,f.feux.torches]:
		triangles += lot.mesh.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size()/3*lot.instance_count
		surfaces += 1
	var textures := {}
	var total := 0.
	for acteur in f.gens:
		acteur.visible = true
	f.poignee.visible = true
	for m: MeshInstance3D in f.monde.find_children("*","MeshInstance3D",true,false):
		if not m.mesh or not m.is_visible_in_tree(): continue
		var maille: Mesh = m.mesh
		for a in f.gens:
			if m==a.chair: maille = a.costume
		for j in maille.get_surface_count():
			surfaces += 1
			triangles += maille.surface_get_arrays(j)[Mesh.ARRAY_INDEX].size()/3
			var mat := maille.surface_get_material(j) as StandardMaterial3D
			if mat and mat.albedo_texture and not textures.has(mat.albedo_texture):
				var t := mat.albedo_texture
				textures[t] = true
				total += t.get_width()*t.get_height()*4.*4./3.
	f.gens[2].visible = false
	f.poignee.visible = false
	print("Textures du mobilier %.2f Mio en RGBA avec mipmaps, dont 2,67 Mio de tapis" % (total/1048576.))
	var portraits := 0
	for nom in ["meches","relief"]:
		var texture: Texture2D = f.gens[0].portrait.livre.get_meta(nom)
		portraits += texture.get_image().get_data_size()
	print("Textures des portraits %.2f Mio avec mipmaps" % (portraits/1048576.))
	print("Damas ",triangles," triangles, ",surfaces," surfaces au maximum hors ombres")

func _barbe(a: Node3D) -> void:
	var maille: ArrayMesh = a.costume
	essai.voir(maille.get_surface_count()==3,"peau et mèches de "+str(a.name))
	if maille.get_surface_count()!=3: return
	var poils := maille.surface_get_arrays(2)
	var gestes: PackedByteArray = poils[Mesh.ARRAY_CUSTOM1]
	var mouvement := 0.
	for i in range(0,gestes.size(),4):
		var delta := Vector3(gestes[i]-128,gestes[i+1]-128,gestes[i+2]-128)
		mouvement = maxf(mouvement,delta.length()*.29)
	essai.voir(mouvement>1.,"mèches entraînées par la mâchoire de "+str(a.name))
	var corps := maille.surface_get_arrays(0)
	var mat: PackedVector2Array = corps[Mesh.ARRAY_TEX_UV]
	for j: int in corps[Mesh.ARRAY_INDEX]:
		if roundi(mat[j].x)==18:
			essai.voir(false,"ancienne barbe visible sur "+str(a.name))
			break

func _lecture(i: int,id: String) -> void:
	var f: Damas = r.damas.film
	essai.voir(f!=null,"lecture "+id)
	if not f: return
	var cols: Array[Mesure] = []
	for a in f.gens:
		var col := Mesure.new()
		col.surveiller(a)
		cols.append(col)
		_barbe(a)
	essai.voir(f.duree<=(35. if i else 45.),"durée "+id)
	essai.voir(f.vue.own_world_3d and not h.can_process() and not Heure.can_process(),"suspension du monde")
	var precedents := []
	var lignes := []
	var regard := Vector3.ZERO
	var bouge := false
	var limite := 3000
	var prochain := .45
	var souvenir := weakref(f) as WeakRef
	while r.damas.film and limite>0:
		limite -= 1
		if f.plan>=precedents.size():
			precedents.append(f.prise)
			prochain = f.plans[f.plan][0]+.45
		if f.visible_texte and f.ligne>=lignes.size():
			lignes.append(r.ecran.encre.texte)
			var voix: String = f.phrases[f.ligne].qui
			var attendu: String = r.donnees.personnages[voix].nom if voix!="" else ""
			essai.voir(attendu==r.ecran.encre.titre,"nom du locuteur")
		for a in f.gens:
			if a.visible:
				essai.voir(a.geste.erreur<.01,"portée des mains "+str(a.name))
				battements[a.role] = maxf(battements[a.role],a.corps._drape.clignement)
				bouches[a.role] = maxf(bouches[a.role],a.corps._drape.mimique.x)
		var yeux := f.gens[0].geste.regard
		if regard==Vector3.ZERO: regard = yeux
		elif regard.distance_to(yeux)>.003: bouge = true
		if f.temps>=prochain:
			# Pendant les baisses de tête et le profil, une mèche peut
			# croiser une lèvre entre deux répliques.
			prochain += .48 if f.prise in ["temoin","duo","reconnaissance"] else 2.85
			await _sonde(f)
		else:
			await essai.pas(1)
	for col in cols:
		col.verifier_lot()
		controles += col.verifications
		essai.voir(col.verifications>500 and not col.pans.is_empty() and not col.corps_peau.is_empty(),"contrôle du col et des poignets "+id)
		essai.voir(col.incidents==0,"%d traversées du vêtement, première à %s" % [col.incidents,col.pire])
	essai.voir(limite>0 and bouge,"mouvement et sortie "+id)
	essai.voir(precedents==MONTAGES[i],"ordre des plans "+id)
	var original: Array = r.enquete.fin.texte.slice(1) if i else r.donnees.prologue
	essai.voir(lignes.size()==original.size(),"nombre de répliques "+id)
	for j in mini(original.size(),lignes.size()):
		essai.voir(lignes[j]==original[j].texte,"réplique %d" % j)
	print(id," ",precedents.size()," plans, ",lignes.size()," répliques")
	await _sortie(i,souvenir)

func _coupes(i: int,id: String) -> void:
	for j in MONTAGES[i].size():
		var avant := Time.get_ticks_msec()
		r.ouvrir(r.lire(id))
		ouverture = maxi(ouverture,Time.get_ticks_msec()-avant)
		await essai.pas(3)
		var f: Damas = r.damas.film
		if not f:
			essai.voir(false,"rejouer "+id)
			return
		f.pas(f.plans[j][0]+.32-f.temps)
		await essai.pas(3)
		essai.voir(f.prise==MONTAGES[i][j],"atteindre le plan %d" % j)
		if j==1:
			var rang := r.lire()
			essai.voir(rang==r.index,"signet "+id)
			r.ouvrir(rang)
			await essai.pas(4)
			essai.voir(not is_instance_valid(f),"ancien décor libéré")
			f = r.damas.film
			essai.voir(f!=null and f.plan==0 and f.temps<.3,"reprise "+id)
			f.pas(f.plans[j][0]+.32-f.temps)
		var souvenir := weakref(f) as WeakRef
		if j==0:
			var avant_pas := Time.get_ticks_usec()
			for k in 60: f.pas(.016)
			temps_pose += Time.get_ticks_usec()-avant_pas
			poses += 60
		if j%2==0:
			var touche := InputEventKey.new()
			touche.keycode = KEY_E
			touche.pressed = true
			r._input(touche)
		else:
			var bouton := InputEventJoypadButton.new()
			bouton.button_index = JOY_BUTTON_X
			bouton.pressed = true
			r._input(bouton)
		await _sortie(i,souvenir)
		temoins += 1

func _sortie(i: int,souvenir: WeakRef) -> void:
	await essai.pas(4)
	essai.voir(not souvenir.get_ref() and not r.damas.film and r.damas.pauses.is_empty(),"décor libéré")
	essai.voir(Heure.process_mode==pas_heure and h.process_mode==pas_heros and r.get_viewport().disable_3d!=camera_libre,"réveil de Tunis")
	if i:
		essai.voir(r.matin.carton,"carton final")
		r.avancer()
		await essai.pas(4)
		essai.voir(r.id=="libre" and r.libre,"monde libre")
	else: essai.voir(r.id=="m1_terrasse","terrasse après le prologue")

func _sonde(f: Damas) -> void:
	var sondes := []
	for i in f.feux.lampes.size():
		var ecart_feu := f.feux.lampes[i].position.distance_to(f.feux.foyers[i])
		essai.voir(ecart_feu<.04,"source éloignée de sa mèche "+f.prise)
	if f.prise in ["roi","duo"]:
		var prince := f.gens[0]
		for feu: OmniLight3D in [f.feux.lampes[0],f.feux.lampes[3]]:
			essai.voir(feu.is_visible_in_tree() and feu.light_energy>0. and (feu.light_cull_mask&prince.chair.layers)!=0,"brasero et torche du jeu sur Tamerlan")
			for p: Vector3 in [prince.geste.regard,prince.geste.contacts[0]]:
				essai.voir(feu.global_position.distance_to(p)<feu.omni_range*.76,"main et visage à portée du feu")
	for a in f.gens:
		var sonde := Mesure.new()
		sondes.append(sonde)
		if a.visible: sonde.mesurer(a)
	await essai.pas(4)
	if not is_instance_valid(f): return
	for a in f.gens:
		if not a.visible: continue
		var m: Mesure = sondes[a.role]
		essai.voir(m.visage!=null,"lecture de la pose")
		var cause := m.anomalie()
		essai.voir(cause.is_empty(),"%s %.2f s %s" % [a.name,m.instant,cause])
		meches += m.meches
		racine = maxf(racine,m.ecart_racine)
		for j in 4: longueurs[a.role][j] = maxf(longueurs[a.role][j],m.longueurs[j])
		if not essai_siege and a.role!=2:
			var mesure := INF
			for p: Vector3 in m.points:
				var pos := p-a.global_position
				if absf(pos.x)>.19 or absf(pos.z)>.15 or pos.y>.1: continue
				var sol := salle.intersect_segment((p+Vector3.UP*.18)*100,(p-Vector3.UP*.24)*100)
				if not sol.is_empty():
					mesure = minf(mesure,p.y-sol.position.y*.01)
			print(a.name," assise %.2f mm" % (mesure*1000))
			essai.voir(absf(mesure)<.01,"assise de "+str(a.name))
			essai_siege = a.role==1
		for i in 2:
			contacts += 1
			ecart = maxf(ecart,m.mesures[i])
			profondeur = maxf(profondeur,-m.minimum[i])
			essai.voir(m.mesures[i]<.01 and m.minimum[i]>-.01,"%s %.2f s main %d %.2f mm" % [a.name,f.temps,i,m.minimum[i]*1000])
	match f.prise:
		"seuil","prince": _cadre(f,sondes,0)
		"duo":
			_cadre(f,sondes,0)
			_cadre(f,sondes,1)
		"roi":
			_cadre(f,sondes,0,f.roi.position+Vector3.UP*.042)
			for main in f.gens[0].geste.contacts:
				essai.voir(f.camera.is_position_in_frustum(main),"deux mains à l'image")
		"reconnaissance":
			if f.temps>34.2: _cadre(f,sondes,2)
			elif f.temps<31.2: _cadre(f,sondes,2,f.poignee.to_global(Vector3.UP*1.022))
		"temoin": _cadre(f,sondes,2)
		_: _cadre(f,sondes,1)

func _cadre(f: Damas,sondes: Array,role: int,objet := Vector3.ZERO) -> void:
	var p := f.gens[role].geste.regard
	var de := f.camera.global_position
	essai.voir(f.gens[role].chair.is_visible_in_tree(),"chair visible "+f.prise)
	if objet!=Vector3.ZERO: p = objet
	var raison := " " + f.prise + " %.2f s" % f.temps
	if objet==Vector3.ZERO:
		var sonde: Mesure = sondes[role]
		var cache := sonde.cache()
		essai.voir(cache.is_empty(),"mèche devant "+cache+raison)
		if cache.is_empty(): rayons += 4
	var delta := Vector3.UP*.076 if objet==Vector3.ZERO else Vector3.ZERO
	for cible: Vector3 in [p-delta,p,p+delta]:
		essai.voir(f.camera.is_position_in_frustum(cible),"dans le cadre"+raison)
		for obstacle: TriangleMesh in [salle,plateau]:
			essai.voir(obstacle.intersect_segment(de*100,cible*100).is_empty(),"décor devant la cible"+raison)
		for a in f.gens:
			if not a.visible or not sondes[a.role].visage: continue
			if a.role==role and objet!=Vector3.ZERO: continue
			# Le regard est entre les globes, légèrement en dessous des arcades.
			var bout := cible.move_toward(de,.15) if a.role==role else cible
			essai.voir(sondes[a.role].visage.intersect_segment(de*100,bout*100).is_empty(),"acteur devant la cible"+raison)
	cadres += 1
