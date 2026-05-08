---
name: harness-workflow
description: Project-specific Harness workflow for planning phased Codex work, creating phases metadata, writing self-contained step prompts, and running scripts/execute.py. Use when the user asks to use the Harness framework, create implementation steps, generate phase files, plan a multi-step task, or execute a task through this repository's phases workflow.
---

# Harness Workflow

## Workflow

Follow this repository's Harness process for multi-step implementation work.

1. Read `/AGENTS.md` and relevant `/docs/` files first, especially `PRD.md`, `ARCHITECTURE.md`, `ADR.md`, and `UI_GUIDE.md` when present.
2. Discuss unresolved implementation details with the user before writing phase files.
3. When the user asks for an implementation plan, draft small steps and request feedback before creating files.
4. After approval, create or update `phases/index.json`, `phases/{task-name}/index.json`, and one `phases/{task-name}/step{N}.md` per step.
5. When asked to execute, run `python3 scripts/execute.py {task-name}` or `python3 scripts/execute.py {task-name} --push`.

## Step Design

Design steps with these rules:

- Keep scope minimal: one layer or module per step. Split steps when multiple modules must change.
- Make every step self-contained for a fresh Codex session. Do not rely on prior chat context.
- List required reading files and previous-step output paths before task instructions.
- Give function, class, and API signatures when helpful, but leave implementation details to the executing agent.
- State hard constraints explicitly, including idempotency, security, and data integrity rules.
- Use executable acceptance criteria such as `npm run build` and `npm run test`.
- Write concrete warnings in the form "Do not do X. Reason: Y."
- Use kebab-case step names that capture the core module or action, such as `project-setup`, `core-types`, or `api-layer`.

## Phase Files

Create `phases/index.json` if missing. If it exists, append the new task:

```json
{
  "phases": [
    {
      "dir": "0-mvp",
      "status": "pending"
    }
  ]
}
```

Create `phases/{task-name}/index.json`:

```json
{
  "project": "<project-name>",
  "phase": "<task-name>",
  "steps": [
    { "step": 0, "name": "project-setup", "status": "pending" },
    { "step": 1, "name": "core-types", "status": "pending" }
  ]
}
```

Use these rules:

- `project`: derive from `/AGENTS.md`.
- `phase`: match the task directory name.
- `steps[].step`: start at 0.
- `steps[].name`: kebab-case slug.
- `steps[].status`: initialize as `pending`.
- Do not add `created_at`, `started_at`, `completed_at`, `failed_at`, or `blocked_at` at creation time. `scripts/execute.py` records timestamps.

## Step Template

Each `phases/{task-name}/step{N}.md` must use this structure:

~~~markdown
# Step {N}: {name}

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- {previous step output paths when relevant}

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

{Concrete implementation instructions. Include file paths, signatures, and logic requirements.}

## Acceptance Criteria

```bash
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - ARCHITECTURE.md 디렉토리 구조를 따르는가?
   - ADR 기술 스택을 벗어나지 않았는가?
   - AGENTS.md CRITICAL 규칙을 위반하지 않았는가?
3. 결과에 따라 `phases/{task-name}/index.json`의 해당 step을 업데이트한다:
   - 성공 -> `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 -> `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 -> `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- {Do not do X. Reason: Y.}
- 기존 테스트를 깨뜨리지 마라
~~~

## Execution And Recovery

Run tasks with:

```bash
python3 scripts/execute.py {task-name}
python3 scripts/execute.py {task-name} --push
```

`execute.py` handles branch creation, guardrail injection from `AGENTS.md` and `docs/*.md`, completed-step summary accumulation, up to three retries, split commits for code and metadata, and timestamp fields.

For recovery:

- On `error`: set the failed step status back to `pending`, remove `error_message`, and rerun.
- On `blocked`: resolve `blocked_reason`, set the step status back to `pending`, remove `blocked_reason`, and rerun.
