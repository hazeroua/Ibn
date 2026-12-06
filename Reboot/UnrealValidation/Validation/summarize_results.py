"""Produit le tableau auditable de toutes les combinaisons U1."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("reports", type=Path)
    args = parser.parse_args()
    rows = []
    for path in sorted(args.reports.glob("*/verdict.json")):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        rows.append(
            {
                "combination": path.parent.name,
                "profile": data["profile"],
                "upscaler": data["upscaler"],
                "screen_percentage": data["screen_percentage"],
                "frame_p99_ms": data["frame_time_p99_ms"],
                "gpu_p99_ms": data["gpu_time_p99_ms"],
                "frame_max_ms": data["frame_time_max_ms"],
                "ram_peak_bytes": data["ram_peak_bytes"],
                "vram_peak_bytes": data["vram_peak_bytes"],
                "functional_validation_passed": data["external_validation_passed"],
                "performance_within_reference": data.get("performance_within_reference", False),
            }
        )
    if not rows:
        raise SystemExit("aucun rapport U1 trouvé")
    (args.reports / "comparison.json").write_text(json.dumps(rows, indent=2), encoding="utf-8")
    header = "| Combinaison | Profil | Upscaler | Résolution interne | p99 image | p99 GPU | Max | RAM | VRAM | Fonctionnel | Performance |\n|---|---:|---|---:|---:|---:|---:|---:|---:|---|---|\n"
    body = "".join(
        f"| {r['combination']} | {r['profile']} | {r['upscaler']} | {r['screen_percentage']} % | "
        f"{r['frame_p99_ms']:.3f} ms | {r['gpu_p99_ms']:.3f} ms | {r['frame_max_ms']:.3f} ms | "
        f"{r['ram_peak_bytes'] / 2**30:.2f} Gio | {r['vram_peak_bytes'] / 2**30:.2f} Gio | "
        f"{'OK' if r['functional_validation_passed'] else 'ÉCHEC'} | "
        f"{'dans les repères' if r['performance_within_reference'] else 'hors repères'} |\n"
        for r in rows
    )
    (args.reports / "comparison.md").write_text(header + body, encoding="utf-8")
    if not all(row["functional_validation_passed"] for row in rows):
        raise SystemExit("une ou plusieurs combinaisons présentent un défaut fonctionnel U1")
    print(f"Mesures terminées : {sum(row['performance_within_reference'] for row in rows)} combinaison(s) dans les repères sur {len(rows)}")


if __name__ == "__main__":
    main()
