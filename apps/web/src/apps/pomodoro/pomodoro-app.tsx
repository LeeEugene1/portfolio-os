"use client";

import {
  DndContext,
  PointerSensor,
  type DragEndEvent,
  type DragOverEvent,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Check, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import { createPortal } from "react-dom";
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
const todoActionMenuWidth = 180;
const todoActionMenuGap = 8;

type TodoActionMenu = {
  todoId: string;
  top: number;
  left: number;
  placement: "above" | "below";
};

type DropIndicator = {
  todoId: string;
  position: "before" | "after";
};

export function PomodoroApp() {
  const [state, dispatch] = useReducer(reducePomodoroInput, initialPomodoroState);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingTodoTitle, setEditingTodoTitle] = useState("");
  const [openActionsMenu, setOpenActionsMenu] =
    useState<TodoActionMenu | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const actionTriggerRef = useRef<HTMLButtonElement | null>(null);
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

  useEffect(() => {
    if (!openActionsMenu) {
      return;
    }

    function closeActionsOnOutsidePointerDown(event: PointerEvent) {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (
        actionMenuRef.current?.contains(target) ||
        actionTriggerRef.current?.contains(target)
      ) {
        return;
      }

      setOpenActionsMenu(null);
    }

    document.addEventListener("pointerdown", closeActionsOnOutsidePointerDown);

    return () =>
      document.removeEventListener(
        "pointerdown",
        closeActionsOnOutsidePointerDown,
      );
  }, [openActionsMenu]);

  function submitTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "addTodo", title: todoTitle });
    setTodoTitle("");
  }

  function startEditingTodo(todoId: string, title: string) {
    setEditingTodoId(todoId);
    setEditingTodoTitle(title);
    setOpenActionsMenu(null);
  }

  function cancelEditingTodo() {
    setEditingTodoId(null);
    setEditingTodoTitle("");
  }

  function commitEditedTodo() {
    if (!editingTodoId || !editingTodoTitle.trim()) {
      cancelEditingTodo();
      return;
    }

    dispatch({
      type: "editTodo",
      id: editingTodoId,
      title: editingTodoTitle,
    });
    cancelEditingTodo();
  }

  function submitEditedTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    commitEditedTodo();
  }

  function toggleTodoActions(todoId: string, trigger: HTMLButtonElement) {
    const triggerRect = trigger.getBoundingClientRect();
    const hasRoomBelow =
      triggerRect.bottom + 180 <= window.innerHeight - todoActionMenuGap;
    const placement = hasRoomBelow ? "below" : "above";
    const left = Math.max(
      todoActionMenuGap,
      Math.min(
        triggerRect.right - todoActionMenuWidth,
        window.innerWidth - todoActionMenuWidth - todoActionMenuGap,
      ),
    );
    const top = placement === "below" ? triggerRect.bottom : triggerRect.top;

    actionTriggerRef.current = trigger;
    setOpenActionsMenu((currentMenu) => {
      if (currentMenu?.todoId === todoId) {
        return null;
      }

      return {
        todoId,
        top,
        left,
        placement,
      };
    });
  }

  function togglePrimaryAction() {
    dispatch({ type: state.status === "running" ? "pause" : "start" });
  }

  function handleTodoDragOver(event: DragOverEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    if (!overId || activeId === overId) {
      setDropIndicator(null);
      return;
    }

    const activeIndex = state.todos.findIndex((todo) => todo.id === activeId);
    const overIndex = state.todos.findIndex((todo) => todo.id === overId);

    if (activeIndex === -1 || overIndex === -1) {
      setDropIndicator(null);
      return;
    }

    setDropIndicator({
      todoId: overId,
      position: activeIndex < overIndex ? "after" : "before",
    });
  }

  function handleTodoDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    setDropIndicator(null);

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

        <DndContext
          sensors={sensors}
          onDragStart={() => setOpenActionsMenu(null)}
          onDragCancel={() => setDropIndicator(null)}
          onDragOver={handleTodoDragOver}
          onDragEnd={handleTodoDragEnd}
        >
          <ul className="pomodoro-todo-list" aria-label="Pomodoro todos">
            {state.todos.map((todo) => (
              <PomodoroTodoItem
                editingTodoId={editingTodoId}
                editingTodoTitle={editingTodoTitle}
                isSelected={state.selectedTodoId === todo.id}
                isActionsOpen={openActionsMenu?.todoId === todo.id}
                key={todo.id}
                actionMenuRef={actionMenuRef}
                dropPosition={
                  dropIndicator?.todoId === todo.id
                    ? dropIndicator.position
                    : null
                }
                onCancelEdit={cancelEditingTodo}
                onCommitEdit={commitEditedTodo}
                onDelete={(id) => {
                  if (editingTodoId === id) {
                    cancelEditingTodo();
                  }

                  dispatch({ type: "deleteTodo", id });
                  setOpenActionsMenu(null);
                }}
                onEditTitleChange={setEditingTodoTitle}
                onSelect={(id) => dispatch({ type: "selectTodo", id })}
                onStartEdit={startEditingTodo}
                onSubmitEdit={submitEditedTodo}
                onToggleActions={toggleTodoActions}
                onToggleDone={(id) => {
                  dispatch({ type: "toggleTodo", id });
                  setOpenActionsMenu(null);
                }}
                actionMenuPosition={
                  openActionsMenu?.todoId === todo.id ? openActionsMenu : null
                }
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
  actionMenuPosition,
  actionMenuRef,
  dropPosition,
  isActionsOpen,
  isSelected,
  onCancelEdit,
  onCommitEdit,
  onDelete,
  onEditTitleChange,
  onSelect,
  onStartEdit,
  onSubmitEdit,
  onToggleActions,
  onToggleDone,
  todo,
}: {
  editingTodoId: string | null;
  editingTodoTitle: string;
  actionMenuPosition: TodoActionMenu | null;
  actionMenuRef: RefObject<HTMLDivElement | null>;
  dropPosition: DropIndicator["position"] | null;
  isActionsOpen: boolean;
  isSelected: boolean;
  onCancelEdit: () => void;
  onCommitEdit: () => void;
  onDelete: (id: string) => void;
  onEditTitleChange: (title: string) => void;
  onSelect: (id: string) => void;
  onStartEdit: (todoId: string, title: string) => void;
  onSubmitEdit: (event: FormEvent<HTMLFormElement>) => void;
  onToggleActions: (id: string, trigger: HTMLButtonElement) => void;
  onToggleDone: (id: string) => void;
  todo: PomodoroTodo;
}) {
  const isEditing = editingTodoId === todo.id;
  const {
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
      data-drop-position={dropPosition ?? undefined}
      data-over={isOver}
      data-selected={isSelected}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform) }}
    >
      {isEditing ? (
        <form className="pomodoro-todo-edit-form" onSubmit={onSubmitEdit}>
          <input
            aria-label={`Edit ${todo.title}`}
            autoFocus
            onBlur={onCommitEdit}
            onChange={(event) => onEditTitleChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                onCancelEdit();
              }
            }}
            value={editingTodoTitle}
          />
        </form>
      ) : (
        <>
          <button
            aria-disabled={todo.isDone}
            aria-pressed={isSelected}
            className="pomodoro-todo-select"
            onClick={() => {
              if (!todo.isDone) {
                onSelect(todo.id);
              }
            }}
            type="button"
            {...listeners}
          >
            <span>{todo.title}</span>
            <small>{todo.completedPomodoros} pomo</small>
          </button>
          <div className="pomodoro-todo-menu">
            <button
              aria-expanded={isActionsOpen}
              aria-label={`Open actions for ${todo.title}`}
              className="pomodoro-todo-more"
              onClick={(event) =>
                onToggleActions(todo.id, event.currentTarget)
              }
              type="button"
            >
              <MoreHorizontal size={18} strokeWidth={2.2} />
            </button>
          </div>
          {isActionsOpen && actionMenuPosition
            ? createPortal(
                <div
                  className="pomodoro-todo-actions"
                  aria-label={`Actions for ${todo.title}`}
                  ref={actionMenuRef}
                  style={{
                    left: actionMenuPosition.left,
                    top: actionMenuPosition.top,
                    transform:
                      actionMenuPosition.placement === "above"
                        ? "translateY(-100%)"
                        : undefined,
                    width: todoActionMenuWidth,
                  }}
                >
              <button
                className="pomodoro-todo-done"
                aria-label={`Edit ${todo.title}`}
                onClick={() => onStartEdit(todo.id, todo.title)}
                type="button"
              >
                <Pencil size={16} strokeWidth={2.1} />
                <span>Edit</span>
              </button>
              <button
                className="pomodoro-todo-done"
                aria-label={`${todo.isDone ? "Undo" : "Done"} ${todo.title}`}
                onClick={() => onToggleDone(todo.id)}
                type="button"
              >
                <Check size={16} strokeWidth={2.1} />
                <span>{todo.isDone ? "Undo" : "Done"}</span>
              </button>
              <button
                className="pomodoro-todo-done"
                aria-label={`Delete ${todo.title}`}
                onClick={() => onDelete(todo.id)}
                type="button"
              >
                <Trash2 size={16} strokeWidth={2.1} />
                <span>Delete</span>
              </button>
                </div>,
                document.body,
              )
            : null}
        </>
      )}
    </li>
  );
}
