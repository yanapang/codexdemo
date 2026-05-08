#!/usr/bin/env python3
import json
import subprocess
import sys
from pathlib import Path


VALIDATION_SCRIPTS = ["lint", "build", "test"]


def emit(data: dict) -> None:
    print(json.dumps(data, ensure_ascii=False))


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        emit({"continue": True})
        return 0

    if payload.get("stop_hook_active"):
        emit({"continue": True})
        return 0

    cwd = Path(payload.get("cwd") or ".")
    package_json = cwd / "package.json"
    if not package_json.exists():
        emit({"continue": True})
        return 0

    try:
        package_data = json.loads(package_json.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        emit({
            "continue": False,
            "stopReason": "package.json is not valid JSON.",
            "systemMessage": "Stop validation could not read package.json.",
        })
        return 0

    scripts = package_data.get("scripts") or {}
    commands = [name for name in VALIDATION_SCRIPTS if name in scripts]
    if not commands:
        emit({"continue": True})
        return 0

    failures = []
    for script_name in commands:
        result = subprocess.run(
            ["npm", "run", script_name],
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=120,
        )
        if result.returncode != 0:
            output = (result.stdout + "\n" + result.stderr).strip()
            failures.append(f"npm run {script_name} failed:\n{output[-3000:]}")

    if failures:
        emit({
            "decision": "block",
            "reason": "\n\n".join(failures),
        })
        return 0

    emit({"continue": True})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
