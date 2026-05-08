# Step 3: openai-analysis-ui

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- `/docs/PRD.md`
- `/src/services/youtube.ts`
- `/src/app/api/analyze/route.ts`
- `/src/components/channel-analyzer.tsx`
- `/src/types/analysis.ts`
- `/phases/0-youtube-analysis-mvp/index.json`

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

OpenAI 분석 레이어와 결과 UI를 완성한다.

필수 작업:

- `src/types/analysis.ts`에 `ChannelAnalysis`와 API 응답 타입을 확정한다.
- `src/services/channel-analysis.ts`에서 아래를 구현한다:
  - 수집된 YouTube 데이터를 한국어 전략 리포트용 프롬프트로 변환
  - OpenAI Responses API 호출
  - Structured Outputs JSON schema로 `summary`, `audience`, `positioning`, `contentPatterns`, `opportunities`, `risks`, `nextActions` 필드 강제
  - `OPENAI_API_KEY`가 없을 때 개발용 fallback 분석 제공
- `src/app/api/analyze/route.ts`에서 YouTube 수집 결과와 OpenAI 분석 결과를 합쳐 반환한다.
- `src/components/channel-analyzer.tsx`에서 아래 UI 상태를 구현한다:
  - 초기 URL 입력
  - 로딩
  - 오류
  - 채널 개요
  - 핵심 지표
  - AI 요약
  - 콘텐츠 패턴
  - 성장 기회
  - 리스크
  - 다음 액션
  - 최근 영상 카드 목록
- `src/app/globals.css`는 운영 도구/대시보드에 어울리는 절제된 스타일로 정리한다.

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

- OpenAI API key를 클라이언트 번들에 노출하지 마라. Reason: 보안 규칙 위반이다.
- 자유 텍스트만 반환하는 분석 응답에 의존하지 마라. Reason: UI 렌더링 안정성이 떨어진다.
- 로그인, 저장, 결제, 여러 채널 비교를 추가하지 마라. Reason: MVP 제외 범위다.
- 기존 테스트를 깨뜨리지 마라
