"""La seule retouche des bras admise par la méthode : la main arrive sur ce que l'acteur touchait.

Nos bras n'ont pas exactement la longueur des siens ; on replie le bras dans son propre plan, rien d'autre.
"""
import math

from mathutils import Matrix, Vector


def _doux(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def amener(tour, tete, c, cible):
    """Amener le poignet sur `cible` : l'épaule et le coude tournent, la main garde son orientation."""
    s, e, w = (tete[f"{n}.{c}"] for n in ("upperarm01", "lowerarm01", "wrist"))
    a, b = (e - s).length, (w - e).length
    v = cible - s
    d = min(max(v.length, abs(a - b) + .01), (a + b) * .998)
    v.normalize()
    cote = (e - s) - v * (e - s).dot(v)
    cote.normalize()
    x = (a * a - b * b + d * d) / (2 * d)
    coude = s + v * x + cote * math.sqrt(max(0, a * a - x * x))
    poignet = s + v * d
    r1 = (e - s).rotation_difference(coude - s).to_matrix()
    r2 = (w - e).rotation_difference(poignet - coude).to_matrix()
    for n in ("upperarm01", "upperarm02"):
        tour[f"{n}.{c}"] = r1 @ tour[f"{n}.{c}"]
    for n in ("lowerarm01", "lowerarm02"):
        tour[f"{n}.{c}"] = r2 @ tour[f"{n}.{c}"]


def _jambe_au_sol(tour, tete, c):
    """À genoux, le tibia se couche jusqu'à ce que les orteils touchent le tapis."""
    genou, orteil = tete["lowerleg01." + c], tete["toe3-3." + c]
    poids = _doux((.20 - genou.z) / .11)
    v = orteil - genou
    plat = Vector((v.x, v.y, 0))
    if poids == 0 or plat.length < .05:
        return
    voulu = math.asin(max(-1, min(1, (.022 - genou.z) / v.length)))
    ici = math.asin(max(-1, min(1, v.z / v.length)))
    if ici <= voulu:
        return
    r = Matrix.Rotation((ici - voulu) * poids, 3, plat.cross(Vector((0, 0, -1))).normalized())
    if (r @ v).z > v.z:
        r.transpose()
    for n in ("lowerleg01", "lowerleg02", "foot"):
        tour[f"{n}.{c}"] = r @ tour[f"{n}.{c}"]


def _sur_la_cuisse(tour, tete, c, cible, poids):
    """Assis, la paume repose à plat sur la cuisse, près du genou."""
    hanche, genou = tete["upperleg01." + c], tete["lowerleg01." + c]
    w, k = tete["wrist." + c], tete["finger3-1." + c]
    long = (genou - hanche).normalized()
    dessus = (Vector((0, 0, 1)) - long * long.z).normalized()
    main, paume = (k - w).normalized(), _prise(tete, c)[1]
    ici = Matrix((main, paume, main.cross(paume))).transposed()
    la = Matrix((long, -dessus, long.cross(-dessus))).transposed()
    q = Matrix.Identity(3).to_quaternion().slerp((la @ ici.transposed()).to_quaternion(), poids).to_matrix()
    return cible.lerp(hanche.lerp(genou, .58) + dessus * .104, poids), q @ tour["wrist." + c]


def asseoir(os, tour, monde, tete):
    """Une fois assis, les mains se posent sur les cuisses."""
    for c in "LR":
        hanche, genou = tete["upperleg01." + c], tete["lowerleg01." + c]
        poids = _doux((.27 - (hanche.z - genou.z)) / .14)
        if poids > 0:
            cible, tour["wrist." + c] = _sur_la_cuisse(tour, tete, c, tete["wrist." + c].copy(), poids)
            amener(tour, tete, c, cible)


def tapis(os, tour, monde, tete):
    """Les deux paumes passent sous le rouleau."""
    avant = tour["root"] @ Vector((0, -1, 0))
    for c in "LR":
        lieu, paume, _ = _prise(tete, c)
        poids = .85 * _doux(((lieu - tete["root"]).dot(avant) - .12) / .16)
        q = Matrix.Identity(3).to_quaternion().slerp(paume.rotation_difference(Vector((0, 0, 1))), poids).to_matrix()
        _tourner_main(tour, tete, c, q)


def priere(os, tour, monde, tete):
    """Inclinaison : les mains sur les genoux. Prosternation : les paumes à plat, jamais sous le sol."""
    for c in "LR":
        _jambe_au_sol(tour, tete, c)
    depart = {c: tour["wrist." + c].copy() for c in "LR"}
    debout = _doux((min(tete["lowerleg01.L"].z, tete["lowerleg01.R"].z) - .25) / .15)
    dos = (tete["neck01"] - tete["root"]).normalized().z
    incline = debout * _doux((.80 - dos) / .45)
    for c in "LR":
        w, k, petit = tete["wrist." + c], tete["finger3-1." + c], tete["finger5-1." + c]
        main = k - w
        # Paume à plat quand la main approche du sol.
        pres = (1 - debout) * _doux((.16 - k.z) / .12)
        if pres > 0:
            normale = main.cross(petit - tete["finger2-1." + c]).normalized()
            if normale.z > 0:
                normale.negate()
            q = Matrix.Identity(3).to_quaternion().slerp(normale.rotation_difference(Vector((0, 0, -1))), pres).to_matrix()
            tour["wrist." + c] = q @ tour["wrist." + c]
            main = q @ main
        cible = w.copy()
        if incline > 0:
            genou, hanche = tete["lowerleg01." + c], tete["upperleg01." + c]
            avant = (tour["upperleg01." + c] @ Vector((0, -1, 0))).normalized()
            cible = cible.lerp(genou + avant * .062 + Vector((0, 0, .035)) - main * .75, incline)
        if pres > 0:
            cible.z += (max(.042, .030 - main.z) - cible.z) * pres
        assis = (1 - debout) * _doux((dos - .60) / .36)
        if assis > 0:
            cible, tour["wrist." + c] = _sur_la_cuisse(tour, tete, c, cible, assis)
        # Aucun doigt ne passe sous le tapis.
        r = tour["wrist." + c] @ depart[c].transposed()
        bas = min((r @ (v - w)).z for n, v in tete.items() if n.startswith("finger") and n.endswith("-3." + c))
        cible.z = max(cible.z, .042, .046 - bas)
        if (cible - w).length > .001:
            amener(tour, tete, c, cible)


def _prise(tete, c):
    """Creux de la main, sens de la paume, et sens du pouce (de l'auriculaire vers l'index)."""
    w, index, petit = (tete[f"{n}.{c}"] for n in ("wrist", "finger2-1", "finger5-1"))
    milieu = (index + petit) / 2
    paume = (milieu - w).cross(petit - index).normalized() * (-1 if c == "L" else 1)
    return milieu, paume, (index - petit).normalized()


def _bouche(tete):
    levres = [v for n, v in tete.items() if n.startswith("oris")]
    return sum(levres, Vector()) / len(levres)


def _tourner_main(tour, tete, c, q):
    tour["wrist." + c] = q @ tour["wrist." + c]


def boire(os, tour, monde, tete):
    """Le gobelet reste droit, puis se penche vers les lèvres et les touche."""
    lieu, paume, pouce = _prise(tete, "R")
    bouche, w = _bouche(tete), tete["wrist.R"]
    vers_soi = tour["head"] @ Vector((0, 1, 0))
    vers_soi = Vector((vers_soi.x, vers_soi.y, 0)).normalized()
    pres = _doux((.34 - (lieu + paume * .04 - bouche).length) / .17)
    penche = math.radians(8 + 52 * pres)
    haut = Vector((0, 0, math.cos(penche))) + vers_soi * math.sin(penche)
    q = pouce.rotation_difference(haut).to_matrix()
    _tourner_main(tour, tete, "R", q)
    tenu = q @ (lieu + paume * .040 - w)
    bord = vers_soi * math.cos(penche) - Vector((0, 0, math.sin(penche)))
    cible = bouche - haut * .044 - bord * .036 - tenu
    amener(tour, tete, "R", w.lerp(cible, pres))


def manger(os, tour, monde, tete):
    """La paume gauche porte le bol ; la cuillère va jusqu'aux lèvres."""
    _, paume, _ = _prise(tete, "L")
    _tourner_main(tour, tete, "L", paume.rotation_difference(Vector((0, 0, 1))).to_matrix())
    lieu, paume, _ = _prise(tete, "R")
    bouche, w = _bouche(tete), tete["wrist.R"]
    creux = lieu + paume * .025
    sens = bouche - creux
    pres = _doux((.34 - sens.length) / .14)
    amener(tour, tete, "R", w + (sens - sens.normalized() * CUILLERE) * pres)


CUILLERE = .135  # du creux de la main au bout de la cuillère
TOUCHES = {"priere": priere, "boire": boire, "manger": manger, "asseoir": asseoir, "tapis": tapis}
