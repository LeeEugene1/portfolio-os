# GeekNews 우측 하단 팝업 피드

## 대상 이슈

- https://github.com/LeeEugene1/portfolio-os/issues/79

## 목표

Portfolio OS 화면 우측 하단에 GeekNews 최신 소식 제목 리스트를 팝업처럼 표시합니다. GeekNews는 외부 iframe을 허용하지 않으므로, 팝업 항목은 원문을 새 탭으로 직접 열고 GeekNews 앱 창은 최신 소식 리스트를 OS 창 안에서 보여줍니다.

## 작업 범위

포함:

- GeekNews RSS를 읽는 `/api/geeknews` route를 추가합니다.
- 데스크톱 우측 하단에 최신 소식 제목 리스트 팝업을 표시합니다.
- 팝업 항목은 원문 페이지를 새 탭으로 직접 엽니다.
- 팝업은 hover/focus 상태에서 다른 창보다 위로 올라옵니다.
- 모바일에서는 우측 하단 팝업을 표시하지 않습니다.
- GeekNews 앱 아이콘 또는 Dock을 클릭하면 앱 창 안에 최신 소식 리스트를 표시합니다.
- 모바일에서 GeekNews 창이 작은 stacked 상태일 때는 리스트 항목 클릭이 새 탭을 열지 않고 창 확대를 먼저 유도합니다.
- GeekNews가 iframe을 차단하므로 상세 페이지 iframe은 사용하지 않고 새 탭 열기만 지원합니다.
- 데스크톱과 모바일 레이아웃에서 팝업과 창이 화면 밖으로 잘리지 않게 조정합니다.
- 컴포넌트 테스트와 E2E 테스트를 추가합니다.

제외:

- GeekNews 서버 또는 콘텐츠 수정.
- GeekNews 로그인, 댓글, 투표 기능 구현.
- 외부 콘텐츠를 Portfolio OS 데이터로 복제하거나 저장하는 기능.
- 별도 크롤링 서버 또는 데이터베이스 추가.

## 변경 파일

- `apps/web/app/api/geeknews/route.ts`: GeekNews Atom RSS를 JSON 목록으로 변환하는 API route 추가.
- `apps/web/src/desktop/app-definitions.tsx`: GeekNews 앱 등록.
- `apps/web/src/apps/app-content.tsx`: GeekNews 앱 창 안 최신 소식 리스트와 새 탭 fallback 추가.
- `apps/web/src/desktop/desktop-shell.tsx`: GeekNews feed fetch, 데스크톱 우측 하단 팝업, 직접 링크 흐름 추가.
- `apps/web/app/globals.css`: GeekNews 팝업, 앱 창 리스트, 모바일 스타일 추가.
- `apps/web/src/desktop/desktop-shell.test.tsx`: GeekNews 팝업 링크와 앱 창 테스트 추가.
- `apps/web/e2e/home.spec.ts`: GeekNews 팝업 링크 E2E 테스트 추가.
- `README.md`: GeekNews 앱과 iframe 차단 fallback 설명 추가.
- `docs/spec/geeknews.md`: GeekNews UX 스펙 정리.

## 구현 순서

1. 최신 `origin/main` 기준으로 이슈 브랜치를 생성합니다.
2. GeekNews RSS 응답 구조와 iframe 차단 헤더를 확인합니다.
3. RSS를 JSON으로 변환하는 API route를 추가합니다.
4. DesktopShell에서 feed를 읽고 우측 하단 팝업으로 렌더링합니다.
5. 뉴스 제목 클릭 시 원문 페이지를 새 탭으로 직접 열도록 링크를 구성합니다.
6. GeekNews 앱 창에서는 최신 소식 리스트와 새 탭 액션을 제공합니다.
7. 데스크톱/모바일 시각 QA와 테스트를 수행합니다.

## 검증 계획

실행할 명령어:

```bash
cd apps/web
npm run typecheck
npm run test -- src/desktop/desktop-shell.test.tsx
```

로컬 확인 후 최종 단계에서 아래를 실행합니다.

```bash
cd apps/web
npm run verify
npm run test:e2e
```

확인할 동작:

- 우측 하단에 GeekNews 팝업이 표시됩니다.
- 팝업에는 RSS 기반 최신 소식 제목이 최대 7일 이내, 최대 30개까지 표시됩니다.
- 팝업 항목은 GeekNews 원문 URL을 새 탭으로 직접 엽니다.
- 팝업은 다른 창을 클릭하면 뒤로 가고, 팝업에 hover/focus가 들어오면 위로 올라옵니다.
- 모바일에서는 우측 하단 팝업이 표시되지 않습니다.
- GeekNews 아이콘/Dock을 클릭하면 창 내부에 최신 소식 리스트가 표시됩니다.
- 모바일에서 GeekNews 창이 작은 상태일 때 리스트 항목 클릭은 새 탭을 열지 않고 창 확대를 먼저 유도합니다.

## 리스크 / 확인 필요사항

- `https://news.hada.io/`는 2026년 8월 3일 확인 기준 `X-Frame-Options: SAMEORIGIN` 헤더가 있어 외부 iframe 표시가 차단될 수 있습니다.
- iframe 차단은 브라우저 보안 정책이므로 클라이언트 코드만으로 우회하지 않습니다.
- RSS 목록은 안정적으로 보여주고, 상세 페이지는 iframe 시도 없이 새 탭 링크로 처리합니다.
