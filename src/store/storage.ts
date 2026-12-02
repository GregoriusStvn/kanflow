import { parseImportedBoard } from '../types/kanban.ts';
import type { BoardExportData, Column, Task } from '../types/kanban.ts';
import { createSeedBoard } from './seedData.ts';

export const STORAGE_KEY = 'kanflow:v1';
const LEGACY_STORAGE_KEY = 'kanban-board-pro:v1';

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
