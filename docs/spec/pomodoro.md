# Pomodoro 스펙

## 목적

Pomodoro는 Portfolio OS 안에서 할 일을 선택하고 집중 시간을 관리하는 데스크톱 앱입니다. 타이머 모드, 로컬 todo 관리, 우선순위 정렬, 간단한 진행 현황을 함께 제공합니다.

## 앱 진입

- 바탕화면의 `Pomodoro` 아이콘으로 앱을 엽니다.
- 앱 창 제목은 `Pomodoro`입니다.
- 앱 콘텐츠는 접근성 이름 `Pomodoro timer`를 제공합니다.

## 타이머 모드

- 지원 모드:
  - `Focus`: 25분.
  - `Short break`: 5분.
  - `Long break`: 15분.
- 타이머는 `Focus` 모드에서 시작합니다.
- 모드를 바꾸면 해당 모드의 기본 시간으로 초기화되고 상태는 idle이 됩니다.
- Focus 세션을 시작하려면 완료되지 않은 todo가 선택되어 있어야 합니다.
- break 모드는 선택된 todo 없이 시작할 수 있습니다.
- 실행 중 primary action은 `Pause`입니다.
- 일시정지 중 primary action은 `Resume`입니다.
- idle 상태의 primary action은 `Start`입니다.
- `Reset`은 타이머를 멈추고 현재 모드의 기본 시간으로 되돌립니다.

## Focus 완료

- Focus 세션을 완료하면 `completedFocusSessions`가 1 증가합니다.
- Focus 세션을 완료하면 선택된 todo의 `completedPomodoros`가 1 증가합니다.
- Focus 세션 완료 후:
  - 기본적으로 `Short break`로 전환합니다.
  - 네 번째 Focus 세션마다 `Long break`로 전환합니다.
- break를 완료하면 다시 `Focus`로 돌아갑니다.

## Todo 데이터

각 todo는 아래 필드를 가집니다.

- `id`: 안정적인 식별자.
- `title`: trim된 비어 있지 않은 텍스트.
- `isDone`: 완료 상태.
- `completedPomodoros`: 해당 todo로 완료한 Focus 세션 수.

Todo 상태는 `portfolio-os-pomodoro` 키로 `localStorage`에 저장합니다.

## Todo 목록 표시

- Todo 목록은 전체 todo를 표시합니다.
- Todo 개수 제한은 없습니다.
- Todo 순서는 우선순위를 의미하며, 위에 있을수록 우선순위가 높습니다.
- 일반 모드의 todo row는 두 개의 주요 영역만 보여줍니다.
  - 제목 영역: todo 제목과 완료한 pomodoro 수.
  - `...` 액션 버튼.
- 별도의 왼쪽 drag handle은 사용하지 않습니다.

## Todo 선택

- 제목 영역을 클릭하면 해당 todo가 Focus 대상 todo로 선택됩니다.
- 완료된 todo는 Focus 대상 todo로 선택할 수 없습니다.
- 완료된 todo도 우선순위 조정을 위해 drag-and-drop할 수 있습니다.
- 선택된 todo 제목 영역은 선택 상태를 시각적으로 표시합니다.

## Todo 액션 메뉴

- `...` 액션 버튼을 클릭하면 세로형 floating 메뉴를 엽니다.
- 액션 메뉴는 todo/window clipping 영역 밖에서도 보일 수 있도록 렌더링합니다.
- 기본 위치는 `...` 버튼 바로 아래입니다.
- 버튼 아래 viewport 공간이 부족하면 메뉴를 버튼 바로 위에 여백 없이 붙여 표시합니다.
- 메뉴는 viewport 밖으로 가로 스크롤을 만들지 않도록 수평 위치를 보정합니다.
- 동시에 하나의 todo 액션 메뉴만 열 수 있습니다.
- 메뉴 또는 메뉴를 연 `...` 버튼 바깥을 클릭하면 메뉴를 닫습니다.
- drag를 시작하면 열려 있던 액션 메뉴를 닫습니다.
- 일반 모드를 벗어나는 액션을 선택하면 메뉴를 닫습니다.

메뉴 액션:

- `Edit`: 연필 아이콘과 텍스트 라벨.
- `Done` 또는 `Undo`: 체크 아이콘과 텍스트 라벨.
- `Delete`: 휴지통 아이콘과 텍스트 라벨.

## Edit 모드

- `Edit`을 선택하면 해당 todo row가 편집 모드로 전환됩니다.
- 편집 모드에서는 input 필드만 표시합니다.
- 좁은 화면과 모바일 레이아웃에서는 edit input이 todo row 전체 너비를 사용합니다.
- `Save`, `Cancel` 버튼은 표시하지 않습니다.
- input은 자동으로 focus됩니다.
- `Enter`를 누르면 trim된 제목을 저장하고 편집 모드를 종료합니다.
- 다른 영역을 클릭해 input이 blur되면 trim된 제목을 저장하고 편집 모드를 종료합니다.
- `Escape`를 누르면 수정을 취소하고 편집 모드를 종료합니다.
- 수정된 제목이 비어 있으면 기존 제목을 변경하지 않고 편집 모드만 종료합니다.

## Done 및 Delete

- `Done`은 todo를 완료 상태로 바꿉니다.
- `Undo`는 완료된 todo를 다시 활성 상태로 바꿉니다.
- 선택된 todo를 완료 처리하면 선택을 해제하고 타이머를 멈춥니다.
- 선택된 todo를 삭제하면 선택을 해제하고 타이머를 멈춥니다.

## Drag-and-drop 우선순위

- Drag는 todo 제목 영역에서 수행합니다.
- `...` 액션 버튼을 drag해도 todo 정렬은 시작되지 않습니다.
- 작은 이동 거리 threshold를 두어 클릭/탭이 실수로 drag가 되지 않게 합니다.
- 다른 todo 위에 drop하면 todo 순서를 변경합니다.
- Drag를 시작하면 열려 있던 액션 메뉴를 닫습니다.

Drag 시각 피드백:

- 실제 drag 중인 todo는 시각적으로 강조합니다.
- 지나치는 todo는 bold 또는 outline card로 강조하지 않습니다.
- 예상 drop 위치는 삽입 라인으로 표시합니다.
  - 대상 todo 위 라인은 drag 중인 todo가 그 todo 앞에 놓인다는 의미입니다.
  - 대상 todo 아래 라인은 drag 중인 todo가 그 todo 뒤에 놓인다는 의미입니다.

## 반응형 동작

- 데스크톱 폭에서는 todo row가 일반 모드에서 `제목 영역 + ...` 2열 구조를 유지합니다.
- 좁은 화면과 모바일에서도 일반 모드 todo row는 `제목 영역 + ...` 2열 구조를 유지합니다.
- 좁은 화면과 모바일에서 edit input은 todo row 전체 너비를 사용합니다.
- 액션 메뉴는 viewport 밖으로 가로 스크롤을 만들지 않도록 위치를 보정합니다.
- todo 제목은 `...` 버튼과 겹치지 않고 제목 영역 안에서 줄바꿈됩니다.
- 일반적인 drag/menu 조작 중 todo list 자체가 내부 스크롤바를 만들지 않고, window body가 스크롤을 담당합니다.

## 제외 범위

- 백엔드, 데이터베이스, 인증 기반 todo 동기화.
- Flutter WebView 셸 변경.
- Pomodoro duration 정책 변경.
- OS window system 전반 리디자인.
