"""Refuse les écritures directes des assets Unreal et les marqueurs de code interdits."""

import json
import re
import sys


def main() -> int:
    payload = json.load(sys.stdin)
    arguments = payload.get("tool_input", {})
    path = str(arguments.get("file_path", arguments.get("path", ""))).replace("\\", "/").lower()
    if path.endswith((".uasset", ".umap")):
        print("Asset binaire : utiliser un constructeur Python sans fenêtre.", file=sys.stderr)
        return 2
    if path.endswith((".cpp", ".h", ".py", ".cs", ".ps1")):
        content = "\n".join(str(arguments.get(key, "")) for key in ("content", "new_string"))
        if re.search(r"\b(?:TODO|FIXME|HACK)\b", content, re.IGNORECASE):
            print("Marqueur de code interdit.", file=sys.stderr)
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
