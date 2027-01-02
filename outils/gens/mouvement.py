"""Lire une capture BVH et la poser sur un squelette, sans rien corriger.

Chaque os prend l'orientation réelle de l'acteur. Seule différence admise :
la pose de départ. L'acteur est relevé bras en croix, le corps bras en biais ;
on aligne une fois les deux repères, os par os, puis on rejoue.
"""
import math
import numpy as np
from mathutils import Matrix, Quaternion, Vector

# Repère de la capture (Y en haut, face à +Z) vers celui de l'atelier (Z en haut, face à -Y).
AXES = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


class Capture:
    def __init__(self, fichier):
        lignes = [l for l in open(fichier, encoding="utf8", errors="ignore").read().split("\n") if l.strip()]
        self.noms, self.parents, self.ecarts, self.canaux = [], [], [], []
        pile, i = [], 0
        while not lignes[i].startswith("MOTION"):
            m = lignes[i].split()
            i += 1
            if not m:
                continue
            if m[0] in ("ROOT", "JOINT"):
                self.noms.append(m[1])
                self.parents.append(pile[-1] if pile else -1)
                pile.append(len(self.noms) - 1)
                self.ecarts.append(None)
                self.canaux.append([])
            elif m[0] == "End":
                pile.append(None)
            elif m[0] == "OFFSET" and pile[-1] is not None:
                self.ecarts[pile[-1]] = Vector(map(float, m[1:4])) * .01
            elif m[0] == "CHANNELS":
                self.canaux[pile[-1]] = m[2:]
            elif m[0] == "}":
                pile.pop()
        n = int(lignes[i + 1].split()[1])
        self.pas = float(lignes[i + 2].split()[2])
        self.images = np.array([l.split() for l in lignes[i + 3:i + 3 + n]], dtype=float)

    def pose(self, k):
        """Orientations globales et position du bassin, dans le repère de l'atelier."""
        v, o, tout = self.images[k], 0, []
        racine = Vector()
        for j, canaux in enumerate(self.canaux):
            r = Matrix.Identity(3)
            for c in canaux:
                if c.endswith("position"):
                    racine["XYZ".index(c[0])] = v[o] * .01 if j == 0 else racine["XYZ".index(c[0])]
                else:
                    r = r @ Matrix.Rotation(math.radians(v[o]), 3, c[0])
                o += 1
            p = self.parents[j]
            tout.append(tout[p] @ r if p >= 0 else r)
        return ({n: AXES @ m @ AXES.transposed() for n, m in zip(self.noms, tout)}, AXES @ racine)

    def direction(self, de, vers):
        """Direction d'un os dans la pose de relevé, sans rotation."""
        d, j = Vector(), self.noms.index(vers)
        fin = self.noms.index(de)
        while j != fin:
            d += self.ecarts[j]
            j = self.parents[j]
        return (AXES @ d).normalized()


# Os du corps commandés par chaque partie de l'acteur, et membres dont la direction est à aligner.
DOS = {"bassin": ["root"], "dos1": ["spine05"], "dos2": ["spine04", "spine03"], "dos3": ["spine02"], "dos4": ["spine01"],
       "cou": ["neck01", "neck02", "neck03"], "tete": ["head"]}
MEMBRES = {"epaule": (["clavicle", "shoulder01"], None), "bras": (["upperarm01", "upperarm02"], ("upperarm01", "lowerarm01")),
           "coude": (["lowerarm01", "lowerarm02"], ("lowerarm01", "wrist")), "main": (["wrist"], ("lowerarm01", "wrist")),
           "cuisse": (["upperleg01", "upperleg02"], ("upperleg01", "lowerleg01")), "jambe": (["lowerleg01", "lowerleg02"], ("lowerleg01", "foot")),
           "pied": (["foot"], None)}
