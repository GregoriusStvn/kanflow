export type Priority = 'low' | 'medium' | 'high';

export type TaskSource = 'manual' | 'lms';

export interface Task {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority: Priority;
  tags: string[];
  order: number;
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
  externalId?: string;
  source?: TaskSource;
}

export interface Column {
  id: string;
  title: string;
  order: number;
  wipLimit?: number;
}

export interface BoardState {
  columns: Column[];
  tasks: Task[];
  searchQuery: string;
  filterPriority: Priority | 'all';
}

export interface DeletedTaskSnapshot {
  task: Task;
  deletedAt: number;
}

export interface BoardExportData {
  version: 1;
  exportedAt: string;
  columns: Column[];
  tasks: Task[];
}

export type ParseBoardResult =
  | { ok: true; columns: Column[]; tasks: Task[] }
  | { ok: false; error: string };

export const MAX_TAGS = 3;

const VALID_PRIORITIES = new Set<Priority>(['low', 'medium', 'high']);
const VALID_SOURCES = new Set<TaskSource>(['manual', 'lms']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const rawTag of tags) {
    const cleaned = rawTag.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= MAX_TAGS) break;
  }
  return result;
}

/**
 * Validates and normalizes an imported or stored board payload.
 * Accepts either { columns, tasks } or { version, exportedAt, columns, tasks }.
 */
