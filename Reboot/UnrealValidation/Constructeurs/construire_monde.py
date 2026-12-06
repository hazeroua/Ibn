"""Constructeur du monde de la porte U1 (Unreal Engine 5.8, éditeur sans fenêtre).

Lancé par protocole.ps1 :  UnrealEditor-Cmd.exe UnrealValidation.uproject -run=pythonscript -script=<ce fichier>
Il lit Data/monde.json et produit, dans /Game/Validation : textures, matériaux, rocher, et le niveau World Partition « Desert »
(Landscape 4 x 4 km découpé en proxies, groupes de rochers, soleil, ciel, lumière du ciel, brouillard).
Le contenu est entièrement reconstruit à chaque exécution : protocole.ps1 efface Content/Validation avant de l'appeler.
"""
import json
import math
import os
import sys

import unreal

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MONDE = os.path.join(RACINE, "Data", "monde.json").replace("\\", "/")
DOSSIER = "/Game/Validation"
NIVEAU = DOSSIER + "/Desert"
RAPPORT = os.path.join(RACINE, "Saved", "construction.json")

MEL = unreal.MaterialEditingLibrary
LIB = getattr(unreal, "ValidationBuilderLibrary", None)
ERREURS = []


def erreur(message):
    ERREURS.append(message)
    unreal.log_error("[construction] " + message)


def exiger(condition, message):
    if not condition:
        erreur(message)
        raise RuntimeError(message)


def lire_monde():
    with open(MONDE, encoding="utf-8") as fichier:
        return json.load(fichier)


def creer_materiau(nom):
    outils = unreal.AssetToolsHelpers.get_asset_tools()
    materiau = outils.create_asset(nom, DOSSIER, unreal.Material, unreal.MaterialFactoryNew())
    exiger(materiau is not None, "matériau non créé : " + nom)
    return materiau


def expr(materiau, classe, x, y):
    return MEL.create_material_expression(materiau, classe, x, y)


def relier(source, sortie, cible, entree):
    exiger(MEL.connect_material_expressions(source, sortie, cible, entree), "liaison impossible vers " + entree)


