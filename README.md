# KanFlow

Fast, offline-first Kanban board built with React, Vite, strict TypeScript, and `@dnd-kit`. Designed with strict separation between headless state/storage logic and presentational UI components, persistent `localStorage` state, schema-validated JSON import/export, and full keyboard operability.

## Features

- **Column & WIP Management:** Default `Backlog`, `In Progress`, `Review`, and `Done` stages with optional per-column WIP limits and visual over-limit indicators computed against unfiltered task counts.
- **Safe Column Deletion:** Deleting a column that still holds tasks prompts via a native modal dialog to either migrate tasks to another column or delete them together.
- **Task CRUD & 5-Second Undo:** Create and edit tasks (title, optional description, priority `low` / `medium` / `high`, up to 3 tags) using native `<dialog>` forms. Deleting a task triggers a 5-second undo toast that restores the card to its original column and index.
- **Pointer & Keyboard Drag-and-Drop:** Powered by `@dnd-kit/core` and `@dnd-kit/sortable` with consistent `order` re-indexing both within a column and across columns—preserving hidden tasks' relative positions when filters are active.
- **Real-Time Search & Priority Filter:** Filter by title or tag alongside priority (`All`, `High`, `Med`, `Low`) without mutating stored task order.
- **JSON Portability:** Export board state to `.json` and import `.json` files validated against a runtime schema parser (`parseImportedBoard`).
- **Offline-First Persistence:** Automatic `localStorage` sync (`kanflow:v1`) with deterministic seed data fallback on first launch or corrupted storage.

## Architecture

```text
src/
├── types/
│   └── kanban.ts            # Core interfaces (Priority, Task, Column, BoardState) & runtime JSON validator
├── store/
│   ├── seedData.ts          # Initial 4-column seed board
│   ├── storage.ts           # localStorage read/write & JSON download helper
│   ├── boardReducer.ts      # Pure reducer for tasks, columns, DnD order, undo & filters
│   └── useBoardStore.ts     # React store hook syncing state to localStorage & 5s undo timer
├── hooks/
│   ├── useFilteredBoard.ts  # Memoized view selector for search, priority, and WIP state
│   └── useKeyboardShortcuts.ts # Global keyboard shortcut listener (N, /, Esc)
├── components/
│   ├── Modal.tsx            # Native <dialog> wrapper with closedby="any" + pointer fallback
│   ├── HeaderBar.tsx        # App bar with search, priority filter, JSON import/export, New task
│   ├── Board.tsx            # DndContext, collision detection, DragOverlay & horizontal rail
│   ├── ColumnLane.tsx       # Droppable lane, SortableContext, WIP badge & empty states
│   ├── TaskCard.tsx         # Sortable card with accessible drag handle, priority badge & actions
│   ├── TaskModal.tsx        # Create/edit task form with tag chips (max 3) & inline validation
│   ├── ColumnModal.tsx      # Create/edit column title and optional WIP limit
│   ├── DeleteColumnModal.tsx# Task migration or discard confirmation dialog
│   └── ToastBar.tsx         # 5s undo toast & import/export status notifications
└── styles/
    ├── tokens.css           # OKLCH paper-and-ink tokens, IBM Plex Sans/Mono, radius & motion
    └── global.css           # Layout, :focus-visible, native dialog containment, scrollbars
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
