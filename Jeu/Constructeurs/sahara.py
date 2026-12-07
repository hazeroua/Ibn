"""Construit le niveau sahara (U3) à partir des données versionnées, sans éditeur interactif.

Lancé par Outils/valider.ps1 :
    UnrealEditor-Cmd.exe IbnKhaldoun.uproject -run=pythonscript -script=Constructeurs/sahara.py

Entrées : Data/sahara/relief.json (relief, couches), Data/sahara/sols.json (matériau du sol), Data/sahara/atmosphere.json
(soleil, ciel, brume), textures Poly Haven de Ressources/ (vérifiées par empreinte), code C++ du générateur.
Sortie : /Game/Niveaux/sahara (textures, couches de poids, matériau, niveau World Partition « Sahara »).
Rien n'est refait si aucune entrée n'a changé (empreinte dans Saved/IbnBuilders/sahara.sha256).
"""

import datetime
import hashlib
import json
import math
import shutil
from pathlib import Path

import unreal

PROJECT = Path(unreal.Paths.project_dir()).resolve()
DATA = PROJECT / "Data" / "sahara"
RELIEF = DATA / "relief.json"
SOLS = DATA / "sols.json"
ATMOSPHERE = DATA / "atmosphere.json"
RESOURCES = PROJECT / "Ressources"
SCRIPT = Path(__file__).resolve()
SOURCES = [
    PROJECT / "Source" / "IbnKhaldoun" / "Private" / "SaharaRelief.cpp",
    PROJECT / "Source" / "IbnKhaldoun" / "Public" / "SaharaRelief.h",
    PROJECT / "Source" / "IbnKhaldounEditor" / "Private" / "IbnLandscapeBuilder.cpp",
]
FOLDER = "/Game/Niveaux/sahara"
LEVEL = FOLDER + "/Sahara"
EXTERNAL = ["/Game/__ExternalActors__/Niveaux/sahara", "/Game/__ExternalObjects__/Niveaux/sahara"]
STAMP = PROJECT / "Saved" / "IbnBuilders" / "sahara.sha256"
REPORT = PROJECT / "Saved" / "IbnBuilders" / "sahara.json"
LIB = getattr(unreal, "IbnLandscapeBuilder", None)
ASSETS = unreal.EditorAssetLibrary


def require(condition, message):
    if not condition:
        raise RuntimeError("[sahara] " + message)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fingerprint(sols):
    digest = hashlib.sha256()
    for path in [RELIEF, SOLS, ATMOSPHERE, SCRIPT, *SOURCES]:
        digest.update(path.name.encode("utf-8"))
        digest.update(path.read_bytes())
    for layer in sols["couches"]:
        for key in ("fichier_couleur", "fichier_normale"):
            source = RESOURCES / layer[key]
            require(source.is_file(), "ressource absente : %s (lancer la synchronisation des ressources)" % source)
            digest.update(hashlib.sha256(source.read_bytes()).digest())
    digest.update(unreal.SystemLibrary.get_engine_version().encode("utf-8"))
    return digest.hexdigest()


def clean():
    # L'API AssetLibrary ne sait plus charger les acteurs externes une fois le .umap supprimé.
    # Ces deux dossiers ne contiennent que les packages générés pour ce niveau.
    if ASSETS.does_directory_exist(FOLDER):
        require(ASSETS.delete_directory(FOLDER), "suppression impossible : " + FOLDER)
    content = (PROJECT / "Content").resolve()
    for path in EXTERNAL:
        generated = (content / path.removeprefix("/Game/")).resolve()
        require(generated.name == "sahara" and generated.parent.name == "Niveaux" and generated.is_relative_to(content),
                "chemin d'acteurs externes inattendu : " + str(generated))
        if generated.exists():
            shutil.rmtree(generated)


