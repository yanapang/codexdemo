#!/usr/bin/env bash
set -euo pipefail

# TDD Guard Hook
# Blocks implementation file edits when no nearby corresponding test exists.
# Codex passes hook input as JSON on stdin.

HOOK_INPUT="$(cat)"
export HOOK_INPUT

python3 - "$@" <<'PY'
import json
import os
import re
import sys
from pathlib import Path


IMPLEMENTATION_EXTENSIONS = {
    ".c",
    ".cc",
    ".cpp",
    ".cs",
    ".go",
    ".java",
    ".js",
    ".jsx",
    ".kt",
    ".php",
    ".py",
    ".rb",
    ".rs",
    ".swift",
    ".ts",
    ".tsx",
}

SKIP_PARTS = {
    ".codex",
    ".git",
    "__tests__",
    "tests",
    "test",
    "spec",
    "node_modules",
    "dist",
    "build",
    "coverage",
}

TEST_NAME_RE = re.compile(r"(^test_|_test$|\.test$|\.spec$|\.stories$)", re.IGNORECASE)


def block(reason: str) -> None:
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }
    }))


def read_payload() -> dict:
    try:
        return json.loads(os.environ.get("HOOK_INPUT", "{}"))
    except json.JSONDecodeError:
        return {}


def extract_paths_from_patch(text: str) -> set[str]:
    paths = set()
    for line in text.splitlines():
        match = re.match(r"^\*\*\* (?:Add|Update|Delete) File: (.+)$", line)
        if match:
            paths.add(match.group(1).strip())
            continue

        match = re.match(r"^(?:\+\+\+|---) [ab]/(.+)$", line)
        if match:
            paths.add(match.group(1).strip())
    return paths


def extract_paths(tool_input) -> set[str]:
    paths = set()
    if isinstance(tool_input, dict):
        for key in ("file_path", "path", "filename"):
            value = tool_input.get(key)
            if isinstance(value, str):
                paths.add(value)

        for key in ("command", "patch"):
            value = tool_input.get(key)
            if isinstance(value, str):
                paths.update(extract_paths_from_patch(value))
    elif isinstance(tool_input, str):
        paths.update(extract_paths_from_patch(tool_input))

    return {p for p in paths if p and p != "/dev/null"}


def is_test_file(path: Path) -> bool:
    lower_parts = {part.lower() for part in path.parts}
    if lower_parts & {"__tests__", "tests", "test", "spec"}:
        return True
    return bool(TEST_NAME_RE.search(path.stem))


def should_skip(path: Path) -> bool:
    if path.suffix not in IMPLEMENTATION_EXTENSIONS:
        return True
    lower_parts = {part.lower() for part in path.parts}
    if lower_parts & SKIP_PARTS:
        return True
    return is_test_file(path)


def candidate_tests(root: Path, path: Path) -> list[Path]:
    base = path.stem
    parent = path.parent
    candidates = [
        parent / f"{base}.test{path.suffix}",
        parent / f"{base}.spec{path.suffix}",
        parent / f"test_{base}{path.suffix}",
        parent / "__tests__" / f"{base}{path.suffix}",
        parent / "__tests__" / f"{base}.test{path.suffix}",
        parent / "__tests__" / f"{base}.spec{path.suffix}",
        root / "tests" / f"test_{base}{path.suffix}",
        root / "tests" / f"{base}_test{path.suffix}",
    ]

    if parent.name and parent != Path("."):
        candidates.extend([
            root / "tests" / parent / f"test_{base}{path.suffix}",
            root / "tests" / parent / f"{base}.test{path.suffix}",
            root / "tests" / parent / f"{base}.spec{path.suffix}",
        ])

    return candidates


def has_test(root: Path, rel_path: Path) -> bool:
    for candidate in candidate_tests(root, rel_path):
        if candidate.exists():
            return True
    return False


def main() -> int:
    payload = read_payload()
    cwd = Path(payload.get("cwd") or os.getcwd()).resolve()
    root = cwd

    paths = extract_paths(payload.get("tool_input"))
    missing = []

    for raw_path in sorted(paths):
        rel_path = Path(raw_path)
        if rel_path.is_absolute():
            try:
                rel_path = rel_path.resolve().relative_to(root)
            except ValueError:
                continue

        if should_skip(rel_path):
            continue

        if not has_test(root, rel_path):
            missing.append(str(rel_path))

    if missing:
        block(
            "TDD Guard: create or update tests before editing implementation files: "
            + ", ".join(missing)
        )

    return 0


raise SystemExit(main())
PY
