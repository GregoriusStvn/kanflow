# KanFlow

A fast, offline-first Kanban board built with React 19, TypeScript, and `@dnd-kit`. Designed with a tactile paper-and-ink OKLCH workbench aesthetic and strict separation between headless state/storage logic and presentational UI—zero accounts, zero servers, and instant client-side filtering.

[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-SPA-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![dnd-kit](https://img.shields.io/badge/dnd--kit-Sortable-111827?style=flat-square)](https://dndkit.com/)
[![MIT License](https://img.shields.io/badge/License-MIT-22C55E?style=flat-square)](LICENSE)

---

## Screenshots

### Desktop — Board Overview

![KanFlow Board Overview](docs/screenshots/board-overview.png)

### Desktop — Task Detail Modal

![KanFlow Task Detail Modal](docs/screenshots/task-detail-modal.png)

### Desktop — Unified Data Menu (Import & Export)

![KanFlow Unified Data Menu](docs/screenshots/data-dropdown.png)

---

## Features

- **Column & Soft WIP Management** — Starts with 4 empty default stages (`Backlog`, `In Progress`, `Review`, `Done`), supports adding/renaming/deleting columns with safe task migration when deleting non-empty stages, and displays visual over-WIP alerts computed from unfiltered task counts.
- **Task CRUD & 5-Second Undo** — Create and edit tasks (`Title`, optional `Description`, optional `Due date`, priority `low` / `medium` / `high`, and up to 3 tags) in native `<dialog>` forms; deleting a task triggers a 5-second countdown toast to restore it to its original column and index.
- **Card Hover Preview & Detail Modal** — Keeps cards compact at rest with a subtle description indicator, reveals up to 4 lines on hover or keyboard focus, and opens a full `<dialog>` detail view on click with metadata, timestamps, 1-tap column stage switching, and quick `Edit` / `Delete` actions.
- **Unified `Data` Menu & Auto-Detected Import** — One **Data** dropdown in the header combines **Import** (automatically detecting `.json` board backups vs. `.ics` LMS calendar exports) and **Export** (`.json`), validated at runtime via `parseImportedBoard`.
- **Offline LMS Calendar Import (`.ics`)** — Parses Telkom University LMS (Moodle) `.ics` calendar exports completely in the browser with `UID`-based deduplication, deadline window filters, and automatic priority mapping.
- **Pointer & Keyboard Drag-and-Drop** — Powered by `@dnd-kit/core` and `@dnd-kit/sortable` with consistent `order` re-indexing inside and across columns—even while search or priority filters hide other cards.
- **Real-Time Search & Priority Filtering** — Filter by title or `#tag` alongside priority (`All`, `High`, `Med`, `Low`) without mutating persisted order, reflected in the header's segmented `Board summary` bar.
- **Mobile-Ready & Accessible Primitives** — Built on native `<dialog>` (`showModal()` + `closedby="any"` fallback) and `popover="auto"` (`commandfor` / `focusgroup` with fallbacks), skip-to-board link, visible `:focus-visible` rings, 36px coarse-pointer touch targets, and horizontal swipe snap on narrow viewports.
- **LocalStorage Persistence** — Automatically syncs board state (`kanflow:v1`) and LMS import preferences (`kanflow:lms-settings:v1`) with `try/catch` storage guards.

---

## Offline LMS Calendar Import (`.ics`)

Import assignment and quiz deadlines exported from Telkom University LMS (Moodle) without credentials or a backend:

1. In Moodle / Telkom University LMS, open **Calendar → Export calendar → Export (.ics)** to download your `.ics` file.
2. Click **Data → Import** in KanFlow's header and choose the `.ics` file (KanFlow auto-detects `.ics` vs. `.json` and opens the import modal pre-loaded with a live preview).
3. Configure persisted rules (`kanflow:lms-settings:v1`): **Target column**, **Skip past deadlines**, **Time window** (`14`, `30`, `60` days, or `All upcoming`), and **Auto-priority by deadline** thresholds (`High <= N days`, `Med <= N days`).
4. Review `new`, `updates`, and `filtered` counts, then click **Import**.

- **UID Deduplication:** Each `VEVENT` stores its iCalendar `UID` in `task.externalId` (`source: 'lms'`). Re-importing an updated `.ics` file updates matching tasks' title, description, due date, and tags in place while preserving their current column, manual order, and priority.
- **Course Tags & Due Badges:** `CATEGORIES` values map into a course tag alongside `#lms` (max 3 tags), and cards display `Overdue · <date>` or `Due <date>` (`tabular-nums`) with urgent styling within 48 hours.

---

## Keyboard Shortcuts

| Shortcut | Context | Action |
| --- | --- | --- |
| `N` | Global (outside inputs) | Open the **New task** modal |
| `/` | Global (outside inputs) | Focus and select the search input |
| `Esc` | Modal / Menu open | Close the active `<dialog>` or `Data` dropdown and restore focus |
| `Esc` | Search active / focused | Clear active query and blur the search input |
| `Enter` / `Space` | Focused card body | Open the full task detail modal |
| `ArrowDown` / `ArrowUp` / `Home` / `End` | **Data** dropdown | Open and navigate **Import** / **Export** menu commands |
| `Space` / `Enter`, then `Arrow` keys | Focused drag handle | Pick up, move within/across columns, and drop a task |

---

## Tech Stack & Architecture

- **Framework & Build:** React 19, TypeScript (`strict: true`), Vite 8
- **Drag & Drop / Icons:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `lucide-react`
- **Styling & Typography:** Custom OKLCH design tokens (`src/styles/tokens.css`), `IBM Plex Sans` & `IBM Plex Mono`, native `<dialog>` & Popover API progressive enhancement
- **Linting & Hosting:** `oxlint`, Vercel static SPA config (`vercel.json`)

```text
kanflow/
├── docs/
│   └── screenshots/                  # Verified desktop UI screenshots
├── src/
│   ├── components/
│   │   ├── Board.tsx                 # DndContext, collision detection, DragOverlay & rail
│   │   ├── ColumnLane.tsx            # Droppable stage, SortableContext, WIP badge & empty states
│   │   ├── ColumnModal.tsx           # Create/edit column title and optional WIP limit
│   │   ├── DeleteColumnModal.tsx     # Safe task migration or discard dialog
│   │   ├── HeaderBar.tsx             # Brand, segmented summary, search, filter, Data menu, CTA
│   │   ├── LmsImportModal.tsx        # Offline .ics dropzone, persisted rules & live diff preview
│   │   ├── Modal.tsx                 # Native <dialog> wrapper with closedby="any" fallback
│   │   ├── TaskCard.tsx              # Sortable card with drag handle, hover reveal & due badge
│   │   ├── TaskDetailModal.tsx       # Native <dialog> detail view with 1-tap stage switch
│   │   ├── TaskModal.tsx             # Create/edit task form with due date & tag chips (max 3)
│   │   └── ToastBar.tsx              # 5s undo toast & import/export status notifications
│   ├── hooks/
│   │   ├── useFilteredBoard.ts       # Memoized search, priority & unfiltered WIP selector
│   │   └── useKeyboardShortcuts.ts   # Global shortcut listener (N, /, Esc)
│   ├── store/
│   │   ├── boardReducer.ts           # Pure reducer for tasks, columns, DnD order, LMS & undo
│   │   ├── seedData.ts               # Empty 4-column starter board
│   │   ├── storage.ts                # localStorage guards, LMS settings & JSON export helper
│   │   └── useBoardStore.ts          # React store hook syncing state to localStorage
│   ├── styles/
│   │   ├── tokens.css                # OKLCH paper-and-ink tokens, type, radius & motion
│   │   └── global.css                # Responsive layout, :focus-visible, dialog & popover rules
│   ├── types/
│   │   └── kanban.ts                 # Core domain types & runtime JSON schema validator
│   ├── utils/
│   │   └── icsParser.ts              # Zero-dependency RFC 5545 .ics parser & UID diff summary
│   ├── App.tsx                       # Root orchestration, auto-detect import & modal state
│   └── main.tsx                      # App mount
├── index.html                        # Font preconnects & document metadata
├── package.json                      # Dependencies & scripts
├── vercel.json                       # Vercel Vite SPA deployment configuration
└── vite.config.ts                    # Vite configuration
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run TypeScript typechecking
npx tsc --noEmit

# 4. Run the linter
npm run lint

# 5. Build production bundle (tsc -b && vite build -> dist/)
npm run build

# 6. Preview production bundle locally
npm run preview
```

---

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 GregoriusStvn.
