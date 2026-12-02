# KanFlow

Fast, offline-first Kanban board built with React, Vite, strict TypeScript, and `@dnd-kit`. Designed with strict separation between headless state/storage logic and presentational UI components, persistent `localStorage` state, schema-validated JSON import/export, and full keyboard operability.

## Features

- **Column & WIP Management:** Default `Backlog`, `In Progress`, `Review`, and `Done` stages with optional per-column WIP limits and visual over-limit indicators computed against unfiltered task counts.
- **Safe Column Deletion:** Deleting a column that still holds tasks prompts via a native modal dialog to either migrate tasks to another column or delete them together.
- **Task CRUD & 5-Second Undo:** Create and edit tasks (title, optional description, optional due date, priority `low` / `medium` / `high`, up to 3 tags) using native `<dialog>` forms. Deleting a task triggers a 5-second undo toast that restores the card to its original column and index.
- **Unified Data Menu & Auto-Detected Import:** One **Data** dropdown in the header combines **Import** (with automatic `.json` board backup vs. `.ics` LMS calendar detection) and **Export** (`.json`).
- **Offline LMS Calendar Import (`.ics`):** Import Telkom University LMS (Moodle) `.ics` calendar exports directly in the browser without any backend or credentials—complete with deadline filtering, `UID`-based deduplication, auto-priority thresholds, and live preview before importing.
- **Pointer & Keyboard Drag-and-Drop:** Powered by `@dnd-kit/core` and `@dnd-kit/sortable` with consistent `order` re-indexing both within a column and across columns—preserving hidden tasks' relative positions when filters are active.
- **Real-Time Search & Priority Filter:** Filter by title or tag alongside priority (`All`, `High`, `Med`, `Low`) without mutating stored task order.
- **JSON Portability:** Export board state to `.json` via **Data → Export** and import `.json` files via **Data → Import**, validated against a runtime schema parser (`parseImportedBoard`).
- **Offline-First Persistence:** Automatic `localStorage` sync (`kanflow:v1`) with deterministic seed data fallback on first launch or corrupted storage.

## Architecture

```text
src/
├── types/
│   └── kanban.ts            # Core interfaces (Priority, Task, Column, BoardState) & runtime JSON validator
├── utils/
│   └── icsParser.ts         # Zero-dependency RFC 5545 .ics parser, auto-priority & UID diff summary
├── store/
│   ├── seedData.ts          # Initial 4-column seed board
│   ├── storage.ts           # localStorage read/write, LMS settings persistence & JSON download helper
│   ├── boardReducer.ts      # Pure reducer for tasks, columns, DnD order, LMS import, undo & filters
│   └── useBoardStore.ts     # React store hook syncing state to localStorage & 5s undo timer
├── hooks/
│   ├── useFilteredBoard.ts  # Memoized view selector for search, priority, and WIP state
│   └── useKeyboardShortcuts.ts # Global keyboard shortcut listener (N, /, Esc)
├── components/
│   ├── Modal.tsx            # Native <dialog> wrapper with closedby="any" + pointer fallback
│   ├── HeaderBar.tsx        # App bar with search, priority filter, unified Data (Import/Export) menu, New task
│   ├── Board.tsx            # DndContext, collision detection, DragOverlay & horizontal rail
│   ├── ColumnLane.tsx       # Droppable lane, SortableContext, WIP badge & empty states
│   ├── TaskCard.tsx         # Sortable card with accessible drag handle, priority/due badges & actions
│   ├── TaskModal.tsx        # Create/edit task form with due date, tag chips (max 3) & inline validation
│   ├── LmsImportModal.tsx   # Offline .ics dropzone, persisted import settings & live task preview
│   ├── ColumnModal.tsx      # Create/edit column title and optional WIP limit
│   ├── DeleteColumnModal.tsx# Task migration or discard confirmation dialog
│   └── ToastBar.tsx         # 5s undo toast & import/export status notifications
└── styles/
    ├── tokens.css           # OKLCH paper-and-ink tokens, IBM Plex Sans/Mono, radius & motion
    └── global.css           # Layout, :focus-visible, native dialog containment, scrollbars

## Offline LMS Calendar Import (`.ics`)

KanFlow supports importing assignment and quiz deadlines exported from Telkom University LMS (Moodle) completely offline:

1. In Moodle / Telkom University LMS, open **Calendar → Export calendar → Export (.ics)** to download your `.ics` file.
2. Click **Data → Import** in KanFlow's header bar and select the `.ics` file (KanFlow automatically detects `.ics` vs. `.json` and opens the LMS import modal with your file pre-loaded—you can also click or drop a different `.ics` file in the modal's dropzone).
3. Configure persisted import rules (saved in `localStorage` under `kanflow:lms-settings:v1`):
   - **Target column:** Destination column for newly imported tasks.
   - **Skip past deadlines:** Exclude events whose deadline has already passed.
   - **Time window:** Limit imports to the next `14`, `30`, `60` days, or `All upcoming`.
   - **Auto-priority by deadline:** Automatically assign `High` (`<= N` days), `Med` (`<= N` days), or `Low` based on remaining time until `dueDate`.
4. Review the live preview (`new`, `updates`, and `filtered` counts) and click **Import**.

### Deduplication, Due Dates & Tags

- **UID Deduplication:** Each parsed `VEVENT` preserves its iCalendar `UID` in `task.externalId` (with `source: 'lms'`). Re-importing an updated `.ics` file updates matching existing tasks' title, description, due date, priority, and tags in place while keeping their current column and manual placement.
- **Course Tags:** `CATEGORIES` values are normalized into a course tag alongside `#lms` (respecting the 3-tag limit).
- **Due Date Badges:** Cards with a `dueDate` show a compact `IBM Plex Mono` (`tabular-nums`) badge indicating `Overdue · <date>` (danger styling) or `Due <date>` (highlighted within 48 hours). You can also set or edit due dates on any task via the task modal.
```

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `N` | Open the **New task** modal (when not typing in an input) |
| `/` | Focus the search input |
| `Esc` | Close active modal, or clear & blur the search input |
| `Space` / `Enter` | Pick up or drop a focused task drag handle (`@dnd-kit` keyboard sensor) |
| `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | Move a picked-up task within or across columns |

## Local Development

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Type-check in strict mode
npx tsc --noEmit

# Lint with oxlint
npm run lint

# Build production bundle
npm run build
```