SUITE = {"bras": "coude", "coude": "main", "cuisse": "jambe", "jambe": "pied"}
# Comment chaque studio nomme ses os, et sa pose bras en croix : toutes rotations nulles, ou première image.
STUDIOS = {
    "Chest4": dict(croix=None, casque=17, cote=("Left", "Right"), bassin="Hips", dos1="Chest", dos2="Chest2", dos3="Chest3", dos4="Chest4", cou="Neck", tete="Head",
                   epaule="Collar", bras="Shoulder", coude="Elbow", main="Wrist", cuisse="Hip", jambe="Knee", pied="Ankle"),
    "LowerBack": dict(croix=0, casque=0, cote=("Left", "Right"), bassin="Hips", dos1="LowerBack", dos2="Spine", dos3="Spine1", dos4="Spine1", cou="Neck", tete="Head",
                      epaule="Shoulder", bras="Arm", coude="ForeArm", main="Hand", cuisse="UpLeg", jambe="Leg", pied="Foot"),
    "Spine4": dict(croix=0, casque=0, cote=("Left", "Right"), bassin="Hips", dos1="Spine1", dos2="Spine2", dos3="Spine3", dos4="Spine4", cou="Neck", tete="Head",
                   epaule="Shoulder", bras="Arm", coude="ForeArm", main="Hand", cuisse="Thigh", jambe="Shin", pied="Foot"),
}


class Acteur:
    """Une capture, lue dans les mots du corps : tours depuis la pose en croix, et place du bassin."""

    def __init__(self, fichier):
        self.c = c = Capture(fichier)
        self.studio = e = next(v for k, v in STUDIOS.items() if k in c.noms)
        self.noms = {p: e[p] for p in DOS}
        for p in MEMBRES:
            for cote, lettre in zip(e["cote"], "LR"):
                self.noms[p + "." + lettre] = cote + e[p]
        if e["croix"] is None:
            self.croix = {n: Matrix.Identity(3) for n in c.noms}
        else:
            self.croix, _ = c.pose(e["croix"])
        self.jambe = sum(c.ecarts[c.noms.index(self.noms[p + ".L"])].length for p in ("jambe", "pied"))

    def sens(self, partie, lettre):
        """Direction du membre quand l'acteur a les bras en croix."""
        de, vers = self.noms[f"{partie}.{lettre}"], self.noms[f"{SUITE[partie]}.{lettre}"]
        return (self.croix[de] @ self.c.direction(de, vers)).normalized()

    def pose(self, k):
        tours, racine = self.c.pose(k)
        return {p: tours[n] @ self.croix[n].transposed() for p, n in self.noms.items()}, racine / self.jambe

    def instant(self, t):
        """Pose à un instant exact, entre deux images filmées."""
        x = min(len(self.c.images) - 1.001, t / self.c.pas)
        k = int(x)
        (a, ra), (b, rb) = self.pose(k), self.pose(k + 1)
        return {p: a[p].to_quaternion().slerp(b[p].to_quaternion(), x - k) for p in a}, ra.lerp(rb, x - k)

    def face(self, k):
        t, _ = self.pose(k)
        f = t["bassin"] @ Vector((0, -1, 0)) + t["dos4"] @ Vector((0, -1, 0))
        return Matrix.Rotation(-math.atan2(f.x, -f.y), 3, "Z")


