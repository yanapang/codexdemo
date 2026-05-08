#!/usr/bin/env python3
import json
import re
import sys


DENY_PATTERNS = [
    (r"\brm\s+-rf\b", "Destructive remove command is blocked by repository policy."),
    (r"\bgit\s+push\s+--force\b", "Force-push is blocked by repository policy."),
    (r"\bgit\s+reset\s+--hard\b", "Hard reset is blocked by repository policy."),
    (r"\bDROP\s+TABLE\b", "Database destructive command is blocked by repository policy."),
]


def decision(behavior: str, message=None) -> None:
    data = {
        "hookSpecificOutput": {
            "hookEventName": "PermissionRequest",
            "decision": {
                "behavior": behavior,
            },
        }
    }
    if message:
        data["hookSpecificOutput"]["decision"]["message"] = message
    print(json.dumps(data))


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0

    tool_input = payload.get("tool_input") or {}
    command = tool_input.get("command") or ""

    for pattern, message in DENY_PATTERNS:
        if re.search(pattern, command, re.IGNORECASE):
            decision("deny", message)
            return 0

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
