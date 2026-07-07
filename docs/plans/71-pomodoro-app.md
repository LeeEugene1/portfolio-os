# 71. Todo 기반 Pomodoro 앱 플랜

## 목표

OS 데스크톱에 Pomodoro 앱 아이콘을 추가하고, Todo를 선택해 25분 집중 / 5분 휴식 / 15분 긴 휴식 사이클을 실행할 수 있게 합니다.

## 기본 정책

- 집중 시간: 25분.
- 짧은 휴식: 5분.
- 긴 휴식: 15분.
- 긴 휴식 조건: 집중 세션 4회 완료 후.
- 타이머 대상: 사용자가 선택한 Todo 1개.
- 저장 방식: `localStorage`.
- 서버/API/로그인 연동 없음.

## 작업 범위

### 포함

- 바탕화면 앱 아이콘 추가.
- Dock 앱 아이콘 추가.
- `lucide-react` 기반 Pomodoro 아이콘 지정.
- Pomodoro 앱 창 추가.
- Todo 추가.
- Todo 선택.
- Todo 완료/미완료 토글.
- 선택된 Todo 기준 타이머 시작.
- 시작 / 일시정지 / 재개 / 초기화.
- 집중 / 짧은 휴식 / 긴 휴식 모드 전환.
- Todo별 완료한 Pomodoro 횟수 표시.
- 전체 집중 세션 카운트 표시.
- `localStorage`에 Todo와 세션 상태 저장.
- 모바일/좁은 화면 반응형 스타일.
- 로직 테스트 및 컴포넌트 테스트 추가.

### 제외

- 브라우저 알림 권한.
- 소리/진동.
- 캘린더 연동.
- 통계 차트.
- 히스토리 화면.
- 서버 저장.
- 로그인/계정 연동.
- Flutter 네이티브 기능 추가.

## 변경 예정 파일

- `apps/web/src/desktop/app-definitions.tsx`: `pomodoro` 앱 id, 라벨, 제목, 아이콘, 기본 창 크기/위치, 콘텐츠 연결 추가.
- `apps/web/src/apps/app-content.tsx`: Pomodoro 앱 export 연결.
- `apps/web/src/apps/pomodoro/pomodoro-app.tsx`: Todo 목록, 선택 상태, 타이머 UI, 컨트롤 구현.
- `apps/web/src/apps/pomodoro/pomodoro-logic.ts`: 타이머 모드, Todo 상태, 세션 전이 로직 구현.
- `apps/web/src/apps/pomodoro/pomodoro-storage.ts`: `localStorage` 저장/복원 로직 구현.
- `apps/web/src/apps/pomodoro/*.test.tsx`: Todo 추가/선택/완료, 타이머 상태 전이, 저장/복원 검증.
- `apps/web/src/desktop/desktop-shell.test.tsx`: Pomodoro 아이콘 렌더링, 창 열기, Dock 실행 상태 검증.
- `apps/web/app/globals.css`: Pomodoro 앱 레이아웃, Todo 리스트, 타이머 화면, 컨트롤 버튼, 모바일 반응형 스타일.
- `apps/web/e2e/home.spec.ts`: Pomodoro 앱 열기와 기본 Todo 흐름 검증.
- `README.md`: 실행 방식/검증 방식이 바뀌지 않으므로 변경하지 않음.

## 구현 순서

1. `pomodoro` 앱 id와 앱 정의를 추가합니다.
2. Pomodoro 로직 모델을 만듭니다.
3. `localStorage` 저장/복원 레이어를 추가합니다.
4. Pomodoro 앱 UI를 구현합니다.
5. 집중 타이머 완료 시 선택된 Todo의 Pomodoro count를 증가시킵니다.
6. 4회 집중 완료 후 긴 휴식으로 전환되도록 처리합니다.
7. CSS를 추가해 기존 OS 앱 스타일과 맞춥니다.
8. DesktopShell 테스트를 갱신합니다.
9. Pomodoro 로직/컴포넌트 테스트를 추가합니다.
10. 검증 명령을 실행합니다.

## 검증 계획

```bash
cd apps/web
npm run verify
```

UI/반응형 변경 폭이 크면 추가 실행합니다.

```bash
cd apps/web
npm run verify:full
```

## 리스크 / 확인 필요사항

- 타이머 테스트는 실제 시간을 기다리지 않고 fake timer로 검증해야 합니다.
- `AppId` union 확장 때문에 기존 DesktopShell 테스트 기대값을 함께 갱신해야 합니다.
- `localStorage` 복원 데이터가 깨진 경우를 방어해야 합니다.
- 알림/소리/통계까지 넣으면 범위가 커지므로 이번 이슈에서는 제외합니다.