def jouer(extraits, cadence=30, fondu=14):
    """Enchaîner des extraits (fichier, début, fin en secondes) en une suite d'images."""
    suite = []
    for fichier, debut, fin in extraits:
        a = Acteur(fichier)
        vers = a.face(round(debut / a.c.pas))
        sens = vers.to_quaternion()
        bout = []
        for i in range(int((fin - debut) * cadence)):
            t, r = a.instant(debut + i / cadence)
            bout.append(({p: sens @ q for p, q in t.items()}, vers @ r, a))
        if suite:
            ici = suite[-fondu // 2][1] - bout[fondu // 2][1]
            ici.z = 0
            bout = [(t, r + ici, a) for t, r, a in bout]
            for i in range(fondu):
                w = (i + 1) / (fondu + 1)
                w = w * w * (3 - 2 * w)
                (t0, r0, _), (t1, r1, _) = suite[-fondu + i], bout[i]
                suite[-fondu + i] = ({p: t0[p].slerp(t1[p], w) for p in t1}, r0.lerp(r1, w), a)
            bout = bout[fondu:]
        suite += bout
    for (t0, _, _), (t1, _, _) in zip(suite, suite[1:]):
        for p, q in t1.items():
            if t0[p].dot(q) < 0:
                q.negate()
    # Un souffle de lissage sur tout le corps : le capteur tremble, pas l'homme.
    n = len(suite)
    return [({p: _fondre([suite[j][0][p] for j in range(max(0, i - 2), min(n, i + 3)) for _ in range(3 - abs(i - j))]) for p in t}, r, a)
            for i, (t, r, a) in enumerate(suite)]


def _fondre(tours):
    """Moyenne de quelques images voisines : ôte le tremblement du capteur, garde le geste."""
    q = Quaternion((0, 0, 0, 0))
    for t in tours:
        q += t
    return q.normalized()


def _regard(tour, cote=38, penche=11):
    """La tête suit le buste : au-delà d'un angle naturel, l'excès est repris en douceur."""
    buste = tour["spine01"]
    t = (buste.transposed() @ tour["head"]).to_euler("YXZ")  # penchée, baissée, tournée
    t.y, t.z = (math.radians(m) * math.tanh(v / math.radians(m)) for v, m in ((t.y, penche), (t.z, cote)))
    nouvelle = buste @ t.to_matrix()
    reste = (nouvelle @ tour["head"].transposed()).to_quaternion()
    tour["head"] = nouvelle
    for k, n in enumerate(("neck01", "neck02", "neck03")):
        tour[n] = Quaternion().slerp(reste, (k + 1) / 4).to_matrix() @ tour[n]


def _ancrer(os, poses):
    """Un appui posé ne glisse pas : le bassin recule ou avance pour que le pied, ou le genou, reste où il est."""
    points = [(f"{n}.{l}", os[f"{n}.{l}"].head_local.z if n != "lowerleg01" else .055) for l in "LR" for n in ("foot", "toe3-3", "lowerleg01")]
    total, avant, suite = Vector(), None, []
    for tour, place in poses:
        _, tete = _dresser(os, tour, place)
        if avant:
            somme, poids = Vector(), 0
            for n, z in points:
                h = max(tete[n].z, avant[n].z) - z
                p = max(0, 1 - h / .035) ** 2
                somme += (tete[n] - avant[n]) * p
                poids += p
            if poids > .05:
                pas = somme / poids
                total -= Vector((pas.x, pas.y, 0))
        avant = tete
        suite.append(total.copy())
    n = len(suite)
    return [sum(v, Vector()) / len(v) for v in (suite[max(0, i - 3):min(n, i + 4)] for i in range(n))]


def _tordre(os, tour, avant):
    """Tourner la paume tord tout l'avant-bras, pas seulement le poignet."""
    for l in "LR":
        bras, main = tour["lowerarm01." + l], tour["wrist." + l]
        axe = bras @ (os["wrist." + l].head_local - os["lowerarm01." + l].head_local).normalized()
        q = (main @ bras.transposed()).to_quaternion()
        angle = 2 * math.atan2(Vector(q[1:]).dot(axe), q.w)
        angle = (angle - avant.get(l, 0) + math.pi) % math.tau - math.pi + avant.get(l, 0)  # jamais un tour complet d'un coup
        avant[l] = angle
        tour["lowerarm02." + l] = Matrix.Rotation(angle * .55, 3, axe) @ bras


def _dresser(os, tour, racine):
    """Orientation et place de chaque os, du bassin aux doigts."""
    monde, tete = {}, {}
    for b in os:
        repos, p = b.matrix_local.to_3x3(), b.parent
        if p:
            suit = monde[p.name] @ p.matrix_local.to_3x3().transposed()
            tete[b.name] = tete[p.name] + suit @ (b.head_local - p.head_local)
            libre = suit @ repos
        else:
            tete[b.name], libre = racine.copy(), repos
        monde[b.name] = tour[b.name] @ repos if b.name in tour else libre
    return monde, tete


def poser(extraits, armature, depart, touche=None, saut=False, ecart=0, lisse=3):
    """Écrire la suite sur l'armature à partir de l'image `depart`. Rend le nombre d'images."""
    os = armature.data.bones
    suite = jouer(extraits)
    d = (os["head"].head_local - os["neck01"].head_local).normalized()
    plan = {}
    for p, cibles in DOS.items():
        for c in cibles:
            plan[c] = p
    for p, (cibles, _) in MEMBRES.items():
        for c in cibles:
            for l in "LR":
                plan[f"{c}.{l}"] = f"{p}.{l}"
    aligne = {}
    jambe = sum((os[a].head_local - os[b].head_local).length for a, b in (("upperleg01.L", "lowerleg01.L"), ("lowerleg01.L", "foot.L")))
    for b in armature.pose.bones:
        b.rotation_mode = "QUATERNION"
    r0, avant = suite[0][1], {}
    b_racine = os["root"].head_local.copy()
    def tourner(tours, acteur):
        if acteur not in aligne:
            a = aligne[acteur] = {c: Matrix.Identity(3) for c in plan}
            for c in DOS["cou"]:
                a[c] = d.rotation_difference(Vector((0, 0, 1))).to_matrix()
            a["head"] = Matrix.Rotation(math.radians(-acteur.studio["casque"]), 3, "X")
            for p, (cibles, membre) in MEMBRES.items():
                for l in "LR":
                    if membre:
                        m = os[f"{membre[1]}.{l}"].head_local - os[f"{membre[0]}.{l}"].head_local
                        q = m.normalized().rotation_difference(acteur.sens("coude" if p == "main" else p, l)).to_matrix()
                        for c in cibles:
                            a[f"{c}.{l}"] = q
        a = aligne[acteur]
        tour = {c: tours[p].to_matrix() @ a[c] for c, p in plan.items()}
        for l, sens in (("L", 1), ("R", -1)):
            if ecart:
                face = tour["root"] @ Vector((0, -1, 0))
                r = Matrix.Rotation(math.radians(ecart * sens), 3, Vector((face.x, face.y, 0)).normalized())
                for n in ("upperleg01", "upperleg02", "lowerleg01", "lowerleg02"):
                    tour[f"{n}.{l}"] = r @ tour[f"{n}.{l}"]
        return tour

    # Appui : le pied ou le genou le plus bas touche le sol, image par image ; un saut garde sa hauteur filmée.
    bas = []
    for tours, racine, acteur in suite:
        _, tete = _dresser(os, tourner(tours, acteur), b_racine + (racine - r0) * jambe)
        pieds = [tete[f"{n}.{l}"].z - os[f"{n}.{l}"].head_local.z for l in "LR" for n in ("foot", "toe1-2", "toe3-3")]
        bas.append(min(pieds + [tete["lowerleg01." + l].z - .055 for l in "LR"]))
    if saut:
        bas = [sorted(bas)[len(bas) // 2]] * len(bas)
    appui = [-sum(v) / len(v) for v in (bas[max(0, i - 4):i + 5] for i in range(len(bas)))]
    ancre = _ancrer(os, [(tourner(t, a), b_racine + (r - r0) * jambe + Vector((0, 0, h))) for (t, r, a), h in zip(suite, appui)])
    ecrits, torsion = [], {}
    for i, (tours, racine, acteur) in enumerate(suite):
        tour = tourner(tours, acteur)
        _regard(tour)
        _tordre(os, tour, torsion)
        place = b_racine + (racine - r0) * jambe + Vector((0, 0, appui[i])) + ancre[i]
        monde, tete = _dresser(os, tour, place)
        if touche:
            touche(os, tour, monde, tete)
            _tordre(os, tour, torsion)
            monde, tete = _dresser(os, tour, place)
        locaux = {}
        for b in os:
            if b.name not in tour:
                continue
            p = b.parent
            repos = b.matrix_local.to_3x3()
            libre = monde[p.name] @ p.matrix_local.to_3x3().transposed() @ repos if p else repos
            q = (libre.transposed() @ monde[b.name]).to_quaternion()
            if b.name in avant and avant[b.name].dot(q) < 0:
                q.negate()
            avant[b.name] = q
            locaux[b.name] = q
        ecrits.append((locaux, place))
    for i, (locaux, place) in enumerate(ecrits):
        for n, q in locaux.items():
            if n.startswith(("spine", "clavicle", "shoulder", "upperarm", "lowerarm", "wrist", "neck", "head")):
                q = _fondre([ecrits[j][0][n] for j in range(max(0, i - lisse), min(len(ecrits), i + lisse + 1)) for _ in range(lisse + 1 - abs(i - j))])
            pb = armature.pose.bones[n]
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=depart + i)
        pb = armature.pose.bones["root"]
        pb.location = os["root"].matrix_local.to_3x3().transposed() @ (place - b_racine)
        pb.keyframe_insert("location", frame=depart + i)
    return len(suite), list(plan)


# Plis des quatre doigts (trois phalanges, index puis auriculaire) et rapprochement du pouce.
MAINS = {"repos": ((12, 17, 9), (21, 25, 13), 24), "plat": ((2, 4, 2), (3, 5, 2), 14), "porte": ((22, 30, 14), (28, 34, 16), 18),
         "rond": ((34, 44, 24), (46, 54, 30), 26), "poing": ((62, 78, 46), (70, 82, 50), 30)}


def poser_doigts(armature, image, mains=("repos", "repos")):
    """La capture n'a pas de doigts : on choisit la tenue de chaque main (gauche, droite)."""
    os = armature.data.bones
    for c, tenue in zip("LR", mains):
        index, petit, pouce = MAINS[tenue]
        travers = (os["finger5-1." + c].head_local - os["finger2-1." + c].head_local).normalized()
        centre = (os["finger3-1." + c].head_local - os["wrist." + c].head_local).normalized()
        paume = centre.cross(travers) * (1 if c == "L" else -1)
        if paume.z > 0:
            paume.negate()
        serre = {}
        for doigt in (2, 3, 4, 5):
            plis = [x + (y - x) * (doigt - 2) / 3 for x, y in zip(index, petit)]
            # Doigts rapprochés : au repos du corps ils sont en éventail.
            nom = f"finger{doigt}-1.{c}"
            d = (os[nom].tail_local - os[nom].head_local).normalized()
            d -= paume * d.dot(paume)
            ecart = math.degrees(d.angle(centre)) * (1 if d.dot(travers) < centre.dot(travers) else -1)
            serre[nom] = (travers, ecart * .7)
            for j, angle in enumerate(plis):
                nom = f"finger{doigt}-{j + 1}.{c}"
                _plier(armature, nom, paume, angle, image, serre.get(nom))
        # Le pouce vient se poser le long de l'index.
        for j, (vers, angle) in enumerate(_pouce(tenue, pouce, travers, centre, paume)):
            _plier(armature, f"finger1-{j + 1}.{c}", vers, angle, image)


def _pouce(tenue, angle, travers, centre, paume):
    """Trois plis du pouce : le long de l'index au repos, refermé sur l'objet quand la main tient."""
    if tenue in ("poing", "rond"):
        vers = (travers + paume * .9).normalized()
        return ((vers, angle), (travers, 32), (travers, 34))
    vers = (travers + centre).normalized()
    return ((travers, angle), (vers, 12), (vers, 8))


def _plier(armature, nom, vers, angle, image, cote=None):
    b = armature.data.bones[nom]
    d = (b.tail_local - b.head_local).normalized()
    axe = b.matrix_local.to_3x3().transposed() @ d.cross(vers).normalized()
    pb = armature.pose.bones[nom]
    pb.rotation_mode = "QUATERNION"
    q = Quaternion(axe, math.radians(angle))
    if cote:
        axe = b.matrix_local.to_3x3().transposed() @ d.cross(cote[0]).normalized()
        q = Quaternion(axe, math.radians(cote[1])) @ q
    pb.rotation_quaternion = q
    pb.keyframe_insert("rotation_quaternion", frame=image)
