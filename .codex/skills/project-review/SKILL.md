---
name: project-review
description: Project-specific change review against repository guardrails. Use when the user asks to review current changes, validate architecture compliance, check ADR or AGENTS.md critical rules, verify tests for new functionality, or produce the repository's checklist-style review table.
---

# Project Review

## Review Process

Review changes in this repository against the project guardrails.

1. Read `/AGENTS.md`, `/docs/ARCHITECTURE.md`, and `/docs/ADR.md` before judging the changes.
2. Inspect changed files with git status and diffs.
3. Check whether the changes follow the documented directory structure, technology choices, test expectations, and CRITICAL rules.
4. Run the relevant verification command when appropriate. Prefer the repository commands from `AGENTS.md`, especially `npm run build`, `npm run lint`, and `npm run test` if they exist.
5. Report concrete violations and fixes. If a check cannot be run, state why.

## Checklist

Use this checklist:

- Architecture compliance: Does the change follow the directory structure in `ARCHITECTURE.md`?
- Technology stack compliance: Does it stay within the choices documented in `ADR.md`?
- Test coverage: Are tests present for new functionality?
- CRITICAL rules: Does it violate any CRITICAL rule in `AGENTS.md`?
- Buildability: Do the build and verification commands pass?

## Output Format

Return the checklist table first:

```markdown
| 항목 | 결과 | 비고 |
|------|------|------|
| 아키텍처 준수 | ✅/❌ | {상세} |
| 기술 스택 준수 | ✅/❌ | {상세} |
| 테스트 존재 | ✅/❌ | {상세} |
| CRITICAL 규칙 | ✅/❌ | {상세} |
| 빌드 가능 | ✅/❌ | {상세} |
```

After the table, list violations and concrete fixes. If there are no violations, say that clearly and mention any verification that was not run.