def import_texture(source, destination, name, normal):
    task = unreal.AssetImportTask()
    task.set_editor_property("filename", str(source))
    task.set_editor_property("destination_path", destination)
    task.set_editor_property("destination_name", name)
    task.set_editor_property("automated", True)
    task.set_editor_property("replace_existing", True)
    task.set_editor_property("save", False)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    texture = unreal.load_asset(destination + "/" + name)
    require(isinstance(texture, unreal.Texture2D), "import de texture échoué : " + str(source))
    if normal:
        texture.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        texture.set_editor_property("srgb", False)
        # Poly Haven fournit des normales OpenGL (vert vers le haut) : Unreal attend la convention DirectX.
        texture.set_editor_property("flip_green_channel", True)
        texture.set_editor_property("lod_group", unreal.TextureGroup.TEXTUREGROUP_WORLD_NORMAL_MAP)
    else:
        texture.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_DEFAULT)
        texture.set_editor_property("srgb", True)
        texture.set_editor_property("lod_group", unreal.TextureGroup.TEXTUREGROUP_WORLD)
    texture.set_editor_property("max_texture_size", 2048)
    return texture


def solar_position(latitude, longitude, day_of_year, local_hour, timezone):
    """Élévation et azimut en degrés (azimut depuis le nord, sens horaire) : formules de la NOAA."""
    gamma = 2.0 * math.pi / 365.0 * (day_of_year - 1 + (local_hour - timezone - 12.0) / 24.0)
    equation = 229.18 * (0.000075 + 0.001868 * math.cos(gamma) - 0.032077 * math.sin(gamma)
                         - 0.014615 * math.cos(2 * gamma) - 0.040849 * math.sin(2 * gamma))
    declination = (0.006918 - 0.399912 * math.cos(gamma) + 0.070257 * math.sin(gamma) - 0.006758 * math.cos(2 * gamma)
                   + 0.000907 * math.sin(2 * gamma) - 0.002697 * math.cos(3 * gamma) + 0.00148 * math.sin(3 * gamma))
    solar_minutes = local_hour * 60.0 + equation + 4.0 * longitude - 60.0 * timezone
    hour_angle = math.radians(solar_minutes / 4.0 - 180.0)
    phi = math.radians(latitude)
    cos_zenith = math.sin(phi) * math.sin(declination) + math.cos(phi) * math.cos(declination) * math.cos(hour_angle)
    elevation = 90.0 - math.degrees(math.acos(max(-1.0, min(1.0, cos_zenith))))
    azimuth = math.degrees(math.atan2(math.sin(hour_angle), math.cos(hour_angle) * math.sin(phi) - math.tan(declination) * math.cos(phi))) + 180.0
    return elevation, azimuth % 360.0


def always_loaded(actor):
    actor.set_editor_property("is_spatially_loaded", False)


def place_sky(atmosphere, relief):
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    place = atmosphere["lieu"]
    moment = atmosphere["moments"][atmosphere["moment_construit"]]
    day = datetime.date.fromisoformat(atmosphere["date"])
    # Date prise telle qu'écrite dans Docs/direction-artistique-sahara.md, dans le calendrier grégorien proleptique.
    day_of_year = day.timetuple().tm_yday
    elevation, azimuth = solar_position(place["latitude_deg"], place["longitude_deg"], day_of_year, moment["heure_locale"], place["fuseau_h"])
    require(elevation > 0.5, "le soleil est sous l'horizon au moment construit")
    # Repère : X vers l'est, Y vers le sud. La lumière va du soleil vers le sol.
    a, e = math.radians(azimuth), math.radians(elevation)
    direction = unreal.Vector(-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e))
    sun = actors.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 50000), unreal.MathLibrary.make_rot_from_x(direction))
    light = sun.get_editor_property("directional_light_component")
    light.set_editor_property("mobility", unreal.ComponentMobility.MOVABLE)
    light.set_editor_property("intensity", float(moment["intensite_soleil_lux"]))
    light.set_editor_property("atmosphere_sun_light", True)
    light.set_editor_property("cast_shadows", True)
    sun.set_actor_label("Soleil")
    always_loaded(sun)

    sky = actors.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0))
    sky.set_actor_label("Ciel")
    always_loaded(sky)

    sky_light = actors.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 60000))
    sky_component = sky_light.get_editor_property("light_component")
    sky_component.set_editor_property("mobility", unreal.ComponentMobility.MOVABLE)
    sky_component.set_editor_property("real_time_capture", True)
    sky_light.set_actor_label("LumiereDuCiel")
    always_loaded(sky_light)

    haze = atmosphere["brume"]
    fog = actors.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 0))
    fog_component = fog.get_editor_property("component")
    fog_component.set_editor_property("fog_density", float(haze["densite"]))
    fog_component.set_editor_property("fog_height_falloff", float(haze["attenuation_hauteur"]))
    fog_component.set_editor_property("start_distance", float(haze["debut_m"]) * 100.0)
    c = haze["couleur_lineaire"]
    fog_component.set_editor_property("fog_inscattering_luminance", unreal.LinearColor(c[0], c[1], c[2], 1.0))
    fog.set_actor_label("BrumeSeche")
    always_loaded(fog)

    camp = relief["reperes"]["camp_m"]
    ground = LIB.get_sahara_height_cm(str(RELIEF), camp[0] * 100.0, camp[1] * 100.0)
    start = actors.spawn_actor_from_class(unreal.PlayerStart, unreal.Vector(camp[0] * 100.0, camp[1] * 100.0, ground + 120.0))
    start.set_actor_label("Depart_Camp")
    always_loaded(start)
    return {"elevation_deg": round(elevation, 2), "azimut_deg": round(azimuth, 2), "jour_annee": day_of_year}


