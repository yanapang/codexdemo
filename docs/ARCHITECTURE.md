# 아키텍처

## 기술 스택
- Next.js 15 App Router
- React 19
- TypeScript strict mode
- 전역 CSS
- Vitest

## 디렉토리 구조
```text
src/
├── app/               # 페이지 + API route handlers
├── components/        # UI 컴포넌트
├── types/             # TypeScript 타입 정의
├── lib/               # 유틸리티 + 순수 헬퍼
└── services/          # 서버 전용 외부 API wrapper
```

## 핵심 패턴
- 기본은 Server Components를 사용한다.
- 채널 입력 폼, 제출 상태, 분석 결과 갱신처럼 브라우저 상태와 이벤트가 필요한 부분만 Client Component로 작성한다.
- 외부 API 통신은 `src/app/api/` route handler에서 시작하고, 실제 YouTube/OpenAI 호출은 `src/services`의 서버 전용 함수로 위임한다.
- 클라이언트는 내부 API route만 호출하며 YouTube Data API key, OpenAI API key, 서버 환경 변수에 접근하지 않는다.
- API 응답과 분석 결과는 `src/types`의 명시적 타입을 사용한다.

## 데이터 흐름
```text
사용자 채널 URL 또는 @handle 입력
→ Client Component가 내부 API route로 분석 요청
→ src/app/api/ route handler가 입력 검증
→ src/services YouTube wrapper가 YouTube Data API에서 채널과 최근 12개 공개 영상 수집
→ src/services OpenAI wrapper가 Structured Outputs로 분석 생성
→ route handler가 구조화된 JSON 응답 반환
→ UI가 결과 대시보드 표시
```

## 상태 관리
- 서버에서 가져온 분석 결과는 요청 단위 데이터로 취급한다.
- MVP에서는 DB나 전역 서버 캐시를 두지 않는다.
- 클라이언트 상태는 입력값, 로딩, 오류, 현재 분석 결과에 한정해 `useState` 또는 `useReducer`로 관리한다.
- 로그인 세션, 결제 상태, 저장된 리포트 상태는 MVP 범위가 아니다.

## 서버 API 경계
- YouTube Data API와 OpenAI API 호출은 서버에서만 실행한다.
- 외부 API key는 서버 환경 변수로만 읽는다.
- 클라이언트 컴포넌트에서 `process.env`의 비공개 값, 외부 API SDK, 외부 API URL을 직접 사용하지 않는다.
- route handler는 입력 검증, 에러 매핑, HTTP 응답 생성을 담당한다.
- `src/services`는 외부 API 요청과 응답 정규화를 담당하며 UI 의존성을 갖지 않는다.

## 테스트 원칙
- 새 기능은 실패하는 테스트를 먼저 작성한 뒤 구현한다.
- 순수 유틸과 데이터 변환은 단위 테스트로 검증한다.
- API route는 입력 검증, 성공 응답, 외부 서비스 실패 매핑을 테스트한다.
- UI는 핵심 사용자 흐름과 주요 상태를 테스트한다.
