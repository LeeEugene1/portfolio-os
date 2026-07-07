"use client";

import { useEffect, useReducer, useState } from "react";
import type { FormEvent } from "react";
import {
  formatPomodoroTime,
  getPomodoroModeLabel,
  initialPomodoroState,
  reducePomodoroInput,
  type PomodoroMode,
} from "./pomodoro-logic";
import {
  loadPomodoroState,
  savePomodoroState,
} from "./pomodoro-storage";

const modeOptions: PomodoroMode[] = ["focus", "shortBreak", "longBreak"];
const defaultDocumentTitle = "Portfolio OS";

export function PomodoroApp() {
  const [state, dispatch] = useReducer(reducePomodoroInput, initialPomodoroState);
  const [todoTitle, setTodoTitle] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);
  const selectedTodo = state.todos.find((todo) => todo.id === state.selectedTodoId);
  const canStart = state.mode !== "focus" || Boolean(selectedTodo);
  const primaryActionLabel =
    state.status === "running"
      ? "Pause"
      : state.status === "paused"
        ? "Resume"
        : "Start";

  useEffect(() => {
    dispatch({ type: "hydrate", state: loadPomodoroState(window.localStorage) });
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (!hasLoaded) {
      return;
    }

    savePomodoroState(window.localStorage, state);
  }, [hasLoaded, state]);

  useEffect(() => {
    if (state.status !== "running") {
      return;
    }

    const intervalId = window.setInterval(() => {
      dispatch({ type: "tick" });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [state.status]);

  useEffect(() => {
    if (!hasLoaded) {
      return;
    }

    if (state.status === "idle") {
      document.title = defaultDocumentTitle;
      return;
    }

    document.title = `${formatPomodoroTime(
      state.remainingSeconds,
    )} · ${getPomodoroModeLabel(state.mode)} · ${defaultDocumentTitle}`;

    return () => {
      document.title = defaultDocumentTitle;
    };
  }, [hasLoaded, state.mode, state.remainingSeconds, state.status]);

  function submitTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "addTodo", title: todoTitle });
    setTodoTitle("");
  }

  function togglePrimaryAction() {
    dispatch({ type: state.status === "running" ? "pause" : "start" });
  }

  return (
    <div className="pomodoro-app" aria-label="Pomodoro timer">
      <section className="pomodoro-panel pomodoro-timer-panel">
        <div className="pomodoro-mode-tabs" aria-label="Timer modes">
          {modeOptions.map((mode) => (
            <button
              aria-pressed={state.mode === mode}
              className="pomodoro-mode-tab"
              key={mode}
              onClick={() => dispatch({ type: "switchMode", mode })}
              type="button"
            >
              {getPomodoroModeLabel(mode)}
            </button>
          ))}
        </div>

        <div className="pomodoro-timer" aria-live="polite">
          <span className="pomodoro-current-mode">
            {getPomodoroModeLabel(state.mode)}
          </span>
          <output className="pomodoro-time" aria-label="Remaining time">
            {formatPomodoroTime(state.remainingSeconds)}
          </output>
          <p className="pomodoro-selected-task">
            {selectedTodo ? selectedTodo.title : "Select a todo to start focus"}
          </p>
        </div>

        <div className="pomodoro-controls">
          <button
            className="pomodoro-primary"
            disabled={!canStart}
            onClick={togglePrimaryAction}
            type="button"
          >
            {primaryActionLabel}
          </button>
          <button
            className="pomodoro-secondary"
            onClick={() => dispatch({ type: "reset" })}
            type="button"
          >
            Reset
          </button>
        </div>

        <dl className="pomodoro-stats">
          <div>
            <dt>Focuses</dt>
            <dd>{state.completedFocusSessions}</dd>
          </div>
          <div>
            <dt>Cycle</dt>
            <dd>{(state.completedFocusSessions % 4) + 1}/4</dd>
          </div>
        </dl>
      </section>

      <section className="pomodoro-panel pomodoro-todos-panel">
        <form className="pomodoro-todo-form" onSubmit={submitTodo}>
          <label htmlFor="pomodoro-todo-input">Todo</label>
          <div>
            <input
              id="pomodoro-todo-input"
              onChange={(event) => setTodoTitle(event.target.value)}
              placeholder="What will you focus on?"
              value={todoTitle}
            />
            <button type="submit">Add</button>
          </div>
        </form>

        <ul className="pomodoro-todo-list" aria-label="Pomodoro todos">
          {state.todos.map((todo) => (
            <li
              className="pomodoro-todo-item"
              data-selected={state.selectedTodoId === todo.id}
              key={todo.id}
            >
              <button
                aria-pressed={state.selectedTodoId === todo.id}
                className="pomodoro-todo-select"
                disabled={todo.isDone}
                onClick={() => dispatch({ type: "selectTodo", id: todo.id })}
                type="button"
              >
                <span>{todo.title}</span>
                <small>{todo.completedPomodoros} pomo</small>
              </button>
              <button
                className="pomodoro-todo-done"
                onClick={() => dispatch({ type: "toggleTodo", id: todo.id })}
                type="button"
              >
                {todo.isDone ? "Undo" : "Done"}
              </button>
            </li>
          ))}
        </ul>

        {state.todos.length === 0 ? (
          <p className="pomodoro-empty">Add a todo to start a focus session.</p>
        ) : null}
      </section>
    </div>
  );
}