def build():
    require(LIB is not None, "unreal.IbnLandscapeBuilder absent : le module IbnKhaldounEditor n'est pas compilé")
    relief = read(RELIEF)
    sols = read(SOLS)
    atmosphere = read(ATMOSPHERE)
    require(relief.get("schema_version") == 1 and sols.get("schema_version") == 1 and atmosphere.get("schema_version") == 1, "versions de schéma inattendues")
    require([layer["nom"] for layer in sols["couches"]] == relief["sols"]["couches"], "sols.json et relief.json ne listent pas les mêmes couches dans le même ordre")
    wanted = fingerprint(sols)
    if STAMP.exists() and STAMP.read_text(encoding="ascii") == wanted and ASSETS.does_asset_exist(LEVEL):
        unreal.log("Niveau sahara inchangé ; aucune reconstruction.")
        return

    clean()
    textures = sols["dossier_textures"]
    for layer in sols["couches"]:
        import_texture(RESOURCES / layer["fichier_couleur"], textures, "T_%s_C" % layer["nom"], False)
        import_texture(RESOURCES / layer["fichier_normale"], textures, "T_%s_N" % layer["nom"], True)
    layer_infos = [LIB.create_layer_info(FOLDER + "/Couches/LI_" + name, name) for name in relief["sols"]["couches"]]
    require(all(layer_infos), "couches de poids non créées")
    material = LIB.create_ground_material(FOLDER + "/M_Sol", str(SOLS))
    require(material is not None, "matériau du sol non créé")

    levels = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    require(levels.new_level(LEVEL, True), "niveau World Partition non créé : " + LEVEL)
    world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    require(world is not None, "monde de l'éditeur absent")
    landscape, terrain = LIB.build_sahara_landscape(world, str(RELIEF), material, layer_infos)
    require(landscape is not None, "Landscape non construit (voir les erreurs LogIbnTerrain)")

    # Le terrain entier reste chargé (4 × 4 km, mesuré par U1) : ses proxies sortent du chargement par cellules,
    # la grille principale reste libre pour le décor de U6 et les règles de #117.
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors()
    proxies = [a for a in actors if isinstance(a, unreal.LandscapeStreamingProxy)]
    require(proxies, "aucun proxy de Landscape")
    for actor in [landscape] + proxies:
        always_loaded(actor)
    still_spatial = [a.get_actor_label() for a in [landscape] + proxies if a.get_editor_property("is_spatially_loaded")]
    require(not still_spatial, "proxies encore chargés par cellules : %s" % ", ".join(still_spatial[:5]))

    sun = place_sky(atmosphere, relief)
    require(ASSETS.save_directory(FOLDER, only_if_is_dirty=False, recursive=True), "enregistrement des assets impossible")
    require(levels.save_current_level(), "enregistrement du niveau impossible")

    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({
        "niveau": LEVEL,
        "terrain": json.loads(terrain),
        "proxies_toujours_charges": len(proxies),
        "soleil": sun,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    STAMP.write_text(wanted, encoding="ascii")
    unreal.log("Niveau sahara construit : %d proxies, soleil à %.1f° d'élévation." % (len(proxies), sun["elevation_deg"]))


build()
