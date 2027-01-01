extends RefCounted
## L'évitement propose une vitesse. On oriente le pas AVANT la translation.
## La vitesse angulaire décroît avec l'allure. Un demi-tour oblige à reprendre
## appui, même quand la cible du navigateur se retrouve derrière en un pas.
const PLAN := Vector3(1,0,1)

static func avancer(mobile: CharacterBody3D, souhait: Vector3, dt: float, urgence: bool) -> Vector3:
	var vitesse := (mobile.velocity*PLAN).length()
	var allure := souhait.length()
	if allure>.02:
		var but := atan2(-souhait.x,-souhait.z)
		var vitesse_angulaire := 7.85 if urgence else lerpf(4.65,2.95,smoothstep(.35,2.1,vitesse))
		mobile.rotation.y = rotate_toward(mobile.rotation.y,but,vitesse_angulaire*dt)
		var ecart := absf(angle_difference(mobile.rotation.y,but))
		allure *= 1.-smoothstep(.15,1.36,ecart)
		if ecart>1.36:
			vitesse = 0.
	var accel := 21. if urgence else (7.4 if allure<vitesse else 4.1)
	return -mobile.global_basis.z*move_toward(vitesse,allure,dt*accel)

## L'acteur du récit a déjà donné l'allure et va tourner de 8,5 rad/s
## juste avant son appel à move_and_slide. Conserver ses sauts et sa chute.
static func acteur(mobile: CharacterBody3D, direction: Vector3, dt: float) -> void:
	var v := mobile.velocity
	var allure := (v*PLAN).length()
	if allure<.05 or allure>3. or v.y>0.:
		return
	var but := atan2(-direction.x,-direction.z)
	var cap := rotate_toward(mobile.rotation.y,but,dt*8.5)
	var angle := absf(angle_difference(cap,but))
	mobile.velocity = Vector3.UP*v.y+Vector3.FORWARD.rotated(Vector3.UP,cap)*(allure*(1.-smoothstep(.15,1.36,angle)))

# Jolt écarte aussi deux capsules déjà superposées avant le premier pas.
# Le rejeter piégerait le passant pendant toute la durée de la poussée.
# Uniquement cette séparation ou l'esquive courte, jamais un pas de route.
var _duree := 0.
var _longueur := 0.

func liberer() -> void:
	_duree = 0.
	_longueur = 0.

func court(dt: float, distance: float) -> bool:
	_duree += dt
	_longueur += distance
	return _duree<.599 and _longueur<.395
