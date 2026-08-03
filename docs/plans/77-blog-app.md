# Blog 데스크톱 앱 추가

## 대상 이슈

- https://github.com/LeeEugene1/portfolio-os/issues/77

## 목표

Portfolio OS 바탕화면에 `Blog` 아이콘을 추가하고, 클릭하면 기존 데스크톱 팝업/윈도우 시스템 안에서 `https://dubaiyu.tistory.com/` 페이지를 보여줍니다.

## 작업 범위

포함:

- 데스크톱 앱 목록에 `Blog` 앱과 아이콘을 추가합니다.
- `Blog` 창을 기존 window system으로 열 수 있게 합니다.
- 창 본문 안에서 Tistory 블로그를 iframe으로 표시합니다.
- 데스크톱/모바일 창 레이아웃에서 iframe이 창 본문을 채우도록 스타일을 추가합니다.
- 현재 포커스된 앱 아이콘이 선택된 상태로 보이도록 표시합니다.
- Dock의 투명 영역이 하단 아이콘 클릭을 가로채지 않게 합니다.
- 컴포넌트 테스트와 E2E 테스트에 Blog 앱 진입 검증을 추가합니다.

제외:

- Tistory 콘텐츠 자체 수정.
- 외부 블로그 데이터를 별도로 크롤링하거나 복제하는 기능.
- 새 브라우저 탭을 기본 동작으로 여는 방식.
- OS window system 전반 리디자인.

## 변경 파일

- `apps/web/src/desktop/app-definitions.tsx`: `Blog` 앱 id, 라벨, 아이콘, 기본 창 크기/위치 등록.
- `apps/web/src/apps/app-content.tsx`: Blog iframe 콘텐츠 컴포넌트 추가.
- `apps/web/app/globals.css`: Blog 창 본문과 iframe이 전체 영역을 사용하도록 스타일 추가.
- `apps/web/src/desktop/desktop-shell.tsx`: 현재 포커스된 앱 상태를 바탕화면 아이콘에 전달.
- `apps/web/src/desktop/desktop-shell.test.tsx`: Blog 아이콘과 창 오픈 테스트 추가.
- `apps/web/e2e/home.spec.ts`: 홈 화면 Blog 아이콘과 iframe URL 검증 추가.
- `docs/spec/blog.md`: Blog 앱 동작 스펙 정리.

## 구현 순서

1. 최신 `origin/main` 기준으로 이슈 브랜치를 생성합니다.
2. 기존 desktop app definition 패턴에 맞춰 `Blog` 앱을 등록합니다.
3. Blog 콘텐츠 컴포넌트를 추가하고 iframe `src`를 설정합니다.
4. Blog window body의 padding/overflow를 조정해 iframe이 창 내부를 꽉 채우게 합니다.
5. 테스트와 문서를 갱신합니다.
6. 검증 후 커밋, push, PR을 생성합니다.

## 검증 계획

실행할 명령어:

```bash
cd apps/web
npm run verify
npm run test:e2e
```

확인할 동작:

- 바탕화면에 `Blog` 아이콘이 보입니다.
- `Blog` 아이콘 클릭 시 `Blog` 창이 열립니다.
- `Blog` 창 안에 `https://dubaiyu.tistory.com/` iframe이 렌더링됩니다.
- `Blog` 창이 포커스되면 바탕화면 `Blog` 아이콘도 선택 상태로 표시됩니다.
- 모바일/좁은 창에서도 iframe이 창 본문을 채웁니다.

## 리스크 / 확인 필요사항

- Tistory가 향후 `X-Frame-Options` 또는 CSP `frame-ancestors` 정책을 바꾸면 iframe 표시가 차단될 수 있습니다.
- 현재 헤더 확인 시 명시적인 frame 차단 헤더는 보이지 않았지만, 외부 사이트 정책은 언제든 바뀔 수 있습니다.
