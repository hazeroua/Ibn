"""Valide un résultat U1 sans dépendance Python tierce."""

from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path


def png_dimensions(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    if len(data) < 33 or data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        raise ValueError(f"capture PNG invalide: {path}")
    return struct.unpack(">II", data[16:24])


def validate(directory: Path) -> dict:
    report_path = directory / "report.json"
    samples_path = directory / "samples.csv"
    capture_path = directory / "capture.png"
    for path in (report_path, samples_path, capture_path):
        if not path.is_file() or path.stat().st_size == 0:
            raise ValueError(f"résultat absent ou vide: {path}")
    report = json.loads(report_path.read_text(encoding="utf-8-sig"))
    required = {
        "profile", "upscaler", "screen_percentage", "output_width", "output_height",
        "warmup_seconds", "measured_seconds", "frame_count", "frame_time_p99_ms",
        "frame_time_max_ms", "game_thread_p99_ms", "render_thread_p99_ms", "gpu_time_p99_ms",
        "draw_calls_p99", "primitives_p99", "frames_over_50_ms",
        "collision_attempts", "collision_misses", "ram_peak_bytes", "vram_peak_bytes",
        "world_partition_active", "trajectory_grid_transitions", "skylight_mobility", "niagara_active", "niagara_asset", "niagara_seed",
        "ram_initial_bytes", "ram_final_bytes", "vram_initial_bytes", "vram_final_bytes",
        "rhi", "gpu_adapter", "gpu_vendor_id", "gpu_device_id", "gpu_is_intel_arc",
        "gpu_time_valid", "budgets_passed", "commit", "engine_version", "effective_cvars",
    }
    missing = sorted(required - report.keys())
    if missing:
        raise ValueError(f"champs absents du rapport: {', '.join(missing)}")
    failures: list[str] = []
    performance_findings: list[str] = []
    if report["warmup_seconds"] < 5:
        failures.append("préchauffage inférieur à 5 s")
    if report["measured_seconds"] < 30:
        failures.append("mesure inférieure à 30 s")
    if report["output_width"] != 1920 or report["output_height"] != 1080:
        failures.append("sortie différente de 1920x1080")
    if png_dimensions(capture_path) != (1920, 1080):
        failures.append("capture différente de 1920x1080")
    if report["frame_time_p99_ms"] > 16.6:
        performance_findings.append("p99 supérieur à 16,6 ms")
    if report["frames_over_50_ms"] != 0:
        performance_findings.append("image supérieure à 50 ms")
    if report["collision_misses"] != 0:
        failures.append("collision manquée")
    if not report["world_partition_active"] or report["trajectory_grid_transitions"] <= 0:
        failures.append("World Partition absent ou trajectoire sans changement de zone")
    if report["skylight_mobility"] != "Movable":
        failures.append("SkyLight non mobile : DFAO du profil B non prouvable")
    if not report["niagara_active"] or report["niagara_seed"] != 109:
        failures.append("couche Niagara inactive ou non déterministe")
    if not report["gpu_time_valid"]:
        failures.append("temps GPU absent ou invalide")
    if report["gpu_vendor_id"].lower() != "0x8086" or not report["gpu_is_intel_arc"]:
        failures.append("GPU Intel Arc non confirmé")
    expected_profiles = {
        "A": {"r.DynamicGlobalIlluminationMethod": "1", "r.ReflectionMethod": "1", "r.Shadow.Virtual.Enable": "1", "r.Nanite": "1", "r.Lumen.ScreenProbeGather.Quality": "1", "r.DistanceFieldAO": "0"},
        "B": {"r.DynamicGlobalIlluminationMethod": "0", "r.ReflectionMethod": "0", "r.Shadow.Virtual.Enable": "0", "r.Nanite": "1", "r.Lumen.ScreenProbeGather.Quality": "0", "r.DistanceFieldAO": "1"},
        "C": {"r.DynamicGlobalIlluminationMethod": "0", "r.ReflectionMethod": "0", "r.Shadow.Virtual.Enable": "0", "r.Nanite": "0", "r.Lumen.ScreenProbeGather.Quality": "0", "r.DistanceFieldAO": "0"},
    }
    expected = expected_profiles.get(report["profile"])
    if expected is None:
        failures.append("profil inconnu")
    else:
        for name, value in expected.items():
            if str(report["effective_cvars"].get(name)) != value:
                failures.append(f"CVar effective incorrecte: {name}")
    if float(report["effective_cvars"].get("r.ScreenPercentage", 0)) != float(report["screen_percentage"]):
        failures.append("résolution interne effective incorrecte")
    if report["upscaler"] != "TSR" or str(report["effective_cvars"].get("r.AntiAliasingMethod")) != "4":
        failures.append("upscaler effectif non prouvé")
    lines = samples_path.read_text(encoding="utf-8-sig").splitlines()
    if len(lines) != int(report["frame_count"]) + 1:
        failures.append("nombre d'échantillons CSV incohérent")
    calculated = len(failures) == 0 and len(performance_findings) == 0
    if bool(report["budgets_passed"]) != calculated:
        failures.append("budgets_passed incohérent avec les métriques")
    report["validation_failures"] = failures
    report["performance_findings"] = performance_findings
    report["performance_within_reference"] = len(performance_findings) == 0
    report["external_validation_passed"] = len(failures) == 0
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--write-verdict", action="store_true")
    args = parser.parse_args()
    report = validate(args.directory)
    if args.write_verdict:
        (args.directory / "verdict.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if report["validation_failures"]:
        print("validation fonctionnelle échouée: " + "; ".join(report["validation_failures"]))
    if report["performance_findings"]:
        print("performance hors repères: " + "; ".join(report["performance_findings"]))


if __name__ == "__main__":
    main()
