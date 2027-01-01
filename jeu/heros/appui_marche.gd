extends SkeletonModifier3D
## Le viseur a trouvé les marches. Corriger les deux cibles avant l'IK,
## puis descendre les hanches ensemble si la jambe arrière arrive en butée.
var _p: PiedsAuSol
var _bassin: int
var _descente := 0.0
var _memoire := Vector2.ZERO

func installer(c: CorpsAnime) -> void:
	var s := c.squelette
	_p = c._pieds
	_bassin = s.find_bone("bassin")
	s.add_child(self)
	s.move_child(self,c._jambes.get_index())

func effacer() -> void:
	_descente = 0.0
	_memoire = Vector2.ZERO

func _process_modification_with_delta(delta: float) -> void:
	if not _p.active:
		effacer()
		return
	if not _p._marche[0] and not _p._marche[1] and _descente==0 and _memoire==Vector2.ZERO:
		return
	var s := get_skeleton()
	var abaisser := 0.0
	for i in 2:
		var but := _p._nc[i].position
		if not _p._marche[i]:
			_memoire[i] = move_toward(_memoire[i],0,delta*1.6)
			but.y += _memoire[i]
			_p._nc[i].position = but
			continue
		var b := _p._voulue[i]
		var semelle := minf((b*PiedsAuSol.TALON).y,(b*PiedsAuSol.PLANTE).y)
		var hauteur := _p._point[i].y-s.global_position.y-semelle
		if not _p._pose[i]:
			# Pendant le transfert, garder le dégagement du clip au-dessus du nez.
			_memoire[i] = move_toward(_memoire[i],maxf(0,hauteur+.035-but.y),2.6*delta)
			but.y += _memoire[i]
		else:
			_memoire[i] = 0.0
			but.y = hauteur
			var hanche := s.get_bone_global_pose(_p._cuisses[i]).origin
			var distance := Vector2(hanche.x-but.x,hanche.z-but.z)
			var longueur := s.get_bone_rest(_p._tibias[i]).origin.length()+s.get_bone_rest(_p._pieds[i]).origin.length()-.002
			var limite := sqrt(maxf(0.0,longueur*longueur-distance.length_squared()))
			abaisser = maxf(abaisser,hanche.y-but.y-limite)
		_p._nc[i].position = but
	_descente = move_toward(_descente,minf(.18,abaisser),(.95 if abaisser<_descente else 1.65)*delta)
	if _descente>0:
		s.set_bone_pose_position(_bassin,s.get_bone_pose_position(_bassin)-Vector3.UP*_descente)
