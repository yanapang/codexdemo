# Step 0: project-docs-guardrails

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/PRD.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`

이 step은 제품/기술 문서를 확정하는 단계다. 기존 템플릿 placeholder를 모두 제거하고, 이후 step의 구현자가 문서만 읽어도 작업 방향을 알 수 있게 작성하라.

## 작업

아래 문서를 한국어로 업데이트하라:

- `/AGENTS.md`
- `/docs/PRD.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`

반영할 제품 방향:

- 프로젝트명은 `YouTube Channel Insight`다.
- 1차 사용자는 본인 YouTube 채널을 운영하는 크리에이터/채널 운영자다.
- 핵심 문제는 YouTube Studio의 흩어진 숫자를 “다음 성장 액션”으로 바꾸는 것이다.
- MVP 유저 플로우는 채널 URL 또는 `@handle` 입력 -> YouTube Data API 수집 -> OpenAI 분석 -> 결과 대시보드 표시다.
- 앱은 질문 없이 자동 분석하는 방식이다.
- 분석 범위는 최근 12개 영상이다.
- 결과는 요약, 시청자 관점, 포지셔닝, 콘텐츠 패턴, 성장 기회, 리스크, 다음 액션을 제공한다.
- MVP 제외 사항은 로그인, DB 저장, 결제, 여러 채널 비교, YouTube OAuth 기반 비공개 Studio 데이터 접근이다.

반영할 기술 방향:

- Next.js 15 App Router, React 19, TypeScript strict mode, 전역 CSS, Vitest를 사용한다.
- 모든 YouTube/OpenAI API 호출은 `src/app/api/` route handler와 서버 전용 서비스에서만 처리한다.
- 클라이언트 컴포넌트에서 외부 API 또는 API key에 직접 접근하지 않는다.
- UI 컴포넌트는 `src/components`, 타입은 `src/types`, 유틸은 `src/lib`, 외부 API wrapper는 `src/services`에 둔다.
- 새 기능은 테스트를 먼저 작성하고 통과하는 구현을 작성한다.

`docs/ADR.md`에는 최소 아래 결정을 남겨라:

- ADR-001: Next.js App Router 선택
- ADR-002: 서버 API route에서만 외부 API 호출
- ADR-003: DB 없는 요청 단위 MVP
- ADR-004: OpenAI Structured Outputs 사용
- ADR-005: 최근 12개 영상 기반 분석

## Acceptance Criteria

```bash
npm run build
npm run test
```

문서만 있는 단계라도 위 커맨드를 실행하라. 아직 앱 기반이 완성되지 않아 실패한다면, 실패 이유가 문서 변경 때문이 아님을 확인하고 이 step은 completed 처리하라.

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - ARCHITECTURE.md 디렉토리 구조를 따르는가?
   - ADR 기술 스택을 벗어나지 않았는가?
   - AGENTS.md CRITICAL 규칙을 위반하지 않았는가?
3. 결과에 따라 `phases/0-youtube-analysis-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 -> `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 -> `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 -> `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 앱 구현 파일을 수정하지 마라. Reason: 이 step은 문서와 가드레일 확정만 담당한다.
- placeholder를 남기지 마라. Reason: 이후 step의 작업 기준이 흐려진다.
- 기존 테스트를 깨뜨리지 마라
