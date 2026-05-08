# 프로젝트: YouTube Channel Insight

이 파일은 Codex가 YouTube Channel Insight 프로젝트 작업 시 반드시 참고해야 하는 프로젝트별 지침이다.

## 기술 스택
- Next.js 15 App Router
- React 19
- TypeScript strict mode
- 전역 CSS
- Vitest

## 아키텍처 규칙
- CRITICAL: 모든 YouTube Data API 및 OpenAI API 호출은 `src/app/api/` route handler와 서버 전용 서비스에서만 처리한다.
- CRITICAL: 클라이언트 컴포넌트에서 외부 API를 직접 호출하거나 API key, OAuth token, 서버 환경 변수에 접근하지 않는다.
- CRITICAL: MVP는 로그인, DB 저장, 결제, 여러 채널 비교, YouTube OAuth 기반 비공개 Studio 데이터 접근을 구현하지 않는다.
- UI 컴포넌트는 `src/components`, 타입 정의는 `src/types`, 유틸리티와 순수 헬퍼는 `src/lib`, 외부 API wrapper는 `src/services`에 둔다.
- 기본은 Server Components로 작성하고, 폼 입력과 결과 갱신처럼 브라우저 상호작용이 필요한 부분만 Client Component로 분리한다.
- 분석 대상은 공개 채널 URL 또는 `@handle`로 찾은 채널의 최근 12개 공개 영상이다.
- 사용자가 별도 질문을 작성하지 않아도 자동으로 분석이 실행되는 흐름을 유지한다.

## 개발 프로세스
- CRITICAL: 새 기능 구현 시 반드시 테스트를 먼저 작성하고, 테스트가 통과하는 구현을 작성할 것 (TDD).
- 커밋 메시지는 conventional commits 형식을 따를 것 (예: `feat:`, `fix:`, `docs:`, `refactor:`).
- 변경 전 관련 파일을 먼저 읽고, 기존 구조와 스타일을 따른다.
- 작업 범위를 벗어난 리팩터링이나 포맷 변경은 하지 않는다.
- 문서, PRD, ADR, 아키텍처 규칙과 충돌하는 변경은 먼저 문서 결정이 갱신된 뒤 진행한다.

## 명령어
```bash
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run lint     # ESLint
npm run test     # 테스트
```
