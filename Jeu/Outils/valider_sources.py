"""Contrat des données du jeu, exécutable sans Unreal pour détecter les entrées invalides tôt."""

import json
import sys
from pathlib import Path


def fail(message: str) -> None:
    raise ValueError(message)


def number(container: dict, field: str, low: float, high: float, where: str) -> float:
    value = container.get(field)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not low <= value <= high:
        fail(f"{where} : {field} absent ou hors de [{low}, {high}]")
    return float(value)


def point(value, where: str) -> None:
    if not isinstance(value, list) or len(value) != 2 or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in value):
        fail(f"{where} : point [x, y] attendu")


def validate_budget(budget: dict, level_id: str) -> None:
    schema = budget.get("schema_version")
    if schema not in (1, 2) or budget.get("level") != level_id:
        fail(f"Budget incohérent pour {level_id}")
    for field in ("frame_p99_ms", "frame_max_ms"):
        number(budget, field, 0.001, 10000.0, f"Budget {level_id}")
    if not isinstance(budget.get("collision_misses"), int) or budget["collision_misses"] < 0:
        fail(f"Budget collision invalide pour {level_id}")
    if schema == 2:
        for field in ("gpu_p99_ms", "draw_calls_p99", "primitives_p99", "ram_peak_mib", "gpu_memory_peak_mib"):
            number(budget, field, 0.001, 1e9, f"Budget {level_id}")


def validate_scenario(scenario: dict, level_id: str, data: Path) -> None:
    where = f"Scénario de mesure {level_id}"
    if scenario.get("schema_version") != 1 or scenario.get("level") != level_id:
        fail(f"{where} : schema_version ou level incohérent")
    if "releve_joueur" in scenario and not isinstance(scenario["releve_joueur"], bool):
        fail(f"{where} : releve_joueur doit être booléen")
    views = scenario.get("points_de_vue")
    if not isinstance(views, list) or not 1 <= len(views) <= 16:
        fail(f"{where} : 1 à 16 points de vue attendus")
    ids = set()
    for view in views:
        view_id = view.get("id") if isinstance(view, dict) else None
        if not isinstance(view_id, str) or not view_id or view_id in ids or not all(c.islower() or c.isdigit() or c == "_" for c in view_id):
            fail(f"{where} : id de point de vue absent, dupliqué ou invalide")
        ids.add(view_id)
        point(view.get("position_m"), where)
        point(view.get("cible_m"), where)
        number(view, "hauteur_sol_m", 0.5, 2000.0, where)
        number(view, "prechauffage_s", 0.5, 60.0, where)
        number(view, "duree_s", 1.0, 120.0, where)
    route = scenario.get("parcours")
    if route is not None:
        points = route.get("points_m")
        if not isinstance(points, list) or len(points) < 2:
            fail(f"{where} : parcours d'au moins deux points attendu")
        for p in points:
            point(p, where)
        length = sum(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5 for a, b in zip(points, points[1:]))
        speed = number(route, "vitesse_m_s", 0.5, 200.0, where)
        reachable = min(length, speed * number(route, "duree_max_s", 1.0, 300.0, where))
        if reachable < number(route, "distance_min_m", 0.0, 100000.0, where):
            fail(f"{where} : le parcours ne permet pas la distance minimale exigée")
    survey = scenario.get("releve_collisions")
    if survey is not None:
        relief = survey.get("relief")
        if relief is not None and not (data / relief).is_file():
            fail(f"{where} : relief introuvable ({relief})")
        if not isinstance(survey.get("transects_m"), list) or not survey["transects_m"]:
            fail(f"{where} : transects absents")
        if not isinstance(survey.get("vitesses"), list) or not survey["vitesses"]:
            fail(f"{where} : vitesses absentes")


def validate(root: Path) -> None:
    data = root / "Data"
    catalog = json.loads((data / "config" / "niveaux.json").read_text(encoding="utf-8"))
    if catalog.get("schema_version") != 1:
        fail("Version du catalogue invalide")
    levels = catalog.get("levels")
    if not isinstance(levels, list) or not levels:
        fail("Catalogue de niveaux vide")
    ids = set()
    maps = set()
    for level in levels:
        if not isinstance(level, dict):
            fail("Entrée de niveau invalide")
        level_id = level.get("id")
        path = level.get("map")
        if not isinstance(level_id, str) or not level_id or level_id in ids:
            fail("ID de niveau absent ou dupliqué")
        if not isinstance(path, str) or not path.startswith(("/Game/Maps/", "/Game/Niveaux/")) or path in maps:
            fail("Carte absente, interdite ou dupliquée")
        ids.add(level_id)
        maps.add(path)
        validate_budget(json.loads((data / "budgets" / f"{level_id}.json").read_text(encoding="utf-8")), level_id)
        validate_scenario(json.loads((data / "mesures" / f"{level_id}.json").read_text(encoding="utf-8")), level_id, data)
    if catalog.get("default_level") not in ids:
        fail("Niveau par défaut absent")

    manifest = json.loads((data / "ressources.json").read_text(encoding="utf-8"))
    lock = json.loads((data / "ressources.lock.json").read_text(encoding="utf-8"))
    if manifest.get("schema_version") != 1 or lock.get("schema_version") != 1:
        fail("Version du manifeste de ressources invalide")
    if not isinstance(manifest.get("resources"), list) or not isinstance(lock.get("resources"), list):
        fail("resources doit être un tableau")


if __name__ == "__main__":
    try:
        validate(Path(sys.argv[1]))
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(f"Validation des sources échouée : {error}", file=sys.stderr)
        sys.exit(1)
    print("Données valides.")
