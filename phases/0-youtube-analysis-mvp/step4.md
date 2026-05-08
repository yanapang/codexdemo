# Step 4: verification-polish

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- `/docs/PRD.md`
- `/src/app/api/analyze/route.ts`
- `/src/components/channel-analyzer.tsx`
- `/src/services/channel-analysis.ts`
- `/src/services/youtube.ts`
- `/phases/0-youtube-analysis-mvp/index.json`

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

MVP 전체를 검증하고 마감 품질을 정리한다.

필수 작업:

- `npm run test`, `npm run lint`, `npm run build`가 통과하게 한다.
- 타입 오류, lint 오류, 테스트 실패를 수정한다.
- `.env.local`에 필요한 값을 문서 또는 예시로 알 수 있게 `.env.example`을 추가한다:
  - `YOUTUBE_API_KEY=`
  - `OPENAI_API_KEY=`
  - `OPENAI_MODEL=`
- 결과 UI에서 텍스트가 모바일/데스크톱에서 넘치지 않도록 CSS를 점검한다.
- 오류 메시지가 사용자가 다음 행동을 알 수 있는 문장인지 확인한다.
- `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/ADR.md`와 구현이 충돌하지 않는지 확인한다.

## Acceptance Criteria

```bash
npm run build
npm run test
```

추가로 아래도 실행한다:

```bash
npm run lint
```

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

- 기능 범위를 넓히지 마라. Reason: 이 step은 검증과 마감 품질 정리만 담당한다.
- 실제 API key를 커밋하지 마라. Reason: 보안 사고를 방지한다.
- 테스트를 통과시키기 위해 핵심 기능을 제거하지 마라. Reason: MVP acceptance criteria를 훼손한다.
- 기존 테스트를 깨뜨리지 마라
