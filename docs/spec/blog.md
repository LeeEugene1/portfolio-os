# Blog 스펙

## 목적

Blog는 Portfolio OS 안에서 이유진의 Tistory 블로그를 기존 데스크톱 창 시스템으로 볼 수 있게 하는 앱입니다. 사용자는 별도 새 탭으로 이동하지 않고도 포트폴리오 OS 안에서 블로그 페이지를 확인할 수 있어야 합니다.

## 앱 진입

- 바탕화면에 `Blog` 아이콘을 표시합니다.
- 아이콘을 클릭하면 `Blog` 창을 엽니다.
- 이미 `Blog` 창이 열려 있으면 기존 창을 앞으로 가져옵니다.
- `Blog` 창이 현재 포커스된 창이면 바탕화면 `Blog` 아이콘도 선택 상태로 표시합니다.
- Dock에는 실행 중인 `Blog` 앱 아이콘이 표시됩니다.

## 창 동작

- 앱 창 제목은 `Blog`입니다.
- 기존 window system의 이동, 최소화, 최대화, 닫기, 리사이즈 동작을 그대로 사용합니다.
- 기본 창 크기는 블로그 본문을 읽기 쉬운 폭과 높이로 엽니다.
- 모바일 레이아웃에서는 기존 window stack 규칙을 따릅니다.
- Dock의 투명 영역은 바탕화면 아이콘 클릭을 가로채지 않아야 합니다.

## 콘텐츠

- 창 본문은 `https://dubaiyu.tistory.com/`를 iframe으로 표시합니다.
- iframe은 Blog 창 본문 전체 너비와 높이를 사용합니다.
- Blog 창의 window body는 iframe 주변 padding을 두지 않습니다.
- iframe 자체에는 별도 테두리를 두지 않습니다.

## 외부 페이지 제약

- Blog 콘텐츠는 Tistory가 제공하는 외부 페이지입니다.
- Tistory가 iframe 삽입을 차단하는 헤더나 정책을 적용하면 브라우저에서 표시가 실패할 수 있습니다.
- Portfolio OS는 외부 블로그 HTML을 복제하거나 저장하지 않습니다.

## 테스트 기준

- `Blog` 아이콘이 앱 목록에 렌더링되어야 합니다.
- `Blog` 아이콘 클릭 시 접근성 이름 `Blog`인 dialog가 열려야 합니다.
- `Blog` 창이 열린 뒤 `Blog` 아이콘은 포커스 상태 데이터를 가져야 합니다.
- `Blog` dialog 안에는 `Dubaiyu Tistory blog` title을 가진 iframe이 있어야 합니다.
- iframe `src`는 `https://dubaiyu.tistory.com/`여야 합니다.

## 제외 범위

- Tistory 테마, 게시글, 댓글, 관리자 기능 수정.
- 블로그 콘텐츠를 Portfolio OS 내부 데이터로 변환하는 기능.
- 오프라인 캐시 또는 프록시 서버 구성.