export function parseImportedBoard(raw: unknown): ParseBoardResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Invalid JSON: root value must be an object.' };
  }

  if ('version' in raw && raw.version !== undefined && raw.version !== 1) {
    return { ok: false, error: 'Unsupported export version. Expected version 1.' };
  }

  if (!Array.isArray(raw.columns) || raw.columns.length === 0) {
    return { ok: false, error: 'Invalid schema: "columns" must be a non-empty array.' };
  }

  if (!Array.isArray(raw.tasks)) {
    return { ok: false, error: 'Invalid schema: "tasks" must be an array.' };
  }

  const columnIds = new Set<string>();
  const parsedColumns: Column[] = [];

  for (let i = 0; i < raw.columns.length; i += 1) {
    const col = raw.columns[i];
    if (!isRecord(col)) {
      return { ok: false, error: `Invalid column at index ${i}: expected object.` };
    }
    if (!isNonEmptyString(col.id)) {
      return { ok: false, error: `Invalid column at index ${i}: missing non-empty "id".` };
    }
    const id = col.id.trim();
    if (columnIds.has(id)) {
      return { ok: false, error: `Duplicate column id "${id}".` };
    }
    if (!isNonEmptyString(col.title)) {
      return { ok: false, error: `Column "${id}" is missing a non-empty "title".` };
    }
    if (typeof col.order !== 'number' || !Number.isFinite(col.order)) {
      return { ok: false, error: `Column "${id}" has invalid numeric "order".` };
    }

    let wipLimit: number | undefined;
    if (col.wipLimit !== undefined) {
      if (
        typeof col.wipLimit !== 'number' ||
        !Number.isInteger(col.wipLimit) ||
        col.wipLimit < 1
      ) {
        return {
          ok: false,
          error: `Column "${id}" has invalid "wipLimit" (must be a positive integer).`,
        };
      }
      wipLimit = col.wipLimit;
    }

    columnIds.add(id);
    parsedColumns.push({
      id,
      title: col.title.trim(),
      order: col.order,
      ...(wipLimit !== undefined ? { wipLimit } : {}),
    });
  }

  parsedColumns.sort((a, b) => a.order - b.order);
  const normalizedColumns: Column[] = parsedColumns.map((col, idx) => ({
    ...col,
    order: idx,
  }));

  const taskIds = new Set<string>();
  const parsedTasks: Task[] = [];
  const fallbackNow = new Date().toISOString();

  for (let i = 0; i < raw.tasks.length; i += 1) {
    const item = raw.tasks[i];
    if (!isRecord(item)) {
      return { ok: false, error: `Invalid task at index ${i}: expected object.` };
    }
    if (!isNonEmptyString(item.id)) {
      return { ok: false, error: `Invalid task at index ${i}: missing non-empty "id".` };
    }
    const id = item.id.trim();
    if (taskIds.has(id)) {
      return { ok: false, error: `Duplicate task id "${id}".` };
    }
    if (!isNonEmptyString(item.columnId) || !columnIds.has(item.columnId.trim())) {
      return {
        ok: false,
        error: `Task "${id}" references unknown columnId "${String(item.columnId)}".`,
      };
    }
    if (!isNonEmptyString(item.title)) {
      return { ok: false, error: `Task "${id}" is missing a non-empty "title".` };
    }
    if (item.description !== undefined && typeof item.description !== 'string') {
      return { ok: false, error: `Task "${id}" has non-string "description".` };
    }
    if (
      typeof item.priority !== 'string' ||
      !VALID_PRIORITIES.has(item.priority as Priority)
    ) {
      return {
        ok: false,
        error: `Task "${id}" has invalid priority (expected low, medium, or high).`,
      };
    }
    if (!Array.isArray(item.tags) || item.tags.some((t) => typeof t !== 'string')) {
      return { ok: false, error: `Task "${id}" must have an array of string "tags".` };
    }
    if (typeof item.order !== 'number' || !Number.isFinite(item.order)) {
      return { ok: false, error: `Task "${id}" has invalid numeric "order".` };
    }
    if (item.createdAt !== undefined && typeof item.createdAt !== 'string') {
      return { ok: false, error: `Task "${id}" has invalid "createdAt".` };
    }
    if (item.updatedAt !== undefined && typeof item.updatedAt !== 'string') {
      return { ok: false, error: `Task "${id}" has invalid "updatedAt".` };
    }
    if (item.dueDate !== undefined && typeof item.dueDate !== 'string') {
      return { ok: false, error: `Task "${id}" has invalid "dueDate".` };
    }
    if (item.externalId !== undefined && typeof item.externalId !== 'string') {
      return { ok: false, error: `Task "${id}" has invalid "externalId".` };
    }
    if (
      item.source !== undefined &&
      (typeof item.source !== 'string' || !VALID_SOURCES.has(item.source as TaskSource))
    ) {
      return {
        ok: false,
        error: `Task "${id}" has invalid source (expected manual or lms).`,
      };
    }

    const tags = normalizeTags(item.tags);
    const trimmedDesc =
      typeof item.description === 'string' && item.description.trim().length > 0
        ? item.description.trim()
        : undefined;
    const trimmedDueDate =
      typeof item.dueDate === 'string' && item.dueDate.trim().length > 0
        ? item.dueDate.trim()
        : undefined;
    const trimmedExternalId =
      typeof item.externalId === 'string' && item.externalId.trim().length > 0
        ? item.externalId.trim()
        : undefined;
    const source =
      item.source !== undefined ? (item.source as TaskSource) : undefined;

    taskIds.add(id);
    parsedTasks.push({
      id,
      columnId: item.columnId.trim(),
      title: item.title.trim(),
      ...(trimmedDesc !== undefined ? { description: trimmedDesc } : {}),
      priority: item.priority as Priority,
      tags,
      order: item.order,
      createdAt: isNonEmptyString(item.createdAt) ? item.createdAt : fallbackNow,
      updatedAt: isNonEmptyString(item.updatedAt) ? item.updatedAt : fallbackNow,
      ...(trimmedDueDate !== undefined ? { dueDate: trimmedDueDate } : {}),
      ...(trimmedExternalId !== undefined ? { externalId: trimmedExternalId } : {}),
      ...(source !== undefined ? { source } : {}),
    });
  }

  // Normalize task order contiguously per column
  const normalizedTasks: Task[] = [];
  for (const col of normalizedColumns) {
    const colTasks = parsedTasks
      .filter((t) => t.columnId === col.id)
      .sort((a, b) => a.order - b.order);
    colTasks.forEach((task, idx) => {
      normalizedTasks.push({ ...task, order: idx });
    });
  }

  return { ok: true, columns: normalizedColumns, tasks: normalizedTasks };
}
