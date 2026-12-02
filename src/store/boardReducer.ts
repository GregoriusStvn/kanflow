import { normalizeTags } from '../types/kanban.ts';
import type {
  BoardState,
  Column,
  DeletedTaskSnapshot,
  Priority,
  Task,
} from '../types/kanban.ts';
import type { LmsImportTaskDraft } from '../utils/icsParser.ts';

export interface StoreState extends BoardState {
  deletedTask: DeletedTaskSnapshot | null;
}

export interface CreateTaskInput {
  columnId: string;
  title: string;
  description?: string;
  priority: Priority;
  tags: string[];
  dueDate?: string;
}

export interface UpdateTaskInput {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority: Priority;
  tags: string[];
  dueDate?: string;
}

export type BoardAction =
  | { type: 'ADD_TASK'; payload: CreateTaskInput }
  | { type: 'UPDATE_TASK'; payload: UpdateTaskInput }
  | { type: 'DELETE_TASK'; payload: { taskId: string } }
  | { type: 'UNDO_DELETE_TASK' }
  | { type: 'CLEAR_UNDO' }
  | {
      type: 'MOVE_TASK';
      payload: {
        taskId: string;
        targetColumnId: string;
        overTaskId: string | null;
      };
    }
  | { type: 'ADD_COLUMN'; payload: { title: string; wipLimit?: number } }
  | {
      type: 'UPDATE_COLUMN';
      payload: { id: string; title: string; wipLimit?: number };
    }
  | {
      type: 'DELETE_COLUMN';
      payload: { columnId: string; moveToColumnId: string | null };
    }
  | { type: 'SET_SEARCH_QUERY'; payload: string }
  | { type: 'SET_FILTER_PRIORITY'; payload: Priority | 'all' }
  | { type: 'RESET_FILTERS' }
  | { type: 'IMPORT_BOARD'; payload: { columns: Column[]; tasks: Task[] } }
  | {
      type: 'IMPORT_LMS_TASKS';
      payload: { columnId: string; drafts: LmsImportTaskDraft[] };
    };

function reindexColumnTasks(tasks: Task[]): Task[] {
  return tasks.map((task, idx) =>
    task.order === idx ? task : { ...task, order: idx },
  );
}

function getColumnTasksSorted(tasks: Task[], columnId: string): Task[] {
  return tasks
    .filter((t) => t.columnId === columnId)
    .sort((a, b) => a.order - b.order);
}

