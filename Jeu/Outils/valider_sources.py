"""Contrat des données U2, exécutable sans Unreal pour détecter les entrées invalides tôt."""

import json
import sys
from pathlib import Path


def fail(message: str) -> None:
    raise ValueError(message)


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
        if not isinstance(path, str) or not path.startswith("/Game/Maps/") or path in maps:
            fail("Carte absente, interdite ou dupliquée")
        ids.add(level_id)
        maps.add(path)
        budget = json.loads((data / "budgets" / f"{level_id}.json").read_text(encoding="utf-8"))
        if budget.get("schema_version") != 1 or budget.get("level") != level_id:
            fail(f"Budget incohérent pour {level_id}")
        for field in ("frame_p99_ms", "frame_max_ms"):
            if not isinstance(budget.get(field), (int, float)) or budget[field] <= 0:
                fail(f"Budget {field} invalide pour {level_id}")
        if not isinstance(budget.get("collision_misses"), int) or budget["collision_misses"] < 0:
            fail(f"Budget collision invalide pour {level_id}")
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
    print("Données U2 valides.")
