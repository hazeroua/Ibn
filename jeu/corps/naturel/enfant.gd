extends "res://corps/naturel/finale.gd"
func _filmer() -> void:
	var p := foule.gens[14] as PassantFoule
	# Éviter la transparence des passants entre l'objectif et le héros.
	var origine := cadre
	cadre=origine.duplicate() as Camera3D
	add_child(cadre)
	cadre.make_current()
	var angle_vue := origine.global_basis.z
	for k in 306:
		var cible := p.global_position+Vector3.UP*.68
		cadre.look_at_from_position(cible+angle_vue*2.85,cible)
		await get_tree().process_frame
		if k%8==0:
			print("G ",snappedf(attente+k/30.,.01)," ",p.profil," ",p.etat," ",p.corps.pose," ",p.geste.nom," ",p.geste._charge," ",p.position.snapped(Vector3.ONE*.01)," ",snappedf(p.rotation.y,.01)," ",p.corps.arbre.get("parameters/etat/current_state")," ",p._coince," ",p._tentatives," ",p._dechu," ",p._fuite_reste," ",p._degagement," ",p.lien.partenaire," ",p.agent.target_position)
		if k in [1,48,98,143,190,230,270,300]:
			_prendre("garcon-%02d"%roundi(attente+k/30.))