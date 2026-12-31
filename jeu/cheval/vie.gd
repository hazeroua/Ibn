extends RefCounted
## Chaque geste a sa propre échéance. Seule la respiration garde une phase continue.
var hasard := RandomNumberGenerator.new()
var temps := 0.0
var repos := 0.0
var souffle := 0.0
var ecoute := Vector2.ZERO
var regard := 0.0
var bas := 0.0
var clin := 0.0
var mouche := 0.0
var frisson := 0.0
var vent := 0.0
var virage := 0.0
var transfert := 0.0
var cote := 1.0
var _phase := 0.0
var _poids := 0.0
var _relache := 0.0
var _prochain := 1.1
var _baisse := 0.0
var _attention := 0.4
var _direction := 0.0
var _alerte := 0.0
var _oreilles := Vector2(0.7, 1.6)
var _angles := Vector2.ZERO
var _cligne := 2.5
var _chasse := 2.0
var _sens := 1.0
var _pas := 1.0


func bruit(angle: float) -> void:
	_alerte = hasard.randf_range(1.0, 2.6)
	_direction = clampf(angle, -1.05, 1.05)
	_oreilles[0 if angle > 0 else 1] = 0.0


func soutenir(gauche: bool) -> void:
	cote = -1.0 if gauche else 1.0
	_pas = 0.0
	_poids = 0.0
	_prochain = hasard.randf_range(2.2, 5.0)


func avancer(dt: float, v: float, lacet: float, vise: float, calme: float) -> void:
	temps += dt
	vent = lerpf(vent, smoothstep(0.5, 9.0, v), 1.0 - exp(-5.0 * dt))
	virage = lerpf(virage, lacet, 1.0 - exp(-6.0 * dt))
	_phase += dt * (1.5 + 0.25 * v + 0.15 * sin(temps * 0.84))
	souffle = sin(_phase) - 0.13 * cos(2.0 * _phase)
	_pas = minf(1.0, _pas + dt / 0.36)
	transfert = sin(PI * _pas) * (1.0 - smoothstep(0.25, 1.3, v))
	_prochain -= dt
	if _prochain <= 0.0:
		_poids = 0.0 if _poids != 0.0 else (-1.0 if hasard.randf() < 0.5 else 1.0)
		_prochain = hasard.randf_range(2.6, 8.5)
	repos = move_toward(repos, _poids * calme, dt * (1.35 if calme > 0.9 else 4.5))
	_alerte -= dt
	_attention -= dt
	if _attention <= 0.0 and _alerte <= 0.0:
		_attention = hasard.randf_range(1.4, 4.8)
		_baisse = hasard.randf_range(0.22, 0.63) if hasard.randf() < 0.43 else 0.0
		_direction = hasard.randf_range(-0.74, 0.74) if hasard.randf() < 0.5 else 0.0
	var cible := _direction if _alerte > 0.0 or is_inf(vise) else vise
	regard = lerpf(regard, cible * calme, 1.0 - exp(-dt * (5.5 if _alerte > 0.0 else 3.2)))
	# L'encolure cède après la hanche. Un bruit interrompt immédiatement le mouvement.
	_relache = lerpf(_relache, absf(repos), 1.0 - exp(-dt * 1.5))
	var cede := maxf(_baisse, _relache * (0.19 + 0.11 * sin(temps * 1.34)))
	bas = lerpf(bas, cede * calme if _alerte <= 0.0 else -0.13 * calme, 1.0 - exp(-dt * (2.1 + 4.0 * vent)))
	for i in 2:
		_oreilles[i] -= dt
		if _oreilles[i] <= 0.0:
			_oreilles[i] = hasard.randf_range(0.46, 3.4)
			_angles[i] = hasard.randf_range(-0.24, 1.25) * (1.0 if i == 0 else -1.0)
		ecoute[i] = lerpf(ecoute[i], _angles[i] + 0.6 * regard, 1.0 - exp(-dt * 14.0))
	_cligne -= dt
	if _cligne < -0.2:
		_cligne = hasard.randf_range(1.5, 6.5)
	clin = sin(PI * clampf(-_cligne * 5.0, 0.0, 1.0))
	_chasse -= dt
	if _chasse < -1.4:
		_chasse = hasard.randf_range(0.7, 7.0)
		_sens = -1.0 if hasard.randf() < 0.5 else 1.0
	mouche = maxf(0.0, -_chasse)
	frisson = 0.06 * sin(temps * 1.9) * cos(temps * 0.87)


func fouet(retard: float) -> float:
	var t := clampf((mouche - retard) / 0.94, 0.0, 1.0)
	return _sens * sin(t * PI) * sin(t * TAU + 0.4) * (1.0 - 0.83 * vent)