def materiau_sol(t_couleur, t_normale):
    """Sable : texture fine (6 m) mélangée à la même texture en très grand (41 m) pour casser la répétition."""
    m = creer_materiau("M_Sol")
    position = expr(m, unreal.MaterialExpressionWorldPosition, -1400, 0)
    masque = expr(m, unreal.MaterialExpressionComponentMask, -1200, 0)
    masque.set_editor_property("r", True)
    masque.set_editor_property("g", True)
    masque.set_editor_property("b", False)
    masque.set_editor_property("a", False)
    relier(position, "", masque, "")
    fin = expr(m, unreal.MaterialExpressionMultiply, -1000, -150)
    fin.set_editor_property("const_b", 1.0 / 600.0)
    relier(masque, "", fin, "A")
    large = expr(m, unreal.MaterialExpressionMultiply, -1000, 150)
    large.set_editor_property("const_b", 1.0 / 4100.0)
    relier(masque, "", large, "A")
    couleur_fine = expr(m, unreal.MaterialExpressionTextureSample, -750, -250)
    couleur_fine.set_editor_property("texture", t_couleur)
    relier(fin, "", couleur_fine, "UVs")
    couleur_large = expr(m, unreal.MaterialExpressionTextureSample, -750, 50)
    couleur_large.set_editor_property("texture", t_couleur)
    relier(large, "", couleur_large, "UVs")
    melange = expr(m, unreal.MaterialExpressionLinearInterpolate, -400, -100)
    melange.set_editor_property("const_alpha", 0.35)
    relier(couleur_fine, "RGB", melange, "A")
    relier(couleur_large, "RGB", melange, "B")
    MEL.connect_material_property(melange, "", unreal.MaterialProperty.MP_BASE_COLOR)
    normale = expr(m, unreal.MaterialExpressionTextureSample, -750, 350)
    normale.set_editor_property("texture", t_normale)
    normale.set_editor_property("sampler_type", unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    relier(fin, "", normale, "UVs")
    MEL.connect_material_property(normale, "RGB", unreal.MaterialProperty.MP_NORMAL)
    rugosite = expr(m, unreal.MaterialExpressionConstant, -400, 300)
    rugosite.set_editor_property("r", 0.92)
    MEL.connect_material_property(rugosite, "", unreal.MaterialProperty.MP_ROUGHNESS)
    MEL.recompile_material(m)
    return m


def materiau_roche(t_couleur):
    m = creer_materiau("M_Roche")
    m.set_editor_property("used_with_instanced_static_meshes", True)
    m.set_editor_property("used_with_nanite", True)
    uv = expr(m, unreal.MaterialExpressionTextureCoordinate, -800, 0)
    uv.set_editor_property("u_tiling", 2.0)
    uv.set_editor_property("v_tiling", 2.0)
    couleur = expr(m, unreal.MaterialExpressionTextureSample, -500, 0)
    couleur.set_editor_property("texture", t_couleur)
    relier(uv, "", couleur, "UVs")
    MEL.connect_material_property(couleur, "RGB", unreal.MaterialProperty.MP_BASE_COLOR)
    rugosite = expr(m, unreal.MaterialExpressionConstant, -500, 250)
    rugosite.set_editor_property("r", 0.8)
    MEL.connect_material_property(rugosite, "", unreal.MaterialProperty.MP_ROUGHNESS)
    MEL.recompile_material(m)
    return m


def position_solaire(latitude, longitude, jour_annee, heure_locale, fuseau):
    """Élévation et azimut (degrés, azimut depuis le nord, sens horaire) : formules de la NOAA, précision suffisante pour un éclairage."""
    gamma = 2.0 * math.pi / 365.0 * (jour_annee - 1 + (heure_locale - fuseau - 12.0) / 24.0)
    equation_temps = 229.18 * (0.000075 + 0.001868 * math.cos(gamma) - 0.032077 * math.sin(gamma)
                               - 0.014615 * math.cos(2 * gamma) - 0.040849 * math.sin(2 * gamma))
    declinaison = (0.006918 - 0.399912 * math.cos(gamma) + 0.070257 * math.sin(gamma) - 0.006758 * math.cos(2 * gamma)
                   + 0.000907 * math.sin(2 * gamma) - 0.002697 * math.cos(3 * gamma) + 0.00148 * math.sin(3 * gamma))
    temps_solaire = heure_locale * 60.0 + equation_temps + 4.0 * longitude - 60.0 * fuseau
    angle_horaire = math.radians(temps_solaire / 4.0 - 180.0)
    phi = math.radians(latitude)
    cos_zenith = math.sin(phi) * math.sin(declinaison) + math.cos(phi) * math.cos(declinaison) * math.cos(angle_horaire)
    zenith = math.acos(max(-1.0, min(1.0, cos_zenith)))
    elevation = 90.0 - math.degrees(zenith)
    azimut = math.degrees(math.atan2(math.sin(angle_horaire),
                                     math.cos(angle_horaire) * math.sin(phi) - math.tan(declinaison) * math.cos(phi))) + 180.0
    return elevation, azimut % 360.0


def toujours_charge(acteur):
    acteur.set_editor_property("is_spatially_loaded", False)


def poser_eclairage(monde):
    acteurs = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    soleil = monde["soleil"]
    annee, mois, jour = (int(x) for x in soleil["date"].split("-"))
    jours_mois = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    jour_annee = sum(jours_mois[: mois - 1]) + jour
    elevation, azimut = position_solaire(soleil["latitude_deg"], soleil["longitude_deg"], jour_annee, soleil["heure_locale"], soleil["fuseau_h"])
    exiger(elevation > 0.5, "le soleil est sous l'horizon à l'heure demandée")
    # Repère : X vers l'est, Y vers le sud. La lumière va du soleil vers le sol.
    a, e = math.radians(azimut), math.radians(elevation)
    direction = unreal.Vector(-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e))
    rotation = unreal.MathLibrary.make_rot_from_x(direction)

    lumiere = acteurs.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 50000), rotation)
    composant = lumiere.get_editor_property("directional_light_component")
    composant.set_editor_property("mobility", unreal.ComponentMobility.MOVABLE)
    composant.set_editor_property("intensity", float(soleil["intensite_lux"]))
    composant.set_editor_property("atmosphere_sun_light", True)
    composant.set_editor_property("cast_shadows", True)
    lumiere.set_actor_label("Soleil")
    toujours_charge(lumiere)

    ciel = acteurs.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0))
    ciel.set_actor_label("Ciel")
    toujours_charge(ciel)

    lumiere_ciel = acteurs.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 60000))
    composant_ciel = lumiere_ciel.get_editor_property("light_component")
    composant_ciel.set_editor_property("mobility", unreal.ComponentMobility.MOVABLE)
    composant_ciel.set_editor_property("real_time_capture", True)
    lumiere_ciel.set_actor_label("LumiereDuCiel")
    toujours_charge(lumiere_ciel)

    b = monde["brouillard"]
    brouillard = acteurs.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 0))
    composant_brouillard = brouillard.get_editor_property("component")
    composant_brouillard.set_editor_property("fog_density", float(b["densite"]))
    composant_brouillard.set_editor_property("fog_height_falloff", float(b["attenuation_hauteur"]))
    composant_brouillard.set_editor_property("start_distance", float(b["debut_m"]) * 100.0)
    c = b["couleur"]
    composant_brouillard.set_editor_property("fog_inscattering_luminance", unreal.LinearColor(c[0], c[1], c[2], 1.0))
    brouillard.set_actor_label("BrumeSeche")
    toujours_charge(brouillard)

    depart = acteurs.spawn_actor_from_class(unreal.PlayerStart, unreal.Vector(monde["camera"]["rayon_m"] * 100.0, 0, 30000))
    depart.set_actor_label("Depart")
    toujours_charge(depart)
    return {"elevation_deg": round(elevation, 2), "azimut_deg": round(azimut, 2), "jour_annee": jour_annee}


