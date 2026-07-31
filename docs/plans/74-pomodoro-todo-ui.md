# Pomodoro Todo List UI 개선

## 대상 이슈

- https://github.com/LeeEugene1/portfolio-os/issues/74

## 목표

Pomodoro 앱의 todo list UI를 개선합니다. 할 일은 우선순위가 높은 순서로 보여주고, 각 할 일의 `...` 액션 버튼을 누르면 완료, 수정, 삭제 액션을 수행할 수 있게 합니다. Todo list wrapper는 drag-and-drop 정렬을 지원해 사용자가 할 일 우선순위를 조정할 수 있어야 합니다.

## 작업 범위

포함:

- 할 일 개수는 제한하지 않고, 현재 todo 전체를 우선순위 순서대로 보여줍니다.
- 할 일 항목의 `...` 액션 버튼 클릭 시 액션 영역을 열어 edit, delete, done 동작을 제공합니다.
- edit 모드에서 todo 제목을 수정할 수 있게 합니다.
- done 처리된 todo는 선택/시작 대상에서 제외되는 기존 동작과 충돌하지 않게 유지합니다.
- todo wrapper에 drag-and-drop 정렬을 적용해 우선순위를 변경할 수 있게 합니다.
- Pomodoro reducer, storage, component 테스트를 갱신합니다.

제외:

- 백엔드, DB, 인증 기반 todo 저장.
- Flutter WebView 셸 변경.
- Pomodoro timer duration 정책 변경.
- 앱 아이콘 또는 OS window system 전반 리디자인.

## 변경 예정 파일

- `apps/web/src/apps/pomodoro/pomodoro-app.tsx`: todo list UI, `...` 액션, edit/delete/done, drag-and-drop 연결.
- `apps/web/src/apps/pomodoro/pomodoro-logic.ts`: todo 수정과 우선순위 재정렬 액션 확인.
- `apps/web/src/apps/pomodoro/pomodoro-logic.test.ts`: reducer 동작 테스트 확인.
- `apps/web/src/apps/pomodoro/pomodoro-app.test.tsx`: 전체 todo 노출, `...` 액션, 수정/삭제/완료 UI 테스트 추가.
- `apps/web/app/globals.css`: Pomodoro todo list wrapper, action menu, drag state 스타일 추가.
- `docs/AGENT_WORKFLOW.md`: 이슈 브랜치를 항상 최신 `origin/main` 기준으로 생성하도록 규칙 보강.

## 구현 순서

1. 최신 `origin/main`을 fetch합니다.
2. `origin/main` 기준으로 `feat/74-pomodoro-todo-ui` 브랜치를 생성합니다.
3. 기존 Pomodoro reducer의 edit, delete, done, reorder 동작을 확인합니다.
4. Pomodoro UI에서 todo 전체를 우선순위 순서대로 렌더링합니다.
5. todo item의 `...` 액션 버튼 클릭 시 액션 패널을 열고 done, edit, delete를 실행할 수 있게 합니다.
6. 기존 `@dnd-kit` drag-and-drop reorder가 액션 버튼 클릭과 충돌하지 않도록 유지합니다.
7. CSS를 추가해 작은 창과 모바일 viewport에서도 텍스트와 버튼이 겹치지 않게 정리합니다.
8. 관련 테스트를 추가/수정하고 검증 명령을 실행합니다.
9. 커밋, push, PR 생성 시 PR 본문에 `Closes #74`를 포함합니다.

## 검증 계획

실행할 명령어:

```bash
cd apps/web
npm run verify
```

가능하면 전체 검증도 실행합니다.

```bash
cd apps/web
npm run verify:full
```

확인할 동작:

- Pomodoro 창에서 todo 전체가 우선순위 순서대로 노출됩니다.
- todo item의 `...` 액션 버튼 클릭 시 action UI가 열립니다.
- done, edit, delete가 동작합니다.
- drag-and-drop으로 todo 우선순위가 바뀝니다.
- 새로고침 후 localStorage 복원 시 수정된 todo 순서와 상태가 유지됩니다.

## 리스크 / 확인 필요사항

- `@dnd-kit`은 이미 desktop icon drag와 Pomodoro todo reorder에 사용 중이므로 새 의존성 추가 없이 구현합니다.
- drag action과 todo action button 클릭이 충돌하지 않도록 drag handle과 pointer activation constraint를 유지합니다.
