import { describe, expect, it } from "vitest";
import {
  formatPomodoroTime,
  initialPomodoroState,
  pomodoroDurations,
  reducePomodoroInput,
  type PomodoroInput,
} from "./pomodoro-logic";

function applyInputs(inputs: PomodoroInput[]) {
  return inputs.reduce(reducePomodoroInput, initialPomodoroState);
}

describe("pomodoro logic", () => {
  it("adds and selects the first todo", () => {
    const state = applyInputs([
      { type: "addTodo", id: "todo-1", title: "Write tests" },
    ]);

    expect(state.todos).toHaveLength(1);
    expect(state.todos[0]).toMatchObject({
      id: "todo-1",
      title: "Write tests",
      completedPomodoros: 0,
      isDone: false,
    });
    expect(state.selectedTodoId).toBe("todo-1");
  });

  it("does not start a focus session without a selected todo", () => {
    const state = applyInputs([{ type: "start" }]);

    expect(state.status).toBe("idle");
    expect(state.remainingSeconds).toBe(pomodoroDurations.focus);
  });

  it("completes a focus session and switches to short break", () => {
    const state = applyInputs([
      { type: "addTodo", id: "todo-1", title: "Build timer" },
      { type: "start" },
      { type: "tick", seconds: pomodoroDurations.focus },
    ]);

    expect(state.status).toBe("idle");
    expect(state.mode).toBe("shortBreak");
    expect(state.remainingSeconds).toBe(pomodoroDurations.shortBreak);
    expect(state.completedFocusSessions).toBe(1);
    expect(state.todos[0].completedPomodoros).toBe(1);
  });

  it("edits a todo title", () => {
    const state = applyInputs([
      { type: "addTodo", id: "todo-1", title: "Draft task" },
      { type: "editTodo", id: "todo-1", title: "Ship task" },
    ]);

    expect(state.todos[0].title).toBe("Ship task");
  });

  it("deletes a selected todo and stops focus", () => {
    const state = applyInputs([
      { type: "addTodo", id: "todo-1", title: "Remove task" },
      { type: "start" },
      { type: "deleteTodo", id: "todo-1" },
    ]);

    expect(state.todos).toHaveLength(0);
    expect(state.selectedTodoId).toBeNull();
    expect(state.status).toBe("idle");
  });

  it("reorders todos", () => {
    const state = applyInputs([
      { type: "addTodo", id: "todo-1", title: "Low priority" },
      { type: "addTodo", id: "todo-2", title: "High priority" },
      { type: "addTodo", id: "todo-3", title: "Middle priority" },
      { type: "reorderTodo", activeId: "todo-2", overId: "todo-1" },
    ]);

    expect(state.todos.map((todo) => todo.id)).toEqual([
      "todo-2",
      "todo-1",
      "todo-3",
    ]);
  });

  it("switches to long break after four focus sessions", () => {
    const inputs: PomodoroInput[] = [
      { type: "addTodo", id: "todo-1", title: "Deep work" },
    ];

    for (let index = 0; index < 4; index += 1) {
      inputs.push(
        { type: "switchMode", mode: "focus" },
        { type: "start" },
        { type: "tick", seconds: pomodoroDurations.focus },
      );
    }

    const state = applyInputs(inputs);

    expect(state.mode).toBe("longBreak");
    expect(state.remainingSeconds).toBe(pomodoroDurations.longBreak);
    expect(state.completedFocusSessions).toBe(4);
    expect(state.todos[0].completedPomodoros).toBe(4);
  });

  it("formats remaining time", () => {
    expect(formatPomodoroTime(25 * 60)).toBe("25:00");
    expect(formatPomodoroTime(61)).toBe("01:01");
    expect(formatPomodoroTime(-1)).toBe("00:00");
  });
});