export function boardReducer(state: StoreState, action: BoardAction): StoreState {
  switch (action.type) {
    case 'ADD_TASK': {
      const { columnId, title, description, priority, tags, dueDate } = action.payload;
      const columnExists = state.columns.some((c) => c.id === columnId);
      if (!columnExists) return state;

      const now = new Date().toISOString();
      const colTasks = getColumnTasksSorted(state.tasks, columnId);
      const trimmedDescription = description?.trim();
      const trimmedDueDate = dueDate?.trim();

      const newTask: Task = {
        id: crypto.randomUUID(),
        columnId,
        title: title.trim(),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        ...(trimmedDueDate ? { dueDate: trimmedDueDate } : {}),
        priority,
        tags: normalizeTags(tags),
        order: colTasks.length,
        createdAt: now,
        updatedAt: now,
      };

      return {
        ...state,
        tasks: [...state.tasks, newTask],
      };
    }

    case 'UPDATE_TASK': {
      const { id, columnId, title, description, priority, tags, dueDate } =
        action.payload;
      const existing = state.tasks.find((t) => t.id === id);
      if (!existing) return state;
      if (!state.columns.some((c) => c.id === columnId)) return state;

      const now = new Date().toISOString();
      const trimmedDescription = description?.trim();
      const trimmedDueDate = dueDate?.trim();
      const updatedFields: Task = {
        ...existing,
        columnId,
        title: title.trim(),
        priority,
        tags: normalizeTags(tags),
        updatedAt: now,
      };

      if (trimmedDescription) {
        updatedFields.description = trimmedDescription;
      } else {
        delete updatedFields.description;
      }

      if (trimmedDueDate) {
        updatedFields.dueDate = trimmedDueDate;
      } else {
        delete updatedFields.dueDate;
      }

      if (existing.columnId === columnId) {
        return {
          ...state,
          tasks: state.tasks.map((t) => (t.id === id ? updatedFields : t)),
        };
      }

      const sourceTasks = reindexColumnTasks(
        getColumnTasksSorted(state.tasks, existing.columnId).filter((t) => t.id !== id),
      );
      const targetTasks = reindexColumnTasks([
        ...getColumnTasksSorted(state.tasks, columnId),
        updatedFields,
      ]);
      const otherTasks = state.tasks.filter(
        (t) => t.columnId !== existing.columnId && t.columnId !== columnId,
      );

      return {
        ...state,
        tasks: [...otherTasks, ...sourceTasks, ...targetTasks],
      };
    }

    case 'DELETE_TASK': {
      const target = state.tasks.find((t) => t.id === action.payload.taskId);
      if (!target) return state;

      const remainingInCol = reindexColumnTasks(
        getColumnTasksSorted(state.tasks, target.columnId).filter(
          (t) => t.id !== target.id,
        ),
      );
      const otherTasks = state.tasks.filter((t) => t.columnId !== target.columnId);

      return {
        ...state,
        tasks: [...otherTasks, ...remainingInCol],
        deletedTask: {
          task: target,
          deletedAt: Date.now(),
        },
      };
    }

    case 'UNDO_DELETE_TASK': {
      if (!state.deletedTask) return state;
      const snapshot = state.deletedTask.task;
      const hasOriginalCol = state.columns.some((c) => c.id === snapshot.columnId);
      const destinationColId = hasOriginalCol
        ? snapshot.columnId
        : state.columns[0]?.id;

      if (!destinationColId) {
        return { ...state, deletedTask: null };
      }

      const existingInCol = getColumnTasksSorted(state.tasks, destinationColId);
      const insertIndex = Math.max(0, Math.min(snapshot.order, existingInCol.length));
      const restoredTask: Task = {
        ...snapshot,
        columnId: destinationColId,
      };

      const nextColTasks = [...existingInCol];
      nextColTasks.splice(insertIndex, 0, restoredTask);

      const otherTasks = state.tasks.filter((t) => t.columnId !== destinationColId);

      return {
        ...state,
        tasks: [...otherTasks, ...reindexColumnTasks(nextColTasks)],
        deletedTask: null,
      };
    }

    case 'CLEAR_UNDO': {
      if (!state.deletedTask) return state;
      return { ...state, deletedTask: null };
    }

    case 'MOVE_TASK': {
      const { taskId, targetColumnId, overTaskId } = action.payload;
      const movingTask = state.tasks.find((t) => t.id === taskId);
      if (!movingTask) return state;
      if (!state.columns.some((c) => c.id === targetColumnId)) return state;

      const sourceColumnId = movingTask.columnId;
      const now = new Date().toISOString();

      if (sourceColumnId === targetColumnId) {
        if (overTaskId === taskId) return state;

        const colTasks = getColumnTasksSorted(state.tasks, sourceColumnId);
        const oldIndex = colTasks.findIndex((t) => t.id === taskId);
        const newIndex =
          overTaskId !== null
            ? colTasks.findIndex((t) => t.id === overTaskId)
            : colTasks.length - 1;

        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return state;
        }

        const reordered = [...colTasks];
        const [removed] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, { ...removed, updatedAt: now });

        const otherTasks = state.tasks.filter((t) => t.columnId !== sourceColumnId);
        return {
          ...state,
          tasks: [...otherTasks, ...reindexColumnTasks(reordered)],
        };
      }

      const sourceTasks = reindexColumnTasks(
        getColumnTasksSorted(state.tasks, sourceColumnId).filter(
          (t) => t.id !== taskId,
        ),
      );

      const targetTasks = getColumnTasksSorted(state.tasks, targetColumnId);
      const insertIndex =
        overTaskId !== null
          ? targetTasks.findIndex((t) => t.id === overTaskId)
          : -1;

      const movedTask: Task = {
        ...movingTask,
        columnId: targetColumnId,
        updatedAt: now,
      };

      const nextTargetTasks = [...targetTasks];
      if (insertIndex >= 0) {
        nextTargetTasks.splice(insertIndex, 0, movedTask);
      } else {
        nextTargetTasks.push(movedTask);
      }

      const otherTasks = state.tasks.filter(
        (t) => t.columnId !== sourceColumnId && t.columnId !== targetColumnId,
      );

      return {
        ...state,
        tasks: [
          ...otherTasks,
          ...sourceTasks,
          ...reindexColumnTasks(nextTargetTasks),
        ],
      };
    }

    case 'ADD_COLUMN': {
      const title = action.payload.title.trim();
      if (!title) return state;

      const newCol: Column = {
        id: `col-${crypto.randomUUID()}`,
        title,
        order: state.columns.length,
        ...(action.payload.wipLimit !== undefined
          ? { wipLimit: action.payload.wipLimit }
          : {}),
      };

      return {
        ...state,
        columns: [...state.columns, newCol],
      };
    }

    case 'UPDATE_COLUMN': {
      const { id, title, wipLimit } = action.payload;
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return state;

      return {
        ...state,
        columns: state.columns.map((col) => {
          if (col.id !== id) return col;
          const next: Column = {
            id: col.id,
            title: trimmedTitle,
            order: col.order,
          };
          if (wipLimit !== undefined) {
            next.wipLimit = wipLimit;
          }
          return next;
        }),
      };
    }

    case 'DELETE_COLUMN': {
      const { columnId, moveToColumnId } = action.payload;
      const remainingCols = state.columns
        .filter((c) => c.id !== columnId)
        .sort((a, b) => a.order - b.order)
        .map((c, idx) => ({ ...c, order: idx }));

      const canMigrate =
        moveToColumnId !== null &&
        moveToColumnId !== columnId &&
        remainingCols.some((c) => c.id === moveToColumnId);

      let nextTasks: Task[];
      if (canMigrate) {
        const now = new Date().toISOString();
        const tasksToMigrate = getColumnTasksSorted(state.tasks, columnId).map(
          (t) => ({
            ...t,
            columnId: moveToColumnId,
            updatedAt: now,
          }),
        );
        const destExisting = getColumnTasksSorted(state.tasks, moveToColumnId);
        const mergedDest = reindexColumnTasks([...destExisting, ...tasksToMigrate]);
        const otherTasks = state.tasks.filter(
          (t) => t.columnId !== columnId && t.columnId !== moveToColumnId,
        );
        nextTasks = [...otherTasks, ...mergedDest];
      } else {
        nextTasks = state.tasks.filter((t) => t.columnId !== columnId);
      }

      const nextDeletedTask =
        state.deletedTask?.task.columnId === columnId && !canMigrate
          ? null
          : state.deletedTask;

      return {
        ...state,
        columns: remainingCols,
        tasks: nextTasks,
        deletedTask: nextDeletedTask,
      };
    }

    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.payload };

    case 'SET_FILTER_PRIORITY':
      return { ...state, filterPriority: action.payload };

    case 'RESET_FILTERS':
      return { ...state, searchQuery: '', filterPriority: 'all' };

    case 'IMPORT_BOARD':
      return {
        columns: action.payload.columns,
        tasks: action.payload.tasks,
        searchQuery: '',
        filterPriority: 'all',
        deletedTask: null,
      };

    case 'IMPORT_LMS_TASKS': {
      const { columnId, drafts } = action.payload;
      if (drafts.length === 0) return state;
      if (!state.columns.some((c) => c.id === columnId)) return state;

      const now = new Date().toISOString();
      const nextTasks = [...state.tasks];
      const externalIdToIndex = new Map<string, number>();
      nextTasks.forEach((task, index) => {
        if (task.externalId) {
          externalIdToIndex.set(task.externalId, index);
        }
      });

      let nextOrder = getColumnTasksSorted(nextTasks, columnId).length;

      for (const draft of drafts) {
        const trimmedTitle = draft.title.trim();
        if (!trimmedTitle) continue;
        const trimmedDesc = draft.description?.trim();
        const existingIdx = externalIdToIndex.get(draft.externalId);

        if (existingIdx !== undefined) {
          const existing = nextTasks[existingIdx];
          const updated: Task = {
            ...existing,
            title: trimmedTitle,
            dueDate: draft.dueDate,
            tags: normalizeTags(draft.tags),
            updatedAt: now,
          };
          if (trimmedDesc) {
            updated.description = trimmedDesc;
          } else {
            delete updated.description;
          }
          nextTasks[existingIdx] = updated;
        } else {
          const created: Task = {
            id: crypto.randomUUID(),
            columnId,
            title: trimmedTitle,
            ...(trimmedDesc ? { description: trimmedDesc } : {}),
            priority: draft.priority,
            tags: normalizeTags(draft.tags),
            order: nextOrder,
            createdAt: now,
            updatedAt: now,
            dueDate: draft.dueDate,
            externalId: draft.externalId,
            source: 'lms',
          };
          externalIdToIndex.set(draft.externalId, nextTasks.length);
          nextTasks.push(created);
          nextOrder += 1;
        }
      }

      return {
        ...state,
        tasks: nextTasks,
      };
    }

    default:
      return state;
  }
}
