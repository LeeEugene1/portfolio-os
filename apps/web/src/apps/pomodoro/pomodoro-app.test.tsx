import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PomodoroApp } from "./pomodoro-app";
import { pomodoroStorageKey } from "./pomodoro-storage";

describe("PomodoroApp", () => {
  beforeEach(() => {
    document.title = "Portfolio OS";
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("adds and selects a todo before starting focus", () => {
    render(<PomodoroApp />);

    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Todo"), {
      target: { value: "Implement pomodoro" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    const list = screen.getByRole("list", { name: "Pomodoro todos" });

    expect(within(list).getByText("Implement pomodoro")).toBeInTheDocument();
    expect(within(list).getByText("0 pomo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).not.toBeDisabled();
  });

  it("edits and deletes todos", () => {
    render(<PomodoroApp />);

    fireEvent.change(screen.getByLabelText("Todo"), {
      target: { value: "Draft task" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Edit Draft task"), {
      target: { value: "Updated task" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getAllByText("Updated task")).toHaveLength(2);
    expect(screen.queryByText("Draft task")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("Updated task")).not.toBeInTheDocument();
    expect(screen.getByText("Add a todo to start a focus session.")).toBeInTheDocument();
  });

  it("shows todo based progress stats", () => {
    render(<PomodoroApp />);

    for (const title of ["First task", "Second task"]) {
      fireEvent.change(screen.getByLabelText("Todo"), {
        target: { value: title },
      });
      fireEvent.click(screen.getByRole("button", { name: "Add" }));
    }

    const secondTaskItem = screen.getByText("Second task").closest("li");

    expect(screen.getByText("Todos")).toBeInTheDocument();
    expect(screen.getByText("0/2")).toBeInTheDocument();

    fireEvent.click(
      within(secondTaskItem as HTMLElement).getByRole("button", { name: "Done" }),
    );

    expect(screen.getByText("1/2")).toBeInTheDocument();
  });

  it("increments the selected todo count when focus finishes", () => {
    vi.useFakeTimers();
    render(<PomodoroApp />);

    fireEvent.change(screen.getByLabelText("Todo"), {
      target: { value: "Ship feature" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    act(() => {
      vi.advanceTimersByTime(25 * 60 * 1000);
    });

    expect(screen.getByLabelText("Remaining time")).toHaveTextContent("05:00");
    expect(screen.getByText("1 pomo")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Short break" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the active timer in the browser tab title", () => {
    vi.useFakeTimers();
    render(<PomodoroApp />);

    fireEvent.change(screen.getByLabelText("Todo"), {
      target: { value: "Update tab title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(document.title).toBe("25:00 · Focus · Portfolio OS");

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(document.title).toBe("24:59 · Focus · Portfolio OS");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(document.title).toBe("Portfolio OS");
  });

  it("restores todos from localStorage", () => {
    window.localStorage.setItem(
      pomodoroStorageKey,
      JSON.stringify({
        todos: [
          {
            id: "todo-1",
            title: "Restore this",
            isDone: false,
            completedPomodoros: 1,
          },
        ],
        selectedTodoId: "todo-1",
        mode: "focus",
        status: "idle",
        remainingSeconds: 1200,
        completedFocusSessions: 1,
      }),
    );

    render(<PomodoroApp />);

    const list = screen.getByRole("list", { name: "Pomodoro todos" });

    expect(within(list).getByText("Restore this")).toBeInTheDocument();
    expect(within(list).getByText("1 pomo")).toBeInTheDocument();
    expect(screen.getByLabelText("Remaining time")).toHaveTextContent("20:00");
  });
});
