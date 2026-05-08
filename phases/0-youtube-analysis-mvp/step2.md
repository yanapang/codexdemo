# Step 2: youtube-collection-api

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- `/docs/PRD.md`
- `/src/lib/youtube-url.ts`
- `/src/types/youtube.ts`
- `/phases/0-youtube-analysis-mvp/index.json`

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

YouTube Data API 수집 레이어와 서버 API route의 수집 부분을 구현한다.

필수 작업:

- `src/types/youtube.ts`에 채널과 최근 영상 수집 결과 타입을 확정한다.
- `src/lib/youtube-url.ts`에서 아래 입력을 지원한다:
  - `https://www.youtube.com/channel/UC...`
  - `https://www.youtube.com/@handle`
  - `https://www.youtube.com/user/name`
  - plain `@handle`
  - 검색 fallback용 plain text
- `src/services/youtube.ts`에서 아래 API 호출 흐름을 구현한다:
  - `channels.list`로 채널 기본정보, 통계, 업로드 playlist ID 조회
  - `playlistItems.list`로 최근 12개 video ID 조회
  - `videos.list`로 최근 영상 상세/통계 조회
- `src/app/api/analyze/route.ts`를 추가하거나 정리해 `POST { channelUrl }` 요청을 받는다.
- 이 step에서는 OpenAI 분석이 아직 완전하지 않아도 된다. 수집 결과를 다음 step의 분석 함수로 넘길 수 있는 형태로 구성하라.
- YouTube API 오류는 사용자 친화적 메시지로 정규화하라.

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

- 클라이언트 컴포넌트에서 YouTube API를 호출하지 마라. Reason: API key가 노출된다.
- YouTube OAuth나 비공개 Studio 데이터를 구현하지 마라. Reason: MVP 제외 범위다.
- 최근 영상 수집 기본값을 12개보다 크게 늘리지 마라. Reason: MVP quota와 응답 시간을 관리한다.
- 기존 테스트를 깨뜨리지 마라
