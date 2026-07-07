import {
  initialPomodoroState,
  pomodoroDurations,
  type PomodoroMode,
  type PomodoroState,
  type PomodoroStatus,
  type PomodoroTodo,
} from "./pomodoro-logic";

export const pomodoroStorageKey = "portfolio-os-pomodoro";

export function loadPomodoroState(storage: Storage): PomodoroState {
  try {
    const storedValue = storage.getItem(pomodoroStorageKey);

    if (!storedValue) {
      return initialPomodoroState;
    }

    return sanitizePomodoroState(JSON.parse(storedValue));
  } catch {
    return initialPomodoroState;
  }
}

export function savePomodoroState(storage: Storage, state: PomodoroState) {
  storage.setItem(pomodoroStorageKey, JSON.stringify(state));
}

function sanitizePomodoroState(value: unknown): PomodoroState {
  if (!isRecord(value)) {
    return initialPomodoroState;
  }

  const mode = parseMode(value.mode);
  const status = parseStatus(value.status);
  const todos = Array.isArray(value.todos)
    ? value.todos.filter(isTodo)
    : initialPomodoroState.todos;
  const selectedTodoId =
    typeof value.selectedTodoId === "string" &&
    todos.some((todo) => todo.id === value.selectedTodoId && !todo.isDone)
      ? value.selectedTodoId
      : null;
  const remainingSeconds =
    typeof value.remainingSeconds === "number" &&
    Number.isFinite(value.remainingSeconds) &&
    value.remainingSeconds >= 0
      ? Math.floor(value.remainingSeconds)
      : pomodoroDurations[mode];
  const completedFocusSessions =
    typeof value.completedFocusSessions === "number" &&
    Number.isFinite(value.completedFocusSessions) &&
    value.completedFocusSessions >= 0
      ? Math.floor(value.completedFocusSessions)
      : 0;

  return {
    todos,
    selectedTodoId,
    mode,
    status,
    remainingSeconds,
    completedFocusSessions,
  };
}

function parseMode(value: unknown): PomodoroMode {
  return value === "focus" || value === "shortBreak" || value === "longBreak"
    ? value
    : initialPomodoroState.mode;
}

function parseStatus(value: unknown): PomodoroStatus {
  return value === "idle" || value === "running" || value === "paused"
    ? value
    : initialPomodoroState.status;
}

function isTodo(value: unknown): value is PomodoroTodo {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.isDone === "boolean" &&
    typeof value.completedPomodoros === "number" &&
    Number.isFinite(value.completedPomodoros) &&
    value.completedPomodoros >= 0
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
