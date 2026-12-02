import { parseImportedBoard } from '../types/kanban.ts';
import type { BoardExportData, Column, Task } from '../types/kanban.ts';
import {
  DEFAULT_LMS_SETTINGS,
  type LmsImportSettings,
} from '../utils/icsParser.ts';
import { createSeedBoard } from './seedData.ts';

export const STORAGE_KEY = 'kanflow:v1';
const LEGACY_STORAGE_KEY = 'kanban-board-pro:v1';
export const LMS_SETTINGS_KEY = 'kanflow:lms-settings:v1';

export function loadBoardFromStorage(): { columns: Column[]; tasks: Task[] } {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return createSeedBoard();
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = parseImportedBoard(parsedJson);
    if (validated.ok) {
      return { columns: validated.columns, tasks: validated.tasks };
    }
    return createSeedBoard();
  } catch {
    return createSeedBoard();
  }
}

export function saveBoardToStorage(columns: Column[], tasks: Task[]): void {
  try {
    const payload = {
      version: 1 as const,
      columns,
      tasks,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing failures without crashing UI
  }
}

export function exportBoardJson(columns: Column[], tasks: Task[]): void {
  const payload: BoardExportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    columns,
    tasks,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `kanflow-board-${dateStamp}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function loadLmsSettings(): Omit<LmsImportSettings, 'targetColumnId'> {
  try {
    const raw = window.localStorage.getItem(LMS_SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_LMS_SETTINGS };
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ...DEFAULT_LMS_SETTINGS };
    }
    const record = parsed as Record<string, unknown>;

    const skipPastDue =
      typeof record.skipPastDue === 'boolean'
        ? record.skipPastDue
        : DEFAULT_LMS_SETTINGS.skipPastDue;

    const horizonDays =
      record.horizonDays === null ||
      (typeof record.horizonDays === 'number' &&
        Number.isFinite(record.horizonDays) &&
        record.horizonDays > 0)
        ? record.horizonDays
        : DEFAULT_LMS_SETTINGS.horizonDays;

    const autoPriority =
      typeof record.autoPriority === 'boolean'
        ? record.autoPriority
        : DEFAULT_LMS_SETTINGS.autoPriority;

    const highPriorityDays =
      typeof record.highPriorityDays === 'number' &&
      Number.isFinite(record.highPriorityDays) &&
      record.highPriorityDays >= 0
        ? record.highPriorityDays
        : DEFAULT_LMS_SETTINGS.highPriorityDays;

    const mediumPriorityDays =
      typeof record.mediumPriorityDays === 'number' &&
      Number.isFinite(record.mediumPriorityDays) &&
      record.mediumPriorityDays >= 0
        ? record.mediumPriorityDays
        : DEFAULT_LMS_SETTINGS.mediumPriorityDays;

    return {
      skipPastDue,
      horizonDays,
      autoPriority,
      highPriorityDays,
      mediumPriorityDays,
    };
  } catch {
    return { ...DEFAULT_LMS_SETTINGS };
  }
}

export function saveLmsSettings(
  settings: Omit<LmsImportSettings, 'targetColumnId'>,
): void {
  try {
    window.localStorage.setItem(LMS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-browsing failures without crashing UI
  }
}
