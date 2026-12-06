"""Télécharge les ressources admises et vérifie chaque fichier par SHA-256."""

import hashlib
import json
import os
import sys
import tempfile
import urllib.request
from pathlib import Path


SOURCE_TYPES = {"cc0", "cc-by-4.0", "fab-standard", "ue-only"}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def sync(project: Path) -> None:
    manifest = json.loads((project / "Data" / "ressources.json").read_text(encoding="utf-8"))
    lock = json.loads((project / "Data" / "ressources.lock.json").read_text(encoding="utf-8"))
    if manifest.get("schema_version") != 1 or lock.get("schema_version") != 1:
        raise ValueError("Version de manifeste de ressources non reconnue")
    sources = manifest.get("resources")
    locks = lock.get("resources")
    if not isinstance(sources, list) or not isinstance(locks, list):
        raise ValueError("resources doit être un tableau")
    locked = {item["id"]: item["sha256"] for item in locks}
    if len(locked) != len(locks):
        raise ValueError("ID de verrou dupliqué")
    seen = set()
    for item in sources:
        resource_id = item.get("id")
        kind = item.get("source_type")
        relative = item.get("path")
        if not isinstance(resource_id, str) or not resource_id or resource_id in seen:
            raise ValueError("ID de ressource absent ou dupliqué")
        seen.add(resource_id)
        if kind not in SOURCE_TYPES:
            raise ValueError(f"Type de source inconnu : {resource_id}")
        if not isinstance(relative, str) or not relative or Path(relative).is_absolute() or ".." in Path(relative).parts:
            raise ValueError(f"Chemin de ressource interdit : {resource_id}")
        expected = locked.get(resource_id)
        if not isinstance(expected, str) or len(expected) != 64 or any(c not in "0123456789abcdef" for c in expected):
            raise ValueError(f"Empreinte SHA-256 absente ou invalide : {resource_id}")
        if not isinstance(item.get("license_page"), str) or not item["license_page"].startswith("https://"):
            raise ValueError(f"Page de licence absente : {resource_id}")
        if kind == "cc-by-4.0" and not item.get("attribution"):
            raise ValueError(f"Attribution CC BY absente : {resource_id}")
        destination = project / "Ressources" / relative
        if destination.exists() and sha256(destination) == expected:
            continue
        if kind in {"fab-standard", "ue-only"}:
            raise FileNotFoundError(f"Déposer {resource_id} dans {destination} après vérification de la licence")
        url = item.get("url")
        if not isinstance(url, str) or not url.startswith("https://"):
            raise ValueError(f"URL HTTPS absente : {resource_id}")
        destination.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as temporary:
            temporary_path = Path(temporary.name)
        try:
            with urllib.request.urlopen(url, timeout=60) as response, temporary_path.open("wb") as output:
                while True:
                    chunk = response.read(1024 * 1024)
                    if not chunk:
                        break
                    output.write(chunk)
            if sha256(temporary_path) != expected:
                raise ValueError(f"SHA-256 différent pour {resource_id}")
            os.replace(temporary_path, destination)
        finally:
            temporary_path.unlink(missing_ok=True)
    if seen != set(locked):
        raise ValueError("Le manifeste et le verrou ne contiennent pas les mêmes ID")


if __name__ == "__main__":
    try:
        sync(Path(sys.argv[1]))
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(f"Ressources non synchronisées : {error}", file=sys.stderr)
        sys.exit(1)
    print("Ressources vérifiées.")
