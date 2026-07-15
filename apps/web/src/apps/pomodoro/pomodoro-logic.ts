export type PomodoroMode = "focus" | "shortBreak" | "longBreak";

export type PomodoroStatus = "idle" | "running" | "paused";

export type PomodoroTodo = {
  id: string;
  title: string;
  isDone: boolean;
  completedPomodoros: number;
};

export type PomodoroState = {
  todos: PomodoroTodo[];
  selectedTodoId: string | null;
  mode: PomodoroMode;
  status: PomodoroStatus;
  remainingSeconds: number;
  completedFocusSessions: number;
};

export type PomodoroInput =
  | { type: "hydrate"; state: PomodoroState }
  | { type: "addTodo"; title: string; id?: string }
  | { type: "editTodo"; id: string; title: string }
  | { type: "reorderTodo"; activeId: string; overId: string }
  | { type: "selectTodo"; id: string }
  | { type: "toggleTodo"; id: string }
  | { type: "deleteTodo"; id: string }
  | { type: "start" }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "switchMode"; mode: PomodoroMode }
  | { type: "tick"; seconds?: number };

export const pomodoroDurations: Record<PomodoroMode, number> = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export const initialPomodoroState: PomodoroState = {
  todos: [],
  selectedTodoId: null,
  mode: "focus",
  status: "idle",
  remainingSeconds: pomodoroDurations.focus,
  completedFocusSessions: 0,
};

export function formatPomodoroTime(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

export function getPomodoroModeLabel(mode: PomodoroMode) {
  switch (mode) {
    case "focus":
      return "Focus";
    case "shortBreak":
      return "Short break";
    case "longBreak":
      return "Long break";
  }
}

export function createPomodoroTodo(title: string, id = createTodoId()): PomodoroTodo {
  return {
    id,
    title: title.trim(),
    isDone: false,
    completedPomodoros: 0,
  };
}

export function reducePomodoroInput(
  state: PomodoroState,
  input: PomodoroInput,
): PomodoroState {
  switch (input.type) {
    case "hydrate": {
      return input.state;
    }
    case "addTodo": {
      const title = input.title.trim();

      if (!title) {
        return state;
      }

      const todo = createPomodoroTodo(title, input.id);

      return {
        ...state,
        todos: [...state.todos, todo],
        selectedTodoId: state.selectedTodoId ?? todo.id,
      };
    }
    case "selectTodo": {
      if (!state.todos.some((todo) => todo.id === input.id && !todo.isDone)) {
        return state;
      }

      return {
        ...state,
        selectedTodoId: input.id,
      };
    }
    case "editTodo": {
      const title = input.title.trim();

      if (!title) {
        return state;
      }

      return {
        ...state,
        todos: state.todos.map((todo) =>
          todo.id === input.id ? { ...todo, title } : todo,
        ),
      };
    }
    case "reorderTodo": {
      const activeIndex = state.todos.findIndex(
        (todo) => todo.id === input.activeId,
      );
      const overIndex = state.todos.findIndex((todo) => todo.id === input.overId);

      if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
        return state;
      }

      const todos = [...state.todos];
      const [activeTodo] = todos.splice(activeIndex, 1);

      todos.splice(overIndex, 0, activeTodo);

      return {
        ...state,
        todos,
      };
    }
    case "toggleTodo": {
      const todos = state.todos.map((todo) =>
        todo.id === input.id ? { ...todo, isDone: !todo.isDone } : todo,
      );
      const toggledTodo = todos.find((todo) => todo.id === input.id);
      const shouldClearSelection = toggledTodo?.isDone && state.selectedTodoId === input.id;

      return {
        ...state,
        todos,
        selectedTodoId: shouldClearSelection ? null : state.selectedTodoId,
        status: shouldClearSelection ? "idle" : state.status,
      };
    }
    case "deleteTodo": {
      const shouldClearSelection = state.selectedTodoId === input.id;

      return {
        ...state,
        todos: state.todos.filter((todo) => todo.id !== input.id),
        selectedTodoId: shouldClearSelection ? null : state.selectedTodoId,
        status: shouldClearSelection ? "idle" : state.status,
      };
    }
    case "start": {
      if (state.mode === "focus" && !state.selectedTodoId) {
        return state;
      }

      return {
        ...state,
        status: "running",
      };
    }
    case "pause": {
      if (state.status !== "running") {
        return state;
      }

      return {
        ...state,
        status: "paused",
      };
    }
    case "reset": {
      return {
        ...state,
        status: "idle",
        remainingSeconds: pomodoroDurations[state.mode],
      };
    }
    case "switchMode": {
      return {
        ...state,
        mode: input.mode,
        status: "idle",
        remainingSeconds: pomodoroDurations[input.mode],
      };
    }
    case "tick": {
      if (state.status !== "running") {
        return state;
      }

      const seconds = input.seconds ?? 1;
      const nextRemainingSeconds = Math.max(0, state.remainingSeconds - seconds);

      if (nextRemainingSeconds > 0) {
        return {
          ...state,
          remainingSeconds: nextRemainingSeconds,
        };
      }

      return completeCurrentMode(state);
    }
  }
}

function completeCurrentMode(state: PomodoroState): PomodoroState {
  if (state.mode !== "focus") {
    return {
      ...state,
      mode: "focus",
      status: "idle",
      remainingSeconds: pomodoroDurations.focus,
    };
  }

  const completedFocusSessions = state.completedFocusSessions + 1;
  const nextMode: PomodoroMode =
    completedFocusSessions % 4 === 0 ? "longBreak" : "shortBreak";

  return {
    ...state,
    todos: state.todos.map((todo) =>
      todo.id === state.selectedTodoId
        ? { ...todo, completedPomodoros: todo.completedPomodoros + 1 }
        : todo,
    ),
    mode: nextMode,
    status: "idle",
    remainingSeconds: pomodoroDurations[nextMode],
    completedFocusSessions,
  };
}

function createTodoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `todo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
