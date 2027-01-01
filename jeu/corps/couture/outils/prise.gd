extends "res://essais/tournee.gd"
## La même tournée, avec rendu à la demande. Les images supplémentaires
## sont prises dans la rue du premier portrait après la première épreuve.
const Atelier:=preload("res://corps/couture/personne.gd")
var rue_du_portrait: Vector3

func _enter_tree() -> void:
	get_viewport().disable_3d=true
	RenderingServer.render_loop_enabled=false

func gens() -> void:
	cam.far=16.
	get_window().size=TAILLE
	get_window().position=Vector2i(-14000,-14000)
	get_viewport().scaling_3d_mode=Viewport.SCALING_3D_MODE_BILINEAR
	get_viewport().scaling_3d_scale=1.
	await super.gens()

# Capturer les os pendant l'évaluation. Une fois les modificateurs terminés,
# Skeleton3D rétablit les poses du film et la main n'est plus celle de la photo.
func fixe(lieu: String,sujet: String,cible: Vector3,recul: Vector3,angle: float,sujets: Array=[],attente:=6,marge:=.04) -> void:
	if partie!=1 or numero!=5:
		await super.fixe(lieu,sujet,cible,recul,angle,sujets,attente,marge)
		return
	var c:=acteur.corps
	var s:=c.squelette
	var pans:=s.get_node("Pans") as Atelier.Plis
	var essai:=preload("res://corps/couture/outils/appuis.gd").new()
	var os_banc: Array[Transform3D]=[]
	var lire:=func():
		os_banc.clear()
		essai._lire(s,os_banc)
	s.skeleton_updated.connect(lire)
	await super.fixe(lieu,sujet,cible,recul,angle,sujets,attente,marge)
	controler(not os_banc.is_empty() and pans.niveau==0 and c.pose==&"assis_siege","personnage du banc")
	if not os_banc.is_empty() and pans.niveau==0:
		# La cadence du figurant déplace parfois le cliché en pleine descente.
		# Exiger le dégagement dès cette image, puis le contact une fois assis.
		essai.transition=pans.banc<.9999
		essai._verifier("vue 6",c.pose,pans,os_banc,0)
		controler(essai.total>=2 and essai.erreurs==0,"appuis des mains au moment du cliché")
		print("Banc, bassin %.1f mm, contact %.1f à %.1f mm"%[1000.*os_banc[1].origin.y,1000.*essai.plus_bas,1000.*essai.plus_haut])
		await pas(12)
		await get_tree().process_frame
		essai.transition=false
		essai.plus_bas=INF
		essai.plus_haut=-INF
		essai._verifier("banc au repos",c.pose,pans,os_banc,0)
		controler(pans.banc>.999 and essai.erreurs==0,"deux mains posées après la descente")
		print("Banc au repos, contact %.1f à %.1f mm"%[1000.*essai.plus_bas,1000.*essai.plus_haut])
	s.skeleton_updated.disconnect(lire)
	essai.camera.free()
	essai.free()

func saisir() -> void:
	if numero==0: rue_du_portrait=acteur.global_position
	muet=DisplayServer.get_name()=="headless" or str(numero+1) not in OS.get_cmdline_user_args()
	if not muet:
		get_viewport().disable_3d=false
		RenderingServer.force_draw.call_deferred()
	await super.saisir()
	if numero==0 and "--plis" in OS.get_cmdline_user_args() and DisplayServer.get_name()!="headless":
		acteur.hide()
		var serie:=["heros","porteur","porteur_marche","boulanger","paysan"]
		if "--noms" in OS.get_cmdline_user_args(): serie.append_array(["potier","matelot","auditeur3"])
		for nom in serie:
			await _plis(nom)
		acteur.show()
		print("Fin des portraits")


func _plis(nom: String) -> void:
	print("Plan rapproché ",nom)
	var c: CorpsAnime
	if nom in Atelier._collection:
		c=Atelier.creer(nom)
	else:
		var fiche: Dictionary=preload("res://recit/lieux.gd").lire("personnages").get(nom,{})
		var studio:=preload("res://corps/couture/outils/essayage.gd").new()
		c=studio._nomme(nom,fiche)
		studio.soleil.free()
		studio.free()
	c._manuel=true
	c.phase=.23
	jeu.add_child(c)
	c.global_position=rue_du_portrait
	c.squelette.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	var course:=nom=="heros"
	var centre:=rue_du_portrait+U*(1.275 if course else 1.16*c.echelle)
	cadre(centre,Vector3(1.13,.05,.035) if course else (Vector3(.85,.08,-.63) if nom in ["potier","matelot","auditeur3"] else Vector3(.82,.1,.76)),42 if course else 49)
	get_viewport().disable_3d=false
	for i in (105 if course else 30):
		c.animer(AV*(0. if i<30 else 1.4 if i<78 else 5.8),true,1./30.)
		await get_tree().process_frame
	RenderingServer.force_draw.call_deferred()
	await RenderingServer.frame_post_draw
	var vue:=get_viewport().get_texture().get_image()
	vue.resize(1600,900,Image.INTERPOLATE_LANCZOS)
	controler(vue.save_jpg(dossier.path_join(nom+".jpg"),.97)==OK,"portrait "+nom)
	c.queue_free()
	await get_tree().process_frame