def main():
    exiger(LIB is not None, "unreal.ValidationBuilderLibrary absent : le module UnrealValidationEditor n'est pas compilé")
    monde = lire_monde()
    resolution = int(monde["textures"]["resolution"])
    graine = int(monde["graine"])

    t_sable = LIB.create_noise_texture(DOSSIER + "/T_Sable_C", resolution, graine, 0)
    t_sable_n = LIB.create_noise_texture(DOSSIER + "/T_Sable_N", resolution, graine, 1)
    t_roche = LIB.create_noise_texture(DOSSIER + "/T_Roche_C", resolution, graine + 7, 2)
    exiger(t_sable and t_sable_n and t_roche, "textures non créées")
    m_sol = materiau_sol(t_sable, t_sable_n)
    m_roche = materiau_roche(t_roche)

    niveaux = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    exiger(niveaux.new_level(NIVEAU, True), "niveau World Partition non créé : " + NIVEAU)
    monde_ue = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    exiger(monde_ue is not None, "monde de l'éditeur absent")

    paysage = LIB.create_desert_landscape(monde_ue, MONDE, m_sol)
    exiger(paysage is not None, "Landscape non créé")
    # Le découpage en proxies ne recopie pas le matériau : on le repose sur l'acteur principal (propagé aux proxies)
    # puis sur chaque proxy, et on le vérifie.
    paysage.set_editor_property("landscape_material", m_sol)
    for proxy in [a for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors() if isinstance(a, unreal.LandscapeStreamingProxy)]:
        if proxy.get_editor_property("landscape_material") != m_sol:
            proxy.set_editor_property("landscape_material", m_sol)
    rocher = LIB.create_rock_mesh(DOSSIER + "/SM_Roche", graine, int(monde["rochers"]["subdivisions"]), m_roche)
    exiger(rocher is not None, "rocher non créé")
    instances = LIB.place_rock_groups(monde_ue, MONDE, rocher)
    exiger(instances == int(monde["rochers"]["instances_total"]), "nombre de rochers inattendu : %d" % instances)
    soleil = poser_eclairage(monde)
    grilles = LIB.set_streaming_loading_range(monde_ue, float(monde["streaming"]["portee_chargement_m"]) * 100.0)
    exiger(grilles > 0, "portée de chargement non posée")

    exiger(unreal.EditorAssetLibrary.save_directory(DOSSIER, only_if_is_dirty=False, recursive=True), "enregistrement des assets impossible")
    exiger(niveaux.save_current_level(), "enregistrement du niveau impossible")

    tous = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors()
    proxies = [a for a in tous if isinstance(a, unreal.LandscapeStreamingProxy)]
    # Contrôle de cohérence : hauteur du générateur au centre et à un coin.
    controles = []
    for x, y in ((0.0, 0.0), (150000.0, -90000.0), (-180000.0, 170000.0)):
        attendu = LIB.get_desert_height_cm(MONDE, x, y)
        controles.append({"x_cm": x, "y_cm": y, "hauteur_generateur_cm": round(attendu, 1)})

    rapport = {
        "niveau": NIVEAU,
        "proxies_landscape": len(proxies),
        "rochers": instances,
        "grilles_streaming": grilles,
        "soleil": soleil,
        "controles_hauteur": controles,
        "erreurs": ERREURS,
    }
    os.makedirs(os.path.dirname(RAPPORT), exist_ok=True)
    with open(RAPPORT, "w", encoding="utf-8") as fichier:
        json.dump(rapport, fichier, ensure_ascii=False, indent=2)
    exiger(len(proxies) == (monde["paysage"]["composants_par_cote"] // monde["paysage"]["composants_par_proxy"]) ** 2,
           "nombre de proxies inattendu : %d" % len(proxies))
    unreal.log("[construction] terminé : %d proxies, %d rochers" % (len(proxies), instances))


try:
    main()
except Exception as exc:  # toute erreur arrête la construction et apparaît dans le journal
    erreur("construction interrompue : %s" % exc)
    raise
