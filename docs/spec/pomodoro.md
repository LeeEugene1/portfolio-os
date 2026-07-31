# Pomodoro Spec

## Purpose

Pomodoro is a desktop app inside Portfolio OS for focusing on a selected todo with a Pomodoro timer. It combines timer modes, local todo management, todo priority ordering, and lightweight progress tracking.

## App Entry

- The app is opened from the desktop icon labeled `Pomodoro`.
- The app window title is `Pomodoro`.
- The app content exposes the accessible label `Pomodoro timer`.

## Timer Modes

- Supported modes:
  - `Focus`: 25 minutes.
  - `Short break`: 5 minutes.
  - `Long break`: 15 minutes.
- The timer starts in `Focus` mode.
- Switching modes resets the timer for that mode and sets the timer status to idle.
- Starting a focus session requires a selected, not-done todo.
- Break modes can start without a selected todo.
- While running, the primary action is `Pause`.
- While paused, the primary action is `Resume`.
- While idle, the primary action is `Start`.
- `Reset` stops the timer and resets remaining time for the current mode.

## Focus Completion

- Completing a focus session increments `completedFocusSessions`.
- Completing a focus session increments the selected todo's `completedPomodoros`.
- After a focus session:
  - The next mode is `Short break` by default.
  - Every fourth completed focus session switches to `Long break`.
- Completing a break returns the timer to `Focus`.

## Todo Data

Each todo has:

- `id`: stable identifier.
- `title`: trimmed non-empty text.
- `isDone`: completion state.
- `completedPomodoros`: number of completed focus sessions for that todo.

Todo state is saved to `localStorage` under `portfolio-os-pomodoro`.

## Todo List Display

- The todo list shows all todos.
- There is no todo count limit.
- Todo order represents priority, from highest priority at the top to lowest priority at the bottom.
- Each todo row has exactly two primary visible controls in normal mode:
  - Todo title area, including title and completed pomodoro count.
  - `...` action button.
- The separate left drag handle is not used.

## Todo Selection

- Clicking the todo title area selects that todo for focus.
- Done todos cannot be selected as the active focus todo.
- Done todos remain draggable so their priority/order can still be adjusted.
- The selected todo title area has a focused visual state.

## Todo Actions Menu

- Clicking the `...` action button opens a floating vertical menu.
- The actions menu is rendered outside the todo/window clipping area and may extend beyond the todo panel.
- The menu is positioned to the right of the todo row.
- Only one todo actions menu can be open at a time.
- Clicking outside the menu and its trigger closes the menu.
- Starting a drag closes any open actions menu.
- Choosing an action closes the menu when the action leaves normal mode.

Menu actions:

- `Edit`: pencil icon plus text label.
- `Done` or `Undo`: check icon plus text label.
- `Delete`: trash icon plus text label.

## Edit Mode

- Choosing `Edit` switches the todo row into edit mode.
- Edit mode displays only an input field.
- `Save` and `Cancel` buttons are not shown.
- The input is focused automatically.
- Pressing `Enter` saves the trimmed title and exits edit mode.
- Clicking elsewhere blurs the input, saves the trimmed title, and exits edit mode.
- Pressing `Escape` cancels editing and exits edit mode.
- If the edited title is empty, editing exits without changing the todo title.

## Done And Delete

- `Done` toggles a todo into done state.
- `Undo` toggles a done todo back to active state.
- Marking the selected todo as done clears the selected todo and stops the timer.
- Deleting the selected todo clears the selected todo and stops the timer.

## Drag And Drop Priority

- Dragging is performed from the todo title area.
- Dragging the `...` action button does not start todo reordering.
- Drag starts after a small movement threshold to avoid accidental drag from click/tap.
- Todo order is updated after dropping over another todo.
- Dragging closes any open actions menu.

Drag visual feedback:

- The actual dragged todo is visually emphasized.
- The todo currently being passed over must not be shown as a bold/outlined selected card.
- The expected drop position is shown with an insertion line:
  - A line above the target todo means the dragged todo will be placed before it.
  - A line below the target todo means the dragged todo will be placed after it.

## Responsive Behavior

- On desktop-width windows, the actions menu floats to the side of the todo row.
- On narrow/mobile layouts, the actions menu stays within the viewport instead of forcing horizontal overflow.
- Text must wrap within todo title areas without overlapping the `...` button.
- Todo list should not create its own internal scrollbar during normal drag/menu interaction; the window body owns scrolling.

## Non-Goals

- No backend, database, or authentication-backed todo sync.
- No Flutter WebView shell changes.
- No changes to Pomodoro duration policy.
- No OS window system redesign.
