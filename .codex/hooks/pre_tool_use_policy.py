#!/usr/bin/env python3
import json
import re
import sys


BLOCK_PATTERNS = [
    (r"\brm\s+-rf\b", "rm -rf is blocked by repository policy."),
    (r"\bgit\s+push\s+--force\b", "Force-push is blocked by repository policy."),
    (r"\bgit\s+reset\s+--hard\b", "Hard reset is blocked by repository policy."),
    (r"\bDROP\s+TABLE\b", "DROP TABLE is blocked by repository policy."),
]


def deny(reason: str) -> None:
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }
    }))
    sys.exit(0)


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0

    tool_input = payload.get("tool_input") or {}
    command = tool_input.get("command") or ""

    for pattern, reason in BLOCK_PATTERNS:
        if re.search(pattern, command, re.IGNORECASE):
            deny(reason)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
