"use client";

import {
  DndContext,
  PointerSensor,
  type DragEndEvent,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useEffect, useReducer, useState } from "react";
import type { FormEvent } from "react";
import {
  formatPomodoroTime,
  getPomodoroModeLabel,
  initialPomodoroState,
  reducePomodoroInput,
  type PomodoroMode,
  type PomodoroTodo,
} from "./pomodoro-logic";
import {
  loadPomodoroState,
  savePomodoroState,
} from "./pomodoro-storage";

const modeOptions: PomodoroMode[] = ["focus", "shortBreak", "longBreak"];
const defaultDocumentTitle = "Portfolio OS";

export function PomodoroApp() {
  const [state, dispatch] = useReducer(reducePomodoroInput, initialPomodoroState);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingTodoTitle, setEditingTodoTitle] = useState("");
  const [todoTitle, setTodoTitle] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);
  const selectedTodo = state.todos.find((todo) => todo.id === state.selectedTodoId);
  const doneTodoCount = state.todos.filter((todo) => todo.isDone).length;
  const canStart = state.mode !== "focus" || Boolean(selectedTodo);
  const primaryActionLabel =
    state.status === "running"
      ? "Pause"
      : state.status === "paused"
        ? "Resume"
        : "Start";
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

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

  function startEditingTodo(todoId: string, title: string) {
    setEditingTodoId(todoId);
    setEditingTodoTitle(title);
  }

  function cancelEditingTodo() {
    setEditingTodoId(null);
    setEditingTodoTitle("");
  }

  function submitEditedTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingTodoId || !editingTodoTitle.trim()) {
      return;
    }

    dispatch({
      type: "editTodo",
      id: editingTodoId,
      title: editingTodoTitle,
    });
    cancelEditingTodo();
  }

  function togglePrimaryAction() {
    dispatch({ type: state.status === "running" ? "pause" : "start" });
  }

  function handleTodoDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    if (!overId || activeId === overId) {
      return;
    }

    dispatch({ type: "reorderTodo", activeId, overId });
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
            <dt>Done</dt>
            <dd>{doneTodoCount}</dd>
          </div>
          <div>
            <dt>Todos</dt>
            <dd>
              {doneTodoCount}/{state.todos.length}
            </dd>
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

        <DndContext sensors={sensors} onDragEnd={handleTodoDragEnd}>
          <ul className="pomodoro-todo-list" aria-label="Pomodoro todos">
            {state.todos.map((todo) => (
              <PomodoroTodoItem
                editingTodoId={editingTodoId}
                editingTodoTitle={editingTodoTitle}
                isSelected={state.selectedTodoId === todo.id}
                key={todo.id}
                onCancelEdit={cancelEditingTodo}
                onDelete={(id) => {
                  if (editingTodoId === id) {
                    cancelEditingTodo();
                  }

                  dispatch({ type: "deleteTodo", id });
                }}
                onEditTitleChange={setEditingTodoTitle}
                onSelect={(id) => dispatch({ type: "selectTodo", id })}
                onStartEdit={startEditingTodo}
                onSubmitEdit={submitEditedTodo}
                onToggleDone={(id) => dispatch({ type: "toggleTodo", id })}
                todo={todo}
              />
            ))}
          </ul>
        </DndContext>

        {state.todos.length === 0 ? (
          <p className="pomodoro-empty">Add a todo to start a focus session.</p>
        ) : null}
      </section>
    </div>
  );
}

function PomodoroTodoItem({
  editingTodoId,
  editingTodoTitle,
  isSelected,
  onCancelEdit,
  onDelete,
  onEditTitleChange,
  onSelect,
  onStartEdit,
  onSubmitEdit,
  onToggleDone,
  todo,
}: {
  editingTodoId: string | null;
  editingTodoTitle: string;
  isSelected: boolean;
  onCancelEdit: () => void;
  onDelete: (id: string) => void;
  onEditTitleChange: (title: string) => void;
  onSelect: (id: string) => void;
  onStartEdit: (todoId: string, title: string) => void;
  onSubmitEdit: (event: FormEvent<HTMLFormElement>) => void;
  onToggleDone: (id: string) => void;
  todo: PomodoroTodo;
}) {
  const isEditing = editingTodoId === todo.id;
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef: setDraggableNodeRef,
    transform,
  } = useDraggable({ id: todo.id, disabled: isEditing });
  const { isOver, setNodeRef: setDroppableNodeRef } = useDroppable({
    id: todo.id,
  });

  function setNodeRef(node: HTMLLIElement | null) {
    setDraggableNodeRef(node);
    setDroppableNodeRef(node);
  }

  return (
    <li
      className="pomodoro-todo-item"
      data-dragging={isDragging}
      data-over={isOver}
      data-selected={isSelected}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform) }}
    >
      <button
        aria-label={`Reorder ${todo.title}`}
        className="pomodoro-todo-drag-handle"
        disabled={isEditing}
        type="button"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={17} strokeWidth={2} />
      </button>
      {isEditing ? (
        <form className="pomodoro-todo-edit-form" onSubmit={onSubmitEdit}>
          <input
            aria-label={`Edit ${todo.title}`}
            onChange={(event) => onEditTitleChange(event.target.value)}
            value={editingTodoTitle}
          />
          <div className="pomodoro-todo-actions">
            <button
              className="pomodoro-todo-done"
              disabled={!editingTodoTitle.trim()}
              type="submit"
            >
              Save
            </button>
            <button
              className="pomodoro-todo-done"
              onClick={onCancelEdit}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <button
            aria-pressed={isSelected}
            className="pomodoro-todo-select"
            disabled={todo.isDone}
            onClick={() => onSelect(todo.id)}
            type="button"
          >
            <span>{todo.title}</span>
            <small>{todo.completedPomodoros} pomo</small>
          </button>
          <div className="pomodoro-todo-actions">
            <button
              className="pomodoro-todo-done"
              onClick={() => onStartEdit(todo.id, todo.title)}
              type="button"
            >
              Edit
            </button>
            <button
              className="pomodoro-todo-done"
              onClick={() => onToggleDone(todo.id)}
              type="button"
            >
              {todo.isDone ? "Undo" : "Done"}
            </button>
            <button
              className="pomodoro-todo-done"
              onClick={() => onDelete(todo.id)}
              type="button"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}
