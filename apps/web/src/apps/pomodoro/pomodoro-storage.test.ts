import { beforeEach, describe, expect, it } from "vitest";
import {
  initialPomodoroState,
  pomodoroDurations,
  type PomodoroState,
} from "./pomodoro-logic";
import {
  loadPomodoroState,
  pomodoroStorageKey,
  savePomodoroState,
} from "./pomodoro-storage";

describe("pomodoro storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves and restores state", () => {
    const state: PomodoroState = {
      todos: [
        {
          id: "todo-1",
          title: "Refine UI",
          isDone: false,
          completedPomodoros: 2,
        },
      ],
      selectedTodoId: "todo-1",
      mode: "shortBreak",
      status: "paused",
      remainingSeconds: 120,
      completedFocusSessions: 2,
    };

    savePomodoroState(window.localStorage, state);

    expect(loadPomodoroState(window.localStorage)).toEqual(state);
  });

  it("falls back when stored data is invalid", () => {
    window.localStorage.setItem(pomodoroStorageKey, "{");

    expect(loadPomodoroState(window.localStorage)).toEqual(initialPomodoroState);
  });

  it("sanitizes incomplete stored data", () => {
    window.localStorage.setItem(
      pomodoroStorageKey,
      JSON.stringify({
        todos: [],
        selectedTodoId: "missing",
        mode: "unknown",
        status: "unknown",
      }),
    );

    expect(loadPomodoroState(window.localStorage)).toMatchObject({
      todos: [],
      selectedTodoId: null,
      mode: "focus",
      status: "idle",
      remainingSeconds: pomodoroDurations.focus,
    });
  });
});
