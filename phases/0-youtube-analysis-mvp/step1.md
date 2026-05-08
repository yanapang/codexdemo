# Step 1: app-foundation-tests

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- `/docs/PRD.md`
- `/phases/0-youtube-analysis-mvp/index.json`

이전 step에서 만들어진 문서를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

Next.js 15 앱 기반과 테스트 기반을 만든다. 이미 일부 파일이 있으면 읽고 재사용하되, 불필요하게 되돌리지 마라.

필수 작업:

- `package.json`에 아래 스크립트를 갖춘다:
  - `npm run dev`
  - `npm run build`
  - `npm run lint`
  - `npm run test`
- TypeScript strict 설정을 갖춘다.
- Vitest 설정을 갖춘다.
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`를 만들거나 정리한다.
- 기본 UI entry는 `src/components/channel-analyzer.tsx`를 사용한다.
- 공유 타입 경로는 `src/types`, 유틸 경로는 `src/lib`, 서비스 경로는 `src/services`로 맞춘다.
- 테스트를 먼저 작성한다:
  - `src/lib/youtube-url.test.ts`: YouTube 채널 URL과 `@handle` 파싱 계약
  - `src/services/channel-analysis.test.ts`: 분석 프롬프트와 fallback 분석 계약

아직 실제 YouTube/OpenAI API 연동은 완성하지 않아도 되지만, 다음 step에서 확장 가능한 파일 구조를 만들어라.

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
3. 결과에 따라 `phases/0-youtube-analysis-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 -> `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 -> `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 -> `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- YouTube API key나 OpenAI API key를 코드에 하드코딩하지 마라. Reason: 키는 서버 환경 변수로만 관리한다.
- 클라이언트에서 외부 API 호출 코드를 작성하지 마라. Reason: API key 보호 규칙을 위반한다.
- 기존 테스트를 깨뜨리지 마라
